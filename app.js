'use strict';

(function () {
  const IS_NATIVE = Boolean(
    window.SerenoNative &&
      typeof window.SerenoNative.isNative === 'function' &&
      window.SerenoNative.isNative()
  );

  const STORAGE_KEYS = {
    LIBRARY: 'sereno_library_cache_v1',
    PROGRESS: 'sereno_progress_v1',
    PREFS: 'sereno_prefs_v1',
  };

  // --- SVG Helpers ---
  const ICONS = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    offlineOk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    spinner: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>',
    sync: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  };

  function getMotifSvg(motif) {
    switch (motif) {
      case 'lotus':
        return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M32 12c6 10 6 24 0 34-6-10-6-24 0-34z"/><path d="M32 46c-12-3-20-12-20-24 10 2 18 10 20 24z"/><path d="M32 46c12-3 20-12 20-24-10 2-18 10-20 24z"/><path d="M14 48c6 4 30 4 36 0"/></svg>';
      case 'waves':
        return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 24c6-6 12-6 18 0s12 6 18 0 10-5 12-2"/><path d="M8 35c6-6 12-6 18 0s12 6 18 0 10-5 12-2"/><path d="M8 46c6-6 12-6 18 0s12 6 18 0 10-5 12-2"/></svg>';
      case 'sun':
        return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="32" cy="34" r="11"/><path d="M32 12v6M16 18l4 4M48 18l-4 4M10 34h6M48 34h6M12 48h40"/></svg>';
      case 'moon':
        return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M44 38A16 16 0 0 1 26 20a16 16 0 1 0 18 18z"/><circle cx="44" cy="18" r="2" fill="currentColor"/><circle cx="49" cy="26" r="1.4" fill="currentColor"/></svg>';
      case 'compass':
        return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="32" cy="32" r="20"/><polygon points="32,18 37,32 32,46 27,32" fill="currentColor" fill-opacity="0.25"/></svg>';
      default:
        return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="32" cy="32" r="18"/><circle cx="32" cy="32" r="8"/></svg>';
    }
  }

  // --- Formatting Helpers ---
  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function formatDurationLabel(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return '10 min';
    const mins = Math.round(sec / 60);
    if (mins >= 60) {
      const h = Math.floor(mins / 60);
      const rem = mins % 60;
      return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
    }
    return `${Math.max(1, mins)} min`;
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '0 MB';
    if (bytes >= 1024 * 1024 * 1024) {
      return (bytes / (1024 * 1024 * 1024)).toFixed(2).replace('.', ',') + ' GB';
    }
    if (bytes >= 10 * 1024 * 1024) {
      return Math.round(bytes / (1024 * 1024)) + ' MB';
    }
    return (bytes / (1024 * 1024)).toFixed(1).replace('.', ',') + ' MB';
  }

  function formatRate(rate) {
    return rate === 1.25 ? '1.25x' : `${Number(rate || 1).toFixed(1)}x`;
  }

  function localDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }

  function scrollToTop() {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }

  // --- Persistent App State ---
  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore
    }
    return fallback;
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore
    }
  }

  const defaultProgress = {
    completed: {},
    positions: {},
    history: [],
    lastCourseId: null,
    lastVariantByCourse: {},
    lastTrackId: null,
  };

  const defaultPrefs = {
    theme: 'dark',
    autoComplete: true,
    dismissedSetupBanner: false,
    playbackRate: 1.0,
  };

  const state = {
    library: loadJson(STORAGE_KEYS.LIBRARY, null),
    progress: Object.assign({}, defaultProgress, loadJson(STORAGE_KEYS.PROGRESS, {})),
    prefs: Object.assign({}, defaultPrefs, loadJson(STORAGE_KEYS.PREFS, {})),
    offlineMap: new Map(),
    storageInfo: { usage: null, quota: null, persisted: false },
    onlineToServer: false,
    swActive: false,
    swError: '',
    installPrompt: null,
    isStandalone:
      IS_NATIVE ||
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true,
    tab: 'home',
    selectedCourseId: null,
    searchQuery: '',
    courseFilter: 'all',
    syncing: false,
    // Web PWA Downloads
    activeCourseDownload: null,
    downloadingTrackIds: new Set(),
    // Native APK State
    nativeHasSafFolder: false,
    nativeFolderName: '',
    nativePlaying: false,
    nativeCurrentTime: 0,
    nativeDuration: 0,
    pcServerUrl: '',
    pcRemoteLibrary: null,
    pcConnecting: false,
    pcDownloadProgress: null,
    otaStatus: null,
    otaReadyInfo: null,
    otaChecking: false,
    manualScanRequested: false,
    nativeSyncDone: false,
    // Player
    currentTrack: null,
    currentCourse: null,
    currentVariant: null,
    currentSource: IS_NATIVE ? 'offline' : 'wifi',
    currentBlobUrl: null,
    playerOpen: false,
    isSeeking: false,
    autoCompletedCurrent: false,
    sleepMode: 'off',
    sleepTimerId: null,
    sleepEndsAt: null,
    wakeLockEnabled: false,
    wakeLockSentinel: null,
    lastPosSaveAt: 0,
    lastCompletionHistoryIdx: -1,
  };

  // --- DOM References ---
  const $shell = document.getElementById('app');
  const $main = document.getElementById('main-content');
  const $miniPlayer = document.getElementById('mini-player');
  const $miniExpand = document.getElementById('mini-player-expand');
  const $miniOrb = document.getElementById('mini-orb');
  const $miniTitle = document.getElementById('mini-title');
  const $miniSub = document.getElementById('mini-subtitle');
  const $miniPlay = document.getElementById('mini-play-btn');
  const $miniFill = document.getElementById('mini-progress-fill');
  const $navOfflineBadge = document.getElementById('nav-offline-badge');

  const $playerSheet = document.getElementById('player-sheet');
  const $playerBackdrop = document.getElementById('player-backdrop');
  const $playerClose = document.getElementById('player-close-btn');
  const $playerCourseName = document.getElementById('player-course-name');
  const $playerSourcePill = document.getElementById('player-source-pill');
  const $playerDownloadBtn = document.getElementById('player-download-btn');
  const $breathingOrb = document.getElementById('breathing-orb');
  const $orbEmblem = document.getElementById('orb-emblem');
  const $playerTrackTitle = document.getElementById('player-track-title');
  const $playerTrackSub = document.getElementById('player-track-sub');
  const $playerSlider = document.getElementById('player-slider');
  const $playerTimeCur = document.getElementById('player-time-current');
  const $playerTimeRem = document.getElementById('player-time-remaining');
  const $btnPrev = document.getElementById('btn-prev');
  const $btnBack15 = document.getElementById('btn-back15');
  const $btnPlayMain = document.getElementById('btn-play-main');
  const $btnFwd15 = document.getElementById('btn-fwd15');
  const $btnNext = document.getElementById('btn-next');
  const $utilComplete = document.getElementById('util-complete');
  const $utilCompleteLabel = document.getElementById('util-complete-label');
  const $utilSleep = document.getElementById('util-sleep');
  const $utilSleepLabel = document.getElementById('util-sleep-label');
  const $utilWake = document.getElementById('util-wakelock');
  const $utilSpeed = document.getElementById('util-speed');
  const $utilSpeedLabel = document.getElementById('util-speed-label');

  const $completionOverlay = document.getElementById('completion-overlay');
  const $completionLabel = document.getElementById('completion-session-label');
  const $completionStreak = document.getElementById('completion-streak');
  const $completionMinutes = document.getElementById('completion-minutes');
  const $completionNote = document.getElementById('completion-note');
  const $completionNextBtn = document.getElementById('completion-next-btn');
  const $completionDoneBtn = document.getElementById('completion-done-btn');

  const $toast = document.getElementById('toast');
  const $backupInput = document.getElementById('backup-file-input');
  const $audio = document.getElementById('audio-el');

  // Update 3rd nav label when running inside native Android APK
  if (IS_NATIVE) {
    const offNav = document.querySelector('.nav-item[data-tab="offline"] .nav-label');
    if (offNav) offNav.textContent = 'Arquivos';
    const offIcon = document.querySelector('.nav-item[data-tab="offline"] .nav-icon');
    if (offIcon) offIcon.innerHTML = ICONS.folder;
    $playerDownloadBtn.style.visibility = 'hidden';
    $playerDownloadBtn.style.pointerEvents = 'none';
    $playerDownloadBtn.setAttribute('aria-hidden', 'true');
  }

  // --- Audio State Accessors (Unified Native + Web) ---
  function isAudioPlaying() {
    if (IS_NATIVE) return state.nativePlaying;
    return !$audio.paused && !$audio.ended;
  }

  function getAudioCurrentTime() {
    if (IS_NATIVE) return state.nativeCurrentTime || 0;
    return $audio.currentTime || 0;
  }

  function getAudioDuration() {
    if (IS_NATIVE) {
      return state.nativeDuration > 0 ? state.nativeDuration : state.currentTrack?.duration || 0;
    }
    return Number.isFinite($audio.duration) && $audio.duration > 0
      ? $audio.duration
      : state.currentTrack?.duration || 0;
  }

  // --- Toast ---
  let toastTimer = null;
  function showToast(msg, ms = 2800) {
    $toast.textContent = msg;
    $toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $toast.classList.add('hidden'), ms);
  }

  // --- Theme ---
  function applyTheme() {
    const theme = state.prefs.theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.getElementById('meta-theme-color');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#F6F2EB' : '#0F1419');
    if (IS_NATIVE && window.SerenoNative.setTheme) {
      window.SerenoNative.setTheme(theme);
    }
  }

  function saveProgress() {
    saveJson(STORAGE_KEYS.PROGRESS, state.progress);
  }

  function savePrefs() {
    saveJson(STORAGE_KEYS.PREFS, state.prefs);
  }

  // --- Library Helpers ---
  function getCourses() {
    return state.library && Array.isArray(state.library.courses) ? state.library.courses : [];
  }

  function findCourse(courseId) {
    return getCourses().find((c) => c.id === courseId) || null;
  }

  function getActiveVariant(course) {
    if (!course || !course.variants || course.variants.length === 0) return null;
    const savedId = state.progress.lastVariantByCourse[course.id];
    return course.variants.find((v) => v.id === savedId) || course.variants[0];
  }

  function getAllTracks() {
    const all = [];
    for (const c of getCourses()) {
      for (const v of c.variants) {
        for (const t of v.tracks) {
          all.push({ track: t, course: c, variant: v });
        }
      }
    }
    return all;
  }

  function isTrackOffline(trackId) {
    if (IS_NATIVE) return true;
    return state.offlineMap.has(trackId);
  }

  function getCourseStats(course, variantOverride = null) {
    const variant = variantOverride || getActiveVariant(course);
    const tracks = variant ? variant.tracks : [];
    let completedCount = 0;
    let offlineCount = 0;
    let offlineBytes = 0;
    let nextTrack = null;

    for (const t of tracks) {
      const done = Boolean(state.progress.completed[t.id]);
      if (done) completedCount++;
      else if (!nextTrack) nextTrack = t;

      if (IS_NATIVE) {
        offlineCount++;
        offlineBytes += t.size || 0;
      } else {
        const off = state.offlineMap.get(t.id);
        if (off) {
          offlineCount++;
          offlineBytes += off.size || t.size || 0;
        }
      }
    }

    if (!nextTrack && tracks.length > 0) nextTrack = tracks[0];

    return {
      variant,
      total: tracks.length,
      completedCount,
      offlineCount,
      offlineBytes,
      percent: tracks.length ? Math.round((completedCount / tracks.length) * 100) : 0,
      isFullyOffline: tracks.length > 0 && offlineCount === tracks.length,
      nextTrack,
    };
  }

  // --- Streak & Meditation Statistics ---
  function computeStats() {
    const history = Array.isArray(state.progress.history) ? state.progress.history : [];
    const datesSet = new Set(history.map((h) => h.date).filter(Boolean));
    const sortedDates = Array.from(datesSet).sort();

    const today = new Date();
    const todayKey = localDateKey(today);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayKey = localDateKey(yesterday);

    let currentStreak = 0;
    if (datesSet.has(todayKey) || datesSet.has(yesterdayKey)) {
      const cursor = new Date(datesSet.has(todayKey) ? today : yesterday);
      while (datesSet.has(localDateKey(cursor))) {
        currentStreak++;
        cursor.setDate(cursor.getDate() - 1);
      }
    }

    let bestStreak = 0;
    let run = 0;
    let prevDateObj = null;
    for (const key of sortedDates) {
      const [y, m, d] = key.split('-').map(Number);
      const cur = new Date(y, m - 1, d);
      if (prevDateObj) {
        const diffDays = Math.round((cur - prevDateObj) / 86400000);
        run = diffDays === 1 ? run + 1 : 1;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prevDateObj = cur;
    }

    const dayLetters = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
    const week = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const k = localDateKey(d);
      week.push({
        key: k,
        letter: dayLetters[d.getDay()],
        done: datesSet.has(k),
        isToday: offset === 0,
      });
    }

    const totalSec = history.reduce((sum, h) => sum + (Number(h.durationSec) || 0), 0);
    const todaySec = history
      .filter((h) => h.date === todayKey)
      .reduce((sum, h) => sum + (Number(h.durationSec) || 0), 0);

    const completedUniqueCount = Object.keys(state.progress.completed || {}).length;
    const totalLibraryTracks = state.library?.stats?.trackCount || getAllTracks().length;

    return {
      currentStreak,
      bestStreak,
      week,
      totalMinutes: Math.round(totalSec / 60),
      todayMinutes: Math.max(1, Math.round(todaySec / 60)),
      completedUniqueCount,
      totalLibraryTracks,
      meditatedToday: datesSet.has(todayKey),
    };
  }

  function getHeroRecommendation() {
    const courses = getCourses();
    if (courses.length === 0) return null;

    const lastTrackId = state.progress.lastTrackId;
    if (lastTrackId && state.progress.positions[lastTrackId]) {
      const found = getAllTracks().find((x) => x.track.id === lastTrackId);
      if (found) {
        const saved = state.progress.positions[lastTrackId];
        if (saved.time > 15 && (!saved.duration || saved.time < saved.duration - 25)) {
          return {
            course: found.course,
            variant: found.variant,
            track: found.track,
            isResume: true,
            resumeTime: saved.time,
          };
        }
      }
    }

    const preferred =
      findCourse(state.progress.lastCourseId) ||
      courses.find((c) => {
        const s = getCourseStats(c);
        return s.completedCount > 0 && s.completedCount < s.total;
      }) ||
      courses[0];

    const stats = getCourseStats(preferred);
    return {
      course: preferred,
      variant: stats.variant,
      track: stats.nextTrack,
      isResume: false,
      resumeTime: 0,
    };
  }

  // --- Service Worker & Install Prompt (Web PWA only) ---
  async function initPWA() {
    if (IS_NATIVE) {
      updateNavBadge();
      return;
    }

    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        state.swActive = Boolean(reg.active || reg.installing || reg.waiting);
        state.swError = '';
        navigator.serviceWorker.ready.then(() => {
          state.swActive = true;
          updateNavBadge();
          render();
        });
      } catch (err) {
        state.swActive = false;
        state.swError = err && err.message ? err.message : 'Falha ao registrar Service Worker';
      }
    } else {
      state.swActive = false;
      state.swError = window.isSecureContext
        ? 'Navegador sem suporte a Service Worker'
        : 'Flag do Chrome ainda não ativa para ' + window.location.origin;
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.installPrompt = e;
      if (state.tab === 'offline' || state.tab === 'home') render();
    });

    window.addEventListener('appinstalled', () => {
      state.installPrompt = null;
      state.isStandalone = true;
      showToast('Solace instalado na tela inicial!');
      render();
    });

    updateNavBadge();
  }

  function updateNavBadge() {
    if (IS_NATIVE) {
      $navOfflineBadge.classList.toggle('hidden', getCourses().length > 0);
      return;
    }
    const needsSetup = !window.isSecureContext && !state.isStandalone;
    $navOfflineBadge.classList.toggle('hidden', !needsSetup);
  }

  // --- Offline Storage Sync ---
  async function refreshOfflineState() {
    if (IS_NATIVE) return;
    try {
      const list = await window.SerenoDB.listOfflineMeta();
      const map = new Map();
      for (const item of list) {
        map.set(item.id, item);
      }
      state.offlineMap = map;
      state.storageInfo = await window.SerenoDB.getStorageInfo();
    } catch {
      // Ignore
    }
  }

  async function syncLibrary({ forceRefresh = false, silent = false } = {}) {
    if (IS_NATIVE) {
      state.syncing = true;
      state.manualScanRequested = !silent;
      if (!silent) render();
      window.SerenoNative.scanLibrary(Boolean(forceRefresh));
      return;
    }

    if (state.syncing) return;
    state.syncing = true;
    if (!silent) render();

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    try {
      const url = forceRefresh ? '/api/library?refresh=1' : '/api/library';
      const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const prevCount = state.library?.stats?.trackCount || 0;
      state.library = data;
      state.onlineToServer = true;
      saveJson(STORAGE_KEYS.LIBRARY, data);

      if (!silent) {
        showToast(
          `Biblioteca sincronizada (${data.stats.courseCount} cursos • ${data.stats.trackCount} sessões)`
        );
      } else if (prevCount > 0 && data.stats.trackCount !== prevCount) {
        showToast(`Novos arquivos detectados (${data.stats.trackCount} sessões)!`);
      }
    } catch {
      clearTimeout(timer);
      state.onlineToServer = false;
      if (!silent) {
        showToast('PC não encontrado no Wi-Fi. Usando biblioteca offline.');
      }
    } finally {
      state.syncing = false;
      render();
    }
  }

  // --- Web Download Engine (Streamed into IndexedDB) ---
  async function fetchAudioBlobWithProgress(url, signal, onChunk) {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error('Falha ao baixar áudio (' + res.status + ')');
    const contentType = res.headers.get('content-type') || 'audio/mpeg';
    const contentLength = Number(res.headers.get('content-length')) || 0;

    if (!res.body || !res.body.getReader) {
      const blob = await res.blob();
      if (onChunk) onChunk(blob.size, contentLength || blob.size);
      return { blob, mimeType: contentType };
    }

    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      if (onChunk) onChunk(received, contentLength);
    }

    const blob = new Blob(chunks, { type: contentType });
    return { blob, mimeType: contentType };
  }

  async function downloadSingleTrack(track, course, variant, { silent = false } = {}) {
    if (IS_NATIVE || state.downloadingTrackIds.has(track.id) || state.offlineMap.has(track.id)) return;

    state.downloadingTrackIds.add(track.id);
    render();
    updatePlayerDownloadButton();

    try {
      await window.SerenoDB.requestPersistence();
      const { blob, mimeType } = await fetchAudioBlobWithProgress(track.audioUrl, undefined);
      await window.SerenoDB.saveTrack({
        id: track.id,
        courseId: course.id,
        variantId: variant.id,
        title: track.title,
        size: blob.size,
        mimeType,
        blob,
      });
      await refreshOfflineState();
      if (!silent) showToast(`${track.title} disponível offline!`);
      if (state.currentTrack && state.currentTrack.id === track.id) {
        state.currentSource = 'offline';
        updatePlayerSourceUI();
      }
    } catch {
      if (!silent) showToast('Não foi possível baixar. Verifique se o PC está ligado no Wi-Fi.');
    } finally {
      state.downloadingTrackIds.delete(track.id);
      render();
      updatePlayerDownloadButton();
    }
  }

  async function deleteSingleTrackOffline(track) {
    if (IS_NATIVE) return;
    await window.SerenoDB.deleteTrack(track.id);
    await refreshOfflineState();
    showToast(`${track.title} removido do armazenamento offline.`);
    render();
    updatePlayerDownloadButton();
  }

  async function downloadCourseOffline(course, variantOverride = null) {
    if (IS_NATIVE) return;
    if (state.activeCourseDownload) {
      showToast('Já existe um download em andamento.');
      return;
    }

    const variant = variantOverride || getActiveVariant(course);
    if (!variant) return;

    const pending = variant.tracks.filter((t) => !state.offlineMap.has(t.id));
    if (pending.length === 0) {
      showToast('Este curso já está 100% salvo offline!');
      return;
    }

    await window.SerenoDB.requestPersistence();

    const abortController = new AbortController();
    const totalBytes = pending.reduce((sum, t) => sum + (t.size || 0), 0);
    let completedBytes = 0;

    state.activeCourseDownload = {
      courseId: course.id,
      variantId: variant.id,
      currentIndex: 0,
      total: pending.length,
      currentTrackTitle: pending[0].title,
      loadedBytes: 0,
      totalBytes,
      abortController,
    };
    render();

    let downloadedNow = 0;
    let lastRenderAt = 0;

    try {
      for (let i = 0; i < pending.length; i++) {
        const track = pending[i];
        if (abortController.signal.aborted) break;

        state.activeCourseDownload.currentIndex = i + 1;
        state.activeCourseDownload.currentTrackTitle = track.title;
        render();

        const { blob, mimeType } = await fetchAudioBlobWithProgress(
          track.audioUrl,
          abortController.signal,
          (trackLoaded) => {
            if (!state.activeCourseDownload) return;
            state.activeCourseDownload.loadedBytes = completedBytes + trackLoaded;
            const now = Date.now();
            if (now - lastRenderAt > 260) {
              lastRenderAt = now;
              updateDownloadProgressDOM();
            }
          }
        );

        await window.SerenoDB.saveTrack({
          id: track.id,
          courseId: course.id,
          variantId: variant.id,
          title: track.title,
          size: blob.size,
          mimeType,
          blob,
        });

        completedBytes += blob.size;
        downloadedNow++;
        state.offlineMap.set(track.id, {
          id: track.id,
          courseId: course.id,
          variantId: variant.id,
          size: blob.size,
          downloadedAt: Date.now(),
        });
      }

      await refreshOfflineState();
      if (abortController.signal.aborted) {
        showToast(`Download pausado (${downloadedNow} sessões salvas offline).`);
      } else {
        showToast(`${course.title} salvo 100% offline!`);
      }
    } catch (err) {
      await refreshOfflineState();
      if (err && err.name === 'AbortError') {
        showToast(`Download pausado (${downloadedNow} sessões já ficaram salvas).`);
      } else {
        showToast('Conexão com o PC perdida durante o download. Você pode retomar depois.');
      }
    } finally {
      state.activeCourseDownload = null;
      render();
      updatePlayerDownloadButton();
    }
  }

  function cancelCourseDownload() {
    if (IS_NATIVE) {
      window.SerenoNative.cancelPcDownload();
      return;
    }
    if (state.activeCourseDownload && state.activeCourseDownload.abortController) {
      state.activeCourseDownload.abortController.abort();
    }
  }

  function updateDownloadProgressDOM() {
    const dl = IS_NATIVE ? state.pcDownloadProgress : state.activeCourseDownload;
    if (!dl) return;
    const pct = dl.totalBytes > 0 ? Math.min(100, Math.round((dl.loadedBytes / dl.totalBytes) * 100)) : 0;
    const fill = document.getElementById('course-dl-fill');
    const text = document.getElementById('course-dl-text');
    if (fill) fill.style.width = pct + '%';
    if (text) {
      text.textContent = `Baixando ${dl.currentIndex}/${dl.total} (${pct}%) • ${formatBytes(dl.loadedBytes)} / ${formatBytes(dl.totalBytes)}`;
    }
  }

  async function removeCourseOffline(course) {
    if (IS_NATIVE) {
      if (!confirm(`Remover os arquivos importados de "${course.title}" do celular? Seu progresso será mantido.`)) {
        return;
      }
      window.SerenoNative.deleteImportedCourse(course.folderName || course.id);
      showToast(`Removendo ${course.title}...`);
      return;
    }
    if (!confirm(`Remover os áudios baixados de "${course.title}" do celular? Seu progresso e sequência serão mantidos.`)) {
      return;
    }
    await window.SerenoDB.deleteCourse(course.id);
    await refreshOfflineState();
    showToast(`Downloads de ${course.title} removidos.`);
    render();
    updatePlayerDownloadButton();
  }

  // --- Progress & Completion ---
  function recordCompletion(track, course, { showOverlay = false } = {}) {
    const now = Date.now();
    const dateKey = localDateKey();
    const prev = state.progress.completed[track.id];

    state.progress.completed[track.id] = {
      completedAt: now,
      count: (prev ? prev.count : 0) + 1,
    };
    delete state.progress.positions[track.id];

    const dur = Math.round(getAudioDuration() || track.duration || 600);
    state.progress.history.push({
      date: dateKey,
      trackId: track.id,
      courseId: course.id,
      durationSec: dur,
      completedAt: now,
      note: '',
    });
    state.lastCompletionHistoryIdx = state.progress.history.length - 1;
    saveProgress();
    updatePlayerCompleteButton();
    render();

    if (showOverlay) {
      showCompletionOverlay(track, course);
    }
  }

  function showCompletionOverlay(track, course) {
    const stats = computeStats();
    $completionLabel.textContent = `${course.title} • ${track.title}`;
    $completionStreak.textContent = `${stats.currentStreak} ${stats.currentStreak === 1 ? 'dia' : 'dias'}`;
    $completionMinutes.textContent = `${stats.todayMinutes} min`;
    $completionNote.value = '';
    const hasNext = Boolean(getAdjacentTrack(1));
    $completionNextBtn.classList.toggle('hidden', !hasNext);
    $completionOverlay.classList.remove('hidden');
  }

  function toggleTrackCompletedManual(track, course) {
    const isDone = Boolean(state.progress.completed[track.id]);
    if (isDone) {
      delete state.progress.completed[track.id];
      const todayKey = localDateKey();
      for (let i = state.progress.history.length - 1; i >= 0; i--) {
        const h = state.progress.history[i];
        if (h.trackId === track.id && h.date === todayKey) {
          state.progress.history.splice(i, 1);
          break;
        }
      }
      saveProgress();
      showToast(`${track.title} desmarcado.`);
    } else {
      recordCompletion(track, course, { showOverlay: false });
      showToast(`${track.title} marcado como concluído!`);
    }
    updatePlayerCompleteButton();
    render();
  }

  // --- Web Media Session Cover Art Generator (Web PWA only) ---
  const artworkCache = new Map();
  function getCourseArtworkDataUrl(course) {
    if (artworkCache.has(course.id)) return artworkCache.get(course.id);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      const grad = ctx.createLinearGradient(0, 0, 512, 512);
      grad.addColorStop(0, course.theme.gradFrom);
      grad.addColorStop(1, course.theme.gradTo);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      const glow = ctx.createRadialGradient(256, 226, 24, 256, 226, 210);
      glow.addColorStop(0, course.theme.accent + '66');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 512, 512);

      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(256, 220, 118, 0, Math.PI * 2);
      ctx.stroke();

      const orb = ctx.createLinearGradient(170, 130, 340, 300);
      orb.addColorStop(0, course.theme.orbFrom);
      orb.addColorStop(1, course.theme.orbTo);
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(256, 220, 78, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F5F1EB';
      ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(course.title.slice(0, 22), 256, 405);

      ctx.fillStyle = 'rgba(245, 241, 235, 0.72)';
      ctx.font = '22px system-ui, -apple-system, sans-serif';
      ctx.fillText('Solace • Meditação', 256, 446);

      const url = canvas.toDataURL('image/png');
      artworkCache.set(course.id, url);
      return url;
    } catch {
      return '/icons/icon-512.png';
    }
  }

  function updateMediaSession() {
    if (IS_NATIVE || !('mediaSession' in navigator) || !state.currentTrack || !state.currentCourse) return;
    const track = state.currentTrack;
    const course = state.currentCourse;
    const variant = state.currentVariant;

    try {
      const art = getCourseArtworkDataUrl(course);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist || course.artist || 'Solace',
        album: `${course.title}${variant ? ' • ' + variant.label : ''}`,
        artwork: [
          { src: art, sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        ],
      });

      navigator.mediaSession.setActionHandler('play', () => $audio.play().catch(() => {}));
      navigator.mediaSession.setActionHandler('pause', () => $audio.pause());
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        const offset = details?.seekOffset || 15;
        seekTo(Math.max(0, $audio.currentTime - offset));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        const offset = details?.seekOffset || 15;
        seekTo(Math.min($audio.duration || Infinity, $audio.currentTime + offset));
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details && Number.isFinite(details.seekTime)) {
          seekTo(details.seekTime);
        }
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => playAdjacent(-1));
      navigator.mediaSession.setActionHandler('nexttrack', () => playAdjacent(1));
    } catch {
      // Ignore
    }
  }

  function updateMediaPositionState() {
    if (IS_NATIVE || !('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return;
    if (!Number.isFinite($audio.duration) || $audio.duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: $audio.duration,
        playbackRate: $audio.playbackRate || 1,
        position: Math.min($audio.currentTime || 0, $audio.duration),
      });
    } catch {
      // Ignore
    }
  }

  // --- Wake Lock ---
  async function syncWakeLock() {
    if (IS_NATIVE) {
      window.SerenoNative.setWakeLock(Boolean(state.wakeLockEnabled && isAudioPlaying()));
      return;
    }
    if (!('wakeLock' in navigator)) return;
    if (state.wakeLockEnabled && !$audio.paused && state.currentTrack) {
      if (!state.wakeLockSentinel) {
        try {
          state.wakeLockSentinel = await navigator.wakeLock.request('screen');
          state.wakeLockSentinel.addEventListener('release', () => {
            state.wakeLockSentinel = null;
          });
        } catch {
          // Ignore
        }
      }
    } else if (state.wakeLockSentinel) {
      try {
        await state.wakeLockSentinel.release();
      } catch {
        // Ignore
      }
      state.wakeLockSentinel = null;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncWakeLock();
    }
  });

  // --- Sleep Timer ---
  function clearSleepTimer() {
    clearTimeout(state.sleepTimerId);
    state.sleepTimerId = null;
    state.sleepEndsAt = null;
  }

  function cycleSleepTimer() {
    const order = ['off', 'end', '15', '30'];
    const next = order[(order.indexOf(state.sleepMode) + 1) % order.length];
    state.sleepMode = next;

    if (IS_NATIVE) {
      window.SerenoNative.setSleepMode(next);
    } else {
      clearSleepTimer();
      if (next === '15' || next === '30') {
        const mins = Number(next);
        state.sleepEndsAt = Date.now() + mins * 60000;
        state.sleepTimerId = setTimeout(() => fadeOutAndPause(), mins * 60000);
      }
    }

    if (next === '15' || next === '30') showToast(`Timer de desligar: ${next} minutos`);
    else if (next === 'end') showToast('Timer: pausa ao fim desta sessão');
    else showToast('Timer desativado');
    updateSleepUI();
  }

  function fadeOutAndPause() {
    const startVol = $audio.volume;
    let step = 0;
    const steps = 16;
    const interval = setInterval(() => {
      step++;
      $audio.volume = Math.max(0, startVol * (1 - step / steps));
      if (step >= steps) {
        clearInterval(interval);
        $audio.pause();
        $audio.volume = startVol;
        state.sleepMode = 'off';
        clearSleepTimer();
        updateSleepUI();
      }
    }, 125);
  }

  function updateSleepUI() {
    const labels = { off: 'Timer', end: 'Fim', '15': '15m', '30': '30m' };
    $utilSleepLabel.textContent = labels[state.sleepMode] || 'Timer';
    $utilSleep.classList.toggle('active', state.sleepMode !== 'off');
  }

  // --- Audio Playback Engine ---
  function getAdjacentTrack(delta) {
    if (!state.currentVariant || !state.currentTrack) return null;
    const idx = state.currentVariant.tracks.findIndex((t) => t.id === state.currentTrack.id);
    if (idx === -1) return null;
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= state.currentVariant.tracks.length) return null;
    return state.currentVariant.tracks[nextIdx];
  }

  function applyTrackVisualsToPlayer(track, course, variant) {
    $playerBackdrop.style.background = `radial-gradient(circle at 50% 30%, ${course.theme.accent}42, #0d131a 68%)`;
    $breathingOrb.style.setProperty('--orb-from', course.theme.orbFrom);
    $breathingOrb.style.setProperty('--orb-to', course.theme.orbTo);
    $breathingOrb.style.setProperty('--orb-glow', course.theme.accent + '66');
    $playerSlider.style.setProperty('--slider-accent', course.theme.accent);
    $orbEmblem.innerHTML = getMotifSvg(course.theme.motif);

    $playerCourseName.textContent = course.title;
    $playerTrackTitle.textContent = track.title;
    $playerTrackSub.textContent = [
      track.artist || course.artist || 'Meditação guiada',
      variant ? variant.label : null,
    ]
      .filter(Boolean)
      .join(' • ');

    $miniOrb.style.background = `linear-gradient(135deg, ${course.theme.orbFrom}, ${course.theme.orbTo})`;
    $miniTitle.textContent = track.title;
    $miniSub.textContent = course.title;

    updatePlayerSourceUI();
    updatePlayerDownloadButton();
    updatePlayerCompleteButton();
    updateSleepUI();
    $utilSpeedLabel.textContent = formatRate(state.prefs.playbackRate || 1.0);

    $miniPlayer.classList.remove('hidden');
    $shell.classList.add('has-mini');
  }

  async function playTrack(track, course, variant, { openPlayer = true, startFromBeginning = false } = {}) {
    if (!track || !course) return;

    saveCurrentAudioPosition(true);

    $completionOverlay.classList.add('hidden');
    state.currentTrack = track;
    state.currentCourse = course;
    state.currentVariant = variant || getActiveVariant(course);
    state.autoCompletedCurrent = Boolean(state.progress.completed[track.id]);

    state.progress.lastCourseId = course.id;
    state.progress.lastTrackId = track.id;
    if (state.currentVariant) {
      state.progress.lastVariantByCourse[course.id] = state.currentVariant.id;
    }
    saveProgress();

    const savedPos = !startFromBeginning ? state.progress.positions[track.id] : null;
    const resumeTarget =
      savedPos && savedPos.time > 15 && (!savedPos.duration || savedPos.time < savedPos.duration - 20)
        ? savedPos.time
        : 0;

    if (IS_NATIVE) {
      state.currentSource = 'offline';
      state.nativeCurrentTime = resumeTarget;
      state.nativeDuration = track.duration || 0;
      state.nativePlaying = true;
      applyTrackVisualsToPlayer(track, course, state.currentVariant);
      updateTimeUI();
      updatePlayButtons();
      if (openPlayer) openPlayerSheet(false);
      render();

      const tracks = state.currentVariant ? state.currentVariant.tracks : [track];
      const idx = Math.max(0, tracks.findIndex((t) => t.id === track.id));
      const enrichedQueue = tracks.map((t) => ({
        id: t.id,
        courseId: course.id,
        courseTitle: course.title,
        title: t.title,
        artist: t.artist || course.artist || '',
        duration: t.duration || 0,
        nativeUri: t.nativeUri || t.audioUrl,
        isContentUri: Boolean(t.isContentUri),
        gradFrom: course.theme.gradFrom,
        gradTo: course.theme.gradTo,
        accent: course.theme.accent,
        orbFrom: course.theme.orbFrom,
        orbTo: course.theme.orbTo,
      }));
      window.SerenoNative.playQueue(
        JSON.stringify(enrichedQueue),
        idx,
        resumeTarget,
        state.prefs.playbackRate || 1.0
      );
      return;
    }

    // --- Web PWA Playback ---
    if (state.currentBlobUrl) {
      URL.revokeObjectURL(state.currentBlobUrl);
      state.currentBlobUrl = null;
    }

    let srcUrl = null;
    try {
      const blob = await window.SerenoDB.getTrackBlob(track.id);
      if (blob) {
        state.currentBlobUrl = URL.createObjectURL(blob);
        srcUrl = state.currentBlobUrl;
        state.currentSource = 'offline';
      }
    } catch {
      // Fall back to Wi-Fi
    }

    if (!srcUrl) {
      if (!navigator.onLine && !state.onlineToServer) {
        showToast('Sessão não baixada. Conecte ao Wi-Fi do PC para ouvir ou baixar.');
        return;
      }
      srcUrl = track.audioUrl;
      state.currentSource = 'wifi';
    }

    applyTrackVisualsToPlayer(track, course, state.currentVariant);

    $audio.src = srcUrl;
    $audio.playbackRate = state.prefs.playbackRate || 1.0;

    const applyResume = () => {
      if (resumeTarget > 0 && Number.isFinite($audio.duration) && resumeTarget < $audio.duration - 10) {
        $audio.currentTime = resumeTarget;
      }
      updateTimeUI();
      updateMediaPositionState();
    };
    $audio.addEventListener('loadedmetadata', applyResume, { once: true });

    if (openPlayer) openPlayerSheet(false);

    updateMediaSession();
    render();

    try {
      await $audio.play();
    } catch {
      updatePlayButtons();
    }
  }

  function playAdjacent(delta) {
    const target = getAdjacentTrack(delta);
    if (!target) {
      showToast(delta > 0 ? 'Esta é a última sessão do curso.' : 'Esta é a primeira sessão do curso.');
      return;
    }
    playTrack(target, state.currentCourse, state.currentVariant, {
      openPlayer: state.playerOpen,
      startFromBeginning: true,
    });
  }

  function togglePlayPause() {
    if (!state.currentTrack) return;
    if (IS_NATIVE) {
      if (state.nativePlaying) window.SerenoNative.pause();
      else window.SerenoNative.resume();
      return;
    }
    if ($audio.paused) {
      $audio.play().catch(() => showToast('Não foi possível reproduzir o áudio.'));
    } else {
      $audio.pause();
    }
  }

  function seekTo(sec) {
    if (IS_NATIVE) {
      const dur = getAudioDuration();
      const clamped = Math.max(0, dur > 0 ? Math.min(dur, sec) : sec);
      state.nativeCurrentTime = clamped;
      window.SerenoNative.seekTo(clamped);
      updateTimeUI();
      return;
    }
    if (!Number.isFinite($audio.duration) || $audio.duration <= 0) return;
    $audio.currentTime = Math.max(0, Math.min($audio.duration, sec));
    updateTimeUI();
    updateMediaPositionState();
  }

  function openPlayerSheet(fromHistory = false) {
    if (!IS_NATIVE && !state.playerOpen && !fromHistory) {
      try {
        history.pushState({ serenoView: 'player', courseId: state.selectedCourseId }, '');
      } catch {
        // Ignore
      }
    }
    state.playerOpen = true;
    $playerSheet.classList.remove('hidden');
    $playerSheet.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closePlayerSheet(fromHistory = false) {
    const wasOpen = state.playerOpen;
    state.playerOpen = false;
    $playerSheet.classList.add('hidden');
    $playerSheet.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (!IS_NATIVE && wasOpen && !fromHistory && history.state && history.state.serenoView === 'player') {
      history.back();
    }
  }

  function updatePlayerSourceUI() {
    if (IS_NATIVE) {
      $playerSourcePill.textContent = 'No celular • Offline';
      $playerSourcePill.classList.add('offline');
      return;
    }
    const isOff = state.currentSource === 'offline';
    $playerSourcePill.textContent = isOff ? 'Offline (no celular)' : 'Wi-Fi (PC)';
    $playerSourcePill.classList.toggle('offline', isOff);
  }

  function updatePlayerDownloadButton() {
    if (IS_NATIVE || !state.currentTrack) return;
    const isOff = state.offlineMap.has(state.currentTrack.id);
    const isBusy = state.downloadingTrackIds.has(state.currentTrack.id);
    if (isBusy) {
      $playerDownloadBtn.innerHTML = ICONS.spinner;
      $playerDownloadBtn.classList.add('spinning');
      $playerDownloadBtn.title = 'Baixando...';
    } else if (isOff) {
      $playerDownloadBtn.innerHTML = ICONS.offlineOk;
      $playerDownloadBtn.classList.remove('spinning');
      $playerDownloadBtn.style.color = '#7ee3a8';
      $playerDownloadBtn.title = 'Salvo offline';
    } else {
      $playerDownloadBtn.innerHTML = ICONS.download;
      $playerDownloadBtn.classList.remove('spinning');
      $playerDownloadBtn.style.color = '#f4f1eb';
      $playerDownloadBtn.title = 'Baixar sessão offline';
    }
  }

  function updatePlayerCompleteButton() {
    if (!state.currentTrack) return;
    const done = Boolean(state.progress.completed[state.currentTrack.id]);
    $utilComplete.classList.toggle('active', done);
    $utilCompleteLabel.textContent = done ? 'Concluído' : 'Concluir';
  }

  function updatePlayButtons() {
    const playing = isAudioPlaying();
    $btnPlayMain.innerHTML = playing ? ICONS.pause : ICONS.play;
    $miniPlay.innerHTML = playing ? ICONS.pause : ICONS.play;
    $breathingOrb.classList.toggle('playing', playing);
    if (!IS_NATIVE && 'mediaSession' in navigator) {
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    }
    syncWakeLock();
  }

  function updateTimeUI() {
    const cur = getAudioCurrentTime();
    const dur = getAudioDuration();
    const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;

    if (!state.isSeeking) {
      $playerSlider.max = dur || 100;
      $playerSlider.value = cur;
      $playerSlider.style.setProperty('--seek-pct', pct.toFixed(2) + '%');
    }
    $playerTimeCur.textContent = formatTime(cur);
    $playerTimeRem.textContent = dur > 0 ? '-' + formatTime(Math.max(0, dur - cur)) : '-00:00';
    $miniFill.style.width = pct.toFixed(2) + '%';
  }

  function saveCurrentAudioPosition(force = false) {
    if (!state.currentTrack) return;
    const now = Date.now();
    if (!force && now - state.lastPosSaveAt < 5000) return;
    state.lastPosSaveAt = now;

    const cur = getAudioCurrentTime();
    const dur = getAudioDuration();

    if (cur > 10 && (!dur || cur < dur - 15)) {
      state.progress.positions[state.currentTrack.id] = {
        time: Math.floor(cur),
        duration: Math.floor(dur),
        updatedAt: now,
      };
      saveProgress();
    } else if (state.progress.positions[state.currentTrack.id]) {
      delete state.progress.positions[state.currentTrack.id];
      saveProgress();
    }
  }

  function checkAutoComplete() {
    const cur = getAudioCurrentTime();
    const dur = getAudioDuration();
    if (
      state.prefs.autoComplete &&
      !state.autoCompletedCurrent &&
      state.currentTrack &&
      state.currentCourse &&
      dur > 30 &&
      cur / dur >= 0.85
    ) {
      state.autoCompletedCurrent = true;
      recordCompletion(state.currentTrack, state.currentCourse, { showOverlay: false });
      showToast(`${state.currentTrack.title} concluído!`);
    }
  }

  // --- Native Bridge Global Callbacks ---
  window.onNativeToast = function (msg) {
    showToast(msg);
  };

  window.onNativeLibrary = function (lib) {
    const prevCount = state.library?.stats?.trackCount || 0;
    const wasManual = state.manualScanRequested;
    state.manualScanRequested = false;
    state.syncing = false;
    state.library = lib;
    state.nativeHasSafFolder = Boolean(lib && lib.hasSafFolder);
    state.nativeFolderName = (lib && lib.folderName) || '';
    saveJson(STORAGE_KEYS.LIBRARY, lib);
    updateNavBadge();
    render();
    if (lib && lib.stats && lib.stats.trackCount > 0) {
      if (wasManual || (prevCount > 0 && lib.stats.trackCount !== prevCount)) {
        showToast(`${lib.stats.courseCount} cursos • ${lib.stats.trackCount} sessões prontos offline!`);
      }
    } else if (wasManual) {
      showToast('Nenhum arquivo de áudio encontrado na pasta selecionada.');
    }
    if (!state.nativeSyncDone && IS_NATIVE && window.SerenoNative.requestPlaybackSync) {
      state.nativeSyncDone = true;
      window.SerenoNative.requestPlaybackSync();
    }
  };

  window.onNativeAudioEvent = function (ev) {
    if (!ev) return;

    if (ev.type === 'error') {
      state.nativePlaying = false;
      updatePlayButtons();
      showToast(ev.message || 'Erro ao reproduzir áudio.');
      return;
    }

    if (ev.type === 'sleep') {
      state.sleepMode = ev.sleepMode || 'off';
      updateSleepUI();
      return;
    }

    if (ev.active === false) {
      return;
    }

    // Sync active track if changed from Android lock screen / notification / Bluetooth
    if (ev.trackId && (!state.currentTrack || state.currentTrack.id !== ev.trackId)) {
      const found = getAllTracks().find((x) => x.track.id === ev.trackId);
      if (found) {
        state.currentTrack = found.track;
        state.currentCourse = found.course;
        state.currentVariant = found.variant;
        state.autoCompletedCurrent = Boolean(state.progress.completed[found.track.id]);
        state.progress.lastCourseId = found.course.id;
        state.progress.lastTrackId = found.track.id;
        saveProgress();
        applyTrackVisualsToPlayer(found.track, found.course, found.variant);
      }
    }

    state.nativePlaying = Boolean(ev.isPlaying);
    if (Number.isFinite(ev.currentTime)) state.nativeCurrentTime = ev.currentTime;
    if (Number.isFinite(ev.duration) && ev.duration > 0) state.nativeDuration = ev.duration;
    if (ev.sleepMode) {
      state.sleepMode = ev.sleepMode;
      updateSleepUI();
    }

    updateTimeUI();
    updatePlayButtons();

    if (ev.type === 'timeupdate') {
      saveCurrentAudioPosition(false);
      checkAutoComplete();
    } else if (ev.type === 'pause') {
      saveCurrentAudioPosition(true);
      render();
    } else if (ev.type === 'play' || ev.type === 'trackloaded' || ev.type === 'sync') {
      render();
    } else if (ev.type === 'ended') {
      const targetTrack =
        (ev.trackId && getAllTracks().find((x) => x.track.id === ev.trackId)) ||
        (state.currentTrack ? { track: state.currentTrack, course: state.currentCourse } : null);
      if (targetTrack && targetTrack.track && targetTrack.course) {
        const alreadyLogged =
          state.currentTrack &&
          state.currentTrack.id === targetTrack.track.id &&
          state.autoCompletedCurrent;
        if (!alreadyLogged) {
          state.autoCompletedCurrent = true;
          recordCompletion(targetTrack.track, targetTrack.course, { showOverlay: state.playerOpen });
        } else if (state.playerOpen) {
          showCompletionOverlay(targetTrack.track, targetTrack.course);
        }
      }
    }
  };

  window.onNativeBackupImported = function (jsonStr) {
    applyImportedBackupJson(jsonStr);
  };

  window.onNativePcLibrary = function (lib, errorMsg) {
    state.pcConnecting = false;
    if (errorMsg || !lib) {
      showToast(errorMsg || 'Não foi possível conectar ao PC. Confira se o servidor está aberto.');
      render();
      return;
    }
    state.pcRemoteLibrary = lib;
    showToast(`PC conectado! ${lib.stats.courseCount} cursos encontrados.`);
    render();
  };

  window.onNativeWifiProgress = function (prog) {
    state.pcDownloadProgress = prog;
    if (document.getElementById('course-dl-fill')) {
      updateDownloadProgressDOM();
    } else if (state.tab === 'offline' && !state.selectedCourseId) {
      render();
    }
  };

  window.onNativeWifiComplete = function (res) {
    state.pcDownloadProgress = null;
    if (res && res.error) {
      showToast('Erro no download: ' + res.error);
    } else if (res && res.cancelled) {
      showToast(`Download pausado (${res.downloadedCount || 0} sessões salvas).`);
    } else {
      showToast('Curso salvo no celular! Pronto para usar 100% offline.');
    }
    render();
  };

  window.onNativeOtaEvent = function (ev) {
    state.otaChecking = false;
    try {
      if (IS_NATIVE && window.SerenoNative.getOtaStatus) {
        state.otaStatus = JSON.parse(window.SerenoNative.getOtaStatus());
      }
    } catch {
      // Ignore
    }
    if (!ev) {
      render();
      return;
    }
    if (ev.status === 'ready') {
      state.otaReadyInfo = {
        versionName: ev.versionName || 'nova',
        bundleVersion: ev.bundleVersion,
        notes: ev.notes || '',
      };
      showToast(`Nova versão do Solace (v${state.otaReadyInfo.versionName}) pronta!`, 4000);
    } else if (ev.status === 'up_to_date' && ev.manual) {
      showToast(`Solace já está atualizado (v${ev.versionName || 'atual'}).`);
    } else if (ev.status === 'apk_required') {
      showToast(ev.message || 'Nova versão disponível (requer atualizar o Solace.apk).', 4200);
    } else if (ev.status === 'error' && ev.manual) {
      showToast('Sem conexão ou repositório ainda não publicado.');
    }
    render();
  };

  window.serenoHandleBack = function () {
    if (!$completionOverlay.classList.contains('hidden')) {
      saveCompletionNote();
      $completionOverlay.classList.add('hidden');
      return 'handled';
    }
    if (state.playerOpen) {
      closePlayerSheet(true);
      return 'handled';
    }
    if (state.selectedCourseId) {
      state.selectedCourseId = null;
      scrollToTop();
      render();
      return 'handled';
    }
    if (state.tab !== 'home') {
      state.tab = 'home';
      scrollToTop();
      render();
      return 'handled';
    }
    return 'exit';
  };

  // --- Web Audio Element Listeners (Web PWA only) ---
  if (!IS_NATIVE) {
    $audio.addEventListener('play', () => {
      updatePlayButtons();
      updateMediaPositionState();
      render();
    });

    $audio.addEventListener('pause', () => {
      saveCurrentAudioPosition(true);
      updatePlayButtons();
      updateMediaPositionState();
      render();
    });

    $audio.addEventListener('timeupdate', () => {
      updateTimeUI();
      saveCurrentAudioPosition(false);
      checkAutoComplete();
    });

    $audio.addEventListener('ended', () => {
      updatePlayButtons();
      if (state.currentTrack && state.currentCourse) {
        if (!state.autoCompletedCurrent) {
          state.autoCompletedCurrent = true;
          recordCompletion(state.currentTrack, state.currentCourse, { showOverlay: true });
        } else {
          showCompletionOverlay(state.currentTrack, state.currentCourse);
        }
      }
      if (state.sleepMode === 'end') {
        state.sleepMode = 'off';
        updateSleepUI();
      }
    });

    $audio.addEventListener('error', () => {
      if (state.currentSource === 'wifi') {
        showToast('Erro ao carregar áudio pelo Wi-Fi. Verifique se o servidor no PC está aberto.');
      } else {
        showToast('Erro ao reproduzir áudio offline.');
      }
      updatePlayButtons();
    });
  }

  window.addEventListener('beforeunload', () => saveCurrentAudioPosition(true));

  // --- Player UI Controls ---
  $miniExpand.addEventListener('click', (e) => {
    if (e.target.closest('#mini-play-btn')) return;
    openPlayerSheet(false);
  });
  $miniPlay.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePlayPause();
  });

  $playerClose.addEventListener('click', () => closePlayerSheet(false));
  $btnPlayMain.addEventListener('click', togglePlayPause);
  $btnBack15.addEventListener('click', () => {
    if (IS_NATIVE) window.SerenoNative.skipBy(-15);
    else seekTo(($audio.currentTime || 0) - 15);
  });
  $btnFwd15.addEventListener('click', () => {
    if (IS_NATIVE) window.SerenoNative.skipBy(15);
    else seekTo(($audio.currentTime || 0) + 15);
  });
  $btnPrev.addEventListener('click', () => playAdjacent(-1));
  $btnNext.addEventListener('click', () => playAdjacent(1));

  $playerSlider.addEventListener('input', () => {
    state.isSeeking = true;
    const val = Number($playerSlider.value);
    const max = Number($playerSlider.max) || 100;
    const pct = max > 0 ? (val / max) * 100 : 0;
    $playerSlider.style.setProperty('--seek-pct', pct.toFixed(2) + '%');
    $playerTimeCur.textContent = formatTime(val);
    $playerTimeRem.textContent = '-' + formatTime(Math.max(0, max - val));
  });

  $playerSlider.addEventListener('change', () => {
    state.isSeeking = false;
    seekTo(Number($playerSlider.value));
  });

  ['pointerup', 'touchend', 'touchcancel', 'blur'].forEach((evt) => {
    $playerSlider.addEventListener(evt, () => {
      if (state.isSeeking) {
        state.isSeeking = false;
        seekTo(Number($playerSlider.value));
      }
    });
  });

  $playerDownloadBtn.addEventListener('click', () => {
    if (IS_NATIVE || !state.currentTrack || !state.currentCourse || !state.currentVariant) return;
    if (state.offlineMap.has(state.currentTrack.id)) {
      if (confirm(`Remover "${state.currentTrack.title}" do armazenamento offline?`)) {
        deleteSingleTrackOffline(state.currentTrack);
      }
    } else {
      downloadSingleTrack(state.currentTrack, state.currentCourse, state.currentVariant);
    }
  });

  $utilComplete.addEventListener('click', () => {
    if (!state.currentTrack || !state.currentCourse) return;
    toggleTrackCompletedManual(state.currentTrack, state.currentCourse);
  });

  $utilSleep.addEventListener('click', cycleSleepTimer);

  $utilWake.addEventListener('click', () => {
    if (!IS_NATIVE && !('wakeLock' in navigator)) {
      showToast('Seu navegador não suporta manter a tela ativa neste modo.');
      return;
    }
    state.wakeLockEnabled = !state.wakeLockEnabled;
    $utilWake.classList.toggle('active', state.wakeLockEnabled);
    syncWakeLock();
    showToast(
      state.wakeLockEnabled
        ? 'Tela permanecerá acesa durante a sessão'
        : 'Tela liberada para bloquear normalmente'
    );
  });

  $utilSpeed.addEventListener('click', () => {
    const speeds = [0.9, 1.0, 1.1, 1.25];
    const idx = speeds.findIndex((s) => Math.abs(s - state.prefs.playbackRate) < 0.02);
    const next = speeds[(idx + 1) % speeds.length];
    state.prefs.playbackRate = next;
    if (IS_NATIVE) {
      window.SerenoNative.setSpeed(next);
    } else {
      $audio.playbackRate = next;
      updateMediaPositionState();
    }
    $utilSpeedLabel.textContent = formatRate(next);
    savePrefs();
  });

  function saveCompletionNote() {
    const text = $completionNote.value.trim();
    if (
      text &&
      state.lastCompletionHistoryIdx >= 0 &&
      state.progress.history[state.lastCompletionHistoryIdx]
    ) {
      state.progress.history[state.lastCompletionHistoryIdx].note = text;
      saveProgress();
    }
  }

  $completionNextBtn.addEventListener('click', () => {
    saveCompletionNote();
    $completionOverlay.classList.add('hidden');
    playAdjacent(1);
  });

  $completionDoneBtn.addEventListener('click', () => {
    saveCompletionNote();
    $completionOverlay.classList.add('hidden');
    closePlayerSheet(false);
  });

  // --- Backup & Restore ---
  function exportBackup() {
    const payload = {
      app: 'Solace',
      version: 1,
      exportedAt: new Date().toISOString(),
      progress: state.progress,
      prefs: state.prefs,
    };
    const jsonStr = JSON.stringify(payload, null, 2);
    const filename = `solace-backup-${localDateKey()}.json`;

    if (IS_NATIVE) {
      window.SerenoNative.exportBackup(filename, jsonStr);
      return;
    }

    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup salvo nos Downloads do celular!');
  }

  function isPlainObject(val) {
    return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
  }

  function applyImportedBackupJson(rawText) {
    try {
      const parsed = JSON.parse(String(rawText));
      if (!parsed || !isPlainObject(parsed.progress)) throw new Error('Formato inválido');
      const p = parsed.progress;
      state.progress = {
        completed: isPlainObject(p.completed) ? p.completed : {},
        positions: isPlainObject(p.positions) ? p.positions : {},
        history: Array.isArray(p.history) ? p.history : [],
        lastCourseId: typeof p.lastCourseId === 'string' ? p.lastCourseId : null,
        lastVariantByCourse: isPlainObject(p.lastVariantByCourse) ? p.lastVariantByCourse : {},
        lastTrackId: typeof p.lastTrackId === 'string' ? p.lastTrackId : null,
      };
      if (isPlainObject(parsed.prefs)) {
        state.prefs = Object.assign({}, defaultPrefs, parsed.prefs);
        applyTheme();
      }
      saveProgress();
      savePrefs();
      showToast('Progresso restaurado com sucesso!');
      render();
    } catch {
      showToast('Arquivo de backup inválido.');
    }
  }

  $backupInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      applyImportedBackupJson(reader.result);
      $backupInput.value = '';
    };
    reader.readAsText(file);
  });

  // --- View Renderers ---
  function renderGreetingHeader() {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
    const dateStr = new Intl.DateTimeFormat('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    }).format(new Date());

    if (IS_NATIVE) {
      return `
        <header class="page-header">
          <div>
            <div class="greeting-date">${escapeHtml(dateStr)}</div>
            <h1 class="page-title">${greeting}</h1>
          </div>
          <button class="status-pill online" data-action="sync-force" type="button" title="Re-escanear pasta">
            <span class="status-dot"></span>
            <span>${state.syncing ? 'Lendo...' : 'Offline • Local'}</span>
          </button>
        </header>
      `;
    }

    const pillClass = state.onlineToServer ? 'online' : 'offline';
    const pillLabel = state.onlineToServer ? 'Wi-Fi • PC' : 'Modo Offline';

    return `
      <header class="page-header">
        <div>
          <div class="greeting-date">${escapeHtml(dateStr)}</div>
          <h1 class="page-title">${greeting}</h1>
        </div>
        <button class="status-pill ${pillClass}" data-action="sync" type="button" title="Sincronizar com o PC">
          <span class="status-dot"></span>
          <span>${pillLabel}</span>
        </button>
      </header>
    `;
  }

  function renderCourseCard(course) {
    const cs = getCourseStats(course);
    let offClass = 'none';
    let offLabel = formatBytes(course.totalBytes);
    if (IS_NATIVE) {
      offClass = 'full';
      offLabel = '✓ No celular';
    } else if (cs.isFullyOffline) {
      offClass = 'full';
      offLabel = '✓ Offline';
    } else if (cs.offlineCount > 0) {
      offClass = 'partial';
      offLabel = `${cs.offlineCount}/${cs.total} offline`;
    }

    const durationSummary = cs.variant
      ? formatDurationLabel(cs.variant.totalDuration / Math.max(1, cs.total))
      : '10 min';

    return `
      <button class="course-card" data-open-course="${escapeHtml(course.id)}" type="button">
        <div class="course-emblem" style="background: linear-gradient(135deg, ${course.theme.gradFrom}, ${course.theme.gradTo}); color: ${course.theme.orbFrom}; border: 1px solid ${course.theme.accent}35;">
          ${getMotifSvg(course.theme.motif)}
        </div>
        <div class="course-body">
          <div class="course-top-row">
            <div class="course-name">${escapeHtml(course.title)}</div>
            <span class="offline-chip ${offClass}">${offLabel}</span>
          </div>
          <div class="course-meta">
            ${cs.total} sessões • ~${durationSummary}${course.artist ? ' • ' + escapeHtml(course.artist) : ''}
          </div>
          <div class="course-progress-row">
            <div class="progress-track surface">
              <div class="progress-fill" style="width:${cs.percent}%; background:${course.theme.accent};"></div>
            </div>
            <span class="course-progress-label">${cs.completedCount}/${cs.total}</span>
          </div>
        </div>
      </button>
    `;
  }

  function renderHomeView() {
    const courses = getCourses();
    const stats = computeStats();
    const hero = getHeroRecommendation();
    const needsSetupBanner =
      !IS_NATIVE && !window.isSecureContext && !state.isStandalone && !state.prefs.dismissedSetupBanner;

    let setupHtml = '';
    if (IS_NATIVE && state.otaReadyInfo) {
      setupHtml = `
        <div class="setup-banner" style="background:linear-gradient(135deg, var(--accent-bg), rgba(99,199,141,0.12)); border-color:rgba(79,184,176,0.4);">
          <div class="setup-banner-body">
            <div class="setup-banner-title">Atualização v${escapeHtml(state.otaReadyInfo.versionName)} pronta</div>
            <div class="setup-banner-text">${escapeHtml(state.otaReadyInfo.notes || 'Nova melhoria de interface baixada em segundo plano.')}</div>
          </div>
          <button class="setup-banner-btn" style="background:var(--accent); color:#0b161a;" data-action="apply-ota" type="button">Aplicar</button>
        </div>
      `;
    } else if (needsSetupBanner) {
      setupHtml = `
        <div class="setup-banner">
          <div class="setup-banner-body">
            <div class="setup-banner-title">Ative o app offline no Android (1x)</div>
            <div class="setup-banner-text">Faça um ajuste rápido de 15s no Chrome para instalar na tela inicial e usar sem o PC ligado.</div>
          </div>
          <button class="setup-banner-btn" data-goto-tab="offline" type="button">Ver passo</button>
        </div>
      `;
    }

    let heroHtml = '';
    if (hero && hero.track) {
      const cs = getCourseStats(hero.course, hero.variant);
      const isOff = isTrackOffline(hero.track.id);
      const actionLabel = hero.isResume
        ? `Retomar de ${formatTime(hero.resumeTime)}`
        : cs.completedCount === 0
        ? 'Começar agora'
        : 'Meditar agora';
      const durText = hero.track.duration ? formatDurationLabel(hero.track.duration) : '10 min';

      heroHtml = `
        <section class="hero-card" style="background: linear-gradient(145deg, ${hero.course.theme.gradFrom}, ${hero.course.theme.gradTo});">
          <div class="hero-motif" style="color:${hero.course.theme.orbFrom};">${getMotifSvg(hero.course.theme.motif)}</div>
          <div class="hero-eyebrow">
            <span>${hero.isResume ? 'Em andamento' : 'Sua próxima prática'}</span>
            <span class="hero-badge">${isOff ? 'Offline' : 'Wi-Fi'}</span>
          </div>
          <div class="hero-course">${escapeHtml(hero.course.title)}</div>
          <div class="hero-session">${escapeHtml(hero.track.title)} • ${durText}</div>
          <div class="hero-progress-row">
            <div class="progress-track">
              <div class="progress-fill" style="width:${cs.percent}%; background:${hero.course.theme.orbFrom};"></div>
            </div>
            <span class="hero-progress-text">${cs.completedCount}/${cs.total} dias</span>
          </div>
          <div class="hero-actions">
            <button class="btn-hero-play" data-play-hero="1" type="button">
              <span style="width:18px;height:18px;display:inline-flex;">${ICONS.play}</span>
              <span>${actionLabel}</span>
            </button>
            <button class="btn-hero-secondary" data-open-course="${escapeHtml(hero.course.id)}" type="button">Ver dias</button>
          </div>
        </section>
      `;
    } else if (IS_NATIVE) {
      heroHtml = `
        <div class="card" style="padding:22px 18px; text-align:center;">
          <div style="width:56px;height:56px;border-radius:18px;margin:0 auto 14px;display:grid;place-items:center;background:var(--accent-bg);color:var(--accent-strong);">
            <span style="width:28px;height:28px;">${ICONS.folder}</span>
          </div>
          <h2 style="font-size:1.18rem; margin-bottom:6px;">Adicione suas meditações</h2>
          <p style="font-size:0.86rem; color:var(--text-secondary); line-height:1.5; margin-bottom:16px;">
            Copie suas pastas de áudios de meditação para o celular pelo cabo USB e selecione a pasta abaixo — ou baixe direto do PC pelo Wi-Fi.
          </p>
          <div style="display:flex; flex-direction:column; gap:10px;">
            <button class="btn-primary" style="width:100%;" data-action="pick-folder" type="button">Escolher pasta no celular</button>
            <button class="btn-secondary" style="width:100%;" data-goto-tab="offline" type="button">Baixar do PC pelo Wi-Fi (sem cabo)</button>
          </div>
        </div>
      `;
    } else {
      heroHtml = `
        <div class="card empty-state">
          <h3>Conecte ao PC para sincronizar seus cursos</h3>
          <p>Inicie o servidor no computador (mesmo Wi-Fi) e toque em sincronizar para carregar suas meditações.</p>
          <div style="margin-top:14px;">
            <button class="btn-primary" data-action="sync" type="button">Sincronizar agora</button>
          </div>
        </div>
      `;
    }

    const weekDots = stats.week
      .map(
        (d) => `
          <div class="week-day">
            <span class="week-day-label">${d.letter}</span>
            <span class="week-dot ${d.done ? 'done' : ''} ${d.isToday ? 'today' : ''}">
              ${d.done ? '✓' : ''}
            </span>
          </div>
        `
      )
      .join('');

    const totalTimeDisplay =
      stats.totalMinutes >= 60
        ? `${Math.floor(stats.totalMinutes / 60)}h${stats.totalMinutes % 60 ? ' ' + (stats.totalMinutes % 60) + 'm' : ''}`
        : `${stats.totalMinutes} min`;

    return `
      ${renderGreetingHeader()}
      ${setupHtml}
      ${heroHtml}

      <section class="card">
        <div class="stats-grid">
          <div class="stat-tile">
            <div class="stat-value ${stats.currentStreak > 0 ? 'streak-hot' : ''}">
              ${stats.currentStreak > 0 ? '🔥 ' : ''}${stats.currentStreak}
            </div>
            <div class="stat-label">${stats.currentStreak === 1 ? 'Dia seguido' : 'Dias seguidos'}</div>
          </div>
          <div class="stat-tile">
            <div class="stat-value">${stats.completedUniqueCount}</div>
            <div class="stat-label">Concluídas</div>
          </div>
          <div class="stat-tile">
            <div class="stat-value">${totalTimeDisplay}</div>
            <div class="stat-label">Meditados</div>
          </div>
        </div>
        <div class="week-row" aria-label="Últimos 7 dias">
          ${weekDots}
        </div>
      </section>

      ${
        courses.length > 0
          ? `
            <div class="section-head">
              <h2 class="section-title">Seus cursos</h2>
              <button class="section-link" data-goto-tab="courses" type="button">Ver todos</button>
            </div>
            <div class="course-list">
              ${courses.map(renderCourseCard).join('')}
            </div>
          `
          : ''
      }
    `;
  }

  function renderFilteredCoursesMarkup() {
    const courses = getCourses();
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = courses.filter((c) => {
      if (q) {
        const hay = `${c.title} ${c.artist || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const cs = getCourseStats(c);
      if (state.courseFilter === 'active') return cs.completedCount > 0 && cs.completedCount < cs.total;
      if (state.courseFilter === 'offline') return cs.offlineCount > 0;
      if (state.courseFilter === 'done') return cs.total > 0 && cs.completedCount === cs.total;
      return true;
    });

    return filtered.length > 0
      ? `<div class="course-list">${filtered.map(renderCourseCard).join('')}</div>`
      : `<div class="card empty-state"><h3>Nenhum curso encontrado</h3><p>${
          IS_NATIVE
            ? 'Vá na aba Arquivos para selecionar a pasta com seus MP3s no celular.'
            : 'Tente outro filtro ou sincronize com a pasta do PC.'
        }</p></div>`;
  }

  function renderCoursesView() {
    const filters = IS_NATIVE
      ? [
          { id: 'all', label: 'Todos' },
          { id: 'active', label: 'Em andamento' },
          { id: 'done', label: 'Concluídos' },
        ]
      : [
          { id: 'all', label: 'Todos' },
          { id: 'active', label: 'Em andamento' },
          { id: 'offline', label: 'Baixados offline' },
          { id: 'done', label: 'Concluídos' },
        ];

    return `
      <header class="page-header">
        <div>
          <div class="greeting-date">Biblioteca</div>
          <h1 class="page-title">Cursos</h1>
        </div>
        <button class="sync-icon-btn ${state.syncing ? 'spinning' : ''}" data-action="sync-force" type="button" title="Re-escanear pastas" aria-label="Sincronizar pastas">
          ${ICONS.sync}
        </button>
      </header>

      <div class="search-row">
        <input id="course-search-input" class="search-input" type="search" placeholder="Buscar curso..." value="${escapeHtml(state.searchQuery)}" />
      </div>

      <div class="filter-chips">
        ${filters
          .map(
            (f) =>
              `<button class="chip-btn ${state.courseFilter === f.id ? 'active' : ''}" data-filter="${f.id}" type="button">${f.label}</button>`
          )
          .join('')}
      </div>

      <div id="courses-results-container">
        ${renderFilteredCoursesMarkup()}
      </div>
    `;
  }

  function renderCourseDetailView(course) {
    const cs = getCourseStats(course);
    const variant = cs.variant;
    const isDownloadingThis =
      !IS_NATIVE && state.activeCourseDownload && state.activeCourseDownload.courseId === course.id;

    let downloadControls = '';
    if (isDownloadingThis) {
      const dl = state.activeCourseDownload;
      const pct = dl.totalBytes > 0 ? Math.min(100, Math.round((dl.loadedBytes / dl.totalBytes) * 100)) : 0;
      downloadControls = `
        <div class="download-banner">
          <div class="download-banner-top">
            <span id="course-dl-text">Baixando ${dl.currentIndex}/${dl.total} (${pct}%) • ${formatBytes(dl.loadedBytes)} / ${formatBytes(dl.totalBytes)}</span>
            <button class="download-cancel-btn" data-action="cancel-dl" type="button">Cancelar</button>
          </div>
          <div class="progress-track">
            <div id="course-dl-fill" class="progress-fill" style="width:${pct}%; background:${course.theme.orbFrom};"></div>
          </div>
        </div>
      `;
    }

    const offlineBtnLabel = cs.isFullyOffline
      ? '✓ Salvo offline'
      : cs.offlineCount > 0
      ? `Baixar restante (${cs.total - cs.offlineCount})`
      : `Baixar offline (${formatBytes(variant ? variant.totalBytes : course.totalBytes)})`;

    const variantTabsHtml =
      course.variants.length > 1
        ? `
          <div class="variant-tabs">
            ${course.variants
              .map(
                (v) =>
                  `<button class="chip-btn ${v.id === variant.id ? 'active' : ''}" data-select-variant="${escapeHtml(v.id)}" type="button">${escapeHtml(v.label)} (${v.trackCount})</button>`
              )
              .join('')}
          </div>
        `
        : '';

    const tracksHtml = (variant ? variant.tracks : [])
      .map((t) => {
        const isDone = Boolean(state.progress.completed[t.id]);
        const isOffline = isTrackOffline(t.id);
        const isDownloadingTrack = !IS_NATIVE && state.downloadingTrackIds.has(t.id);
        const isCurrent = state.currentTrack && state.currentTrack.id === t.id;
        const isPlaying = isCurrent && isAudioPlaying();
        const isNext = !isCurrent && cs.nextTrack && cs.nextTrack.id === t.id && !isDone;
        const savedPos = state.progress.positions[t.id];
        const hasResume =
          savedPos && savedPos.time > 15 && (!savedPos.duration || savedPos.time < savedPos.duration - 20);

        let circleClass = '';
        let circleContent = String(t.dayNumber || t.index);
        if (isCurrent) {
          circleClass = 'playing';
          circleContent = isPlaying
            ? '<span class="eq-bars"><span></span><span></span><span></span></span>'
            : '<span style="width:15px;height:15px;display:inline-flex;">' + ICONS.play + '</span>';
        } else if (isDone) {
          circleClass = 'done';
          circleContent = '<span style="width:16px;height:16px;display:inline-flex;">' + ICONS.check + '</span>';
        } else if (isNext) {
          circleClass = 'next';
        }

        const subParts = [];
        subParts.push(t.duration ? formatTime(t.duration) : '10:00');
        if (!IS_NATIVE && isOffline) subParts.push('<span class="offline-tag">Offline</span>');
        if (hasResume) subParts.push(`<span class="resume-tag">Retomar ${formatTime(savedPos.time)}</span>`);

        return `
          <div class="track-row ${isNext ? 'next-up' : ''} ${isCurrent ? 'playing' : ''}">
            <button class="track-main-tap" data-play-track="${escapeHtml(t.id)}" type="button">
              <div class="day-circle ${circleClass}">${circleContent}</div>
              <div class="track-info">
                <div class="track-title">${escapeHtml(t.title)}</div>
                <div class="track-sub">${subParts.join(' • ')}</div>
              </div>
            </button>
            <div class="track-actions">
              ${
                !IS_NATIVE
                  ? `<button class="tiny-action-btn ${isOffline ? 'is-offline' : ''} ${isDownloadingTrack ? 'is-loading spinning' : ''}" data-dl-track="${escapeHtml(t.id)}" type="button" aria-label="${isOffline ? 'Remover download' : 'Baixar sessão'}">
                      ${isDownloadingTrack ? ICONS.spinner : isOffline ? ICONS.offlineOk : ICONS.download}
                    </button>`
                  : ''
              }
              <button class="tiny-action-btn ${isDone ? 'is-done' : ''}" data-toggle-done="${escapeHtml(t.id)}" type="button" aria-label="${isDone ? 'Desmarcar concluído' : 'Marcar como concluído'}">
                ${ICONS.check}
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    const showRemoveBtn = IS_NATIVE
      ? course.sourceType === 'imported'
      : cs.offlineCount > 0 && !isDownloadingThis;

    return `
      <div class="detail-back-row">
        <button class="back-btn" data-action="close-course" type="button">
          <span style="width:18px;height:18px;display:inline-flex;">${ICONS.back}</span>
          <span>Voltar</span>
        </button>
        ${
          showRemoveBtn
            ? `<button class="btn-danger-soft" data-remove-course-off="${escapeHtml(course.id)}" type="button">${
                IS_NATIVE ? 'Remover importado' : 'Limpar offline'
              }</button>`
            : ''
        }
      </div>

      <section class="detail-hero" style="background: linear-gradient(145deg, ${course.theme.gradFrom}, ${course.theme.gradTo});">
        <div class="hero-motif" style="color:${course.theme.orbFrom};">${getMotifSvg(course.theme.motif)}</div>
        <div class="hero-eyebrow">
          <span>${variant ? escapeHtml(variant.label) : 'Curso'}</span>
          <span class="hero-badge">${cs.completedCount}/${cs.total} concluídas</span>
        </div>
        <h1 class="detail-title">${escapeHtml(course.title)}</h1>
        <p class="detail-sub">
          ${course.artist ? escapeHtml(course.artist) + ' • ' : ''}${cs.total} sessões • ${formatDurationLabel(
      variant ? variant.totalDuration : course.totalDuration
    )} no total
        </p>
        <div class="progress-track">
          <div class="progress-fill" style="width:${cs.percent}%; background:${course.theme.orbFrom};"></div>
        </div>
        <div class="detail-actions">
          <button class="btn-hero-play" data-play-track="${escapeHtml(cs.nextTrack ? cs.nextTrack.id : '')}" type="button">
            <span style="width:18px;height:18px;display:inline-flex;">${ICONS.play}</span>
            <span>${
              cs.completedCount > 0
                ? 'Continuar ' + escapeHtml(cs.nextTrack ? cs.nextTrack.title : '')
                : 'Começar ' + escapeHtml(cs.nextTrack ? cs.nextTrack.title : '')
            }</span>
          </button>
          ${
            !IS_NATIVE && !isDownloadingThis
              ? `<button class="btn-hero-secondary" data-dl-course="${escapeHtml(course.id)}" type="button">${offlineBtnLabel}</button>`
              : ''
          }
        </div>
        ${downloadControls}
      </section>

      ${variantTabsHtml}

      <div class="track-list">
        ${tracksHtml}
      </div>
    `;
  }

  function renderNativeSettingsView() {
    const courses = getCourses();
    const totalTracks = state.library?.stats?.trackCount || 0;
    const totalBytes = state.library?.stats?.totalBytes || 0;
    const dl = state.pcDownloadProgress;

    let remoteHtml = '';
    if (dl) {
      const pct = dl.totalBytes > 0 ? Math.min(100, Math.round((dl.loadedBytes / dl.totalBytes) * 100)) : 0;
      remoteHtml = `
        <div class="download-banner" style="background:var(--bg-soft); border-color:var(--border-strong);">
          <div class="download-banner-top">
            <span id="course-dl-text">Baixando ${dl.currentIndex}/${dl.total} (${pct}%) • ${formatBytes(dl.loadedBytes)} / ${formatBytes(dl.totalBytes)}</span>
            <button class="download-cancel-btn" style="color:var(--danger); background:var(--danger-bg);" data-action="cancel-dl" type="button">Cancelar</button>
          </div>
          <div class="progress-track surface">
            <div id="course-dl-fill" class="progress-fill" style="width:${pct}%;"></div>
          </div>
        </div>
      `;
    } else if (state.pcRemoteLibrary && Array.isArray(state.pcRemoteLibrary.courses)) {
      const localIds = new Set(courses.map((c) => c.id));
      remoteHtml = `
        <div style="margin-top:12px;">
          ${state.pcRemoteLibrary.courses
            .map((rc) => {
              const hasLocal = localIds.has(rc.id);
              return `
                <div class="storage-course-row">
                  <div style="min-width:0; flex:1;">
                    <div style="font-size:0.92rem; font-weight:650;">${escapeHtml(rc.title)}</div>
                    <div style="font-size:0.76rem; color:var(--text-muted); margin-top:2px;">
                      ${rc.trackCount} sessões • ${formatBytes(rc.totalBytes)}${hasLocal ? ' • ✓ Já no celular' : ''}
                    </div>
                  </div>
                  <button class="btn-secondary" style="min-height:38px; padding:0 12px; font-size:0.8rem;" data-wifi-dl="${escapeHtml(rc.id)}" type="button">
                    ${hasLocal ? 'Atualizar' : 'Baixar'}
                  </button>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }

    return `
      <header class="page-header">
        <div>
          <div class="greeting-date">Biblioteca Local e Ajustes</div>
          <h1 class="page-title">Arquivos</h1>
        </div>
      </header>

      <section class="card">
        <h2 class="section-title" style="margin-bottom:8px;">Pasta no celular (USB)</h2>
        <div class="status-list" style="margin-bottom:14px;">
          <div class="status-item">
            <span class="status-item-label">Pasta selecionada</span>
            <span class="status-badge ${state.nativeHasSafFolder ? 'ok' : 'warn'}">${
              state.nativeHasSafFolder ? escapeHtml(state.nativeFolderName || 'Conectada') : 'Nenhuma'
            }</span>
          </div>
          <div class="status-item">
            <span class="status-item-label">Biblioteca detectada</span>
            <span class="status-badge ok">${courses.length} cursos • ${totalTracks} sessões (${formatBytes(totalBytes)})</span>
          </div>
        </div>
        <p style="font-size:0.82rem; color:var(--text-secondary); line-height:1.45; margin-bottom:14px;">
          Sempre que você copiar novas pastas de meditação pelo cabo USB para essa pasta no celular, toque em <strong>Re-escanear</strong>.
        </p>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn-primary" style="flex:1;" data-action="pick-folder" type="button">
            ${state.nativeHasSafFolder ? 'Trocar pasta' : 'Escolher pasta'}
          </button>
          <button class="btn-secondary" style="flex:1;" data-action="sync-force" type="button">
            ${state.syncing ? 'Lendo...' : 'Re-escanear'}
          </button>
        </div>
      </section>

      <section class="card">
        <h2 class="section-title" style="margin-bottom:6px;">Baixar do PC pelo Wi-Fi (opcional)</h2>
        <p style="font-size:0.82rem; color:var(--text-secondary); line-height:1.45; margin-bottom:12px;">
          Se preferir transferir sem cabo USB, abra <strong>Iniciar App de Meditacao.bat</strong> no PC, informe o endereço abaixo e baixe os arquivos diretamente para o app.
        </p>
        <div class="search-row" style="margin-bottom:8px;">
          <input id="pc-url-input" class="search-input" type="url" placeholder="http://192.168.x.x:3333" value="${escapeHtml(state.pcServerUrl)}" />
          <button class="btn-primary" style="min-height:44px; padding:0 14px;" data-action="fetch-pc" type="button">
            ${state.pcConnecting ? '...' : 'Conectar'}
          </button>
        </div>
        ${remoteHtml}
      </section>

      <section class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <h2 class="section-title">Atualizações automáticas</h2>
          <span class="status-badge ${state.otaStatus && state.otaStatus.usingOta ? 'ok' : 'neutral'}">
            v${escapeHtml((state.otaStatus && state.otaStatus.currentVersionName) || '1.2.0')}
          </span>
        </div>
        <p style="font-size:0.82rem; color:var(--text-secondary); line-height:1.45; margin-bottom:12px;">
          Melhorias de visual e novos recursos baixam sozinhos pela internet (~60 KB), sem reinstalar o APK e mantendo seus áudios e progresso intactos.
        </p>
        ${
          state.otaReadyInfo
            ? `<button class="btn-primary" style="width:100%; margin-bottom:8px;" data-action="apply-ota" type="button">Aplicar atualização v${escapeHtml(state.otaReadyInfo.versionName)} agora</button>`
            : ''
        }
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn-secondary" style="flex:1;" data-action="check-ota" type="button">
            ${state.otaChecking ? 'Verificando...' : 'Verificar atualização'}
          </button>
          ${
            state.otaStatus && state.otaStatus.usingOta
              ? `<button class="btn-danger-soft" style="min-height:44px;" data-action="reset-ota" type="button">Versão base</button>`
              : ''
          }
        </div>
      </section>

      <section class="card">
        <h2 class="section-title" style="margin-bottom:10px;">Preferências</h2>
        <div class="pref-row">
          <div>
            <div class="pref-title">Tema Amanhecer (Claro)</div>
            <div class="pref-desc">Alterna entre modo noturno e claro suave</div>
          </div>
          <button class="switch ${state.prefs.theme === 'light' ? 'on' : ''}" data-action="toggle-theme" type="button" aria-label="Alternar tema"></button>
        </div>
        <div class="pref-row">
          <div>
            <div class="pref-title">Auto-concluir em 85%</div>
            <div class="pref-desc">Marca a sessão como concluída automaticamente perto do fim</div>
          </div>
          <button class="switch ${state.prefs.autoComplete ? 'on' : ''}" data-action="toggle-autocomplete" type="button" aria-label="Alternar conclusão automática"></button>
        </div>
        <div class="pref-row" style="flex-wrap:wrap; gap:8px;">
          <button class="btn-secondary" style="flex:1;" data-action="export-backup" type="button">Exportar progresso</button>
          <button class="btn-secondary" style="flex:1;" data-action="import-backup" type="button">Restaurar backup</button>
        </div>
      </section>
    `;
  }

  function renderOfflineSettingsView() {
    if (IS_NATIVE) return renderNativeSettingsView();

    const courses = getCourses();
    const originUrl = window.location.origin;
    const flagUrl = 'chrome://flags/#unsafely-treat-insecure-origin-as-secure';

    let offlineTotalBytes = 0;
    for (const meta of state.offlineMap.values()) {
      offlineTotalBytes += meta.size || 0;
    }

    const quotaFree =
      state.storageInfo.quota && state.storageInfo.usage != null
        ? Math.max(0, state.storageInfo.quota - state.storageInfo.usage)
        : null;

    const swOk = state.swActive && window.isSecureContext;

    const installCardHtml = state.installPrompt
      ? `
        <div class="card" style="border-color: rgba(79,184,176,0.45); background: linear-gradient(135deg, var(--accent-bg), var(--bg-card));">
          <h2 class="section-title" style="margin-bottom:6px;">Instalar Solace no Android</h2>
          <p style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:14px; line-height:1.45;">
            Adicione o ícone do Solace na tela inicial do celular para abrir em tela cheia e usar offline como app nativo.
          </p>
          <button class="btn-primary" style="width:100%;" data-action="install-pwa" type="button">Instalar na Tela Inicial</button>
        </div>
      `
      : '';

    const androidGuideHtml = !window.isSecureContext
      ? `
        <div class="card" style="border-color: rgba(242,180,126,0.4);">
          <h2 class="section-title" style="margin-bottom:6px;">Ativar modo 100% offline no Chrome (1x)</h2>
          <p style="font-size:0.83rem; color:var(--text-secondary); line-height:1.45;">
            No Android, o Chrome precisa de uma liberação única para instalar apps vindos do Wi-Fi local (HTTP) e abri-los com o PC desligado:
          </p>

          <div class="guide-step">
            <span class="guide-num">1</span>
            <div style="flex:1; min-width:0;">
              <strong>Copie o endereço deste app:</strong>
              <div class="copy-row">
                <div class="code-pill">${escapeHtml(originUrl)}</div>
                <button class="copy-btn" data-copy="${escapeHtml(originUrl)}" type="button">Copiar</button>
              </div>
            </div>
          </div>

          <div class="guide-step">
            <span class="guide-num">2</span>
            <div style="flex:1; min-width:0;">
              <strong>Abra este link na barra de endereços do Chrome:</strong>
              <div class="copy-row">
                <div class="code-pill">${flagUrl}</div>
                <button class="copy-btn" data-copy="${flagUrl}" type="button">Copiar</button>
              </div>
            </div>
          </div>

          <div class="guide-step">
            <span class="guide-num">3</span>
            <div>
              Cole o endereço do passo 1 na caixinha da opção destacada, mude para <strong>Enabled</strong> e toque em <strong>Relaunch</strong>. Ao voltar, toque no menu <strong>⋮ → Adicionar à tela inicial</strong>!
            </div>
          </div>
        </div>
      `
      : !state.isStandalone && !state.installPrompt
      ? `
        <div class="card">
          <h2 class="section-title" style="margin-bottom:6px;">Instalar na tela inicial</h2>
          <p style="font-size:0.84rem; color:var(--text-secondary); line-height:1.45;">
            O modo offline já está ativo! Para colocar o ícone na tela inicial do Android, toque no menu <strong>⋮</strong> do Chrome e escolha <strong>Adicionar à tela inicial</strong>.
          </p>
        </div>
      `
      : '';

    const storageRows = courses
      .map((c) => {
        const cs = getCourseStats(c);
        const isDl = state.activeCourseDownload && state.activeCourseDownload.courseId === c.id;
        return `
          <div class="storage-course-row">
            <div style="min-width:0; flex:1;">
              <div style="font-size:0.92rem; font-weight:650;">${escapeHtml(c.title)}</div>
              <div style="font-size:0.76rem; color:var(--text-muted); margin-top:2px;">
                ${
                  isDl
                    ? `Baixando ${state.activeCourseDownload.currentIndex}/${state.activeCourseDownload.total}...`
                    : cs.isFullyOffline
                    ? `✓ ${cs.total}/${cs.total} offline (${formatBytes(cs.offlineBytes)})`
                    : `${cs.offlineCount}/${cs.total} offline • Total: ${formatBytes(c.totalBytes)}`
                }
              </div>
            </div>
            <div style="display:flex; gap:6px; flex-shrink:0;">
              ${
                isDl
                  ? `<button class="btn-danger-soft" data-action="cancel-dl" type="button">Cancelar</button>`
                  : cs.isFullyOffline
                  ? `<button class="btn-danger-soft" data-remove-course-off="${escapeHtml(c.id)}" type="button">Remover</button>`
                  : `<button class="btn-secondary" style="min-height:38px; padding:0 12px; font-size:0.8rem;" data-dl-course="${escapeHtml(c.id)}" type="button">Baixar</button>`
              }
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <header class="page-header">
        <div>
          <div class="greeting-date">Armazenamento e Ajustes</div>
          <h1 class="page-title">Offline</h1>
        </div>
      </header>

      ${installCardHtml}
      ${androidGuideHtml}

      <section class="card">
        <h2 class="section-title" style="margin-bottom:12px;">Status do aplicativo</h2>
        <div class="status-list">
          <div class="status-item">
            <span class="status-item-label">Conexão com o PC (Wi-Fi)</span>
            <span class="status-badge ${state.onlineToServer ? 'ok' : 'neutral'}">${state.onlineToServer ? 'Conectado' : 'Offline'}</span>
          </div>
          <div class="status-item">
            <span class="status-item-label">Abrir sem o PC ligado (PWA)</span>
            <span class="status-badge ${swOk ? 'ok' : 'warn'}">${swOk ? 'Pronto' : 'Requer passo acima'}</span>
          </div>
          ${
            !swOk && state.swError
              ? `<div style="font-size:0.75rem; color:var(--warm); margin-top:-4px;">Detalhe: ${escapeHtml(state.swError)}</div>`
              : ''
          }
          <div class="status-item">
            <span class="status-item-label">Armazenamento protegido</span>
            <span class="status-badge ${state.storageInfo.persisted ? 'ok' : 'neutral'}">${state.storageInfo.persisted ? 'Persistente' : 'Padrão'}</span>
          </div>
          <div class="status-item">
            <span class="status-item-label">Áudios salvos no celular</span>
            <span class="status-badge ok">${state.offlineMap.size} ${state.offlineMap.size === 1 ? 'sessão' : 'sessões'} (${formatBytes(offlineTotalBytes)})</span>
          </div>
          ${
            quotaFree !== null
              ? `<div class="status-item"><span class="status-item-label">Espaço disponível no navegador</span><span class="status-badge neutral">${formatBytes(quotaFree)} livres</span></div>`
              : ''
          }
        </div>
      </section>

      <section class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h2 class="section-title">Downloads por curso</h2>
          <span style="font-size:0.78rem; color:var(--text-muted);">${formatBytes(offlineTotalBytes)} usados</span>
        </div>
        ${storageRows || '<p style="font-size:0.84rem; color:var(--text-muted);">Nenhum curso sincronizado ainda.</p>'}
      </section>

      <section class="card">
        <h2 class="section-title" style="margin-bottom:6px;">Novas pastas e cursos</h2>
        <p style="font-size:0.83rem; color:var(--text-secondary); line-height:1.45; margin-bottom:12px;">
          Sempre que você colocar uma nova pasta de áudios dentro de <strong>Arquivos Meditação</strong> no PC, basta tocar abaixo estando no mesmo Wi-Fi.
        </p>
        <button class="btn-secondary" style="width:100%;" data-action="sync-force" type="button">
          ${state.syncing ? 'Sincronizando...' : 'Sincronizar biblioteca do PC'}
        </button>
      </section>

      <section class="card">
        <h2 class="section-title" style="margin-bottom:10px;">Preferências</h2>
        <div class="pref-row">
          <div>
            <div class="pref-title">Tema Amanhecer (Claro)</div>
            <div class="pref-desc">Alterna entre modo noturno e claro suave</div>
          </div>
          <button class="switch ${state.prefs.theme === 'light' ? 'on' : ''}" data-action="toggle-theme" type="button" aria-label="Alternar tema"></button>
        </div>
        <div class="pref-row">
          <div>
            <div class="pref-title">Auto-concluir em 85%</div>
            <div class="pref-desc">Marca a sessão como concluída automaticamente perto do fim</div>
          </div>
          <button class="switch ${state.prefs.autoComplete ? 'on' : ''}" data-action="toggle-autocomplete" type="button" aria-label="Alternar conclusão automática"></button>
        </div>
        <div class="pref-row" style="flex-wrap:wrap; gap:8px;">
          <button class="btn-secondary" style="flex:1;" data-action="export-backup" type="button">Exportar progresso</button>
          <button class="btn-secondary" style="flex:1;" data-action="import-backup" type="button">Restaurar backup</button>
        </div>
      </section>
    `;
  }

  // --- Main Render Loop ---
  function render() {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      const tab = btn.getAttribute('data-tab');
      btn.classList.toggle('active', !state.selectedCourseId && state.tab === tab);
    });

    const activeCourse = state.selectedCourseId ? findCourse(state.selectedCourseId) : null;
    if (activeCourse) {
      $main.innerHTML = renderCourseDetailView(activeCourse);
    } else if (state.tab === 'courses') {
      $main.innerHTML = renderCoursesView();
    } else if (state.tab === 'offline') {
      $main.innerHTML = renderOfflineSettingsView();
    } else {
      $main.innerHTML = renderHomeView();
    }

    bindDynamicEvents();
  }

  function bindDynamicEvents() {
    const searchInput = document.getElementById('course-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        const container = document.getElementById('courses-results-container');
        if (container) {
          container.innerHTML = renderFilteredCoursesMarkup();
        }
      });
    }

    const pcUrlInput = document.getElementById('pc-url-input');
    if (pcUrlInput) {
      pcUrlInput.addEventListener('input', (e) => {
        state.pcServerUrl = e.target.value;
      });
    }
  }

  // --- Delegated Click Handlers ---
  $main.addEventListener('click', async (e) => {
    const el = e.target.closest('button');
    if (!el) return;

    const openCourseId = el.getAttribute('data-open-course');
    if (openCourseId) {
      state.selectedCourseId = openCourseId;
      if (!IS_NATIVE) {
        try {
          history.pushState({ serenoView: 'course', courseId: openCourseId }, '');
        } catch {
          // Ignore
        }
      }
      scrollToTop();
      render();
      return;
    }

    const gotoTab = el.getAttribute('data-goto-tab');
    if (gotoTab) {
      state.selectedCourseId = null;
      state.tab = gotoTab;
      scrollToTop();
      render();
      return;
    }

    if (el.hasAttribute('data-play-hero')) {
      const hero = getHeroRecommendation();
      if (hero && hero.track) {
        playTrack(hero.track, hero.course, hero.variant, { openPlayer: true });
      }
      return;
    }

    const filter = el.getAttribute('data-filter');
    if (filter) {
      state.courseFilter = filter;
      render();
      return;
    }

    const variantId = el.getAttribute('data-select-variant');
    if (variantId && state.selectedCourseId) {
      state.progress.lastVariantByCourse[state.selectedCourseId] = variantId;
      saveProgress();
      render();
      return;
    }

    const playTrackId = el.getAttribute('data-play-track');
    if (playTrackId) {
      const course = findCourse(state.selectedCourseId);
      const variant = course ? getActiveVariant(course) : null;
      const track = variant ? variant.tracks.find((t) => t.id === playTrackId) : null;
      if (track && course && variant) {
        if (state.currentTrack && state.currentTrack.id === track.id) {
          openPlayerSheet(false);
          if (!isAudioPlaying()) togglePlayPause();
        } else {
          playTrack(track, course, variant, { openPlayer: true });
        }
      }
      return;
    }

    const dlTrackId = el.getAttribute('data-dl-track');
    if (dlTrackId) {
      const course = findCourse(state.selectedCourseId);
      const variant = course ? getActiveVariant(course) : null;
      const track = variant ? variant.tracks.find((t) => t.id === dlTrackId) : null;
      if (track && course && variant) {
        if (state.offlineMap.has(track.id)) {
          if (confirm(`Remover "${track.title}" do modo offline?`)) {
            deleteSingleTrackOffline(track);
          }
        } else {
          downloadSingleTrack(track, course, variant);
        }
      }
      return;
    }

    const toggleDoneId = el.getAttribute('data-toggle-done');
    if (toggleDoneId) {
      const course = findCourse(state.selectedCourseId);
      const variant = course ? getActiveVariant(course) : null;
      const track = variant ? variant.tracks.find((t) => t.id === toggleDoneId) : null;
      if (track && course) toggleTrackCompletedManual(track, course);
      return;
    }

    const dlCourseId = el.getAttribute('data-dl-course');
    if (dlCourseId) {
      const course = findCourse(dlCourseId);
      if (course) downloadCourseOffline(course);
      return;
    }

    const wifiDlId = el.getAttribute('data-wifi-dl');
    if (wifiDlId && IS_NATIVE && state.pcRemoteLibrary) {
      if (state.pcDownloadProgress) {
        showToast('Já existe um download em andamento.');
        return;
      }
      const rc = state.pcRemoteLibrary.courses.find((c) => c.id === wifiDlId);
      if (rc) {
        state.pcDownloadProgress = {
          courseId: rc.id,
          currentIndex: 1,
          total: rc.trackCount,
          trackTitle: rc.title,
          loadedBytes: 0,
          totalBytes: rc.totalBytes,
        };
        render();
        window.SerenoNative.downloadPcCourse(state.pcServerUrl.trim(), JSON.stringify(rc));
      }
      return;
    }

    const removeCourseOffId = el.getAttribute('data-remove-course-off');
    if (removeCourseOffId) {
      const course = findCourse(removeCourseOffId);
      if (course) removeCourseOffline(course);
      return;
    }

    const copyVal = el.getAttribute('data-copy');
    if (copyVal) {
      const ok = await copyText(copyVal);
      showToast(ok ? 'Copiado! Agora cole no Chrome.' : 'Selecione e copie o texto manualmente.');
      return;
    }

    const action = el.getAttribute('data-action');
    if (action === 'close-course') {
      if (!IS_NATIVE && history.state && history.state.serenoView === 'course') {
        history.back();
      } else {
        state.selectedCourseId = null;
        scrollToTop();
        render();
      }
    } else if (action === 'pick-folder' && IS_NATIVE) {
      state.manualScanRequested = true;
      window.SerenoNative.pickFolder();
    } else if (action === 'fetch-pc' && IS_NATIVE) {
      const url = (state.pcServerUrl || '').trim();
      if (!url) {
        showToast('Informe o endereço do PC (ex.: http://192.168.x.x:3333)');
        return;
      }
      state.pcConnecting = true;
      render();
      window.SerenoNative.fetchPcLibrary(url);
    } else if (action === 'check-ota' && IS_NATIVE) {
      if (state.otaChecking) return;
      state.otaChecking = true;
      render();
      window.SerenoNative.checkForOtaUpdate(true);
    } else if (action === 'apply-ota' && IS_NATIVE) {
      showToast('Aplicando atualização...');
      window.SerenoNative.applyOtaNow();
    } else if (action === 'reset-ota' && IS_NATIVE) {
      if (confirm('Voltar para a versão original embutida no APK? Seu progresso e áudios serão mantidos.')) {
        window.SerenoNative.resetOtaToBundled();
      }
    } else if (action === 'sync') {
      syncLibrary({ forceRefresh: false, silent: false });
    } else if (action === 'sync-force') {
      syncLibrary({ forceRefresh: true, silent: false });
    } else if (action === 'cancel-dl') {
      cancelCourseDownload();
    } else if (action === 'install-pwa' && state.installPrompt) {
      state.installPrompt.prompt();
      await state.installPrompt.userChoice;
      state.installPrompt = null;
      render();
    } else if (action === 'toggle-theme') {
      state.prefs.theme = state.prefs.theme === 'light' ? 'dark' : 'light';
      savePrefs();
      applyTheme();
      render();
    } else if (action === 'toggle-autocomplete') {
      state.prefs.autoComplete = !state.prefs.autoComplete;
      savePrefs();
      render();
    } else if (action === 'export-backup') {
      exportBackup();
    } else if (action === 'import-backup') {
      if (IS_NATIVE) window.SerenoNative.importBackup();
      else $backupInput.click();
    }
  });

  // Bottom Nav listeners
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedCourseId = null;
      state.tab = btn.getAttribute('data-tab');
      scrollToTop();
      render();
    });
  });

  // Web Browser Back Navigation
  if (!IS_NATIVE) {
    window.addEventListener('popstate', (e) => {
      if (state.playerOpen) {
        closePlayerSheet(true);
        return;
      }
      if (e.state && e.state.serenoView === 'course' && e.state.courseId) {
        state.selectedCourseId = e.state.courseId;
        render();
        return;
      }
      if (state.selectedCourseId) {
        state.selectedCourseId = null;
        render();
      }
    });
  }

  // --- Bootstrap ---
  async function boot() {
    applyTheme();
    updatePlayButtons();

    if (IS_NATIVE) {
      try {
        const info = JSON.parse(window.SerenoNative.getInitialInfo());
        state.nativeHasSafFolder = Boolean(info.hasSafFolder);
        state.nativeFolderName = info.folderName || '';
        if (info.lastServerUrl) state.pcServerUrl = info.lastServerUrl;
        if (info.ota) {
          state.otaStatus = info.ota;
          if (info.ota.pendingBundleVersion > info.ota.currentBundleVersion) {
            state.otaReadyInfo = {
              versionName: info.ota.pendingVersionName || String(info.ota.pendingBundleVersion),
              bundleVersion: info.ota.pendingBundleVersion,
              notes: '',
            };
          }
        }
      } catch {
        // Ignore
      }
      render();
      updateNavBadge();
      if (window.SerenoNative.confirmBootOk) {
        window.SerenoNative.confirmBootOk();
      }
      window.SerenoNative.scanLibrary(false);
      // If cached library is already hydrated, sync playback right away too; otherwise onNativeLibrary triggers sync
      if (getCourses().length > 0 && window.SerenoNative.requestPlaybackSync) {
        state.nativeSyncDone = true;
        window.SerenoNative.requestPlaybackSync();
      }
      return;
    }

    await refreshOfflineState();
    render();
    initPWA();
    syncLibrary({ forceRefresh: false, silent: true });
  }

  boot();
})();
