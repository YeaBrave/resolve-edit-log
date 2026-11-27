#!/usr/bin/env node
/**
 * Replay timeline snapshots through the plugin's real scoring rules.
 * This is not a live DaVinci Resolve recording. It uses the same
 * constants and decision functions as plugin/com.shortvideo.odometer.
 */
"use strict";

const fs = require("fs");
const path = require("path");

const EDIT_PLAYHEAD_JUMP_SECONDS = 3;
const ACTIVITY_PLAYHEAD_SECONDS = 0.25;
const DEDUP_MS = 900;
const STRUCTURE_SETTLE_MS = 900;
const PLAYHEAD_SETTLE_MS = 1600;
const FLOW_WINDOW_MS = 5 * 60 * 1000;
const FLOW_EVENT_THRESHOLD = 30;
const SILENCE_TIMEOUT_MS = 5 * 60 * 1000;
const OPERATION_METERS = 0.5;
const FLOW_MULTIPLIER = 1.2;
const FINGERPRINT_FRAME_THRESHOLD = 3;
const FPS = 24;

function normalizeText(value) {
  if (value === null || value === undefined) return "";
  return String(value);
}

function snapFrame(frame) {
  const n = Math.round(Number(frame) || 0);
  return Math.round(n / FINGERPRINT_FRAME_THRESHOLD) * FINGERPRINT_FRAME_THRESHOLD;
}

function djb2Hash(input) {
  const text = normalizeText(input);
  let hash = 5381;
  for (let index = 0; index < text.length; index += 1) {
    hash = ((hash << 5) + hash) + text.charCodeAt(index);
    hash >>>= 0;
  }
  return String(hash >>> 0);
}

function fingerprintClip(clip) {
  const name = normalizeText(clip.name);
  const trackType = normalizeText(clip.trackType);
  const trackIndex = Number(clip.trackIndex) || 0;
  const itemIndex = Number(clip.itemIndex) || 0;
  const startFrame = snapFrame(clip.startFrame);
  const endFrame = snapFrame(clip.endFrame);
  const sourceInFrame = snapFrame(clip.sourceInFrame);
  const sourceOutFrame = snapFrame(clip.sourceOutFrame);
  const durationFrame = snapFrame(clip.durationFrame);
  const mediaIdentity = normalizeText(clip.mediaIdentity);
  const timelineItemIdentity = clip.itemId ? `item:${normalizeText(clip.itemId)}` : "";
  const clipIdentity =
    timelineItemIdentity ||
    mediaIdentity ||
    `fallback:${name}|${sourceInFrame}|${trackType}|${trackIndex}`;
  const source = [
    clipIdentity,
    mediaIdentity,
    name,
    trackType,
    trackIndex,
    startFrame,
    endFrame,
    sourceInFrame,
    sourceOutFrame,
    durationFrame
  ].join("\u001f");
  return {
    id: djb2Hash(`${clipIdentity}|${trackType}|${trackIndex}|${itemIndex}`),
    sortKey: `${trackType}:${String(trackIndex).padStart(4, "0")}:${String(startFrame).padStart(12, "0")}:${String(endFrame).padStart(12, "0")}:${itemIndex}`,
    hash: djb2Hash(source)
  };
}

function hashFingerprintSequence(sequence) {
  return djb2Hash(sequence.map((fp) => fp.hash).join("|"));
}

function markerSnapshot(markers) {
  const entries = (markers || []).map((marker) =>
    [
      snapFrame(marker.frame),
      normalizeText(marker.color),
      normalizeText(marker.name),
      normalizeText(marker.note),
      normalizeText(marker.duration),
      normalizeText(marker.customData)
    ].join("\u001f")
  );
  entries.sort();
  return {
    markerCount: entries.length,
    markerHash: entries.length ? djb2Hash(entries.join("|")) : ""
  };
}

function createEmptyFingerprintCache() {
  return { timelineKey: "", sequence: [], timelineHash: "" };
}

function updateFingerprintCache(cache, timelineKey, nextSequence) {
  const sameTimeline = cache.timelineKey === timelineKey;
  const nextHash = hashFingerprintSequence(nextSequence);
  const changed = sameTimeline && cache.timelineHash !== nextHash;
  return {
    cache: { timelineKey, sequence: nextSequence, timelineHash: nextHash },
    timelineHash: nextHash,
    timelineHashChanged: changed
  };
}

function isPlayheadJump(previous, next, threshold) {
  if (!previous || !Number.isFinite(previous.playheadSeconds) || !Number.isFinite(next.playheadSeconds)) {
    return false;
  }
  return Math.abs(next.playheadSeconds - previous.playheadSeconds) >= threshold;
}

function getSnapshotChanges(previous, next) {
  const clipChanged = Number(previous.clipCount) !== Number(next.clipCount);
  const markerCountChanged = Number(previous.markerCount) !== Number(next.markerCount);
  const markerHashChanged =
    previous.markerHash !== undefined &&
    next.markerHash !== undefined &&
    previous.markerHash !== next.markerHash;
  const markerChanged = markerCountChanged || markerHashChanged;
  const hashChanged =
    Boolean(next.timelineHashChanged) ||
    (previous.timelineHash !== undefined &&
      next.timelineHash !== undefined &&
      previous.timelineHash !== next.timelineHash);
  const structureChanged = hashChanged || clipChanged || markerChanged;
  const playheadEditJump = isPlayheadJump(previous, next, EDIT_PLAYHEAD_JUMP_SECONDS);
  const playheadMoved = isPlayheadJump(previous, next, ACTIVITY_PLAYHEAD_SECONDS);
  return {
    clipChanged,
    markerChanged,
    hashChanged,
    structureChanged,
    playheadEditJump,
    playheadMoved,
    anyActivity: structureChanged || playheadMoved,
    rawEdit: playheadEditJump
  };
}

function snapshotEditSignature(snapshot) {
  if (!snapshot) return "";
  return [
    snapshot.timelineHash || "",
    snapshot.clipCount || 0,
    snapshot.markerCount || 0,
    snapshot.markerHash || ""
  ].join("|");
}

function playheadEditSignature(snapshot) {
  if (!snapshot) return "";
  if (Number.isFinite(snapshot.playheadSeconds)) {
    return String(Math.round(snapshot.playheadSeconds * 10) / 10);
  }
  return String(snapshot.playheadTimecode || "");
}

function calculateMeters(today) {
  return Math.max(0, Number(today.operationMeters || 0) + Number(today.workSeconds || 0) / 60);
}

function emptyToday() {
  return {
    operationCount: 0,
    operationMeters: 0,
    workSeconds: 0,
    flowSeconds: 0
  };
}

function createEngine() {
  const state = {
    data: { today: emptyToday() },
    flow: false,
    silent: false,
    currentTimelineKey: "",
    lastSnapshot: null,
    lastTickAt: 0,
    lastActivityAt: 0,
    lastEventAt: 0,
    pendingStructureEdit: null,
    pendingPlayheadEdit: null,
    eventHistory: [],
    fingerprintCache: createEmptyFingerprintCache()
  };
  const log = [];

  function snapshotFromScene(scene, now) {
    const sequence = scene.clips.map(fingerprintClip).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    const fp = updateFingerprintCache(state.fingerprintCache, scene.timelineKey, sequence);
    state.fingerprintCache = fp.cache;
    const markers = markerSnapshot(scene.markers);
    return {
      hasTimeline: true,
      timelineKey: scene.timelineKey,
      timelineName: scene.timelineName,
      clipCount: scene.clips.length,
      markerCount: markers.markerCount,
      markerHash: markers.markerHash,
      playheadSeconds: scene.playheadSeconds,
      playheadTimecode: "",
      timelineHash: fp.timelineHash,
      timelineHashChanged: fp.timelineHashChanged,
      timestamp: now
    };
  }

  function recordOperation(now) {
    state.eventHistory = state.eventHistory.filter((timestamp) => now - timestamp <= FLOW_WINDOW_MS);
    const nextHistory = [...state.eventHistory, now];
    const flowAfterEvent = nextHistory.length >= FLOW_EVENT_THRESHOLD;
    const contribution = OPERATION_METERS * (flowAfterEvent ? FLOW_MULTIPLIER : 1);
    state.eventHistory = nextHistory;
    state.lastEventAt = now;
    state.data.today.operationCount += 1;
    state.data.today.operationMeters += contribution;
    if (flowAfterEvent && !state.flow) state.flow = true;
    if (!flowAfterEvent && state.flow) state.flow = false;
    return { contribution, flowAfterEvent };
  }

  function poll(scene, now, note) {
    const snapshot = snapshotFromScene(scene, now);
    const before = summary();
    let recorded = false;
    let recordedMeta = null;

    if (state.currentTimelineKey !== snapshot.timelineKey) {
      state.currentTimelineKey = snapshot.timelineKey;
      state.lastSnapshot = snapshot;
      state.pendingStructureEdit = null;
      state.pendingPlayheadEdit = null;
      state.lastTickAt = now;
      state.lastActivityAt = now;
      state.eventHistory = [];
      state.flow = false;
      state.silent = false;
      log.push(entry(now, note || "open-timeline", snapshot, null, false));
      return;
    }

    const elapsedSeconds = Math.max(0, Math.min(5, Math.round((now - state.lastTickAt) / 1000)));
    const changes = getSnapshotChanges(state.lastSnapshot, snapshot);
    if (changes.anyActivity) state.lastActivityAt = now;

    state.eventHistory = state.eventHistory.filter((timestamp) => now - timestamp <= FLOW_WINDOW_MS);

    if (changes.structureChanged) {
      state.pendingPlayheadEdit = null;
      const signature = snapshotEditSignature(snapshot);
      if (!state.pendingStructureEdit) {
        state.pendingStructureEdit = { lastChangedAt: now, lastSignature: signature };
      } else if (state.pendingStructureEdit.lastSignature !== signature) {
        state.pendingStructureEdit.lastChangedAt = now;
        state.pendingStructureEdit.lastSignature = signature;
      }
    } else if (state.pendingStructureEdit) {
      if (now - state.pendingStructureEdit.lastChangedAt >= STRUCTURE_SETTLE_MS) {
        state.pendingStructureEdit = null;
        if (now - state.lastEventAt >= DEDUP_MS) {
          recordedMeta = recordOperation(now);
          recorded = true;
        }
      }
    }

    if (!changes.structureChanged) {
      if (changes.rawEdit) {
        const signature = playheadEditSignature(snapshot);
        if (!state.pendingPlayheadEdit) {
          state.pendingPlayheadEdit = { lastChangedAt: now, lastSignature: signature };
        } else if (state.pendingPlayheadEdit.lastSignature !== signature) {
          state.pendingPlayheadEdit.lastChangedAt = now;
          state.pendingPlayheadEdit.lastSignature = signature;
        }
      } else if (state.pendingPlayheadEdit) {
        if (now - state.pendingPlayheadEdit.lastChangedAt >= PLAYHEAD_SETTLE_MS) {
          state.pendingPlayheadEdit = null;
          if (now - state.lastEventAt >= DEDUP_MS) {
            recordedMeta = recordOperation(now);
            recorded = true;
          }
        }
      }
    }

    state.eventHistory = state.eventHistory.filter((timestamp) => now - timestamp <= FLOW_WINDOW_MS);
    state.flow = state.eventHistory.length >= FLOW_EVENT_THRESHOLD;
    state.silent = now - state.lastActivityAt >= SILENCE_TIMEOUT_MS;

    if (!state.silent && elapsedSeconds > 0) {
      state.data.today.workSeconds += elapsedSeconds;
      if (state.flow) state.data.today.flowSeconds += elapsedSeconds;
    }

    state.lastTickAt = now;
    state.lastSnapshot = snapshot;
    log.push(entry(now, note || "", snapshot, changes, recorded, recordedMeta, before));
  }

  function summary() {
    const today = state.data.today;
    return {
      operationCount: today.operationCount,
      operationMeters: Number(today.operationMeters.toFixed(4)),
      workSeconds: today.workSeconds,
      workMinutes: Number((today.workSeconds / 60).toFixed(4)),
      flowSeconds: today.flowSeconds,
      todayMeters: Number(calculateMeters(today).toFixed(4)),
      flow: state.flow,
      silent: state.silent,
      pendingStructure: Boolean(state.pendingStructureEdit),
      pendingPlayhead: Boolean(state.pendingPlayheadEdit),
      eventsInFlowWindow: state.eventHistory.length
    };
  }

  function entry(now, note, snapshot, changes, recorded, recordedMeta, before) {
    return {
      tMs: now,
      note,
      clipCount: snapshot.clipCount,
      markerCount: snapshot.markerCount,
      playheadSeconds: snapshot.playheadSeconds,
      timelineHash: snapshot.timelineHash,
      timelineHashChanged: snapshot.timelineHashChanged,
      changes,
      recorded,
      contribution: recordedMeta ? recordedMeta.contribution : 0,
      before: before || null,
      after: summary()
    };
  }

  return { poll, summary, log, state };
}

function clip(partial) {
  return {
    itemId: partial.itemId,
    name: partial.name,
    trackType: partial.trackType || "video",
    trackIndex: partial.trackIndex || 1,
    itemIndex: partial.itemIndex || 0,
    startFrame: partial.startFrame,
    endFrame: partial.endFrame,
    sourceInFrame: partial.sourceInFrame || 0,
    sourceOutFrame: partial.sourceOutFrame || (partial.endFrame - partial.startFrame),
    durationFrame: partial.durationFrame || (partial.endFrame - partial.startFrame),
    mediaIdentity: partial.mediaIdentity
  };
}

function run() {
  const engine = createEngine();
  const timelineKey = "demo-timeline";
  const timelineName = "Demo Timeline";
  let now = Date.parse("2026-01-15T10:00:00.000Z");

  const baseClips = [
    clip({ itemId: "A", name: "Clip A", mediaIdentity: "media:A", startFrame: 0, endFrame: 48, itemIndex: 0 }),
    clip({ itemId: "B", name: "Clip B", mediaIdentity: "media:B", startFrame: 48, endFrame: 120, itemIndex: 1 })
  ];
  let clips = baseClips.map((item) => ({ ...item }));
  let markers = [];
  let playheadSeconds = 0;

  function scene() {
    return { timelineKey, timelineName, clips, markers, playheadSeconds };
  }
  function tick(seconds, note) {
    for (let i = 0; i < seconds; i += 1) {
      now += 1000;
      engine.poll(scene(), now, i === seconds - 1 ? note : "");
    }
  }

  // 1. Open timeline — baseline, no operation
  engine.poll(scene(), now, "open-timeline");

  // 2. 1-frame nudge stays in the same 3-frame snap bucket and must not count
  clips = [
    clip({ itemId: "A", name: "Clip A", mediaIdentity: "media:A", startFrame: 0, endFrame: 49, itemIndex: 0 }),
    clip({ itemId: "B", name: "Clip B", mediaIdentity: "media:B", startFrame: 48, endFrame: 120, itemIndex: 1 })
  ];
  tick(2, "trim-1-frame-same-snap-bucket-ignore");

  // 3. Real trim of 12 frames — one settled structure operation
  clips = [
    clip({ itemId: "A", name: "Clip A", mediaIdentity: "media:A", startFrame: 0, endFrame: 72, itemIndex: 0 }),
    clip({ itemId: "B", name: "Clip B", mediaIdentity: "media:B", startFrame: 72, endFrame: 144, itemIndex: 1 })
  ];
  tick(2, "trim-12-frames-settle");

  // 4. Add a clip
  clips = [
    ...clips,
    clip({ itemId: "C", name: "Clip C", mediaIdentity: "media:C", startFrame: 144, endFrame: 216, itemIndex: 2 })
  ];
  tick(2, "add-clip-settle");

  // 5. Add a marker
  markers = [{ frame: 72, color: "Blue", name: "Hit", note: "", duration: 1, customData: "" }];
  tick(2, "add-marker-settle");

  // 6. Playhead jump of 8s, then hold until 1600ms settle
  playheadSeconds = 8;
  tick(3, "playhead-jump-8s-settle");

  // 7. Tiny playhead move 0.1s — not activity (>= 0.25s) and not an edit (>= 3s)
  playheadSeconds = 8.1;
  tick(2, "playhead-move-0.1s-ignore");

  // 8. Burst of structure edits to enter flow (need 30 operations in 5 minutes)
  // Already have some operations; keep adding distinct trims, waiting 2s each to settle + dedup
  const already = engine.summary().operationCount;
  const needed = FLOW_EVENT_THRESHOLD - already;
  for (let i = 0; i < needed; i += 1) {
    const extra = (i + 1) * 12;
    clips = clips.map((item, index) =>
      index === 2
        ? { ...item, endFrame: 216 + extra, durationFrame: 72 + extra, sourceOutFrame: 72 + extra }
        : item
    );
    tick(2, i === needed - 1 ? "enter-flow-on-30th-operation" : `burst-edit-${i + 1}`);
  }

  // 9. One more edit while already in flow — contribution should be 0.6m
  clips = clips.map((item, index) =>
    index === 2
      ? { ...item, endFrame: item.endFrame + 24, durationFrame: item.durationFrame + 24, sourceOutFrame: item.sourceOutFrame + 24 }
      : item
  );
  tick(2, "edit-while-in-flow");

  // 10. Hold active briefly so work time accumulates in flow
  tick(5, "work-time-while-in-flow");

  // 11. Five minutes with no activity — silence, work time freezes
  tick(5 * 60, "five-minutes-idle-enter-silence");

  // 12. Playhead move 1s — activity, leave silence, work resumes
  playheadSeconds = 9.1;
  tick(2, "playhead-move-1s-leave-silence");

  const events = engine.log;
  const recorded = events.filter((item) => item.recorded);
  const result = {
    disclaimer:
      "This is a replay of constructed timeline snapshots through the plugin's real scoring rules. It is not a live DaVinci Resolve screen recording.",
    constants: {
      EDIT_PLAYHEAD_JUMP_SECONDS,
      ACTIVITY_PLAYHEAD_SECONDS,
      DEDUP_MS,
      STRUCTURE_SETTLE_MS,
      PLAYHEAD_SETTLE_MS,
      FLOW_WINDOW_MS,
      FLOW_EVENT_THRESHOLD,
      SILENCE_TIMEOUT_MS,
      OPERATION_METERS,
      FLOW_MULTIPLIER,
      FINGERPRINT_FRAME_THRESHOLD,
      FPS,
      todayMetersFormula: "operationMeters + workSeconds / 60"
    },
    highlights: {
      ignoredTwoFrameTrim: events.some((item) => item.note === "trim-1-frame-same-snap-bucket-ignore" && !item.recorded && item.after.operationCount === events.find((e) => e.note === "open-timeline").after.operationCount),
      firstRealEditMeters: recorded[0] ? recorded[0].contribution : null,
      operationsToEnterFlow: FLOW_EVENT_THRESHOLD,
      flowContribution: OPERATION_METERS * FLOW_MULTIPLIER,
      silenceAfterMs: SILENCE_TIMEOUT_MS
    },
    final: engine.summary(),
    recordedOperations: recorded.map((item) => ({
      tMs: item.tMs,
      note: item.note,
      contribution: item.contribution,
      operationCount: item.after.operationCount,
      todayMeters: item.after.todayMeters,
      flow: item.after.flow,
      silent: item.after.silent
    })),
    events
  };

  const outDir = __dirname;
  const jsonPath = path.join(outDir, "scoring-run.json");
  fs.writeFileSync(jsonPath, JSON.stringify(result, null, 2));

  const md = [];
  md.push("# Scoring replay (not a live Resolve recording)");
  md.push("");
  md.push("This log was produced by replaying timeline snapshots through the same scoring rules as `plugin/com.shortvideo.odometer` (fingerprint snap of 3 frames, 900ms structure settle, 1600ms playhead settle, 900ms dedup, flow after 30 operations in 5 minutes at 1.2× operation meters, silence after 5 minutes with no activity). It is **not** a screen recording from DaVinci Resolve.");
  md.push("");
  md.push(`Final: ${result.final.operationCount} operations, ${result.final.operationMeters} operation meters, ${result.final.workSeconds} work seconds, today mileage ${result.final.todayMeters} m, flow=${result.final.flow}, silent=${result.final.silent}.`);
  md.push("");
  md.push("Recorded operations:");
  md.push("");
  for (const item of result.recordedOperations) {
    md.push(`- t=${item.tMs}: ${item.note || "(settled)"} +${item.contribution} m, count=${item.operationCount}, today=${item.todayMeters} m, flow=${item.flow}`);
  }
  md.push("");
  const mdPath = path.join(outDir, "scoring-run.md");
  fs.writeFileSync(mdPath, md.join("\n"));
  console.log(JSON.stringify({ jsonPath, mdPath, final: result.final, recorded: recorded.length }, null, 2));
}

run();
