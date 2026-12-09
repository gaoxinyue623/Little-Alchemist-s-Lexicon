/**
 * 双端通用绘本音律引擎 (WeChat Mini Program + Browser H5 + Node 测试兼容)
 * - 三大场景主题背景音乐 (BGM):
 *   1. world    《晨光风之谷》 (奇幻大陆 / 魔导手札 / 学徒营地)
 *   2. battle   《竹林破障曲》 (水墨吟唱战)
 *   3. workshop 《星露炼金坊》 (星盘共鸣阵 / 树屋炼金台)
 * - 全流程交互音效 (SFX): 点击、缔约、施法、命中、配对、倾倒魔药、失误、通关礼乐
 */
(function () {
  const flaMods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const storage = flaMods.storage || (typeof require === 'function' ? require('./storage') : null);

  const isWx = typeof wx !== 'undefined' && typeof wx.createInnerAudioContext === 'function';
  const hasWebAudio =
    !isWx &&
    typeof window !== 'undefined' &&
    Boolean(window.AudioContext || window.webkitAudioContext);

  let currentTheme = '';
  let bgmPaused = false;

  // ============ 微信小程序端音频实现 (InnerAudioContext 本地 WAV) ============
  let wxBgm = null;
  let wxBgmSrc = '';

  const WX_BGM_MAP = {
    world: 'assets/audio/bgm-world.wav',
    battle: 'assets/audio/bgm-battle.wav',
    workshop: 'assets/audio/bgm-workshop.wav'
  };

  const WX_SFX_MAP = {
    tap: 'assets/audio/sfx-tap.wav',
    magic: 'assets/audio/sfx-magic.wav',
    wrong: 'assets/audio/sfx-wrong.wav',
    win: 'assets/audio/sfx-win.wav'
  };

  function ensureWxBgm() {
    if (!wxBgm && isWx) {
      wxBgm = wx.createInnerAudioContext();
      wxBgm.loop = true;
      wxBgm.volume = 0.44;
      if ('obeyMuteSwitch' in wxBgm) {
        wxBgm.obeyMuteSwitch = false;
      }
    }
    return wxBgm;
  }

  function playWxSfx(key, volume = 0.72) {
    if (!isWx || !isSoundEnabled()) return;
    try {
      const ctx = wx.createInnerAudioContext();
      ctx.src = WX_SFX_MAP[key] || WX_SFX_MAP.tap;
      ctx.volume = volume;
      if ('obeyMuteSwitch' in ctx) ctx.obeyMuteSwitch = false;
      ctx.onEnded(() => {
        try { ctx.destroy(); } catch (e) {}
      });
      ctx.onError(() => {
        try { ctx.destroy(); } catch (e) {}
      });
      ctx.play();
    } catch (e) {}
  }

  // ============ H5 网页端实时多声部八音盒/竖琴 Web Audio 合成器 ============
  let webCtx = null;
  let seqTimer = null;
  let seqStep = 0;

  const THEMES = {
    world: {
      stepMs: 390,
      melody: [72, 76, 79, 83, 81, 79, 76, 72, 69, 72, 76, 81, 79, 76, 74, 76],
      bass: [48, 0, 55, 0, 45, 0, 52, 0, 41, 0, 48, 0, 43, 0, 50, 0]
    },
    battle: {
      stepMs: 280,
      melody: [69, 72, 74, 76, 79, 76, 74, 72, 74, 76, 81, 79, 76, 74, 72, 76],
      bass: [45, 0, 52, 0, 45, 0, 52, 0, 41, 0, 48, 0, 43, 0, 50, 0]
    },
    workshop: {
      stepMs: 420,
      melody: [76, 79, 84, 83, 79, 76, 77, 81, 79, 74, 76, 79],
      bass: [52, 60, 64, 55, 59, 62, 53, 57, 60, 55, 59, 62]
    }
  };

  function midiFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function getWebCtx() {
    if (!hasWebAudio) return null;
    if (!webCtx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      webCtx = new Ctor();
    }
    if (webCtx.state === 'suspended') {
      webCtx.resume().catch(() => {});
    }
    return webCtx;
  }

  function playWebNote(midi, durSec = 0.45, gainPeak = 0.055, waveType = 'triangle', delaySec = 0) {
    const ctx = getWebCtx();
    if (!ctx || !midi) return;
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = waveType;
      osc.frequency.setValueAtTime(midiFreq(midi), now);

      sub.type = 'sine';
      sub.frequency.setValueAtTime(midiFreq(midi) * 2, now);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.22, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

      osc.connect(gain);
      sub.connect(subGain);
      subGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      sub.start(now);
      osc.stop(now + durSec + 0.02);
      sub.stop(now + durSec + 0.02);
    } catch (e) {}
  }

  function stopWebSequencer() {
    if (seqTimer) {
      clearInterval(seqTimer);
      seqTimer = null;
    }
  }

  function startWebSequencer(themeName) {
    stopWebSequencer();
    if (!hasWebAudio || !isSoundEnabled() || bgmPaused) return;
    const spec = THEMES[themeName] || THEMES.world;
    seqStep = 0;

    const tick = () => {
      if (!isSoundEnabled() || bgmPaused) return;
      const ctx = getWebCtx();
      if (!ctx || ctx.state !== 'running') return;
      const idx = seqStep % spec.melody.length;
      const mNote = spec.melody[idx];
      const bNote = spec.bass[idx % spec.bass.length];
      if (mNote) playWebNote(mNote, 0.55, 0.045, 'triangle', 0);
      if (bNote) playWebNote(bNote, 0.72, 0.032, 'sine', 0);
      seqStep += 1;
    };

    tick();
    seqTimer = setInterval(tick, spec.stepMs);
  }

  // H5 浏览器首次点击自动解锁音频上下文并唤醒背景乐，切后台自动静音
  if (hasWebAudio && typeof document !== 'undefined') {
    const unlock = () => {
      const ctx = getWebCtx();
      if (ctx && currentTheme && isSoundEnabled() && !bgmPaused && !seqTimer) {
        startWebSequencer(currentTheme);
      }
    };
    ['pointerdown', 'touchstart', 'click'].forEach((ev) => {
      document.addEventListener(ev, unlock, { passive: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseBgm();
      else resumeBgm();
    });
  }

  function isSoundEnabled() {
    if (!storage) return true;
    return storage.loadProfile().soundEnabled !== false;
  }

  // ============ 统一对外 API ============
  function playBgm(theme = 'world') {
    const target = THEMES[theme] ? theme : 'world';
    const changed = currentTheme !== target;
    currentTheme = target;
    bgmPaused = false;

    if (!isSoundEnabled()) {
      stopAllBgm();
      return;
    }

    if (isWx) {
      const bgm = ensureWxBgm();
      const nextSrc = WX_BGM_MAP[target];
      if (bgm) {
        if (wxBgmSrc !== nextSrc) {
          wxBgmSrc = nextSrc;
          bgm.src = nextSrc;
        }
        try { bgm.play(); } catch (e) {}
      }
      return;
    }

    if (hasWebAudio && (changed || !seqTimer)) {
      startWebSequencer(target);
    }
  }

  function stopAllBgm() {
    stopWebSequencer();
    if (wxBgm) {
      try { wxBgm.pause(); } catch (e) {}
    }
  }

  function pauseBgm() {
    bgmPaused = true;
    stopAllBgm();
  }

  function resumeBgm() {
    bgmPaused = false;
    if (currentTheme && isSoundEnabled()) {
      playBgm(currentTheme);
    }
  }

  function toggleSound() {
    const enabled = storage ? storage.toggleSound() : false;
    if (enabled) {
      playTap();
      if (currentTheme) playBgm(currentTheme);
    } else {
      stopAllBgm();
    }
    return enabled;
  }

  function playTap() {
    if (!isSoundEnabled()) return;
    if (isWx) return playWxSfx('tap', 0.65);
    playWebNote(76, 0.14, 0.065, 'sine', 0);
  }

  /** 星盘最后 10 秒星环加速滴答泛音 */
  function playTickFast(remainSec = 10) {
    if (!isSoundEnabled()) return;
    if (isWx) return playWxSfx('tap', 0.45);
    const pitch = 82 + Math.max(0, 10 - Math.ceil(remainSec));
    playWebNote(pitch, 0.09, 0.045, 'sine', 0);
    playWebNote(pitch + 7, 0.08, 0.03, 'triangle', 0.045);
  }

  function playCast() {
    if (!isSoundEnabled()) return;
    if (isWx) return playWxSfx('magic', 0.72);
    [72, 76, 79, 84].forEach((n, i) => playWebNote(n, 0.24, 0.055, 'triangle', i * 0.045));
  }

  function playHit() {
    if (!isSoundEnabled()) return;
    if (isWx) return; // magic WAV 已涵盖连贯命中泛音
    playWebNote(88, 0.22, 0.065, 'sine', 0);
    playWebNote(91, 0.28, 0.05, 'triangle', 0.04);
  }

  function playMatch() {
    if (!isSoundEnabled()) return;
    if (isWx) return playWxSfx('magic', 0.7);
    playWebNote(79, 0.26, 0.06, 'triangle', 0);
    playWebNote(84, 0.34, 0.06, 'sine', 0.07);
  }

  function playPour() {
    if (!isSoundEnabled()) return;
    if (isWx) return playWxSfx('tap', 0.75);
    playWebNote(74, 0.13, 0.06, 'sine', 0);
    playWebNote(81, 0.18, 0.06, 'triangle', 0.05);
  }

  function playWrong() {
    if (!isSoundEnabled()) return;
    if (isWx) return playWxSfx('wrong', 0.72);
    playWebNote(55, 0.18, 0.065, 'triangle', 0);
    playWebNote(49, 0.24, 0.065, 'triangle', 0.11);
  }

  function playVictory() {
    if (!isSoundEnabled()) return;
    if (isWx) return playWxSfx('win', 0.8);
    [72, 76, 79, 84, 88].forEach((n, i) => playWebNote(n, 0.38, 0.068, 'triangle', i * 0.09));
  }

  function playCreate() {
    if (!isSoundEnabled()) return;
    if (isWx) return playWxSfx('win', 0.78);
    [72, 79, 84, 91].forEach((n, i) => playWebNote(n, 0.35, 0.062, 'sine', i * 0.07));
  }

  /**
   * 英语单词/句型真人感朗读（H5 端原生 speechSynthesis 零包体朗读，微信端回退清脆提示音）
   */
  function speakEnglish(rawText) {
    if (!isSoundEnabled()) return false;
    const text = String(rawText || '')
      .replace(/【[^】]*】/g, ' ')
      .replace(/\[ ___ \]/g, ' blank ')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!text) return false;
    if (typeof window !== 'undefined' && window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function') {
      try {
        window.speechSynthesis.cancel();
        const utter = new window.SpeechSynthesisUtterance(text);
        utter.lang = 'en-US';
        utter.rate = 0.88;
        utter.pitch = 1.05;
        window.speechSynthesis.speak(utter);
        return true;
      } catch (e) {}
    }
    playTap();
    return false;
  }

  /**
   * 中文语音夸奖（低龄段答对反馈）：H5 端使用 speechSynthesis 朗读，
   * 微信小游戏无原生 TTS，回退为欢快的胜利提示音
   */
  function speakPraise(rawText) {
    if (!isSoundEnabled()) return false;
    const text = String(rawText || '').replace(/[!！~～]/g, '').trim();
    if (!text) return false;
    if (!isWx && typeof window !== 'undefined' && window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function') {
      try {
        window.speechSynthesis.cancel();
        const utter = new window.SpeechSynthesisUtterance(text);
        utter.lang = 'zh-CN';
        utter.rate = 1.05;
        utter.pitch = 1.35;
        window.speechSynthesis.speak(utter);
        return true;
      } catch (e) {}
    }
    if (isWx) {
      playWxSfx('win', 0.6);
    } else {
      [79, 84, 88, 91].forEach((n, i) => playWebNote(n, 0.22, 0.06, 'sine', i * 0.06));
    }
    return false;
  }

  const audioExport = {
    isSoundEnabled,
    playBgm,
    pauseBgm,
    resumeBgm,
    toggleSound,
    playTap,
    playTickFast,
    playCast,
    playHit,
    playMatch,
    playPour,
    playWrong,
    playVictory,
    playWin: playVictory,
    playCreate,
    speakEnglish,
    speakPraise
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = audioExport;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.audioManager = audioExport;
  }
})();
