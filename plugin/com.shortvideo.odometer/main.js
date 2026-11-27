const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');
const WorkflowIntegration = require('./WorkflowIntegration.node');

const PLUGIN_ID = 'com.shortvideo.odometer';
const DEFAULT_OPACITY = 0.92;
const LOG_FILE = path.join(__dirname, 'edit_odometer_plugin.log');
const API_TIMEOUT_SECONDS = 15;
const FINGERPRINT_FRAME_THRESHOLD = 3;
const TRACK_TYPES = ['video', 'audio', 'subtitle'];

let mainWindow = null;
let resolveObj = null;
let projectManagerObj = null;
let fingerprintCache = createEmptyFingerprintCache();
const loggedWarnings = new Set();

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  try {
    fs.appendFileSync(LOG_FILE, line);
  } catch (_) {
    // Logging must never interrupt Resolve polling.
  }
}

function logOnce(key, message) {
  if (loggedWarnings.has(key)) return;
  loggedWarnings.add(key);
  log(message);
}

function asArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'object') return Object.values(value);
  return [value];
}

function countMapLike(value) {
  if (!value) return 0;
  if (Array.isArray(value)) return value.length;
  if (typeof value === 'object') return Object.keys(value).length;
  return 0;
}

function normalizeText(value) {
  if (value === null || value === undefined) return '';
  return String(value);
}

function parseRate(rateValue) {
  const text = normalizeText(rateValue);
  const match = text.match(/\d+(?:\.\d+)?/);
  if (!match) return 24;

  const rate = Number.parseFloat(match[0]);
  return Number.isFinite(rate) && rate > 0 ? rate : 24;
}

function parseTimecodeToSeconds(timecode, fps) {
  const text = normalizeText(timecode).trim();
  const match = text.match(/^(\d+):(\d{2}):(\d{2})(?::|;)(\d{2})$/);
  if (!match) {
    const numeric = Number(text);
    return Number.isFinite(numeric) ? numeric : null;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const frames = Number(match[4]);
  return (hours * 3600) + (minutes * 60) + seconds + (frames / Math.max(1, fps));
}

function parseTimecodeToFrames(timecode, fps) {
  const text = normalizeText(timecode).trim();
  const match = text.match(/^(\d+):(\d{2}):(\d{2})(?::|;)(\d{2})$/);
  if (!match) {
    const numeric = Number(text);
    return Number.isFinite(numeric) ? Math.round(numeric) : 0;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const frames = Number(match[4]);
  return Math.round(((hours * 3600) + (minutes * 60) + seconds) * Math.max(1, fps) + frames);
}

function valueToFrame(value, fps) {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number' && Number.isFinite(value)) return Math.round(value);
  return parseTimecodeToFrames(value, fps);
}

function snapFrame(value, fps) {
  const frame = valueToFrame(value, fps);
  return Math.round(frame / FINGERPRINT_FRAME_THRESHOLD) * FINGERPRINT_FRAME_THRESHOLD;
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

function createEmptyFingerprintCache() {
  return {
    timelineKey: '',
    sequence: [],
    timelineHash: '',
    byId: {}
  };
}

function publicError(error, fallback) {
  const raw = error && error.message ? error.message : String(error || '');
  return raw || fallback;
}

async function initResolve() {
  if (resolveObj) return resolveObj;

  log('Initializing WorkflowIntegration.');
  try {
    WorkflowIntegration.SetAPITimeout(API_TIMEOUT_SECONDS);
  } catch (_) {
    // Older WorkflowIntegration builds may not expose SetAPITimeout.
  }

  const initialized = await WorkflowIntegration.Initialize(PLUGIN_ID);
  if (!initialized) {
    throw new Error('WorkflowIntegration 初始化失败，请确认插件 ID 与 manifest.xml 一致。');
  }

  resolveObj = await WorkflowIntegration.GetResolve();
  if (!resolveObj) {
    throw new Error('没有拿到 DaVinci Resolve 对象。');
  }

  return resolveObj;
}

async function getProjectManager() {
  if (projectManagerObj) return projectManagerObj;
  const resolve = await initResolve();
  projectManagerObj = await resolve.GetProjectManager();
  if (!projectManagerObj) throw new Error('没有拿到项目管理器。');
  return projectManagerObj;
}

async function getFps(project, timeline) {
  let rateText = '';
  try {
    rateText = await timeline.GetSetting('timelineFrameRate');
  } catch (_) {
    rateText = '';
  }

  if (!rateText) {
    try {
      rateText = await project.GetSetting('timelineFrameRate');
    } catch (_) {
      rateText = '';
    }
  }

  return parseRate(rateText);
}

async function getTimelineKey(timeline) {
  const parts = [];

  try {
    const uniqueId = await timeline.GetUniqueId();
    if (uniqueId) parts.push(`id:${uniqueId}`);
  } catch (_) {
    // Some Resolve timeline objects do not expose GetUniqueId.
  }

  try {
    const name = await timeline.GetName();
    if (name) parts.push(`name:${name}`);
  } catch (_) {
    parts.push('name:unknown');
  }

  try {
    parts.push(`start:${await timeline.GetStartFrame()}`);
    parts.push(`end:${await timeline.GetEndFrame()}`);
  } catch (_) {
    // Name alone is still good enough to reset the polling baseline.
  }

  return parts.join('|') || `timeline:${Date.now()}`;
}

async function callFirst(target, methodNames, args = []) {
  if (!target) return undefined;
  for (const methodName of methodNames) {
    if (typeof target[methodName] !== 'function') continue;
    try {
      const value = await target[methodName](...args);
      if (value !== null && value !== undefined && value !== '') return value;
    } catch (_) {
      // Keep probing compatible Resolve API shapes.
    }
  }
  return undefined;
}

async function getItemProperty(item, propertyKeys) {
  for (const key of propertyKeys) {
    const value = await callFirst(item, ['GetProperty', 'GetItemProperty'], [key]);
    if (value !== undefined) return value;
  }
  return undefined;
}

async function getTrackIndexFromItem(item, fallback) {
  const value = await callFirst(item, ['GetTrackIndex', 'GetTrack'], []);
  if (value !== undefined) return Number(value) || fallback;

  const propertyValue = await getItemProperty(item, ['Track Index', 'TrackIndex', 'Track']);
  if (propertyValue !== undefined) return Number(propertyValue) || fallback;
  return fallback;
}

async function getTrackTypeFromItem(item, fallback) {
  const value = await callFirst(item, ['GetTrackType'], []);
  if (value !== undefined) return normalizeText(value) || fallback;

  const propertyValue = await getItemProperty(item, ['Track Type', 'TrackType']);
  if (propertyValue !== undefined) return normalizeText(propertyValue) || fallback;
  return fallback;
}

async function getTimelineItemsFromTracks(timeline) {
  const items = [];

  for (const trackType of TRACK_TYPES) {
    let trackCount = 0;
    try {
      trackCount = Number(await timeline.GetTrackCount(trackType)) || 0;
    } catch (_) {
      continue;
    }

    for (let trackIndex = 1; trackIndex <= trackCount; trackIndex += 1) {
      try {
        asArray(await timeline.GetItemListInTrack(trackType, trackIndex)).forEach((item, itemIndex) => {
          items.push({ item, trackType, trackIndex, itemIndex });
        });
      } catch (error) {
        logOnce(`GetItemListInTrack:${trackType}:${trackIndex}`, `GetItemListInTrack(${trackType}, ${trackIndex}) failed: ${error.message}`);
      }
    }
  }

  return items;
}

async function getTimelineItemsFromList(timeline) {
  try {
    const rawItems = asArray(await timeline.GetItemList());
    const items = [];
    for (let itemIndex = 0; itemIndex < rawItems.length; itemIndex += 1) {
      const item = rawItems[itemIndex];
      items.push({
        item,
        trackType: await getTrackTypeFromItem(item, 'timeline'),
        trackIndex: await getTrackIndexFromItem(item, 0),
        itemIndex
      });
    }
    return items;
  } catch (_) {
    return [];
  }
}

async function getTimelineItems(timeline) {
  const trackItems = await getTimelineItemsFromTracks(timeline);
  if (trackItems.length > 0) return trackItems;
  return getTimelineItemsFromList(timeline);
}

function countItemsByTrackType(items, trackType) {
  return items.filter((entry) => entry.trackType === trackType).length;
}

async function getTrackCountFallback(timeline, trackType) {
  let total = 0;
  let trackCount = 0;

  try {
    trackCount = Number(await timeline.GetTrackCount(trackType)) || 0;
  } catch (error) {
    logOnce(`GetTrackCount:${trackType}`, `GetTrackCount(${trackType}) failed: ${error.message}`);
    return 0;
  }

  for (let track = 1; track <= trackCount; track += 1) {
    try {
      total += asArray(await timeline.GetItemListInTrack(trackType, track)).length;
    } catch (error) {
      logOnce(`CountItems:${trackType}:${track}`, `GetItemListInTrack(${trackType}, ${track}) failed: ${error.message}`);
    }
  }

  return total;
}

async function getMarkerCount(timeline) {
  try {
    return countMapLike(await timeline.GetMarkers());
  } catch (error) {
    log(`GetMarkers failed: ${error.message}`);
    return 0;
  }
}

async function getMarkerSnapshot(timeline) {
  try {
    const markers = await timeline.GetMarkers();
    const entries = [];

    if (markers && typeof markers === 'object') {
      Object.keys(markers).forEach((frame) => {
        const marker = markers[frame] || {};
        entries.push([
          snapFrame(frame, 24),
          normalizeText(marker.color),
          normalizeText(marker.name),
          normalizeText(marker.note),
          normalizeText(marker.duration),
          normalizeText(marker.customData)
        ].join('\u001f'));
      });
    }

    entries.sort();
    return {
      markerCount: entries.length,
      markerHash: djb2Hash(entries.join('|'))
    };
  } catch (error) {
    log(`GetMarkers failed: ${error.message}`);
    return {
      markerCount: 0,
      markerHash: ''
    };
  }
}

async function getPlayhead(timeline, fps) {
  try {
    const timecode = normalizeText(await timeline.GetCurrentTimecode());
    return {
      timecode,
      seconds: parseTimecodeToSeconds(timecode, fps)
    };
  } catch (error) {
    log(`GetCurrentTimecode failed: ${error.message}`);
    return {
      timecode: '',
      seconds: null
    };
  }
}

async function getItemName(item) {
  const methodValue = await callFirst(item, ['GetName'], []);
  if (methodValue !== undefined) return normalizeText(methodValue);

  const propertyValue = await getItemProperty(item, ['Clip Name', 'Name']);
  return normalizeText(propertyValue);
}

async function getMediaPoolIdentity(item) {
  const mediaPoolItem = await callFirst(item, ['GetMediaPoolItem'], []);
  if (!mediaPoolItem) return '';

  const uniqueId = await callFirst(mediaPoolItem, ['GetUniqueId'], []);
  if (uniqueId !== undefined) return `media:${normalizeText(uniqueId)}`;

  const filePathValue = await callFirst(mediaPoolItem, ['GetClipProperty'], ['File Path']);
  if (filePathValue !== undefined) return `path:${normalizeText(filePathValue)}`;

  const clipNameValue = await callFirst(mediaPoolItem, ['GetClipProperty'], ['Clip Name']);
  if (clipNameValue !== undefined) return `clip:${normalizeText(clipNameValue)}`;

  const nameValue = await callFirst(mediaPoolItem, ['GetName'], []);
  if (nameValue !== undefined) return `name:${normalizeText(nameValue)}`;

  return '';
}

async function getFrameValue(item, methodNames, propertyKeys, fps) {
  for (const methodName of methodNames) {
    if (!item || typeof item[methodName] !== 'function') continue;

    for (const args of [[false], []]) {
      try {
        const methodValue = await item[methodName](...args);
        if (methodValue !== null && methodValue !== undefined && methodValue !== '') {
          return snapFrame(methodValue, fps);
        }
      } catch (_) {
        // Some TimelineItem APIs accept subframe_precision, some do not.
      }
    }
  }

  const propertyValue = await getItemProperty(item, propertyKeys);
  if (propertyValue !== undefined) return snapFrame(propertyValue, fps);

  return 0;
}

async function createClipFingerprint(entry, fps) {
  const { item, trackType, trackIndex, itemIndex } = entry;
  const name = await getItemName(item);
  const mediaIdentity = await getMediaPoolIdentity(item);
  const timelineItemIdentityValue = await callFirst(item, ['GetUniqueId'], []);
  const timelineItemIdentity = timelineItemIdentityValue !== undefined ? `item:${normalizeText(timelineItemIdentityValue)}` : '';
  const startFrame = await getFrameValue(item, ['GetStart'], ['Start', 'Timeline Start'], fps);
  const endFrame = await getFrameValue(item, ['GetEnd'], ['End', 'Timeline End'], fps);
  const sourceInFrame = await getFrameValue(item, ['GetSourceStartFrame', 'GetLeftOffset'], ['Source In', 'Source Start', 'Left Offset'], fps);
  const sourceOutFrame = await getFrameValue(item, ['GetSourceEndFrame', 'GetRightOffset'], ['Source Out', 'Source End', 'Right Offset'], fps);
  const durationFrame = await getFrameValue(item, ['GetDuration'], ['Duration'], fps);
  const clipIdentity = timelineItemIdentity || mediaIdentity || `fallback:${name}|${sourceInFrame}|${trackType}|${trackIndex}`;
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
  ].join('\u001f');

  return {
    id: djb2Hash(`${clipIdentity}|${trackType}|${trackIndex}|${itemIndex}`),
    sortKey: `${trackType}:${String(trackIndex).padStart(4, '0')}:${String(startFrame).padStart(12, '0')}:${String(endFrame).padStart(12, '0')}:${itemIndex}`,
    source,
    hash: djb2Hash(source)
  };
}

function hashFingerprintRange(sequence, start = 0, end = sequence.length) {
  return djb2Hash(sequence.slice(start, end).map((fingerprint) => fingerprint.hash).join('|'));
}

function hashFingerprintSequence(sequence) {
  return hashFingerprintRange(sequence, 0, sequence.length);
}

function locateChangedRanges(previousSequence, nextSequence, start = 0, end = Math.max(previousSequence.length, nextSequence.length)) {
  if (start >= end) return [];

  const previousHash = hashFingerprintRange(previousSequence, start, Math.min(end, previousSequence.length));
  const nextHash = hashFingerprintRange(nextSequence, start, Math.min(end, nextSequence.length));
  if (previousHash === nextHash && end <= previousSequence.length && end <= nextSequence.length) return [];

  if (end - start <= 2) {
    return [{ start, end }];
  }

  const middle = start + Math.floor((end - start) / 2);
  return [
    ...locateChangedRanges(previousSequence, nextSequence, start, middle),
    ...locateChangedRanges(previousSequence, nextSequence, middle, end)
  ];
}

async function buildFingerprintSequence(items, fps) {
  const fingerprints = [];
  for (const entry of items) {
    fingerprints.push(await createClipFingerprint(entry, fps));
  }
  return fingerprints.sort((left, right) => left.sortKey.localeCompare(right.sortKey));
}

function updateFingerprintCache(timelineKey, nextSequence) {
  const sameTimeline = fingerprintCache.timelineKey === timelineKey;
  const previousSequence = sameTimeline ? fingerprintCache.sequence : [];
  const nextHash = hashFingerprintSequence(nextSequence);
  const changed = sameTimeline && fingerprintCache.timelineHash !== nextHash;
  const changedRanges = changed ? locateChangedRanges(previousSequence, nextSequence) : [];
  const byId = {};

  nextSequence.forEach((fingerprint) => {
    byId[fingerprint.id] = fingerprint;
  });

  fingerprintCache = {
    timelineKey,
    sequence: nextSequence,
    timelineHash: nextHash,
    byId
  };

  return {
    timelineHash: nextHash,
    timelineHashChanged: changed,
    changedRanges
  };
}

async function getTimelineFingerprintSnapshot(timeline, timelineKey, fps) {
  const items = await getTimelineItems(timeline);
  const sequence = await buildFingerprintSequence(items, fps);
  const fingerprintState = updateFingerprintCache(timelineKey, sequence);

  return {
    ...fingerprintState,
    clipCount: items.length,
    videoClips: countItemsByTrackType(items, 'video'),
    audioClips: countItemsByTrackType(items, 'audio')
  };
}

async function getTimelineSnapshot() {
  try {
    const projectManager = await getProjectManager();
    const project = await projectManager.GetCurrentProject();
    if (!project) {
      return {
        hasTimeline: false,
        message: '请打开一个项目开始计时',
        timestamp: Date.now()
      };
    }

    const timeline = await project.GetCurrentTimeline();
    if (!timeline) {
      return {
        hasTimeline: false,
        message: '请打开一条时间线开始计时',
        timestamp: Date.now()
      };
    }

    const fps = await getFps(project, timeline);
    const playhead = await getPlayhead(timeline, fps);
    const markerSnapshot = await getMarkerSnapshot(timeline);
    const timelineKey = await getTimelineKey(timeline);
    const fingerprintSnapshot = await getTimelineFingerprintSnapshot(timeline, timelineKey, fps);
    const fallbackVideoClips = fingerprintSnapshot.videoClips || await getTrackCountFallback(timeline, 'video');
    const fallbackAudioClips = fingerprintSnapshot.audioClips || await getTrackCountFallback(timeline, 'audio');

    let projectName = '';
    let timelineName = '';
    try {
      projectName = normalizeText(await project.GetName());
    } catch (_) {
      projectName = '';
    }
    try {
      timelineName = normalizeText(await timeline.GetName());
    } catch (_) {
      timelineName = '';
    }

    return {
      hasTimeline: true,
      message: '正在记录今日剪辑里程',
      projectName,
      timelineName,
      timelineKey,
      clipCount: fingerprintSnapshot.clipCount || (fallbackVideoClips + fallbackAudioClips),
      videoClips: fallbackVideoClips,
      audioClips: fallbackAudioClips,
      markerCount: markerSnapshot.markerCount,
      markerHash: markerSnapshot.markerHash,
      playheadTimecode: playhead.timecode,
      playheadSeconds: playhead.seconds,
      timelineHash: fingerprintSnapshot.timelineHash,
      timelineHashChanged: fingerprintSnapshot.timelineHashChanged,
      changedRanges: fingerprintSnapshot.changedRanges,
      fps,
      timestamp: Date.now()
    };
  } catch (error) {
    log(`Snapshot failed: ${error.stack || error.message}`);
    return {
      hasTimeline: false,
      message: publicError(error, '暂时无法连接 DaVinci Resolve'),
      timestamp: Date.now()
    };
  }
}

async function cleanupResolveInterface() {
  try {
    WorkflowIntegration.CleanUp();
  } catch (error) {
    log(`CleanUp failed: ${error.message}`);
  }
  resolveObj = null;
  projectManagerObj = null;
  fingerprintCache = createEmptyFingerprintCache();
  return true;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 820,
    height: 760,
    minWidth: 560,
    minHeight: 700,
    maxWidth: 980,
    maxHeight: 1100,
    title: '剪辑里程表',
    opacity: DEFAULT_OPACITY,
    backgroundColor: '#101113',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.setOpacity(DEFAULT_OPACITY);
  mainWindow.webContents.session.clearCache().catch((error) => {
    log(`Clear cache failed: ${error.message}`);
  });
  mainWindow.loadFile(path.join(__dirname, 'index.html'), {
    query: { v: '20260517-wide-scale' }
  });
}

ipcMain.handle('odometer:getSnapshot', async () => getTimelineSnapshot());
ipcMain.handle('odometer:cleanup', async () => cleanupResolveInterface());
ipcMain.handle('window:setPinned', async (_event, pinned) => {
  if (!mainWindow) return false;
  mainWindow.setAlwaysOnTop(Boolean(pinned), 'floating');
  return mainWindow.isAlwaysOnTop();
});
ipcMain.handle('window:setOpacity', async (_event, opacity) => {
  if (!mainWindow) return false;
  const numericOpacity = Math.min(1, Math.max(0.35, Number(opacity) || DEFAULT_OPACITY));
  mainWindow.setOpacity(numericOpacity);
  return numericOpacity;
});

process.on('uncaughtException', (error) => {
  log(`Uncaught exception: ${error.stack || error.message}`);
});

app.whenReady().then(() => {
  log('Electron app ready.');
  createWindow();
});

app.on('before-quit', () => {
  cleanupResolveInterface();
});
