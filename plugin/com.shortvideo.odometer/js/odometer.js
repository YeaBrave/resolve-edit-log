(function bootOdometer() {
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
  const MOUSE_METER_PER_PIXEL = 0.01;
  const PLAYHEAD_TRAVEL_MS = 23800;
  const PLAYHEAD_FADE_MS = 3000;
  const PLAYHEAD_LOOP_HOLD_MS = 500;
  const PLAYHEAD_CYCLE_MS = PLAYHEAD_TRAVEL_MS + PLAYHEAD_LOOP_HOLD_MS;
  const UI_DESIGN_WIDTH = 640;
  const UI_DESIGN_HEIGHT = 772;
  const UI_MIN_SCALE = 0.865;
  const UI_MAX_SCALE = 1.08;

  const FLOW_ENTER_TEXT = '外面的一切都停了，只剩你和播放头。这就是心流。';
  const FLOW_EXIT_TEXT = '从高速上下来了。喝口水，刚才那段值得回看。';
  const DECIMAL_POINT_TOKEN = '__ODOMETER_DECIMAL_POINT__';

  const MILESTONES = [
    [100, 'm100', '不炸工程不闪退，今天一路丝滑。短片靠灵气，长片靠功底。'],
    [200, 'm200', '眼睛和腰背都在默默扛着。停几秒，转转脖子。'],
    [300, 'm300', '思路打开了，手感越来越顺。稳住，后面更省心。'],
    [400, 'm400', '别拿外行的时间标准，卡你后期的专业流程。'],
    [500, 'm500', '耐心从来不会白费，这段铺得扎实。'],
    [700, 'm700', '门槛越低的软件越挤满剪辑大神，而你在逐帧精修。'],
    [1000, 'm1000', '时间线越拉越长，心态依旧不慌。这段掐得干净利落。'],
    [1200, 'm1200', '不用焦虑进度。安心打磨每一段画面，成品对得起你。'],
    [1500, 'm1500', '甲方模糊的需求别往心里去。坚持自己的节奏。'],
    [1800, 'm1800', '理顺镜头、捋好节奏，后面事半功倍。'],
    [2000, 'm2000', '评价靠情绪，需求靠留白。你用专业帮它填满了。'],
    [2500, 'm2500', '你在逐帧精修，别人在模板里拖两下交片。'],
    [3000, 'm3000', '坚持自己的标准。修好这条路，它会通向你想要的作品。'],
    [3500, 'm3500', '肩膀酸了，手腕也僵了。歇几分钟，时间线不会跑。'],
    [4000, 'm4000', '相当于在时间线上修了一条双向四车道。今天的手艺，对得起每一帧画面。'],
    [4500, 'm4500', '给自己一个交代，比给甲方一个交代更重要。'],
    [5000, 'm5000', '相当于在时间线上铺完了一整条长安街。站起来走走，让眼睛和腰歇一歇。你今天太拼了。'],
    [8000, 'm8000', '手比脑快，刀比眼准。但该喝水了，真的。'],
    [10000, 'm10000', '今天的手艺和耐心，够横跨一座桥。够了，歇吧。'],
    [15000, 'm15000', '身体要紧，别硬扛。明天的时间线还需要你。'],
    [20000, 'm20000', '去考建造师证吧。今天到此为止，明天再战。']
  ].map(([meters, id, text]) => ({ meters, id, text }));

  const EASTER_EGGS = {
    night: '凌晨的时间线特别顺。渲染队列排满，世界只剩你和播放头。',
    weekend: '休息日还在铺路。素材没出错的话，今天不该是你值班。',
    finalName: '最终版v17真不改了。懂的都懂。',
    crashReopen: '自动保存还在吧？不崩一次的项目是不完整的。',
    longNoSave: '三小时没保存了。达芬奇不会每次都原谅你。Ctrl+S，就现在。'
  };

  const state = {
    data: window.odometerStorage.loadState(),
    active: false,
    silent: false,
    flow: false,
    currentTimelineKey: '',
    lastSnapshot: null,
    lastTickAt: Date.now(),
    lastActivityAt: Date.now(),
    lastEventAt: 0,
    pendingStructureEdit: null,
    pendingPlayheadEdit: null,
    eventHistory: [],
    saveTimer: null,
    pollBusy: false,
    pinned: false,
    latestMousePoint: null,
    sampledMousePoint: null,
    lastRenderedDistance: '',
    timelineProgress: 0,
    timelinePhaseMs: 0,
    timelineFrameAt: 0,
    timelineRafId: 0,
    timelineDragging: false,
    timelineToastTimer: 0,
    timelineToastQueue: [],
    lastTimelineToast: '',
    crashReopen: false,
    silentDismissedByMouse: false,
    narrative: {
      tempMessage: '',
      tempType: '',
      tempTriggerAt: 0,
      pendingEggs: []
    }
  };

  const elements = {
    appShell: document.querySelector('.app-shell'),
    connectionLabel: document.getElementById('connectionLabel'),
    progressRing: document.getElementById('progressRing'),
    distanceValue: document.getElementById('distanceValue'),
    narrativeText: document.getElementById('narrativeText'),
    timelineScrubber: document.getElementById('timelineScrubber'),
    timelineToast: document.getElementById('timelineToast'),
    silentPauseNotice: document.getElementById('silentPauseNotice'),
    operationsValue: document.getElementById('operationsValue'),
    workTimeValue: document.getElementById('workTimeValue'),
    weekDistanceValue: document.getElementById('weekDistanceValue'),
    streakValue: document.getElementById('streakValue'),
    mouseMetersValue: document.getElementById('mouseMetersValue'),
    currentTimeValue: document.getElementById('currentTimeValue'),
    resetButton: document.getElementById('resetButton'),
    historyButton: document.getElementById('historyButton'),
    infoButton: document.getElementById('infoButton'),
    pinButton: document.getElementById('pinButton'),
    opacitySlider: document.getElementById('opacitySlider'),
    opacityValue: document.getElementById('opacityValue'),
    overlay: document.getElementById('overlay'),
    historyPanel: document.getElementById('historyPanel'),
    historyList: document.getElementById('historyList'),
    historyCloseButton: document.getElementById('historyCloseButton'),
    infoPanel: document.getElementById('infoPanel'),
    infoCloseButton: document.getElementById('infoCloseButton')
  };

  function friendlyErrorMessage(error) {
    const rawMessage = error && error.message ? error.message : String(error);
    return rawMessage.replace(/^Error invoking remote method '[^']+': Error: /, '');
  }

  function updateUiScale() {
    const viewport = window.visualViewport || window;
    const width = viewport.width || window.innerWidth || UI_DESIGN_WIDTH;
    const height = viewport.height || window.innerHeight || UI_DESIGN_HEIGHT;
    const fitScale = Math.min(width / UI_DESIGN_WIDTH, height / UI_DESIGN_HEIGHT);
    const scale = Math.min(UI_MAX_SCALE, Math.max(UI_MIN_SCALE, fitScale));
    document.documentElement.style.setProperty('--odometer-ui-scale', scale.toFixed(4));
  }

  function toNumber(value, fallback = 0) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
  }

  function parseDateKey(key) {
    const parts = String(key || '').split('.').map((part) => Number(part));
    if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function scheduleSave() {
    if (state.saveTimer) return;
    state.saveTimer = window.setTimeout(() => {
      state.saveTimer = null;
      state.data = window.odometerStorage.saveState(state.data);
    }, 350);
  }

  function saveNow() {
    if (state.saveTimer) {
      window.clearTimeout(state.saveTimer);
      state.saveTimer = null;
    }
    state.data = window.odometerStorage.saveState(state.data);
  }

  function formatDistance(meters) {
    if (meters >= 1000) {
      const value = (meters / 1000).toFixed(1);
      return {
        text: `${value}公里`,
        roadText: `${value}公里`,
        valueText: value,
        unitText: '公里'
      };
    }
    const value = String(Math.round(meters));
    return {
      text: `${value}米`,
      roadText: `${value}米`,
      valueText: value,
      unitText: '米'
    };
  }

  function formatWorkTime(seconds) {
    const totalMinutes = Math.floor(Math.max(0, seconds) / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours > 0) return `${hours}小时${minutes}分`;
    return `${totalMinutes}分钟`;
  }

  function formatMouseMeters(meters) {
    if (meters >= 10) return `${Math.round(meters)}米`;
    return `${meters.toFixed(1)}米`;
  }

  function formatClock(date = new Date()) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }

  function defaultRoadText() {
    const meters = window.odometerStorage.calculateMeters(state.data.today);
    const formatted = formatDistance(meters);
    return `相当于在时间线上修了${formatted.roadText}的路`;
  }

  function currentMilestoneText() {
    return defaultRoadText();
  }

  function displayLength(text) {
    return Array.from(String(text || '').replace(/\s+/g, '')).reduce((total, char) => {
      return total + (/[\x00-\x7F]/.test(char) ? 0.55 : 1);
    }, 0);
  }

  function splitLongToken(token, targetLength) {
    const chars = Array.from(token);
    const lines = [];
    let current = '';
    chars.forEach((char) => {
      if (current && displayLength(`${current}${char}`) > targetLength) {
        lines.push(current);
        current = char;
        return;
      }
      current += char;
    });
    if (current) lines.push(current);
    return lines;
  }

  function pushCaptionLine(lines, line, targetLength) {
    const text = String(line || '').trim();
    if (!text) return;
    if (displayLength(text) <= targetLength) {
      lines.push(text);
      return;
    }
    splitLongToken(text, targetLength).forEach((part) => lines.push(part));
  }

  function buildCaptionLines(message, options = {}) {
    const targetLength = options.targetLength || 18;
    const maxLines = options.maxLines || 3;
    const normalized = String(message || '')
      .replace(/(\d)\.(\d)/g, `$1${DECIMAL_POINT_TOKEN}$2`)
      .replace(/[。.!！?？；;：:]+/g, '\n')
      .replace(/[，,、]+/g, ' ')
      .replace(/[ \t\r\f\v]+/g, ' ')
      .replace(/\n[ \t\r\f\v]*/g, '\n')
      .replace(new RegExp(DECIMAL_POINT_TOKEN, 'g'), '.')
      .trim();

    const lines = [];
    normalized.split(/\n+/).forEach((sentence) => {
      let current = '';
      sentence.split(/\s+/).filter(Boolean).forEach((word) => {
        if (!current) {
          current = word;
          return;
        }
        const candidate = `${current} ${word}`;
        if (displayLength(candidate) <= targetLength) {
          current = candidate;
          return;
        }
        pushCaptionLine(lines, current, targetLength);
        current = word;
      });
      pushCaptionLine(lines, current, targetLength);
    });

    if (!maxLines || lines.length <= maxLines) return lines.length ? lines : [''];
    const visible = lines.slice(0, maxLines - 1);
    visible.push(lines.slice(maxLines - 1).join(' '));
    return visible;
  }

  function renderCaptionText(element, message, options = {}) {
    if (!element) return;
    const lines = buildCaptionLines(message, options);
    const lineCount = Math.max(1, lines.length);
    const longestLine = lines.reduce((longest, line) => Math.max(longest, displayLength(line)), 0);
    const boundedLineCount = Math.min(3, lineCount);
    const density = longestLine >= 20 ? 'compact' : (longestLine >= 16 || lineCount >= 3 ? 'dense' : 'normal');
    const fragment = document.createDocumentFragment();
    lines.forEach((line) => {
      const span = document.createElement('span');
      span.className = options.lineClassName || 'caption-line';
      span.textContent = line;
      fragment.appendChild(span);
    });
    element.replaceChildren(fragment);
    element.setAttribute('aria-label', lines.join(' '));
    element.classList.remove(
      'caption-lines-1',
      'caption-lines-2',
      'caption-lines-3',
      'caption-density-normal',
      'caption-density-dense',
      'caption-density-compact'
    );
    element.classList.add(`caption-lines-${boundedLineCount}`, `caption-density-${density}`);
    element.dataset.captionLines = String(lineCount);
    element.dataset.captionDensity = density;

    if (element === elements.narrativeText && elements.progressRing) {
      elements.progressRing.dataset.captionLines = String(boundedLineCount);
      elements.progressRing.dataset.captionDensity = density;
    }
  }

  function narrativePriority(type) {
    if (type === 'flow-exit') return 30;
    if (type === 'milestone') return 20;
    if (type === 'egg') return 10;
    return 0;
  }

  function clearNarrative() {
    state.narrative.tempMessage = '';
    state.narrative.tempType = '';
    state.narrative.tempTriggerAt = 0;
    state.narrative.pendingEggs = [];
  }

  function takePendingNarrative() {
    if (!state.narrative.pendingEggs.length) return null;

    let bestIndex = 0;
    let bestPriority = narrativePriority(state.narrative.pendingEggs[0].type);
    state.narrative.pendingEggs.forEach((item, index) => {
      const priority = narrativePriority(item.type);
      if (priority >= bestPriority) {
        bestIndex = index;
        bestPriority = priority;
      }
    });

    const [best] = state.narrative.pendingEggs.splice(bestIndex, 1);
    state.narrative.pendingEggs = [];
    return best;
  }

  function updateNarrative(now = Date.now()) {
    if (state.flow) {
      renderCaptionText(elements.narrativeText, FLOW_ENTER_TEXT, {
        lineClassName: 'caption-line',
        targetLength: 18,
        maxLines: 3
      });
      return;
    }

    if (state.narrative.tempMessage) {
      renderCaptionText(elements.narrativeText, state.narrative.tempMessage, {
        lineClassName: 'caption-line',
        targetLength: 18,
        maxLines: 3
      });
      return;
    }

    if (state.narrative.pendingEggs.length > 0) {
      const nextEgg = state.narrative.pendingEggs.shift();
      showTemporary(nextEgg.message, nextEgg.type, now);
      renderCaptionText(elements.narrativeText, state.narrative.tempMessage, {
        lineClassName: 'caption-line',
        targetLength: 18,
        maxLines: 3
      });
      return;
    }

    renderCaptionText(elements.narrativeText, currentMilestoneText(), {
      lineClassName: 'caption-line',
      targetLength: 18,
      maxLines: 3
    });
  }

  function showTemporary(message, type, now = Date.now()) {
    if (!message) return;

    if (state.flow && (type === 'egg' || type === 'milestone')) {
      state.narrative.pendingEggs.push({ message, type });
      return;
    }

    const nextPriority = narrativePriority(type);
    const currentPriority = narrativePriority(state.narrative.tempType);
    if (state.narrative.tempMessage && state.narrative.tempTriggerAt === now && currentPriority > nextPriority) {
      return;
    }

    state.narrative.tempMessage = message;
    state.narrative.tempType = type;
    state.narrative.tempTriggerAt = now;
  }

  function renderClock() {
    elements.currentTimeValue.textContent = formatClock(new Date());
  }

  function clampTimelineProgress(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return 0;
    return Math.max(0, Math.min(1, numeric));
  }

  function timelineOpacityForPhase(phaseMs) {
    const phase = Math.max(0, Math.min(PLAYHEAD_CYCLE_MS, Number(phaseMs) || 0));
    if (phase >= PLAYHEAD_TRAVEL_MS) return 0;
    if (phase <= PLAYHEAD_FADE_MS) return phase / PLAYHEAD_FADE_MS;
    if (phase >= PLAYHEAD_TRAVEL_MS - PLAYHEAD_FADE_MS) {
      return (PLAYHEAD_TRAVEL_MS - phase) / PLAYHEAD_FADE_MS;
    }
    return 1;
  }

  function setTimelineProgress(progress, phaseMs) {
    state.timelineProgress = clampTimelineProgress(progress);
    if (Number.isFinite(phaseMs)) {
      state.timelinePhaseMs = Math.max(0, Math.min(PLAYHEAD_CYCLE_MS, phaseMs));
    } else {
      state.timelinePhaseMs = state.timelineProgress * PLAYHEAD_TRAVEL_MS;
    }

    const percent = (state.timelineProgress * 100).toFixed(3);
    const playheadOpacity = timelineOpacityForPhase(state.timelinePhaseMs);
    elements.progressRing.style.setProperty('--playback-progress', `${percent}%`);
    elements.progressRing.style.setProperty('--playback-scale', state.timelineProgress.toFixed(4));
    elements.progressRing.style.setProperty('--playhead-opacity', playheadOpacity.toFixed(2));
    elements.timelineScrubber.setAttribute('aria-valuenow', String(Math.round(state.timelineProgress * 100)));
  }

  function timelineProgressFromPointer(event) {
    const rect = elements.timelineScrubber.getBoundingClientRect();
    if (!rect.width) return state.timelineProgress;
    return clampTimelineProgress((event.clientX - rect.left) / rect.width);
  }

  function tickTimelinePlayback(timestamp) {
    if (!state.timelineFrameAt) {
      state.timelineFrameAt = timestamp;
    }

    const elapsed = Math.max(0, timestamp - state.timelineFrameAt);
    state.timelineFrameAt = timestamp;

    if (!state.timelineDragging) {
      state.timelinePhaseMs = (state.timelinePhaseMs + elapsed) % PLAYHEAD_CYCLE_MS;
      const progress = state.timelinePhaseMs >= PLAYHEAD_TRAVEL_MS ? 1 : state.timelinePhaseMs / PLAYHEAD_TRAVEL_MS;
      setTimelineProgress(progress, state.timelinePhaseMs);
    }

    state.timelineRafId = window.requestAnimationFrame(tickTimelinePlayback);
  }

  function startTimelinePlayback() {
    if (state.timelineRafId) return;
    state.timelineFrameAt = 0;
    state.timelineRafId = window.requestAnimationFrame(tickTimelinePlayback);
  }

  function stopTimelinePlayback() {
    if (!state.timelineRafId) return;
    window.cancelAnimationFrame(state.timelineRafId);
    state.timelineRafId = 0;
    state.timelineFrameAt = 0;
  }

  function shuffleCopy(lines) {
    const next = lines.slice();
    for (let index = next.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
    }
    return next;
  }

  function nextTimelineToastText() {
    const source = Array.isArray(window.ODOMETER_PLAYHEAD_COPY) ? window.ODOMETER_PLAYHEAD_COPY : [];
    const lines = source.map((line) => String(line || '').trim()).filter(Boolean);
    if (!lines.length) return '继续剪，路还在往前走';

    if (!state.timelineToastQueue.length) {
      state.timelineToastQueue = shuffleCopy(lines);
      if (state.timelineToastQueue.length > 1 && state.timelineToastQueue[0] === state.lastTimelineToast) {
        state.timelineToastQueue.push(state.timelineToastQueue.shift());
      }
    }

    const nextText = state.timelineToastQueue.shift();
    state.lastTimelineToast = nextText;
    return nextText;
  }

  function showTimelineToast() {
    if (!elements.timelineToast) return;
    if (state.timelineToastTimer) {
      window.clearTimeout(state.timelineToastTimer);
      state.timelineToastTimer = 0;
    }

    renderCaptionText(elements.timelineToast, nextTimelineToastText(), {
      lineClassName: 'timeline-toast-line',
      targetLength: 16,
      maxLines: 2
    });
    elements.progressRing.classList.add('has-timeline-toast');
    elements.timelineToast.classList.remove('is-visible');
    void elements.timelineToast.offsetWidth;
    elements.timelineToast.classList.add('is-visible');

    state.timelineToastTimer = window.setTimeout(() => {
      elements.timelineToast.classList.remove('is-visible');
      elements.progressRing.classList.remove('has-timeline-toast');
      state.timelineToastTimer = 0;
    }, 3200);
  }

  function beginTimelineDrag(event) {
    if (event.button !== undefined && event.button !== 0) return;
    showTimelineToast();
    state.timelineDragging = true;
    elements.timelineScrubber.classList.add('is-dragging');
    if (elements.timelineScrubber.setPointerCapture) {
      elements.timelineScrubber.setPointerCapture(event.pointerId);
    }
    setTimelineProgress(timelineProgressFromPointer(event));
    event.preventDefault();
  }

  function updateTimelineDrag(event) {
    if (!state.timelineDragging) return;
    setTimelineProgress(timelineProgressFromPointer(event));
    event.preventDefault();
  }

  function endTimelineDrag(event) {
    if (!state.timelineDragging) return;
    if (event && Number.isFinite(event.clientX)) {
      setTimelineProgress(timelineProgressFromPointer(event));
    }
    state.timelineDragging = false;
    state.timelineFrameAt = 0;
    elements.timelineScrubber.classList.remove('is-dragging');
    if (event && elements.timelineScrubber.releasePointerCapture) {
      try {
        elements.timelineScrubber.releasePointerCapture(event.pointerId);
      } catch (_) {
        // Pointer capture can already be released by the browser.
      }
    }
    if (event && event.preventDefault) {
      event.preventDefault();
    }
  }

  function handleTimelineKeydown(event) {
    let next = state.timelineProgress;
    if (event.key === 'ArrowLeft') next -= 0.03;
    else if (event.key === 'ArrowRight') next += 0.03;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = 1;
    else return;

    showTimelineToast();
    setTimelineProgress(next);
    state.timelineFrameAt = 0;
    event.preventDefault();
  }

  function updateSilentDisplay() {
    if (!state.silent) {
      state.silentDismissedByMouse = false;
    }

    const show = Boolean(state.active && state.silent && !state.silentDismissedByMouse);
    elements.appShell.classList.toggle('is-silent', show);
    elements.progressRing.classList.toggle('is-silent', show);
    elements.silentPauseNotice.classList.toggle('is-visible', show);
    elements.silentPauseNotice.setAttribute('aria-hidden', show ? 'false' : 'true');
  }

  function renderDistance(animate = false) {
    const meters = window.odometerStorage.calculateMeters(state.data.today);
    const formatted = formatDistance(meters);
    const distanceText = `${state.flow ? '🔥 ' : ''}${formatted.text}`;

    const fragment = document.createDocumentFragment();
    if (state.flow) {
      const prefix = document.createElement('span');
      prefix.className = 'distance-prefix';
      prefix.textContent = '🔥';
      fragment.appendChild(prefix);
    }

    const number = document.createElement('span');
    number.className = 'distance-number';
    number.textContent = formatted.valueText;
    fragment.appendChild(number);

    const unit = document.createElement('span');
    unit.className = 'distance-unit';
    unit.textContent = formatted.unitText;
    fragment.appendChild(unit);

    elements.distanceValue.replaceChildren(fragment);
    elements.distanceValue.setAttribute('aria-label', distanceText);

    if (animate && distanceText !== state.lastRenderedDistance) {
      elements.distanceValue.classList.remove('bump');
      void elements.distanceValue.offsetWidth;
      elements.distanceValue.classList.add('bump');
    }
    state.lastRenderedDistance = distanceText;
  }

  function renderStats(animateDistance = false) {
    const previousDate = state.data.today.date;
    state.data = window.odometerStorage.rolloverIfNeeded(state.data);
    if (state.data.today.date !== previousDate) {
      state.eventHistory = [];
      state.lastEventAt = 0;
      state.lastActivityAt = Date.now();
      clearNarrative();
      scheduleSave();
    }

    renderClock();
    renderDistance(animateDistance);
    updateSilentDisplay();
    updateNarrative();

    elements.operationsValue.textContent = `${Math.round(state.data.today.operationCount)} 次`;
    elements.workTimeValue.textContent = formatWorkTime(state.data.today.workSeconds);
    elements.weekDistanceValue.textContent = formatDistance(window.odometerStorage.getWeekMeters(state.data)).text;
    elements.streakValue.textContent = `${window.odometerStorage.getAttendanceStreak(state.data)} 天`;
    elements.mouseMetersValue.textContent = formatMouseMeters(state.data.today.mouseMeters);
  }

  function setConnection(message, mode = 'idle') {
    elements.connectionLabel.textContent = message;
    elements.connectionLabel.dataset.mode = mode;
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
    const markerHashChanged = previous.markerHash !== undefined &&
      next.markerHash !== undefined &&
      previous.markerHash !== next.markerHash;
    const markerChanged = markerCountChanged || markerHashChanged;
    const hashChanged = Boolean(next.timelineHashChanged) ||
      (previous.timelineHash !== undefined && next.timelineHash !== undefined && previous.timelineHash !== next.timelineHash);
    const structureChanged = hashChanged || clipChanged || markerChanged;
    const playheadEditJump = isPlayheadJump(previous, next, EDIT_PLAYHEAD_JUMP_SECONDS);
    const playheadMoved = isPlayheadJump(previous, next, ACTIVITY_PLAYHEAD_SECONDS);

    return {
      clipChanged,
      markerChanged,
      markerCountChanged,
      markerHashChanged,
      hashChanged,
      structureChanged,
      playheadEditJump,
      playheadMoved,
      anyActivity: structureChanged || playheadMoved,
      rawEdit: playheadEditJump
    };
  }

  function snapshotEditSignature(snapshot) {
    if (!snapshot) return '';
    return [
      snapshot.timelineHash || '',
      snapshot.clipCount || 0,
      snapshot.markerCount || 0,
      snapshot.markerHash || ''
    ].join('|');
  }

  function clearPendingStructureEdit() {
    state.pendingStructureEdit = null;
  }

  function clearPendingPlayheadEdit() {
    state.pendingPlayheadEdit = null;
  }

  function clearPendingEdits() {
    clearPendingStructureEdit();
    clearPendingPlayheadEdit();
  }

  function queueStructureEdit(snapshot, now) {
    const signature = snapshotEditSignature(snapshot);
    if (!state.pendingStructureEdit) {
      state.pendingStructureEdit = {
        firstSeenAt: now,
        lastChangedAt: now,
        lastSignature: signature
      };
      return;
    }

    if (state.pendingStructureEdit.lastSignature !== signature) {
      state.pendingStructureEdit.lastChangedAt = now;
      state.pendingStructureEdit.lastSignature = signature;
    }
  }

  function flushSettledStructureEdit(now) {
    if (!state.pendingStructureEdit) return false;
    if (now - state.pendingStructureEdit.lastChangedAt < STRUCTURE_SETTLE_MS) return false;

    clearPendingStructureEdit();
    if (now - state.lastEventAt < DEDUP_MS) return false;
    return recordOperation(now);
  }

  function playheadEditSignature(snapshot) {
    if (!snapshot) return '';
    if (Number.isFinite(snapshot.playheadSeconds)) {
      return String(Math.round(snapshot.playheadSeconds * 10) / 10);
    }
    return String(snapshot.playheadTimecode || '');
  }

  function queuePlayheadEdit(snapshot, now) {
    const signature = playheadEditSignature(snapshot);
    if (!state.pendingPlayheadEdit) {
      state.pendingPlayheadEdit = {
        firstSeenAt: now,
        lastChangedAt: now,
        lastSignature: signature
      };
      return;
    }

    if (state.pendingPlayheadEdit.lastSignature !== signature) {
      state.pendingPlayheadEdit.lastChangedAt = now;
      state.pendingPlayheadEdit.lastSignature = signature;
    }
  }

  function flushSettledPlayheadEdit(now) {
    if (!state.pendingPlayheadEdit) return false;
    if (now - state.pendingPlayheadEdit.lastChangedAt < PLAYHEAD_SETTLE_MS) return false;

    clearPendingPlayheadEdit();
    if (now - state.lastEventAt < DEDUP_MS) return false;
    return recordOperation(now);
  }

  function pruneEventHistory(now) {
    state.eventHistory = state.eventHistory.filter((timestamp) => now - timestamp <= FLOW_WINDOW_MS);
  }

  function updateFlowState(shouldFlow, now) {
    if (shouldFlow && !state.flow) {
      state.flow = true;
      clearNarrative();
      return;
    }

    if (!shouldFlow && state.flow) {
      state.flow = false;
      const pendingNarrative = takePendingNarrative();
      if (pendingNarrative) {
        showTemporary(pendingNarrative.message, pendingNarrative.type, now);
      } else {
        showTemporary(FLOW_EXIT_TEXT, 'flow-exit', now);
      }
    }
  }

  function recordOperation(now) {
    pruneEventHistory(now);
    const nextHistory = [...state.eventHistory, now];
    const flowAfterEvent = nextHistory.length >= FLOW_EVENT_THRESHOLD;
    const contribution = OPERATION_METERS * (flowAfterEvent ? FLOW_MULTIPLIER : 1);

    state.eventHistory = nextHistory;
    state.lastEventAt = now;
    state.data.today.operationCount += 1;
    state.data.today.operationMeters += contribution;

    updateFlowState(flowAfterEvent, now);
    scheduleSave();
    return true;
  }

  function checkMilestones(now = Date.now()) {
    const meters = window.odometerStorage.calculateMeters(state.data.today);
    const displayed = new Set(state.data.today.displayedMilestones || []);
    let latestReached = null;
    let latestNew = null;
    let changed = false;

    MILESTONES.forEach((milestone) => {
      if (meters >= milestone.meters) {
        latestReached = milestone;
        if (!displayed.has(milestone.id)) {
          displayed.add(milestone.id);
          latestNew = milestone;
          changed = true;
        }
      }
    });

    if (latestReached && state.data.today.currentMilestoneId !== latestReached.id) {
      state.data.today.currentMilestoneId = latestReached.id;
      changed = true;
    }

    if (changed) {
      state.data.today.displayedMilestones = Array.from(displayed);
      if (latestNew) {
        showTemporary(latestNew.text, 'milestone', now);
      }
      scheduleSave();
    }
  }

  function isNight(date) {
    const hour = date.getHours();
    return hour >= 22 || hour < 5;
  }

  function isWeekend(dateKey) {
    const date = parseDateKey(dateKey);
    if (!date) return false;
    const day = date.getDay();
    return day === 0 || day === 6;
  }

  function triggerEasterEgg(id, message, now = Date.now()) {
    const triggered = new Set(state.data.today.easterEggs || []);
    if (triggered.has(id)) return false;

    triggered.add(id);
    state.data.today.easterEggs = Array.from(triggered);
    showTemporary(message, 'egg', now);
    scheduleSave();
    return true;
  }

  function checkEasterEggs(snapshot, now) {
    const meters = window.odometerStorage.calculateMeters(state.data.today);
    const currentDate = new Date(now);
    const projectName = String(snapshot && snapshot.projectName ? snapshot.projectName : '');
    const timelineName = String(snapshot && snapshot.timelineName ? snapshot.timelineName : '');

    if (state.crashReopen) {
      triggerEasterEgg('crashReopen', EASTER_EGGS.crashReopen, now);
      state.crashReopen = false;
    }

    if (meters >= 1000 && isNight(currentDate)) {
      triggerEasterEgg('night', EASTER_EGGS.night, now);
    }

    if (meters > 0 && isWeekend(state.data.today.date)) {
      triggerEasterEgg('weekend', EASTER_EGGS.weekend, now);
    }

    if (/最终版|定稿|打死不改/.test(`${projectName} ${timelineName}`)) {
      triggerEasterEgg('finalName', EASTER_EGGS.finalName, now);
    }

    if (state.data.today.workSeconds >= 3 * 60 * 60) {
      triggerEasterEgg('longNoSave', EASTER_EGGS.longNoSave, now);
    }
  }

  function sampleMouseDistance() {
    if (!state.latestMousePoint) return false;
    if (!state.sampledMousePoint) {
      state.sampledMousePoint = { ...state.latestMousePoint };
      return false;
    }

    const dx = state.latestMousePoint.x - state.sampledMousePoint.x;
    const dy = state.latestMousePoint.y - state.sampledMousePoint.y;
    const pixels = Math.sqrt((dx * dx) + (dy * dy));
    state.sampledMousePoint = { ...state.latestMousePoint };

    if (!Number.isFinite(pixels) || pixels <= 0 || pixels >= 900) return false;
    state.data.today.mouseMeters += pixels * MOUSE_METER_PER_PIXEL;
    scheduleSave();
    return true;
  }

  function updateConnectionForTimeline(snapshot) {
    const timelineName = snapshot.timelineName || '当前时间线';
    const mode = state.flow ? 'flow' : (state.silent ? 'paused' : 'active');
    setConnection(`当前时间线：${timelineName}`, mode);
  }

  async function pollTimeline() {
    if (state.pollBusy) return;
    state.pollBusy = true;

    const now = Date.now();
    let animateDistance = false;

    try {
      const snapshot = await window.odometerAPI.getSnapshot();
      state.data = window.odometerStorage.rolloverIfNeeded(state.data);

      if (!snapshot.hasTimeline) {
        state.active = false;
        state.silent = false;
        state.flow = false;
        state.lastSnapshot = null;
        state.currentTimelineKey = '';
        clearPendingEdits();
        clearNarrative();
        state.lastTickAt = now;
        state.lastActivityAt = now;
        setConnection(snapshot.message || '请打开一个项目开始计时', 'paused');
        sampleMouseDistance();
        renderStats();
        return;
      }

      if (state.currentTimelineKey !== snapshot.timelineKey) {
        state.active = true;
        state.silent = false;
        state.flow = false;
        state.currentTimelineKey = snapshot.timelineKey;
        state.lastSnapshot = snapshot;
        clearPendingEdits();
        state.lastTickAt = now;
        state.lastActivityAt = now;
        state.eventHistory = [];
        updateConnectionForTimeline(snapshot);
        sampleMouseDistance();
        checkMilestones(now);
        checkEasterEggs(snapshot, now);
        renderStats();
        return;
      }

      const elapsedSeconds = Math.max(0, Math.min(5, Math.round((now - state.lastTickAt) / 1000)));
      const changes = getSnapshotChanges(state.lastSnapshot, snapshot);

      state.active = true;
      if (changes.anyActivity) {
        state.lastActivityAt = now;
      }

      pruneEventHistory(now);
      if (changes.structureChanged) {
        clearPendingPlayheadEdit();
        queueStructureEdit(snapshot, now);
      } else if (flushSettledStructureEdit(now)) {
        animateDistance = true;
      }

      if (!changes.structureChanged) {
        if (changes.rawEdit) {
          queuePlayheadEdit(snapshot, now);
        } else if (flushSettledPlayheadEdit(now)) {
          animateDistance = true;
        }
      }

      pruneEventHistory(now);
      updateFlowState(state.eventHistory.length >= FLOW_EVENT_THRESHOLD, now);
      state.silent = now - state.lastActivityAt >= SILENCE_TIMEOUT_MS;

      if (!state.silent && elapsedSeconds > 0) {
        state.data.today.workSeconds += elapsedSeconds;
        if (state.flow) {
          state.data.today.flowSeconds += elapsedSeconds;
        }
        animateDistance = true;
        scheduleSave();
      }

      state.lastTickAt = now;
      state.lastSnapshot = snapshot;

      if (sampleMouseDistance()) {
        animateDistance = true;
      }

      checkMilestones(now);
      checkEasterEggs(snapshot, now);
      updateConnectionForTimeline(snapshot);
      renderStats(animateDistance);
    } catch (error) {
      state.active = false;
      state.silent = false;
      clearPendingEdits();
      clearNarrative();
      state.lastTickAt = now;
      setConnection(friendlyErrorMessage(error), 'paused');
      sampleMouseDistance();
      renderStats();
    } finally {
      state.pollBusy = false;
    }
  }

  function trackMouse(event) {
    state.latestMousePoint = {
      x: event.clientX,
      y: event.clientY
    };

    if (state.silent && !state.silentDismissedByMouse) {
      state.silentDismissedByMouse = true;
      updateSilentDisplay();
    }
  }

  async function togglePinned() {
    state.pinned = !state.pinned;
    try {
      state.pinned = Boolean(await window.odometerAPI.setPinned(state.pinned));
    } catch (_) {
      state.pinned = false;
    }
    elements.pinButton.classList.toggle('active', state.pinned);
    elements.pinButton.setAttribute('aria-pressed', state.pinned ? 'true' : 'false');
    elements.pinButton.title = state.pinned ? '取消固定在最前' : '固定在最前';
    setConnection(state.pinned ? '窗口已固定在最前' : '窗口已取消固定', state.active ? 'active' : 'idle');
  }

  async function updateOpacity() {
    const percent = Number(elements.opacitySlider.value);
    const opacity = Math.min(1, Math.max(0.35, percent / 100));
    elements.opacityValue.textContent = `${Math.round(opacity * 100)}%`;
    try {
      await window.odometerAPI.setOpacity(opacity);
    } catch (_) {
      // Window opacity is a convenience control; ignore platform failures.
    }
  }

  function resetToday() {
    const ok = window.confirm('确认重置今天的剪辑里程吗？今日里程、操作次数和工作时长会归零。');
    if (!ok) return;

    state.data = window.odometerStorage.resetToday(state.data, { preserveMouse: true });
    state.eventHistory = [];
    state.lastEventAt = 0;
    clearPendingEdits();
    state.lastTickAt = Date.now();
    state.lastActivityAt = Date.now();
    state.flow = false;
    state.silent = false;
    clearNarrative();
    renderStats(true);
    setConnection('今日里程已重置', state.active ? 'active' : 'idle');
  }

  function clearNode(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function renderHistory() {
    const rows = window.odometerStorage.getRecentHistory(state.data, 15);
    const maxMeters = Math.max(1, ...rows.map((row) => row.meters));
    const best = state.data.allTimeBest || { date: '', valueMeters: 0 };

    clearNode(elements.historyList);

    if (rows.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'history-empty';
      empty.textContent = '还没有历史记录';
      elements.historyList.appendChild(empty);
      return;
    }

    rows.forEach((row) => {
      const item = document.createElement('div');
      item.className = 'history-item';

      const date = document.createElement('span');
      date.className = 'history-date';
      date.textContent = row.date;

      const bar = document.createElement('span');
      bar.className = 'history-bar';
      const fill = document.createElement('span');
      fill.className = 'history-fill';
      fill.style.setProperty('--fill', `${Math.max(3, Math.min(100, (row.meters / maxMeters) * 100))}%`);
      bar.appendChild(fill);

      const value = document.createElement('span');
      value.className = 'history-value';
      value.textContent = `里程 ${formatDistance(row.meters).text} · ${row.operations}次操作`;

      item.appendChild(date);
      item.appendChild(bar);
      item.appendChild(value);
      elements.historyList.appendChild(item);

      if (best.date === row.date && best.valueMeters > 0) {
        const bestLabel = document.createElement('p');
        bestLabel.className = 'history-best';
        bestLabel.textContent = '历史最高纪录';
        elements.historyList.appendChild(bestLabel);
      }
    });
  }

  function showPanel(panel) {
    const showHistory = panel === 'history';
    elements.overlay.hidden = false;
    elements.historyPanel.hidden = !showHistory;
    elements.infoPanel.hidden = showHistory;
    if (showHistory) renderHistory();
  }

  function closeOverlay() {
    elements.overlay.hidden = true;
    elements.historyPanel.hidden = true;
    elements.infoPanel.hidden = true;
  }

  function toggleHistory() {
    if (!elements.overlay.hidden && !elements.historyPanel.hidden) {
      closeOverlay();
      return;
    }
    showPanel('history');
  }

  function beforeUnload() {
    stopTimelinePlayback();
    saveNow();
    window.odometerStorage.markSessionClosed();
    window.odometerAPI.cleanup().catch(() => {});
  }

  function bindEvents() {
    elements.resetButton.addEventListener('click', resetToday);
    elements.historyButton.addEventListener('click', toggleHistory);
    elements.infoButton.addEventListener('click', () => showPanel('info'));
    elements.historyCloseButton.addEventListener('click', closeOverlay);
    elements.infoCloseButton.addEventListener('click', closeOverlay);
    elements.overlay.addEventListener('click', (event) => {
      if (event.target === elements.overlay) {
        closeOverlay();
      }
    });
    elements.pinButton.addEventListener('click', togglePinned);
    elements.opacitySlider.addEventListener('input', updateOpacity);
    elements.timelineScrubber.addEventListener('pointerdown', beginTimelineDrag);
    elements.timelineScrubber.addEventListener('pointermove', updateTimelineDrag);
    elements.timelineScrubber.addEventListener('pointerup', endTimelineDrag);
    elements.timelineScrubber.addEventListener('pointercancel', endTimelineDrag);
    elements.timelineScrubber.addEventListener('keydown', handleTimelineKeydown);
    document.addEventListener('mousemove', trackMouse);
    window.addEventListener('resize', updateUiScale);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', updateUiScale);
    }
    window.addEventListener('pointerup', endTimelineDrag);
    window.addEventListener('pointercancel', endTimelineDrag);
    window.addEventListener('beforeunload', beforeUnload);
  }

  function init() {
    state.crashReopen = window.odometerStorage.markSessionOpen();
    updateUiScale();
    bindEvents();
    updateOpacity();
    startTimelinePlayback();
    renderStats();
    pollTimeline();
    window.setInterval(pollTimeline, 1000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
