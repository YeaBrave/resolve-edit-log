(function exposeStorage(global) {
  const VERSION = 2;
  const STORAGE_KEY = 'editOdometer.v2.state';
  const SESSION_OPEN_KEY = 'editOdometer.v2.sessionOpen';
  const HISTORY_LIMIT = 15;
  const LEGACY_DEFAULT_BEST_DATE = '2024.01.15';
  const LEGACY_DEFAULT_BEST_KM = 102.3;

  function todayString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}.${month}.${day}`;
  }

  function parseDateKey(key) {
    const parts = String(key || '').split('.').map((part) => Number(part));
    if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) {
      return null;
    }
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function addDays(date, delta) {
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    next.setDate(next.getDate() + delta);
    return next;
  }

  function toNumber(value, fallback = 0) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
  }

  function uniqueStrings(value) {
    if (!Array.isArray(value)) return [];
    return Array.from(new Set(value.map((item) => String(item)).filter(Boolean)));
  }

  function emptyToday(date = todayString()) {
    return {
      date,
      operationCount: 0,
      operationMeters: 0,
      workSeconds: 0,
      mouseMeters: 0,
      flowSeconds: 0,
      displayedMilestones: [],
      easterEggs: [],
      currentMilestoneId: ''
    };
  }

  function normalizeToday(value, fallbackDate = todayString()) {
    const source = value && typeof value === 'object' ? value : {};
    const operationCount = toNumber(source.operationCount, toNumber(source.todayOperations));
    const workSeconds = toNumber(source.workSeconds, toNumber(source.todayWorkSeconds));
    const mouseMeters = toNumber(source.mouseMeters, toNumber(source.todayMouseMeters));
    return {
      date: source.date || source.todayDate || fallbackDate,
      operationCount: Math.max(0, Math.round(operationCount)),
      operationMeters: Math.max(0, toNumber(source.operationMeters)),
      workSeconds: Math.max(0, Math.round(workSeconds)),
      mouseMeters: Math.max(0, mouseMeters),
      flowSeconds: Math.max(0, Math.round(toNumber(source.flowSeconds))),
      displayedMilestones: uniqueStrings(source.displayedMilestones),
      easterEggs: uniqueStrings(source.easterEggs),
      currentMilestoneId: String(source.currentMilestoneId || '')
    };
  }

  function calculateMeters(today) {
    const normalized = normalizeToday(today);
    return Math.max(0, toNumber(normalized.operationMeters) + (toNumber(normalized.workSeconds) / 60));
  }

  function summaryFromToday(today) {
    const normalized = normalizeToday(today);
    return {
      date: normalized.date,
      meters: Number(calculateMeters(normalized).toFixed(2)),
      operations: Math.max(0, Math.round(normalized.operationCount)),
      workSeconds: Math.max(0, Math.round(normalized.workSeconds)),
      mouseMeters: Number(Math.max(0, normalized.mouseMeters).toFixed(2)),
      flowSeconds: Math.max(0, Math.round(normalized.flowSeconds))
    };
  }

  function hasSummaryActivity(summary) {
    if (!summary) return false;
    return toNumber(summary.meters) > 0 ||
      toNumber(summary.operations) > 0 ||
      toNumber(summary.workSeconds) > 0;
  }

  function normalizeSummary(value, fallbackDate) {
    const source = value && typeof value === 'object' ? value : {};
    return {
      date: source.date || fallbackDate,
      meters: Math.max(0, toNumber(source.meters)),
      operations: Math.max(0, Math.round(toNumber(source.operations))),
      workSeconds: Math.max(0, Math.round(toNumber(source.workSeconds))),
      mouseMeters: Math.max(0, toNumber(source.mouseMeters)),
      flowSeconds: Math.max(0, Math.round(toNumber(source.flowSeconds)))
    };
  }

  function normalizeHistory(value) {
    const history = {};
    if (!value || typeof value !== 'object') return history;

    Object.keys(value).forEach((date) => {
      const parsed = parseDateKey(date);
      if (!parsed) return;
      const summary = normalizeSummary(value[date], date);
      if (hasSummaryActivity(summary)) {
        history[date] = summary;
      }
    });

    return trimHistory(history);
  }

  function trimHistory(history) {
    const sortedDates = Object.keys(history || {})
      .filter((date) => parseDateKey(date))
      .sort((a, b) => b.localeCompare(a));
    const trimmed = {};
    sortedDates.slice(0, HISTORY_LIMIT).forEach((date) => {
      trimmed[date] = normalizeSummary(history[date], date);
    });
    return trimmed;
  }

  function normalizeBest(value) {
    const source = value && typeof value === 'object' ? value : {};
    return {
      date: source.date || '',
      valueMeters: Math.max(0, toNumber(source.valueMeters, toNumber(source.meters)))
    };
  }

  function buildSummaryMap(data) {
    const map = { ...normalizeHistory(data.history) };
    const todaySummary = summaryFromToday(data.today);
    if (hasSummaryActivity(todaySummary)) {
      map[todaySummary.date] = todaySummary;
    }
    return map;
  }

  function refreshAllTimeBest(data) {
    const currentBest = normalizeBest(data.allTimeBest);
    let best = { ...currentBest };
    const map = buildSummaryMap(data);

    Object.keys(map).forEach((date) => {
      const summary = normalizeSummary(map[date], date);
      if (summary.meters > best.valueMeters) {
        best = {
          date,
          valueMeters: summary.meters
        };
      }
    });

    data.allTimeBest = best;
    return data;
  }

  function normalizeData(value) {
    const source = value && typeof value === 'object' ? value : {};
    const data = {
      version: VERSION,
      today: normalizeToday(source.today),
      history: normalizeHistory(source.history),
      allTimeBest: normalizeBest(source.allTimeBest)
    };
    return refreshAllTimeBest(data);
  }

  function migrateLegacyState() {
    const currentDate = todayString();
    const legacyDate = localStorage.getItem('todayDate') || currentDate;
    const legacyOperations = toNumber(localStorage.getItem('todayOperations'));
    const legacyWorkSeconds = toNumber(localStorage.getItem('todayWorkSeconds'));
    const legacyMouseMeters = toNumber(localStorage.getItem('todayMouseMeters'));

    let allTimeBest = { date: '', valueMeters: 0 };
    try {
      const bestRecord = JSON.parse(localStorage.getItem('bestRecord') || 'null');
      const valueKm = toNumber(bestRecord && bestRecord.value);
      const isSeededDefault = bestRecord &&
        bestRecord.date === LEGACY_DEFAULT_BEST_DATE &&
        Math.abs(valueKm - LEGACY_DEFAULT_BEST_KM) < 0.001;
      if (bestRecord && !isSeededDefault && valueKm > 0) {
        allTimeBest = {
          date: bestRecord.date || legacyDate,
          valueMeters: Number((valueKm * 1000).toFixed(2))
        };
      }
    } catch (_) {
      allTimeBest = { date: '', valueMeters: 0 };
    }

    const data = {
      version: VERSION,
      today: {
        ...emptyToday(legacyDate),
        operationCount: Math.max(0, Math.round(legacyOperations)),
        operationMeters: Math.max(0, legacyOperations * 0.5),
        workSeconds: Math.max(0, Math.round(legacyWorkSeconds)),
        mouseMeters: Math.max(0, legacyMouseMeters)
      },
      history: {},
      allTimeBest
    };

    return refreshAllTimeBest(data);
  }

  function saveState(data) {
    const normalized = refreshAllTimeBest(normalizeData(data));
    normalized.history = trimHistory(normalized.history);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  }

  function loadState() {
    let data = null;
    try {
      data = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    } catch (_) {
      data = null;
    }

    const loaded = data ? normalizeData(data) : migrateLegacyState();
    return saveState(rolloverIfNeeded(loaded));
  }

  function rolloverIfNeeded(data) {
    const normalized = normalizeData(data);
    const currentDate = todayString();
    if (normalized.today.date === currentDate) {
      return refreshAllTimeBest(normalized);
    }

    const previousSummary = summaryFromToday(normalized.today);
    if (hasSummaryActivity(previousSummary)) {
      normalized.history[previousSummary.date] = previousSummary;
    }

    normalized.today = emptyToday(currentDate);
    normalized.history = trimHistory(normalized.history);
    return refreshAllTimeBest(normalized);
  }

  function resetToday(data, options = {}) {
    const normalized = rolloverIfNeeded(data);
    const preserveMouse = options.preserveMouse !== false;
    const mouseMeters = preserveMouse ? normalizeToday(normalized.today).mouseMeters : 0;
    normalized.today = emptyToday(todayString());
    normalized.today.mouseMeters = mouseMeters;
    return saveState(normalized);
  }

  function getRecentHistory(data, limit = HISTORY_LIMIT) {
    const normalized = rolloverIfNeeded(data);
    const map = buildSummaryMap(normalized);
    return Object.keys(map)
      .sort((a, b) => b.localeCompare(a))
      .map((date) => normalizeSummary(map[date], date))
      .filter(hasSummaryActivity)
      .slice(0, limit);
  }

  function getWeekMeters(data) {
    const normalized = rolloverIfNeeded(data);
    const map = buildSummaryMap(normalized);
    const today = parseDateKey(normalized.today.date) || new Date();
    let total = 0;

    for (let offset = 0; offset < 7; offset += 1) {
      const date = todayString(addDays(today, -offset));
      total += toNumber(map[date] && map[date].meters);
    }

    return total;
  }

  function getAttendanceStreak(data) {
    const normalized = rolloverIfNeeded(data);
    const map = buildSummaryMap(normalized);
    const today = parseDateKey(normalized.today.date) || new Date();
    let streak = 0;

    for (let offset = 0; offset < HISTORY_LIMIT; offset += 1) {
      const date = todayString(addDays(today, -offset));
      const summary = map[date];
      if (!summary || toNumber(summary.meters) <= 0) break;
      streak += 1;
    }

    return streak;
  }

  function markSessionOpen() {
    const wasOpen = localStorage.getItem(SESSION_OPEN_KEY) === '1';
    localStorage.setItem(SESSION_OPEN_KEY, '1');
    return wasOpen;
  }

  function markSessionClosed() {
    localStorage.setItem(SESSION_OPEN_KEY, '0');
  }

  global.odometerStorage = {
    todayString,
    emptyToday,
    calculateMeters,
    summaryFromToday,
    loadState,
    saveState,
    resetToday,
    rolloverIfNeeded,
    getRecentHistory,
    getWeekMeters,
    getAttendanceStreak,
    markSessionOpen,
    markSessionClosed
  };
})(window);
