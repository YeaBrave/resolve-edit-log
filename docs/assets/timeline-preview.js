(function previewTimeline() {
  const DECIMAL_POINT_TOKEN = '__ODOMETER_DECIMAL_POINT__';
  const PLAYHEAD_TRAVEL_MS = 23800;
  const PLAYHEAD_FADE_MS = 3000;
  const PLAYHEAD_LOOP_HOLD_MS = 500;
  const PLAYHEAD_CYCLE_MS = PLAYHEAD_TRAVEL_MS + PLAYHEAD_LOOP_HOLD_MS;

  const FLOW_ENTER_TEXT = '外面的一切都停了，只剩你和播放头。这就是心流。';
  const FLOW_EXIT_TEXT = '从高速上下来了。喝口水，刚才那段值得回看。';
  const MILESTONES = [
    [100, '不炸工程不闪退，今天一路丝滑。短片靠灵气，长片靠功底。'],
    [200, '眼睛和腰背都在默默扛着。停几秒，转转脖子。'],
    [300, '思路打开了，手感越来越顺。稳住，后面更省心。'],
    [400, '别拿外行的时间标准，卡你后期的专业流程。'],
    [500, '耐心从来不会白费，这段铺得扎实。'],
    [700, '门槛越低的软件越挤满剪辑大神，而你在逐帧精修。'],
    [1000, '时间线越拉越长，心态依旧不慌。这段掐得干净利落。'],
    [1200, '不用焦虑进度。安心打磨每一段画面，成品对得起你。'],
    [1500, '甲方模糊的需求别往心里去。坚持自己的节奏。'],
    [1800, '理顺镜头、捋好节奏，后面事半功倍。'],
    [2000, '评价靠情绪，需求靠留白。你用专业帮它填满了。'],
    [2500, '你在逐帧精修，别人在模板里拖两下交片。'],
    [3000, '坚持自己的标准。修好这条路，它会通向你想要的作品。'],
    [3500, '肩膀酸了，手腕也僵了。歇几分钟，时间线不会跑。'],
    [4000, '相当于在时间线上修了一条双向四车道。今天的手艺，对得起每一帧画面。'],
    [4500, '给自己一个交代，比给甲方一个交代更重要。'],
    [5000, '相当于在时间线上铺完了一整条长安街。站起来走走，让眼睛和腰歇一歇。你今天太拼了。'],
    [8000, '手比脑快，刀比眼准。但该喝水了，真的。'],
    [10000, '今天的手艺和耐心，够横跨一座桥。够了，歇吧。'],
    [15000, '身体要紧，别硬扛。明天的时间线还需要你。'],
    [20000, '去考建造师证吧。今天到此为止，明天再战。']
  ].map(([meters, text]) => ({ meters, text }));
  const EASTER_EGGS = {
    night: '凌晨的时间线特别顺。渲染队列排满，世界只剩你和播放头。',
    weekend: '休息日还在铺路。素材没出错的话，今天不该是你值班。',
    finalName: '最终版v17真不改了。懂的都懂。',
    crashReopen: '自动保存还在吧？不崩一次的项目是不完整的。',
    longNoSave: '三小时没保存了。达芬奇不会每次都原谅你。Ctrl+S，就现在。'
  };

  const state = {
    timelineProgress: 0,
    timelinePhaseMs: 0,
    timelineFrameAt: 0,
    timelineRafId: 0,
    timelineDragging: false,
    timelineToastTimer: 0,
    timelineToastQueue: [],
    lastTimelineToast: ''
  };

  const elements = {
    progressRing: document.getElementById('progressRing'),
    narrativeText: document.getElementById('narrativeText'),
    timelineScrubber: document.getElementById('timelineScrubber'),
    timelineToast: document.getElementById('timelineToast'),
    ruleLabel: document.getElementById('ruleLabel')
  };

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

  function buildCaptionLines(message, options) {
    options = options || {};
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

  function renderCaptionText(element, message, options) {
    if (!element) return;
    options = options || {};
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

  function setRuleNarrative(label, message) {
    if (elements.ruleLabel) elements.ruleLabel.textContent = label;
    renderCaptionText(elements.narrativeText, message);
  }

  function bindRuleButtons() {
    const buttons = document.querySelectorAll('[data-rule-demo]');
    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        const kind = button.getAttribute('data-rule-demo');
        if (kind === 'flow-enter') {
          setRuleNarrative('心流入场', FLOW_ENTER_TEXT);
        } else if (kind === 'flow-exit') {
          setRuleNarrative('心流离场', FLOW_EXIT_TEXT);
        } else if (kind === 'milestone') {
          const item = MILESTONES[Math.floor(Math.random() * MILESTONES.length)];
          setRuleNarrative(`里程节点 ${item.meters} 米`, item.text);
        } else if (kind === 'egg') {
          const keys = Object.keys(EASTER_EGGS);
          const labels = {
            night: '彩蛋：凌晨',
            weekend: '彩蛋：周末',
            finalName: '彩蛋：最终版',
            crashReopen: '彩蛋：崩溃重开',
            longNoSave: '彩蛋：久未保存'
          };
          const key = keys[Math.floor(Math.random() * keys.length)];
          setRuleNarrative(labels[key] || '彩蛋', EASTER_EGGS[key]);
        }
      });
    });
  }

  function init() {
    renderCaptionText(elements.narrativeText, '相当于在时间线上修了22米的路');
    if (elements.ruleLabel) {
      elements.ruleLabel.textContent = '计数回放中的今日里程（约 21.8167 米，界面显示为 22 米）';
    }
    elements.timelineScrubber.addEventListener('pointerdown', beginTimelineDrag);
    elements.timelineScrubber.addEventListener('pointermove', updateTimelineDrag);
    elements.timelineScrubber.addEventListener('pointerup', endTimelineDrag);
    elements.timelineScrubber.addEventListener('pointercancel', endTimelineDrag);
    elements.timelineScrubber.addEventListener('keydown', handleTimelineKeydown);
    window.addEventListener('pointerup', endTimelineDrag);
    window.addEventListener('pointercancel', endTimelineDrag);
    bindRuleButtons();
    startTimelinePlayback();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
