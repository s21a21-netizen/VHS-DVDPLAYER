/* =====================================================================
   KODAMA Retro VHS & DVD Video Player — Standalone Script
   Pure Vanilla JavaScript (ES6+) · Zero external dependencies
   ===================================================================== */

(function () {
  'use strict';

  /* -------------------------------------------------------------------
     DOM References
     ------------------------------------------------------------------- */
  const body = document.body;
  const fileInput = document.getElementById('fileInput');
  const openFileBtn = document.getElementById('openFileBtn');
  const placeholderOpenBtn = document.getElementById('placeholderOpenBtn');
  const errorRetryBtn = document.getElementById('errorRetryBtn');
  const addMoreBtn = document.getElementById('addMoreBtn');

  const modeVhsBtn = document.getElementById('modeVhsBtn');
  const modeDvdBtn = document.getElementById('modeDvdBtn');
  const vhsDeck = document.getElementById('vhsDeck');
  const dvdDeck = document.getElementById('dvdDeck');

  const screenContainer = document.getElementById('screenContainer');
  const videoEl = document.getElementById('videoEl');
  const vhsNoiseCanvas = document.getElementById('vhsNoiseCanvas');
  const vhsTrackingBar = document.getElementById('vhsTrackingBar');
  const screenPlaceholder = document.getElementById('screenPlaceholder');
  const standbyKicker = document.getElementById('standbyKicker');
  const standbyTitle = document.getElementById('standbyTitle');
  const standbySub = document.getElementById('standbySub');
  const screenError = document.getElementById('screenError');
  const screenErrorDesc = document.getElementById('screenErrorDesc');
  const dropOverlay = document.getElementById('dropOverlay');
  const dropOverlayText = document.getElementById('dropOverlayText');
  const aspectToggleBtn = document.getElementById('aspectToggleBtn');

  const tvOsd = document.getElementById('tvOsd');
  const osdStatus = document.getElementById('osdStatus');
  const osdMeta = document.getElementById('osdMeta');
  const osdCounter = document.getElementById('osdCounter');
  const osdChannel = document.getElementById('osdChannel');

  // VHS elements
  const vhsFlap = document.getElementById('vhsFlap');
  const vhsCassette = document.getElementById('vhsCassette');
  const vhsCassetteLabel = document.getElementById('vhsCassetteLabel');
  const vhsReelWindow = document.getElementById('vhsReelWindow');
  const vhsSlot = document.getElementById('vhsSlot');
  const vhsTapeLed = document.getElementById('vhsTapeLed');
  const vhsPlayLed = document.getElementById('vhsPlayLed');
  const vhsVfdMode = document.getElementById('vhsVfdMode');
  const vhsVfdTime = document.getElementById('vhsVfdTime');
  const vhsVfdRemain = document.getElementById('vhsVfdRemain');
  const vhsVfdTrack = document.getElementById('vhsVfdTrack');
  const vhsLevelBars = Array.from(document.querySelectorAll('#vhsLevelBars span'));
  const vhsNoiseSlider = document.getElementById('vhsNoiseSlider');
  const vhsNoiseValue = document.getElementById('vhsNoiseValue');
  const vhsNoiseBurstBtn = document.getElementById('vhsNoiseBurstBtn');
  const vhsFxToggleBtn = document.getElementById('vhsFxToggleBtn');

  // DVD elements
  const dvdDrawerDoor = document.getElementById('dvdDrawerDoor');
  const dvdTray = document.getElementById('dvdTray');
  const dvdDisc = document.getElementById('dvdDisc');
  const dvdDiscTitle = document.getElementById('dvdDiscTitle');
  const dvdSpinWindowDisc = document.getElementById('dvdSpinWindowDisc');
  const dvdVfdMode = document.getElementById('dvdVfdMode');
  const dvdVfdChapter = document.getElementById('dvdVfdChapter');
  const dvdVfdTime = document.getElementById('dvdVfdTime');
  const dvdVfdRemain = document.getElementById('dvdVfdRemain');
  const dvdVfdTrayState = document.getElementById('dvdVfdTrayState');
  const dvdVfdRate = document.getElementById('dvdVfdRate');
  const dvdMenuBtn = document.getElementById('dvdMenuBtn');
  const dvdTopMenuBtn = document.getElementById('dvdTopMenuBtn');
  const dvdEjectBtn = document.getElementById('dvdEjectBtn');

  // DVD Menu overlay elements
  const dvdMenuOverlay = document.getElementById('dvdMenuOverlay');
  const dvdMenuTitle = document.getElementById('dvdMenuTitle');
  const dvdMenuMain = document.getElementById('dvdMenuMain');
  const dvdMenuChapters = document.getElementById('dvdMenuChapters');
  const dvdMenuSettings = document.getElementById('dvdMenuSettings');
  const dvdChapterGrid = document.getElementById('dvdChapterGrid');
  const dvdMuteState = document.getElementById('dvdMuteState');
  const dvdRepeatState = document.getElementById('dvdRepeatState');
  const dvdOsdState = document.getElementById('dvdOsdState');

  // Shared controls
  const seekBar = document.getElementById('seekBar');
  const chapterTicks = document.getElementById('chapterTicks');
  const currentTimeText = document.getElementById('currentTimeText');
  const remainingTimeText = document.getElementById('remainingTimeText');
  const muteBtn = document.getElementById('muteBtn');
  const volumeWavePath = document.getElementById('volumeWavePath');
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeValue = document.getElementById('volumeValue');
  const loadedFileName = document.getElementById('loadedFileName');
  const fxMasterBtn = document.getElementById('fxMasterBtn');
  const speedBtn = document.getElementById('speedBtn');
  const repeatBtn = document.getElementById('repeatBtn');
  const sfxBtn = document.getElementById('sfxBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');

  // Media Shelf
  const mediaShelf = document.getElementById('mediaShelf');
  const shelfList = document.getElementById('shelfList');

  /* -------------------------------------------------------------------
     Application State
     ------------------------------------------------------------------- */
  const SPEED_OPTIONS = [0.5, 1, 1.5, 2, 4];
  const hasRVFC = typeof HTMLVideoElement !== 'undefined' &&
    'requestVideoFrameCallback' in HTMLVideoElement.prototype;

  const state = {
    mode: 'vhs', // 'vhs' | 'dvd'
    mediaLoaded: false,
    isBusy: false, // true during insert/eject/tray animations
    trayOpen: false,
    transport: 'stopped', // 'stopped' | 'playing' | 'paused' | 'ff' | 'rew'
    ffRate: 2,
    rewRate: 2,
    playbackRate: 1,
    repeat: false,
    sfxEnabled: true,
    osdEnabled: true,
    effectsEnabled: false, // OFF by default for guaranteed smooth A/V sync
    vhsNoiseLevel: 0.35,
    vhsBurstActive: false,
    aspect43: false,
    dvdMenuOpen: false,
    dvdMenuView: 'main', // 'main' | 'chapters' | 'settings'
    dvdMenuIndex: 0,
    isScrubbing: false,
    library: [], // { name, file, url }
    activeIndex: -1,
    chapters: [], // { label, time, thumbUrl }
  };

  let rewTimer = null;
  let noiseRafId = null;
  let lastNoiseFrame = 0;
  let noiseFrameIdx = 0;
  let noiseSprites = null; // lazily pre-rendered offscreen frames
  let levelMeterTimer = null;
  let osdHideTimer = null;
  let burstTimer = null;
  let audioCtx = null;
  let rvfcHandle = null;
  let lastSecondShown = -1;

  const noiseCtx = vhsNoiseCanvas.getContext('2d', { alpha: true });

  /* -------------------------------------------------------------------
     Lightweight Web Audio Mechanical SFX Synthesizer (Zero external files)
     ------------------------------------------------------------------- */
  function ensureAudioCtx() {
    if (!state.sfxEnabled) return null;
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playClickSfx(freq = 540, dur = 0.035) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, ctx.currentTime + dur);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (_) {}
  }

  function playMotorSfx(startFreq, endFreq, dur) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(endFreq, ctx.currentTime + dur);
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 0.08);
      gain.gain.linearRampToValueAtTime(0.032, ctx.currentTime + dur - 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (_) {}
  }

  /* -------------------------------------------------------------------
     Time Formatting Helpers
     ------------------------------------------------------------------- */
  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) sec = 0;
    const total = Math.floor(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function formatCounter(sec) {
    if (!Number.isFinite(sec) || sec < 0) sec = 0;
    const total = Math.floor(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function cleanTitle(filename) {
    return filename.replace(/\.[^.]+$/, '');
  }

  /* -------------------------------------------------------------------
     Ultra-Lightweight VHS Noise Renderer (Pre-rendered Offscreen Sprites)
     - Zero work when effectsEnabled is false or in DVD mode
     - Zero per-pixel JS loops during video playback
     - Strict RAF deduplication & cancellation
     ------------------------------------------------------------------- */
  vhsNoiseCanvas.width = 160;
  vhsNoiseCanvas.height = 90;

  function buildNoiseSprites() {
    if (noiseSprites) return noiseSprites;
    noiseSprites = [];
    const w = 160;
    const h = 90;
    for (let f = 0; f < 4; f++) {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const ctx = off.getContext('2d');
      const img = ctx.createImageData(w, h);
      const data = img.data;
      const bandStart = (f * 23) % h;
      for (let y = 0; y < h; y++) {
        const inBand = y >= bandStart && y < bandStart + 4;
        for (let x = 0; x < w; x++) {
          const r = Math.random();
          if (inBand && r > 0.55) {
            const i = (y * w + x) * 4;
            const v = 205 + ((x * 7 + y * 3) % 50);
            data[i] = v;
            data[i + 1] = v;
            data[i + 2] = v;
            data[i + 3] = 165;
          } else if (r > 0.92) {
            const i = (y * w + x) * 4;
            const v = 160 + (Math.random() * 90) | 0;
            data[i] = v;
            data[i + 1] = v;
            data[i + 2] = v;
            data[i + 3] = 135;
          }
        }
      }
      ctx.putImageData(img, 0, 0);
      noiseSprites.push(off);
    }
    return noiseSprites;
  }

  function shouldRunNoiseLoop() {
    return (
      !document.hidden &&
      state.effectsEnabled &&
      state.mode === 'vhs' &&
      (state.vhsNoiseLevel > 0 || state.vhsBurstActive || state.transport === 'ff' || state.transport === 'rew')
    );
  }

  function stopNoiseLoop() {
    if (noiseRafId !== null) {
      cancelAnimationFrame(noiseRafId);
      noiseRafId = null;
    }
    vhsNoiseCanvas.style.opacity = '0';
  }

  function drawNoiseFrame(timestamp) {
    noiseRafId = null;
    if (!shouldRunNoiseLoop()) {
      vhsNoiseCanvas.style.opacity = '0';
      return;
    }

    // Gentle ~12fps sprite blit (tiny CPU/GPU cost, zero video frame drops)
    if (timestamp - lastNoiseFrame >= 84) {
      lastNoiseFrame = timestamp;
      const sprites = buildNoiseSprites();
      noiseCtx.clearRect(0, 0, vhsNoiseCanvas.width, vhsNoiseCanvas.height);
      noiseCtx.drawImage(sprites[noiseFrameIdx], 0, 0);
      noiseFrameIdx = (noiseFrameIdx + 1) % sprites.length;

      const isSeeking = state.transport === 'ff' || state.transport === 'rew';
      const isPaused = state.transport === 'paused';
      let alpha = state.vhsNoiseLevel * 0.28;
      if (state.vhsBurstActive) alpha = 0.62;
      else if (isSeeking) alpha = 0.42;
      else if (isPaused && state.mediaLoaded) alpha = 0.24;
      vhsNoiseCanvas.style.opacity = alpha.toFixed(2);
    }

    noiseRafId = requestAnimationFrame(drawNoiseFrame);
  }

  function ensureNoiseLoop() {
    if (!shouldRunNoiseLoop()) {
      stopNoiseLoop();
      return;
    }
    if (noiseRafId === null) {
      lastNoiseFrame = 0;
      noiseRafId = requestAnimationFrame(drawNoiseFrame);
    }
  }

  function updateVhsTrackingStyle() {
    const level = state.vhsNoiseLevel;
    body.classList.toggle('is-fx-off', !state.effectsEnabled);

    const pct = Math.round(level * 100);
    vhsNoiseValue.textContent = `${pct}%`;
    vhsVfdTrack.textContent = state.effectsEnabled ? `TRK ${String(pct).padStart(2, '0')}` : 'FX OFF';

    if (state.effectsEnabled) {
      screenContainer.style.setProperty('--vhs-noise-strength', String(level));
    }

    const shouldRoll =
      state.effectsEnabled &&
      state.mode === 'vhs' &&
      state.mediaLoaded &&
      (level > 0.55 || state.transport === 'ff' || state.transport === 'rew' || state.transport === 'paused');

    vhsTrackingBar.classList.toggle('is-rolling', shouldRoll && !state.vhsBurstActive);
    vhsTrackingBar.classList.toggle('is-burst', state.effectsEnabled && state.vhsBurstActive);

    fxMasterBtn.classList.toggle('is-on', state.effectsEnabled);
    fxMasterBtn.textContent = state.effectsEnabled ? 'エフェクト ON' : 'エフェクト OFF';
    fxMasterBtn.setAttribute('aria-pressed', String(state.effectsEnabled));

    if (vhsFxToggleBtn) {
      vhsFxToggleBtn.classList.toggle('is-on', state.effectsEnabled);
      vhsFxToggleBtn.textContent = state.effectsEnabled ? 'エフェクト ON' : 'エフェクト OFF';
      vhsFxToggleBtn.setAttribute('aria-pressed', String(state.effectsEnabled));
    }

    ensureNoiseLoop();
  }

  function setEffectsEnabled(enabled) {
    state.effectsEnabled = Boolean(enabled);
    if (!state.effectsEnabled) {
      state.vhsBurstActive = false;
      clearTimeout(burstTimer);
      stopNoiseLoop();
    }
    playClickSfx(state.effectsEnabled ? 620 : 420, 0.03);
    updateVhsTrackingStyle();
    showOsdTemporary(state.effectsEnabled ? 'FX ON' : 'FX OFF', 1400);
  }

  function triggerTrackingBurst() {
    if (!state.effectsEnabled) {
      setEffectsEnabled(true);
    }
    playClickSfx(420, 0.05);
    state.vhsBurstActive = true;
    updateVhsTrackingStyle();
    showOsdTemporary('TRACKING', 1800);
    clearTimeout(burstTimer);
    burstTimer = setTimeout(() => {
      state.vhsBurstActive = false;
      updateVhsTrackingStyle();
    }, 1150);
  }

  /* -------------------------------------------------------------------
     VFD Stereo Level Bars (paused automatically when idle / tab hidden)
     ------------------------------------------------------------------- */
  function updateLevelMeterState() {
    const shouldRun =
      !document.hidden &&
      state.mode === 'vhs' &&
      state.mediaLoaded &&
      (state.transport === 'playing' || state.transport === 'ff') &&
      !videoEl.muted;

    if (!shouldRun) {
      if (levelMeterTimer) {
        clearInterval(levelMeterTimer);
        levelMeterTimer = null;
      }
      vhsLevelBars.forEach((bar) => {
        bar.classList.remove('is-lit', 'is-peak');
      });
      return;
    }

    if (!levelMeterTimer) {
      levelMeterTimer = setInterval(() => {
        if (document.hidden || state.mode !== 'vhs' || videoEl.paused || videoEl.muted) {
          updateLevelMeterState();
          return;
        }
        const levelCount = Math.floor(3 + Math.random() * Math.max(2, videoEl.volume * 7.5));
        vhsLevelBars.forEach((bar, idx) => {
          bar.classList.toggle('is-lit', idx < levelCount && idx < 8);
          bar.classList.toggle('is-peak', idx < levelCount && idx >= 8);
        });
      }, 220);
    }
  }

  /* -------------------------------------------------------------------
     OSD Display Control
     ------------------------------------------------------------------- */
  function showOsdTemporary(overrideStatus, duration = 2200) {
    if (!state.osdEnabled) {
      tvOsd.classList.add('is-hidden');
      return;
    }
    if (overrideStatus) osdStatus.textContent = overrideStatus;
    tvOsd.classList.remove('is-hidden');
    clearTimeout(osdHideTimer);
    if (state.transport === 'playing' && !state.dvdMenuOpen && duration > 0) {
      osdHideTimer = setTimeout(() => {
        if (state.transport === 'playing' && !state.dvdMenuOpen) {
          tvOsd.classList.add('is-hidden');
        }
      }, duration);
    }
  }

  function updateOsd() {
    if (!state.osdEnabled) {
      tvOsd.classList.add('is-hidden');
      return;
    }
    if (state.dvdMenuOpen && state.mode === 'dvd') {
      tvOsd.classList.add('is-hidden');
      return;
    }

    const labelMap = {
      stopped: 'STOP ■',
      playing: 'PLAY ▶',
      paused: 'PAUSE ❚❚',
      ff: `FF ▶▶ ${state.ffRate}×`,
      rew: `REW ◀◀ ${state.rewRate}×`,
    };

    const statusText = state.mediaLoaded
      ? labelMap[state.transport] || 'STOP ■'
      : state.mode === 'vhs'
        ? 'NO TAPE'
        : 'NO DISC';

    osdStatus.textContent = statusText;
    osdCounter.textContent = formatCounter(videoEl.currentTime || 0);

    if (state.mode === 'vhs') {
      osdMeta.textContent = state.mediaLoaded ? 'SP · Hi-Fi' : 'LINE 1';
      osdChannel.textContent = 'VHS';
    } else {
      const ch = getCurrentChapterNumber();
      osdMeta.textContent = `TITLE 01 · CH ${String(ch).padStart(2, '0')}`;
      osdChannel.textContent = 'DVD VIDEO';
    }
  }

  /* -------------------------------------------------------------------
     Chapter Calculation & Real Canvas Thumbnail Extraction (DVD Mode)
     ------------------------------------------------------------------- */
  function getCurrentChapterNumber() {
    if (!state.mediaLoaded || !videoEl.duration) return 1;
    const ratio = videoEl.currentTime / videoEl.duration;
    return Math.min(4, Math.floor(ratio * 4) + 1);
  }

  function buildChapters() {
    const duration = videoEl.duration || 0;
    const defs = [
      { label: 'Chapter 1', frac: 0 },
      { label: 'Chapter 2', frac: 0.25 },
      { label: 'Chapter 3', frac: 0.5 },
      { label: 'Chapter 4', frac: 0.75 },
    ];
    state.chapters = defs.map((d) => ({
      label: d.label,
      time: duration * d.frac,
      thumbUrl: null,
    }));

    // Render chapter tick marks on shared seek bar (visible in DVD mode)
    renderChapterTicks();
    renderChapterGrid();

    // Capture real preview frames silently with a detached video element
    if (state.activeIndex >= 0 && state.library[state.activeIndex] && duration > 0.5) {
      captureChapterThumbs(state.library[state.activeIndex].url);
    }
  }

  function renderChapterTicks() {
    chapterTicks.innerHTML = '';
    if (state.mode !== 'dvd' || !state.mediaLoaded || !videoEl.duration) return;
    state.chapters.forEach((ch, idx) => {
      if (idx === 0) return;
      const pct = (ch.time / videoEl.duration) * 100;
      const tick = document.createElement('span');
      tick.className = 'chapter-tick';
      tick.style.left = `${pct}%`;
      chapterTicks.appendChild(tick);
    });
  }

  function renderChapterGrid() {
    dvdChapterGrid.innerHTML = '';
    state.chapters.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chapter-card';
      btn.dataset.chapterIndex = String(idx);

      const thumb = document.createElement('div');
      thumb.className = 'chapter-thumb';
      if (ch.thumbUrl) {
        const img = document.createElement('img');
        img.src = ch.thumbUrl;
        img.alt = ch.label;
        thumb.appendChild(img);
      } else {
        thumb.textContent = formatTime(ch.time);
      }

      const label = document.createElement('div');
      label.className = 'chapter-label';
      label.innerHTML = `<span>CH ${idx + 1}</span><span>${formatTime(ch.time)}</span>`;

      btn.appendChild(thumb);
      btn.appendChild(label);
      btn.addEventListener('click', () => {
        playClickSfx(620, 0.04);
        jumpToTime(ch.time);
        closeDvdMenu();
        startPlayback();
      });

      dvdChapterGrid.appendChild(btn);
    });
  }

  function captureChapterThumbs(videoUrl) {
    const ghost = document.createElement('video');
    ghost.muted = true;
    ghost.preload = 'auto';
    ghost.playsInline = true;
    ghost.src = videoUrl;

    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 108;
    const ctx = canvas.getContext('2d');

    let idx = 0;
    const targetUrl = videoUrl;

    function seekNext() {
      if (
        state.activeIndex < 0 ||
        !state.library[state.activeIndex] ||
        state.library[state.activeIndex].url !== targetUrl ||
        idx >= state.chapters.length
      ) {
        ghost.src = '';
        return;
      }
      const targetTime = Math.min(
        Math.max(0.1, state.chapters[idx].time + (idx === 0 ? 0.5 : 0)),
        Math.max(0.1, (ghost.duration || 1) - 0.1)
      );
      try {
        ghost.currentTime = targetTime;
      } catch (_) {
        idx++;
        seekNext();
      }
    }

    ghost.addEventListener('loadedmetadata', seekNext, { once: true });
    ghost.addEventListener('seeked', () => {
      try {
        ctx.drawImage(ghost, 0, 0, canvas.width, canvas.height);
        state.chapters[idx].thumbUrl = canvas.toDataURL('image/jpeg', 0.72);
        renderChapterGrid();
      } catch (_) {}
      idx++;
      seekNext();
    });
    ghost.addEventListener('error', () => {
      ghost.src = '';
    });
  }

  /* -------------------------------------------------------------------
     UI Sync: Hardware LEDs, VFD Displays, Buttons, Reels, Disc
     ------------------------------------------------------------------- */
  function syncUI() {
    const cur = videoEl.currentTime || 0;
    const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
    const rem = Math.max(0, dur - cur);

    // Seek bar & timestamps
    if (!state.isScrubbing) {
      seekBar.value = dur > 0 ? String(Math.round((cur / dur) * 1000)) : '0';
    }
    currentTimeText.textContent = formatTime(cur);
    remainingTimeText.textContent = `-${formatTime(rem)}`;

    // Placeholder & Error visibility
    screenPlaceholder.hidden = state.mediaLoaded;
    if (!state.mediaLoaded) {
      screenError.hidden = true;
      standbyKicker.textContent = state.mode === 'vhs' ? 'VIDEO IN · LINE 1' : 'HDMI / COMPONENT';
      standbyTitle.textContent = state.mode === 'vhs' ? 'カセットを挿入してください' : 'DVDをセットしてください';
      standbySub.textContent = '動画ファイルをここにドラッグ＆ドロップするか、下のボタンから選択します。';
    }

    // Never apply CSS filters or transforms on <video> during playback
    videoEl.classList.remove('is-vhs-active', 'is-vhs-pause', 'is-vhs-seek');

    // Update level meter loop strictly when needed
    updateLevelMeterState();

    // VHS LEDs & VFD
    vhsTapeLed.classList.toggle('is-amber', state.mediaLoaded);
    vhsPlayLed.classList.toggle('is-green', state.mediaLoaded && (state.transport === 'playing' || state.transport === 'ff'));

    const vhsModeText = state.isBusy
      ? (state.mediaLoaded ? 'EJECTING' : 'LOADING')
      : !state.mediaLoaded
        ? 'NO TAPE'
        : state.transport === 'playing'
          ? 'PLAY'
          : state.transport === 'paused'
            ? 'PAUSE'
            : state.transport === 'ff'
              ? `FF ${state.ffRate}x`
              : state.transport === 'rew'
                ? `REW ${state.rewRate}x`
                : 'STOP';
    vhsVfdMode.textContent = vhsModeText;
    vhsVfdTime.textContent = formatCounter(cur);
    vhsVfdRemain.textContent = `-${formatCounter(rem)}`;

    // VHS reel spin state
    const reelActive = state.mediaLoaded && !state.isBusy;
    vhsReelWindow.classList.toggle('has-tape', state.mediaLoaded);
    [vhsSlot, vhsReelWindow].forEach((el) => {
      el.classList.toggle('is-reel-play', reelActive && state.transport === 'playing');
      el.classList.toggle('is-reel-ff', reelActive && state.transport === 'ff');
      el.classList.toggle('is-reel-rew', reelActive && state.transport === 'rew');
    });

    // DVD VFD & Spinning Disc
    const dvdModeText = state.isBusy
      ? (state.trayOpen ? 'CLOSING' : 'OPENING')
      : state.trayOpen
        ? 'OPEN'
        : !state.mediaLoaded
          ? 'NO DISC'
          : state.dvdMenuOpen
            ? 'MENU'
            : state.transport === 'playing'
              ? 'PLAY'
              : state.transport === 'paused'
                ? 'PAUSE'
                : state.transport === 'ff'
                  ? `FF ${state.ffRate}x`
                  : state.transport === 'rew'
                    ? `REW ${state.rewRate}x`
                    : 'STOP';
    dvdVfdMode.textContent = dvdModeText;
    dvdVfdChapter.textContent = state.mediaLoaded
      ? `T-01 C-${String(getCurrentChapterNumber()).padStart(2, '0')}`
      : 'T-00 C-00';
    dvdVfdTime.textContent = formatCounter(cur);
    dvdVfdRemain.textContent = `-${formatCounter(rem)}`;
    dvdVfdTrayState.textContent = state.trayOpen ? 'TRAY OPEN' : 'TRAY CLOSED';
    dvdVfdRate.textContent = state.transport === 'ff'
      ? `${state.ffRate}.0×`
      : state.transport === 'rew'
        ? `-${state.rewRate}.0×`
        : `${state.playbackRate.toFixed(1)}×`;

    dvdDisc.classList.toggle('is-empty', !state.mediaLoaded);
    dvdSpinWindowDisc.classList.toggle('has-disc', state.mediaLoaded && !state.trayOpen);
    dvdSpinWindowDisc.classList.toggle('is-spinning', state.mediaLoaded && !state.trayOpen && state.transport === 'playing');
    dvdSpinWindowDisc.classList.toggle('is-fast', state.mediaLoaded && !state.trayOpen && state.transport === 'ff');
    dvdSpinWindowDisc.classList.toggle('is-reverse', state.mediaLoaded && !state.trayOpen && state.transport === 'rew');

    dvdEjectBtn.querySelector('.hw-btn-text').textContent = state.trayOpen ? 'CLOSE' : 'OPEN';
    dvdMenuBtn.classList.toggle('is-active', state.dvdMenuOpen);

    // Highlight active transport buttons on both decks
    const activeAction = state.mediaLoaded ? state.transport : '';
    document.querySelectorAll('.hw-btn[data-action]').forEach((btn) => {
      const act = btn.dataset.action;
      const isActive =
        (act === 'play' && activeAction === 'playing') ||
        (act === 'pause' && activeAction === 'paused') ||
        (act === 'ff' && activeAction === 'ff') ||
        (act === 'rew' && activeAction === 'rew') ||
        (act === 'stop' && activeAction === 'stopped' && state.mediaLoaded);
      btn.classList.toggle('is-active', isActive);
    });

    // Shared control labels
    speedBtn.textContent = `${state.playbackRate.toFixed(1)}×`;
    repeatBtn.classList.toggle('is-on', state.repeat);
    sfxBtn.classList.toggle('is-on', state.sfxEnabled);
    sfxBtn.textContent = state.sfxEnabled ? '効果音 ON' : '効果音 OFF';
    loadedFileName.textContent = state.activeIndex >= 0 && state.library[state.activeIndex]
      ? state.library[state.activeIndex].name
      : '未挿入';

    // DVD Menu Settings text
    dvdMuteState.textContent = videoEl.muted ? 'ミュート中' : 'ステレオ ON';
    dvdRepeatState.textContent = state.repeat ? 'オン' : 'オフ';
    dvdOsdState.textContent = state.osdEnabled ? 'オン' : 'オフ';

    // Volume icon
    const volPct = Math.round((videoEl.muted ? 0 : videoEl.volume) * 100);
    volumeValue.textContent = `${volPct}%`;
    volumeSlider.value = String(videoEl.muted ? 0 : videoEl.volume);
    if (videoEl.muted || videoEl.volume === 0) {
      volumeWavePath.setAttribute('d', 'M16 9l5 6M21 9l-5 6');
    } else if (videoEl.volume < 0.5) {
      volumeWavePath.setAttribute('d', 'M15.5 8.5a5 5 0 0 1 0 7');
    } else {
      volumeWavePath.setAttribute('d', 'M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13');
    }

    updateVhsTrackingStyle();
    updateOsd();
  }

  /* -------------------------------------------------------------------
     Transport Functions (Play / Pause / Stop / FF / REW / Seek)
     ------------------------------------------------------------------- */
  function clearRewindLoop() {
    if (rewTimer) {
      clearInterval(rewTimer);
      rewTimer = null;
    }
  }

  function startPlayback() {
    if (!state.mediaLoaded || state.isBusy) {
      openFilePicker();
      return;
    }
    if (state.trayOpen && state.mode === 'dvd') {
      closeDvdTray(() => startPlayback());
      return;
    }
    clearRewindLoop();
    closeDvdMenu();
    screenError.hidden = true;
    videoEl.playbackRate = state.playbackRate;
    const p = videoEl.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
    state.transport = 'playing';
    playClickSfx(580, 0.035);
    showOsdTemporary('PLAY ▶', 2200);
    syncUI();
  }

  function pausePlayback() {
    if (!state.mediaLoaded || state.isBusy) return;
    clearRewindLoop();
    videoEl.pause();
    state.transport = 'paused';
    playClickSfx(430, 0.035);
    showOsdTemporary('PAUSE ❚❚', 0);
    syncUI();
  }

  function stopPlayback() {
    if (!state.mediaLoaded || state.isBusy) return;
    clearRewindLoop();
    videoEl.pause();
    try {
      videoEl.currentTime = 0;
    } catch (_) {}
    state.transport = 'stopped';
    playClickSfx(360, 0.04);
    showOsdTemporary('STOP ■', 0);
    syncUI();
  }

  function fastForward() {
    if (!state.mediaLoaded || state.isBusy) return;
    if (state.trayOpen && state.mode === 'dvd') return;
    clearRewindLoop();
    closeDvdMenu();

    if (state.transport === 'ff') {
      state.ffRate = state.ffRate === 2 ? 4 : state.ffRate === 4 ? 8 : 2;
    } else {
      state.ffRate = 2;
    }
    state.transport = 'ff';
    videoEl.playbackRate = state.ffRate;
    videoEl.play().catch(() => {});
    playMotorSfx(240, 420, 0.25);
    showOsdTemporary(`FF ▶▶ ${state.ffRate}×`, 0);
    syncUI();
  }

  function rewind() {
    if (!state.mediaLoaded || state.isBusy) return;
    if (state.trayOpen && state.mode === 'dvd') return;
    closeDvdMenu();

    if (state.transport === 'rew') {
      state.rewRate = state.rewRate === 2 ? 4 : state.rewRate === 4 ? 8 : 2;
    } else {
      state.rewRate = 2;
    }
    state.transport = 'rew';
    videoEl.pause();
    clearRewindLoop();
    playMotorSfx(420, 220, 0.25);
    showOsdTemporary(`REW ◀◀ ${state.rewRate}×`, 0);
    syncUI();

    const stepInterval = 80;
    rewTimer = setInterval(() => {
      if (state.transport !== 'rew' || !state.mediaLoaded) {
        clearRewindLoop();
        return;
      }
      const next = Math.max(0, videoEl.currentTime - (stepInterval / 1000) * state.rewRate * 1.4);
      videoEl.currentTime = next;
      if (next <= 0.05) {
        stopPlayback();
      } else {
        syncUI();
      }
    }, stepInterval);
  }

  function jumpToTime(sec) {
    if (!state.mediaLoaded || !Number.isFinite(videoEl.duration)) return;
    const clamped = Math.max(0, Math.min(videoEl.duration, sec));
    videoEl.currentTime = clamped;
    showOsdTemporary(null, 1500);
    syncUI();
  }

  /* -------------------------------------------------------------------
     Loading Animations: VHS Cassette Insert / Eject
     ------------------------------------------------------------------- */
  function animateVhsInsert(onComplete) {
    state.isBusy = true;
    vhsFlap.classList.add('is-open');
    vhsCassette.classList.remove('is-ejecting', 'is-inside');
    void vhsCassette.offsetWidth; // trigger reflow for replay
    vhsCassette.classList.add('is-inserting');
    playMotorSfx(120, 240, 0.85);
    syncUI();

    setTimeout(() => {
      vhsCassette.classList.remove('is-inserting');
      vhsCassette.classList.add('is-inside');
      vhsFlap.classList.remove('is-open');
      playClickSfx(210, 0.07);
      state.isBusy = false;
      syncUI();
      if (onComplete) onComplete();
    }, 1050);
  }

  function animateVhsEject() {
    if (state.isBusy) return;
    if (!state.mediaLoaded) {
      openFilePicker();
      return;
    }
    clearRewindLoop();
    videoEl.pause();
    state.isBusy = true;
    vhsFlap.classList.add('is-open');
    vhsCassette.classList.remove('is-inside', 'is-inserting');
    void vhsCassette.offsetWidth;
    vhsCassette.classList.add('is-ejecting');
    playMotorSfx(220, 110, 0.78);
    showOsdTemporary('EJECT ⏏', 1500);
    syncUI();

    setTimeout(() => {
      vhsCassette.classList.remove('is-ejecting');
      vhsFlap.classList.remove('is-open');
      clearLoadedVideo();
      state.isBusy = false;
      syncUI();
    }, 1020);
  }

  /* -------------------------------------------------------------------
     Loading Animations: DVD Motorized Tray Open / Close
     ------------------------------------------------------------------- */
  function openDvdTray(onComplete) {
    if (state.isBusy) return;
    if (state.trayOpen) {
      if (onComplete) onComplete();
      return;
    }
    clearRewindLoop();
    videoEl.pause();
    closeDvdMenu();
    state.isBusy = true;
    playMotorSfx(160, 260, 0.55);
    dvdDrawerDoor.classList.add('is-open');
    dvdTray.classList.add('is-open');
    state.trayOpen = true;
    syncUI();

    setTimeout(() => {
      state.isBusy = false;
      syncUI();
      if (onComplete) onComplete();
    }, 560);
  }

  function closeDvdTray(onComplete) {
    if (state.isBusy) return;
    if (!state.trayOpen) {
      if (onComplete) onComplete();
      return;
    }
    state.isBusy = true;
    playMotorSfx(250, 150, 0.55);
    dvdTray.classList.remove('is-open');
    setTimeout(() => {
      dvdDrawerDoor.classList.remove('is-open');
      state.trayOpen = false;
      state.isBusy = false;
      playClickSfx(320, 0.05);
      syncUI();
      if (onComplete) onComplete();
    }, 540);
  }

  function handleDvdEjectToggle() {
    if (state.isBusy) return;
    if (state.trayOpen) {
      closeDvdTray(() => {
        if (state.mediaLoaded) {
          openDvdMenu('main');
        }
      });
    } else {
      openDvdTray();
    }
  }

  /* -------------------------------------------------------------------
     File Loading & Local Media Shelf
     ------------------------------------------------------------------- */
  function openFilePicker() {
    fileInput.value = '';
    fileInput.click();
  }

  function addFilesToLibrary(fileList) {
    const files = Array.from(fileList || []).filter(
      (f) => f.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv|ogv|avi)$/i.test(f.name)
    );
    if (!files.length) return;

    const firstNewIndex = state.library.length;
    files.forEach((file) => {
      state.library.push({
        name: file.name,
        file,
        url: URL.createObjectURL(file),
      });
    });

    renderLibraryShelf();
    loadMediaAtIndex(firstNewIndex, true);
  }

  function loadMediaAtIndex(index, withAnimation = true) {
    const item = state.library[index];
    if (!item || state.isBusy) return;

    clearRewindLoop();
    videoEl.pause();
    screenError.hidden = true;

    state.activeIndex = index;
    state.mediaLoaded = true;
    state.transport = 'stopped';
    state.chapters = [];

    const title = cleanTitle(item.name);
    vhsCassetteLabel.textContent = title;
    dvdDiscTitle.textContent = title;
    dvdMenuTitle.textContent = title;

    videoEl.src = item.url;
    videoEl.load();
    renderLibraryShelf();

    if (state.mode === 'vhs') {
      if (withAnimation) {
        animateVhsInsert(() => {
          startPlayback();
        });
      } else {
        vhsCassette.classList.add('is-inside');
        startPlayback();
      }
    } else {
      if (withAnimation) {
        if (state.trayOpen) {
          closeDvdTray(() => {
            openDvdMenu('main');
          });
        } else {
          openDvdTray(() => {
            setTimeout(() => {
              closeDvdTray(() => {
                openDvdMenu('main');
              });
            }, 380);
          });
        }
      } else {
        openDvdMenu('main');
      }
    }

    syncUI();
  }

  function clearLoadedVideo() {
    clearRewindLoop();
    videoEl.pause();
    videoEl.removeAttribute('src');
    videoEl.load();
    state.mediaLoaded = false;
    state.transport = 'stopped';
    state.chapters = [];
    state.dvdMenuOpen = false;
    dvdMenuOverlay.hidden = true;
    screenError.hidden = true;
    vhsCassetteLabel.textContent = '動画を選択して挿入';
    dvdDiscTitle.textContent = 'NO DISC';
    dvdMenuTitle.textContent = 'DISC TITLE';
    renderChapterTicks();
    renderLibraryShelf();
    syncUI();
  }

  function renderLibraryShelf() {
    if (!state.library.length) {
      mediaShelf.hidden = true;
      return;
    }
    mediaShelf.hidden = false;
    shelfList.innerHTML = '';
    state.library.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `shelf-item${idx === state.activeIndex && state.mediaLoaded ? ' is-current' : ''}`;
      btn.innerHTML = `<span class="shelf-item-index">${String(idx + 1).padStart(2, '0')}</span><span class="shelf-item-name"></span>`;
      btn.querySelector('.shelf-item-name').textContent = cleanTitle(item.name);
      btn.addEventListener('click', () => {
        loadMediaAtIndex(idx, true);
      });
      shelfList.appendChild(btn);
    });
  }

  /* -------------------------------------------------------------------
     DVD Menu Control
     ------------------------------------------------------------------- */
  function openDvdMenu(view = 'main') {
    if (state.mode !== 'dvd') return;
    if (!state.mediaLoaded) {
      openFilePicker();
      return;
    }
    clearRewindLoop();
    videoEl.pause();
    state.transport = state.transport === 'stopped' ? 'stopped' : 'paused';
    state.dvdMenuOpen = true;
    state.dvdMenuView = view;
    dvdMenuOverlay.hidden = false;
    dvdMenuMain.hidden = view !== 'main';
    dvdMenuChapters.hidden = view !== 'chapters';
    dvdMenuSettings.hidden = view !== 'settings';
    state.dvdMenuIndex = 0;
    highlightDvdMenuItem();
    playClickSfx(660, 0.04);
    syncUI();
  }

  function closeDvdMenu() {
    state.dvdMenuOpen = false;
    dvdMenuOverlay.hidden = true;
    syncUI();
  }

  function getActiveMenuButtons() {
    if (state.dvdMenuView === 'main') {
      return Array.from(dvdMenuMain.querySelectorAll('.dvd-menu-item'));
    }
    if (state.dvdMenuView === 'chapters') {
      return Array.from(dvdMenuChapters.querySelectorAll('.chapter-card, .dvd-back-btn'));
    }
    return Array.from(dvdMenuSettings.querySelectorAll('.dvd-menu-item, .dvd-back-btn'));
  }

  function highlightDvdMenuItem() {
    const items = getActiveMenuButtons();
    if (!items.length) return;
    state.dvdMenuIndex = (state.dvdMenuIndex + items.length) % items.length;
    items.forEach((el, i) => {
      el.classList.toggle('is-selected', i === state.dvdMenuIndex);
    });
  }

  /* -------------------------------------------------------------------
     Mode Switching (VHS <-> DVD)
     ------------------------------------------------------------------- */
  function switchMode(targetMode) {
    if (state.mode === targetMode || state.isBusy) return;
    playClickSfx(520, 0.05);
    state.mode = targetMode;
    body.setAttribute('data-mode', targetMode);

    const isVhs = targetMode === 'vhs';
    modeVhsBtn.classList.toggle('is-active', isVhs);
    modeVhsBtn.setAttribute('aria-selected', String(isVhs));
    modeDvdBtn.classList.toggle('is-active', !isVhs);
    modeDvdBtn.setAttribute('aria-selected', String(!isVhs));

    vhsDeck.hidden = !isVhs;
    dvdDeck.hidden = isVhs;

    if (isVhs) {
      closeDvdMenu();
      state.trayOpen = false;
      dvdTray.classList.remove('is-open');
      dvdDrawerDoor.classList.remove('is-open');
      if (state.mediaLoaded) {
        vhsCassette.classList.add('is-inside');
      } else {
        vhsCassette.classList.remove('is-inside');
      }
      ensureNoiseLoop();
    } else {
      if (state.mediaLoaded) {
        dvdMenuTitle.textContent = cleanTitle(state.library[state.activeIndex].name);
        renderChapterTicks();
        renderChapterGrid();
      }
    }

    renderChapterTicks();
    showOsdTemporary(null, 2000);
    syncUI();
  }

  /* -------------------------------------------------------------------
     Event Listeners Wiring
     ------------------------------------------------------------------- */
  modeVhsBtn.addEventListener('click', () => switchMode('vhs'));
  modeDvdBtn.addEventListener('click', () => switchMode('dvd'));

  [openFileBtn, placeholderOpenBtn, errorRetryBtn, addMoreBtn].forEach((btn) => {
    btn.addEventListener('click', openFilePicker);
  });

  vhsCassette.addEventListener('click', () => {
    if (!state.mediaLoaded) {
      openFilePicker();
    } else {
      animateVhsInsert(() => startPlayback());
    }
  });

  dvdDisc.addEventListener('click', () => {
    if (!state.mediaLoaded) {
      openFilePicker();
    } else {
      handleDvdEjectToggle();
    }
  });

  fileInput.addEventListener('change', (e) => {
    addFilesToLibrary(e.target.files);
  });

  // Drag and Drop onto Monitor Screen
  ['dragenter', 'dragover'].forEach((evt) => {
    screenContainer.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropOverlayText.textContent = state.mode === 'vhs' ? '動画をドロップしてカセット挿入' : '動画をドロップしてDVDセット';
      dropOverlay.classList.add('is-visible');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    screenContainer.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropOverlay.classList.remove('is-visible');
    });
  });

  screenContainer.addEventListener('drop', (e) => {
    if (e.dataTransfer && e.dataTransfer.files) {
      addFilesToLibrary(e.dataTransfer.files);
    }
  });

  // Transport Buttons on both VHS & DVD decks
  document.querySelectorAll('.hw-btn[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if (action === 'play') startPlayback();
      else if (action === 'pause') pausePlayback();
      else if (action === 'stop') stopPlayback();
      else if (action === 'ff') fastForward();
      else if (action === 'rew') rewind();
      else if (action === 'eject') {
        if (state.mode === 'vhs') animateVhsEject();
        else handleDvdEjectToggle();
      }
    });
  });

  // DVD Menu buttons
  dvdMenuBtn.addEventListener('click', () => {
    if (state.dvdMenuOpen) {
      closeDvdMenu();
      if (state.mediaLoaded) startPlayback();
    } else {
      openDvdMenu('main');
    }
  });

  dvdTopMenuBtn.addEventListener('click', () => {
    openDvdMenu('chapters');
  });

  dvdMenuOverlay.addEventListener('click', (e) => {
    const item = e.target.closest('[data-dvd-action]');
    if (!item) return;
    const action = item.dataset.dvdAction;
    if (action === 'play') {
      closeDvdMenu();
      startPlayback();
    } else if (action === 'chapters') {
      openDvdMenu('chapters');
    } else if (action === 'settings') {
      openDvdMenu('settings');
    } else if (action === 'eject') {
      closeDvdMenu();
      openDvdTray(() => {
        clearLoadedVideo();
      });
    } else if (action === 'back') {
      openDvdMenu('main');
    } else if (action === 'toggle-mute') {
      videoEl.muted = !videoEl.muted;
      playClickSfx(600, 0.03);
      syncUI();
    } else if (action === 'toggle-repeat') {
      state.repeat = !state.repeat;
      videoEl.loop = state.repeat;
      playClickSfx(600, 0.03);
      syncUI();
    } else if (action === 'toggle-osd') {
      state.osdEnabled = !state.osdEnabled;
      playClickSfx(600, 0.03);
      syncUI();
    }
  });

  // Video click toggles play/pause when loaded & menu closed
  videoEl.addEventListener('click', () => {
    if (!state.mediaLoaded || state.dvdMenuOpen) return;
    if (state.transport === 'playing') pausePlayback();
    else startPlayback();
  });

  /* -------------------------------------------------------------------
     Lightweight Time Display Updater (Synced via requestVideoFrameCallback)
     Does NOT touch DOM controls/styles/filters every frame — only text/slider!
     ------------------------------------------------------------------- */
  function updateTimeDisplaysOnly() {
    const cur = videoEl.currentTime || 0;
    const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
    const rem = Math.max(0, dur - cur);

    if (!state.isScrubbing && dur > 0) {
      seekBar.value = String(Math.round((cur / dur) * 1000));
    }

    const wholeSec = Math.floor(cur);
    if (wholeSec !== lastSecondShown) {
      lastSecondShown = wholeSec;
      const tShort = formatTime(cur);
      const rShort = `-${formatTime(rem)}`;
      const tLong = formatCounter(cur);
      const rLong = `-${formatCounter(rem)}`;

      currentTimeText.textContent = tShort;
      remainingTimeText.textContent = rShort;
      vhsVfdTime.textContent = tLong;
      vhsVfdRemain.textContent = rLong;
      dvdVfdTime.textContent = tLong;
      dvdVfdRemain.textContent = rLong;
      osdCounter.textContent = tLong;

      if (state.mode === 'dvd' && state.mediaLoaded) {
        const ch = getCurrentChapterNumber();
        dvdVfdChapter.textContent = `T-01 C-${String(ch).padStart(2, '0')}`;
        osdMeta.textContent = `TITLE 01 · CH ${String(ch).padStart(2, '0')}`;
      }
    }
  }

  function cancelVideoFrameLoop() {
    if (hasRVFC && rvfcHandle !== null && typeof videoEl.cancelVideoFrameCallback === 'function') {
      videoEl.cancelVideoFrameCallback(rvfcHandle);
      rvfcHandle = null;
    }
  }

  function onVideoFrame() {
    rvfcHandle = null;
    if (state.mediaLoaded && !videoEl.paused) {
      updateTimeDisplaysOnly();
      if (hasRVFC) {
        rvfcHandle = videoEl.requestVideoFrameCallback(onVideoFrame);
      }
    }
  }

  function startVideoFrameLoop() {
    if (!hasRVFC || rvfcHandle !== null) return;
    rvfcHandle = videoEl.requestVideoFrameCallback(onVideoFrame);
  }

  // VHS Tracking Slider & Master FX Toggle
  vhsNoiseSlider.addEventListener('input', (e) => {
    state.vhsNoiseLevel = Number(e.target.value) / 100;
    updateVhsTrackingStyle();
  });

  vhsNoiseBurstBtn.addEventListener('click', triggerTrackingBurst);
  fxMasterBtn.addEventListener('click', () => setEffectsEnabled(!state.effectsEnabled));
  if (vhsFxToggleBtn) {
    vhsFxToggleBtn.addEventListener('click', () => setEffectsEnabled(!state.effectsEnabled));
  }

  // Aspect toggle (16:9 / 4:3)
  aspectToggleBtn.addEventListener('click', () => {
    state.aspect43 = !state.aspect43;
    screenContainer.classList.toggle('is-aspect-43', state.aspect43);
    aspectToggleBtn.textContent = state.aspect43 ? '4:3' : '16:9';
    playClickSfx(520, 0.03);
  });

  // Shared Seek Bar
  seekBar.addEventListener('input', () => {
    state.isScrubbing = true;
    const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
    const target = (Number(seekBar.value) / 1000) * dur;
    currentTimeText.textContent = formatTime(target);
    remainingTimeText.textContent = `-${formatTime(Math.max(0, dur - target))}`;
  });

  seekBar.addEventListener('change', () => {
    const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
    if (dur > 0) {
      jumpToTime((Number(seekBar.value) / 1000) * dur);
    }
    state.isScrubbing = false;
  });

  // Volume & Mute
  videoEl.volume = 0.85;
  volumeSlider.addEventListener('input', () => {
    const val = Number(volumeSlider.value);
    videoEl.volume = val;
    if (val > 0 && videoEl.muted) videoEl.muted = false;
    syncUI();
  });

  muteBtn.addEventListener('click', () => {
    videoEl.muted = !videoEl.muted;
    playClickSfx(480, 0.03);
    syncUI();
  });

  // Speed cycling
  speedBtn.addEventListener('click', () => {
    const idx = SPEED_OPTIONS.indexOf(state.playbackRate);
    state.playbackRate = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    if (state.transport === 'playing') {
      videoEl.playbackRate = state.playbackRate;
    }
    playClickSfx(540, 0.03);
    showOsdTemporary(`${state.playbackRate.toFixed(1)}×`, 1500);
    syncUI();
  });

  // Repeat toggle
  repeatBtn.addEventListener('click', () => {
    state.repeat = !state.repeat;
    videoEl.loop = state.repeat;
    playClickSfx(540, 0.03);
    syncUI();
  });

  // Mechanical SFX toggle
  sfxBtn.addEventListener('click', () => {
    state.sfxEnabled = !state.sfxEnabled;
    if (state.sfxEnabled) playClickSfx(620, 0.03);
    syncUI();
  });

  // Fullscreen toggle (targets monitor screen container so OSD & FX persist)
  fullscreenBtn.addEventListener('click', () => {
    playClickSfx(500, 0.03);
    if (!document.fullscreenElement) {
      if (screenContainer.requestFullscreen) {
        screenContainer.requestFullscreen().catch(() => {});
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  document.addEventListener('fullscreenchange', () => {
    fullscreenBtn.textContent = document.fullscreenElement ? '解除' : '全画面';
  });

  // Pause background loops whenever tab becomes hidden
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopNoiseLoop();
      cancelVideoFrameLoop();
      updateLevelMeterState();
    } else {
      ensureNoiseLoop();
      updateLevelMeterState();
      if (!videoEl.paused) startVideoFrameLoop();
    }
  });

  // HTML5 Video API Events (browser-native playback clock is single source of truth)
  videoEl.addEventListener('loadedmetadata', () => {
    lastSecondShown = -1;
    buildChapters();
    syncUI();
  });

  videoEl.addEventListener('play', () => {
    startVideoFrameLoop();
    updateLevelMeterState();
  });

  videoEl.addEventListener('pause', () => {
    cancelVideoFrameLoop();
    updateLevelMeterState();
  });

  videoEl.addEventListener('seeked', () => {
    lastSecondShown = -1;
    updateTimeDisplaysOnly();
  });

  videoEl.addEventListener('timeupdate', () => {
    // Only drive full UI updates on fallback browsers or when paused/stopped
    if (!hasRVFC || videoEl.paused) {
      updateTimeDisplaysOnly();
    }
  });

  videoEl.addEventListener('ended', () => {
    clearRewindLoop();
    if (state.repeat) return;
    state.transport = 'stopped';
    showOsdTemporary('END ■', 0);
    if (state.mode === 'dvd') {
      openDvdMenu('main');
    } else {
      syncUI();
    }
  });

  videoEl.addEventListener('error', () => {
    if (!state.mediaLoaded) return;
    screenError.hidden = false;
    screenErrorDesc.textContent =
      'ブラウザがこの動画形式のデコードに対応していません。MP4（H.264）またはWebM形式をお試しください。';
    state.transport = 'stopped';
    syncUI();
  });

  // Keyboard Shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (state.dvdMenuOpen && state.mode === 'dvd') {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        state.dvdMenuIndex++;
        highlightDvdMenuItem();
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        state.dvdMenuIndex--;
        highlightDvdMenuItem();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const items = getActiveMenuButtons();
        if (items[state.dvdMenuIndex]) items[state.dvdMenuIndex].click();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDvdMenu();
        return;
      }
    }

    switch (e.key) {
      case ' ':
        e.preventDefault();
        if (!state.mediaLoaded) openFilePicker();
        else if (state.transport === 'playing') pausePlayback();
        else startPlayback();
        break;
      case 'ArrowRight':
        if (state.mediaLoaded) {
          e.preventDefault();
          jumpToTime(videoEl.currentTime + 5);
        }
        break;
      case 'ArrowLeft':
        if (state.mediaLoaded) {
          e.preventDefault();
          jumpToTime(videoEl.currentTime - 5);
        }
        break;
      case 'ArrowUp':
        e.preventDefault();
        videoEl.muted = false;
        videoEl.volume = Math.min(1, videoEl.volume + 0.05);
        syncUI();
        break;
      case 'ArrowDown':
        e.preventDefault();
        videoEl.volume = Math.max(0, videoEl.volume - 0.05);
        syncUI();
        break;
      case 'm':
      case 'M':
        videoEl.muted = !videoEl.muted;
        syncUI();
        break;
      case 'f':
      case 'F':
        fullscreenBtn.click();
        break;
      case 'e':
      case 'E':
        if (state.mode === 'vhs') animateVhsEject();
        else handleDvdEjectToggle();
        break;
      case 'd':
      case 'D':
        if (state.mode === 'dvd') dvdMenuBtn.click();
        break;
      default:
        break;
    }
  });

  /* -------------------------------------------------------------------
     Initialize
     ------------------------------------------------------------------- */
  syncUI();
  ensureNoiseLoop();
})();
