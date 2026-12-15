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
  const voicePack =
    flaMods.voicePackManifest ||
    (typeof require === 'function' ? require('../data/voicePackManifest') : null);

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
  let bgmDuckFactor = 1.0;
  let duckRestoreTimer = null;
  let activeVoiceStopper = null;
  let liveTtsState = 'unknown'; // 'unknown' | 'available' | 'unavailable'
  let cachedVoices = [];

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
      if (mNote) playWebNote(mNote, 0.55, 0.045 * bgmDuckFactor, 'triangle', 0);
      if (bNote) playWebNote(bNote, 0.72, 0.032 * bgmDuckFactor, 'sine', 0);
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
      stopActiveVoice();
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

  // ============ 三层高拟真小女孩（星露）语音系统 ============
  // 第 1 层：离线预录制神经网络小女孩语音包 (assets/audio/voices/*.mp3，微信小游戏 + H5 双端零延迟直出)
  // 第 2 层：H5 本地开发服务按需实时合成同音色童声 (/api/tts: zh-CN-XiaoyiNeural / en-US-AnaNeural)
  // 第 3 层：智能挑选自然女童/女声并保留标点呼吸韵律的 Web Speech 优雅降级

  function resolveVoiceUrl(relPath) {
    const br = typeof globalThis !== 'undefined' && globalThis.FLA_MODULES && globalThis.FLA_MODULES.bridge;
    if (br && typeof br.resolveAssetUrl === 'function') {
      return br.resolveAssetUrl(relPath);
    }
    return relPath;
  }

  function setBgmDucked(ducked) {
    if (duckRestoreTimer) {
      clearTimeout(duckRestoreTimer);
      duckRestoreTimer = null;
    }
    if (ducked) {
      bgmDuckFactor = 0.38;
      if (wxBgm) {
        try { wxBgm.volume = 0.18; } catch (e) {}
      }
    } else {
      duckRestoreTimer = setTimeout(() => {
        bgmDuckFactor = 1.0;
        if (wxBgm) {
          try { wxBgm.volume = 0.44; } catch (e) {}
        }
      }, 180);
    }
  }

  function stopActiveVoice() {
    if (activeVoiceStopper) {
      const fn = activeVoiceStopper;
      activeVoiceStopper = null;
      try { fn(); } catch (e) {}
    }
    if (!isWx && typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    setBgmDucked(false);
  }

  function playLocalVoiceFile(relPath, onFail) {
    if (!relPath || !isSoundEnabled()) return false;
    stopActiveVoice();

    if (isWx) {
      try {
        const ctx = wx.createInnerAudioContext();
        const cleanRel = String(relPath).replace(/^\/+/, '');
        ctx.src = cleanRel;
        ctx.volume = 0.96;
        if ('obeyMuteSwitch' in ctx) ctx.obeyMuteSwitch = false;
        setBgmDucked(true);
        const cleanup = () => {
          if (activeVoiceStopper === cleanup) activeVoiceStopper = null;
          setBgmDucked(false);
          try { ctx.stop(); } catch (e) {}
          try { ctx.destroy(); } catch (e) {}
        };
        activeVoiceStopper = cleanup;
        ctx.onEnded(() => {
          if (activeVoiceStopper === cleanup) activeVoiceStopper = null;
          setBgmDucked(false);
          try { ctx.destroy(); } catch (e) {}
        });
        ctx.onError(() => {
          if (activeVoiceStopper === cleanup) activeVoiceStopper = null;
          setBgmDucked(false);
          try { ctx.destroy(); } catch (e) {}
          if (onFail) onFail();
        });
        ctx.play();
        return true;
      } catch (e) {
        setBgmDucked(false);
        if (onFail) onFail();
        return false;
      }
    }

    const AudioCtor =
      (typeof Audio === 'function' && Audio) ||
      (typeof window !== 'undefined' && typeof window.Audio === 'function' && window.Audio);
    if (AudioCtor) {
      try {
        const url = resolveVoiceUrl(relPath);
        const el = new AudioCtor(url);
        el.volume = 0.95;
        setBgmDucked(true);
        let settled = false;
        const cleanup = () => {
          if (activeVoiceStopper === cleanup) activeVoiceStopper = null;
          setBgmDucked(false);
          try {
            el.pause();
            el.src = '';
          } catch (e) {}
        };
        activeVoiceStopper = cleanup;
        el.onended = () => {
          if (activeVoiceStopper === cleanup) activeVoiceStopper = null;
          setBgmDucked(false);
        };
        el.onerror = () => {
          if (settled) return;
          settled = true;
          if (activeVoiceStopper === cleanup) activeVoiceStopper = null;
          setBgmDucked(false);
          if (onFail) onFail();
        };
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            if (settled) return;
            settled = true;
            if (activeVoiceStopper === cleanup) activeVoiceStopper = null;
            setBgmDucked(false);
            if (onFail) onFail();
          });
        }
        return true;
      } catch (e) {
        setBgmDucked(false);
      }
    }
    if (onFail) onFail();
    return false;
  }

  function tryPlayServerNeuralTts(text, lang, onFallback) {
    if (isWx || liveTtsState === 'unavailable') {
      if (onFallback) onFallback();
      return false;
    }
    const canHttp =
      typeof window !== 'undefined' &&
      window.location &&
      /^https?:$/i.test(window.location.protocol || '');
    const AudioCtor =
      (typeof Audio === 'function' && Audio) ||
      (typeof window !== 'undefined' && typeof window.Audio === 'function' && window.Audio);
    if (!canHttp || !AudioCtor) {
      if (onFallback) onFallback();
      return false;
    }

    if (liveTtsState === 'unknown' && typeof fetch === 'function') {
      fetch('/api/tts/status')
        .then((r) => (r && r.ok ? r.json() : { available: false }))
        .then((info) => {
          if (!info || !info.available) {
            liveTtsState = 'unavailable';
            if (onFallback) onFallback();
          } else {
            liveTtsState = 'available';
            tryPlayServerNeuralTts(text, lang, onFallback);
          }
        })
        .catch(() => {
          liveTtsState = 'unavailable';
          if (onFallback) onFallback();
        });
      return true;
    }

    stopActiveVoice();
    try {
      const endpoint = `/api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(text)}`;
      const el = new AudioCtor(endpoint);
      el.volume = 0.96;
      setBgmDucked(true);
      let failed = false;
      const failOnce = () => {
        if (failed) return;
        failed = true;
        if (liveTtsState === 'unknown') liveTtsState = 'unavailable';
        if (activeVoiceStopper === cleanup) activeVoiceStopper = null;
        setBgmDucked(false);
        if (onFallback) onFallback();
      };
      const cleanup = () => {
        if (activeVoiceStopper === cleanup) activeVoiceStopper = null;
        setBgmDucked(false);
        try {
          el.pause();
          el.src = '';
        } catch (e) {}
      };
      activeVoiceStopper = cleanup;
      el.onloadeddata = () => {
        liveTtsState = 'available';
      };
      el.onended = () => {
        if (activeVoiceStopper === cleanup) activeVoiceStopper = null;
        setBgmDucked(false);
      };
      el.onerror = failOnce;
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(failOnce);
      }
      return true;
    } catch (e) {
      setBgmDucked(false);
      if (onFallback) onFallback();
      return false;
    }
  }

  // 智能遴选浏览器端最贴近自然女孩/甜美女声的发音人（坚决避开机械男声与生硬合成器）
  if (!isWx && typeof window !== 'undefined' && window.speechSynthesis) {
    const refreshVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices();
        if (Array.isArray(list) && list.length > 0) cachedVoices = list;
      } catch (e) {}
    };
    refreshVoices();
    if ('onvoiceschanged' in window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }

  function pickBestBrowserGirlVoice(langPrefix) {
    if (!cachedVoices.length && typeof window !== 'undefined' && window.speechSynthesis) {
      try { cachedVoices = window.speechSynthesis.getVoices() || []; } catch (e) {}
    }
    const isZh = langPrefix === 'zh';
    let best = null;
    let bestScore = -999;
    for (const v of cachedVoices) {
      const vLang = String(v.lang || '').toLowerCase();
      if (isZh && !vLang.startsWith('zh')) continue;
      if (!isZh && !vLang.startsWith('en')) continue;

      const name = String(v.name || '');
      let score = 0;
      if (isZh) {
        if (/Xiaoyi|Xiaoshuang/i.test(name)) score += 120;
        else if (/Xiaoxiao|Xiaomeng|Xiaohan|Xiaomo/i.test(name)) score += 90;
        else if (/Natural|Neural|Premium|Enhanced/i.test(name)) score += 65;
        if (/Meijia|Sin-?Ji|Ting-?Ting|Tingting/i.test(name)) score += 35;
        if (/zh-cn|cmn-hans/i.test(vLang)) score += 20;
        if (/Yunjian|Yunyang|Yunxi|Kangkang|Danny/i.test(name)) score -= 80;
      } else {
        if (/\bAna\b/i.test(name)) score += 130;
        else if (/Aria|Emma|Ava|Jenny|Michelle/i.test(name)) score += 90;
        else if (/Natural|Neural|Premium|Enhanced/i.test(name)) score += 65;
        if (/Samantha|Allison|Victoria|Karen|Tessa|Google US English/i.test(name)) score += 40;
        if (/en-us/i.test(vLang)) score += 18;
        if (/Guy|Christopher|Eric|Roger|Steffan|Alex|Daniel|Fred|Albert|Zarvox/i.test(name)) score -= 85;
      }
      if (!v.localService) score += 12; // 云端神经音色通常远比旧版离线共振峰自然
      if (score > bestScore) {
        bestScore = score;
        best = v;
      }
    }
    return best;
  }

  function speakBrowserHumanized(text, lang) {
    if (isWx || typeof window === 'undefined' || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      return false;
    }
    try {
      stopActiveVoice();
      const utter = new window.SpeechSynthesisUtterance(text);
      const isEn = lang === 'en';
      utter.lang = isEn ? 'en-US' : 'zh-CN';
      const chosen = pickBestBrowserGirlVoice(isEn ? 'en' : 'zh');
      if (chosen) utter.voice = chosen;

      // 拟人化呼吸微扰动，杜绝高倍变调(1.35)带来的刺耳电子花栗鼠感
      const jitter = (Math.random() - 0.5) * 0.04;
      const isAlreadyChildNeural = chosen && /Xiaoyi|Xiaoshuang|\bAna\b/i.test(chosen.name || '');
      utter.rate = isEn ? 0.88 + jitter * 0.5 : (isAlreadyChildNeural ? 0.99 : 0.97) + jitter;
      utter.pitch = isAlreadyChildNeural ? 1.04 : 1.13 + jitter;
      utter.volume = 0.96;

      setBgmDucked(true);
      utter.onend = () => setBgmDucked(false);
      utter.onerror = () => setBgmDucked(false);
      window.speechSynthesis.speak(utter);
      return true;
    } catch (e) {
      setBgmDucked(false);
      return false;
    }
  }

  /**
   * 从英语题目对象或原始题干中提取最自然、完整的英语朗读语句（绝不机械念出 "blank"）
   */
  function extractEnglishSpeechText(input, isAnswered = false) {
    if (!input) return '';
    if (typeof input === 'object') {
      const prompt = String(input.prompt || input.stem || '');
      const ans = String(input.answerText || '').trim();
      // 1. 填空题：已作答则自动填入正确单词读出完整地道句子；未作答则用自然气口停顿代替刺耳的 "blank"
      if (prompt.indexOf('[ ___ ]') !== -1) {
        const filled = isAnswered && ans ? prompt.replace(/\[ ___ \]/g, ans) : prompt.replace(/\[ ___ \]/g, ', ... ');
        return extractEnglishSpeechText(filled, isAnswered);
      }
      // 2. 中文题干中带引号的英语词句（如：关于“piece of cake”，哪一项正确？）
      const quoted = prompt.match(/[“"']([A-Za-z][A-Za-z0-9\s,'?!.-]{1,80})[”"']/);
      if (quoted && quoted[1]) {
        return quoted[1].trim();
      }
      return extractEnglishSpeechText(prompt || ans, isAnswered);
    }

    return String(input || '')
      .replace(/【[^】]*】/g, ' ')
      .replace(/\[ ___ \]/g, ', ... ')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[^A-Za-z0-9]+/, '')
      .trim();
  }

  /**
   * 英语单词/句型拟人小女孩朗读（优先 H5 安娜神经童声 / 智能自然女童发音人）
   */
  function speakEnglish(rawInput, opts = {}) {
    if (!isSoundEnabled()) return false;
    const text = extractEnglishSpeechText(rawInput, Boolean(opts.isAnswered));
    if (!text) return false;

    if (!isWx) {
      return tryPlayServerNeuralTts(text, 'en', () => {
        if (!speakBrowserHumanized(text, 'en')) {
          playTap();
        }
      });
    }
    playTap();
    return false;
  }

  /**
   * 中文小女孩（星露）拟人化情感语音：
   * - 精确命中离线精修童声包时，微信小游戏与 H5 双端均 0 延迟播放高表现力真童声录音
   * - 动态特色台词在 H5 本地服务下自动实时合成同音色晓伊童声，离线环境平滑回退至对应情绪童声录音
   */
  function speakPraise(rawText, hint = '') {
    if (!isSoundEnabled()) return false;
    // 保留感叹号、问号、逗号等自然情感韵律标点，绝不再粗暴删掉导致平板机械音
    const text = String(rawText || '')
      .replace(/^猫头鹰[:：]\s*/, '')
      .trim();
    if (!text && !hint) return false;

    const resolved = voicePack ? voicePack.resolveVoiceClip(text, hint) : { clip: null, exact: false };

    if (resolved.clip && resolved.exact) {
      return playLocalVoiceFile(resolved.clip.file, () => {
        if (!speakBrowserHumanized(text || resolved.clip.text, 'zh')) {
          playMatch();
        }
      });
    }

    // 动态长句（如大世界点击装饰物童谣）：H5 在线时用同一小女孩神经音色完整读出原文，离线则播放情绪契合的预录童声
    if (!isWx && text) {
      return tryPlayServerNeuralTts(text, 'zh', () => {
        if (resolved.clip) {
          playLocalVoiceFile(resolved.clip.file);
        } else if (!speakBrowserHumanized(text, 'zh')) {
          playMatch();
        }
      });
    }

    if (resolved.clip) {
      return playLocalVoiceFile(resolved.clip.file);
    }
    if (isWx) {
      playWxSfx('win', 0.6);
    } else {
      [79, 84, 88, 91].forEach((n, i) => playWebNote(n, 0.22, 0.06, 'sine', i * 0.06));
    }
    return false;
  }

  /**
   * 全学科读题辅助：英语题提取地道英语句朗读；一二年级低龄中文题自动清理符号并用温柔女童声朗读题干
   */
  function speakQuestion(question, opts = {}) {
    if (!isSoundEnabled() || !question) return false;
    if (question.subject === 'english') {
      return speakEnglish(question, opts);
    }
    let zhText = String(question.prompt || question.stem || '')
      .replace(/^【[^】]*】/, '')
      .replace(/\[ ___ \]/g, opts.isAnswered && question.answerText ? String(question.answerText) : '什么')
      .trim();
    if (question.qType === 'riddle' && Array.isArray(question.clues)) {
      const shown = Math.max(1, Math.min(question.clues.length, Number(opts.cluesShown) || 1));
      zhText = question.clues.slice(0, shown).join('。');
    }
    if (!zhText) return false;
    if (!isWx) {
      return tryPlayServerNeuralTts(zhText, 'zh', () => {
        if (!speakBrowserHumanized(zhText, 'zh')) {
          playTap();
        }
      });
    }
    playTap();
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
    stopActiveVoice,
    extractEnglishSpeechText,
    speakEnglish,
    speakQuestion,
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
