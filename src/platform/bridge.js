/**
 * 跨端运行底座 (WeChat Mini Game wx.* + Browser H5 Canvas 2D)
 * 负责：Retina 高清画布初始化、多端图片纹理缓存、统一触摸/指针事件、原生键盘输入与震动反馈
 */
(function () {
  const isWxGame =
    typeof wx !== 'undefined' &&
    typeof wx.createCanvas === 'function' &&
    typeof wx.createImage === 'function';

  const imageCache = new Map();
  let assetPrefix = '';

  function setAssetPrefix(prefix) {
    assetPrefix = prefix || '';
  }

  function resolveAssetUrl(relPath) {
    const clean = String(relPath || '').replace(/^\/+/, '');
    return assetPrefix ? `${assetPrefix}/${clean}` : clean;
  }

  function loadImage(relPath) {
    const key = String(relPath || '').replace(/^\/+/, '');
    if (imageCache.has(key)) {
      return imageCache.get(key);
    }

    const entry = { img: null, loaded: false, failed: false, width: 0, height: 0, promise: null };
    const url = resolveAssetUrl(key);

    entry.promise = new Promise((resolve) => {
      let img;
      try {
        img = isWxGame ? wx.createImage() : new Image();
      } catch (e) {
        entry.failed = true;
        resolve(entry);
        return;
      }
      entry.img = img;
      img.onload = function () {
        entry.loaded = true;
        entry.width = img.naturalWidth || img.width || 0;
        entry.height = img.naturalHeight || img.height || 0;
        resolve(entry);
      };
      img.onerror = function () {
        entry.failed = true;
        resolve(entry);
      };
      img.src = url;
    });

    imageCache.set(key, entry);
    return entry;
  }

  function preloadImages(paths) {
    return Promise.all((paths || []).map((p) => loadImage(p).promise));
  }

  function getTexture(relPath) {
    const key = String(relPath || '').replace(/^\/+/, '');
    const item = imageCache.get(key);
    if (item) return item;
    return loadImage(key);
  }

  function vibrate(light = true) {
    if (typeof wx !== 'undefined' && typeof wx.vibrateShort === 'function') {
      try {
        wx.vibrateShort({ type: light ? 'light' : 'medium' });
      } catch (e) {}
    } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(light ? 12 : 26);
      } catch (e) {}
    }
  }

  /**
   * 跨端文本输入桥接：
   * - 微信小游戏端调用原生 wx.showKeyboard
   * - H5 端弹出绘本风浮动输入蒙层（若无 DOM 则退回 window.prompt）
   */
  function promptNickname(defaultValue, maxLen, onConfirm) {
    const initVal = String(defaultValue || '星露').slice(0, maxLen || 8);

    if (isWxGame && typeof wx.showKeyboard === 'function') {
      const handleConfirm = (res) => {
        cleanup();
        const text = String((res && res.value) || '').trim().slice(0, maxLen || 8);
        onConfirm(text || initVal);
      };
      const handleComplete = () => {
        cleanup();
      };
      const cleanup = () => {
        try {
          if (wx.offKeyboardConfirm) wx.offKeyboardConfirm(handleConfirm);
          if (wx.offKeyboardComplete) wx.offKeyboardComplete(handleComplete);
          if (wx.hideKeyboard) wx.hideKeyboard();
        } catch (e) {}
      };
      if (wx.onKeyboardConfirm) wx.onKeyboardConfirm(handleConfirm);
      if (wx.onKeyboardComplete) wx.onKeyboardComplete(handleComplete);
      wx.showKeyboard({
        defaultValue: initVal,
        maxLength: maxLen || 8,
        multiple: false,
        confirmHold: false,
        confirmType: 'done'
      });
      return;
    }

    if (typeof document !== 'undefined' && document.body && document.createElement) {
      const existing = document.getElementById('fla-input-overlay');
      if (existing) existing.remove();

      const mask = document.createElement('div');
      mask.id = 'fla-input-overlay';
      mask.style.cssText =
        'position:fixed;inset:0;background:rgba(28,16,8,0.62);display:flex;align-items:center;justify-content:center;z-index:9999;padding:20px;font-family:"Songti SC","PingFang SC",serif;';

      const card = document.createElement('div');
      card.style.cssText =
        'width:100%;max-width:320px;background:linear-gradient(180deg,#FFFDF7,#F1DFBE);border:3px solid #3B2516;border-radius:18px;padding:18px 16px;box-shadow:0 16px 40px rgba(0,0,0,0.45);text-align:center;color:#382314;';

      const title = document.createElement('div');
      title.textContent = '镌刻小法师名讳';
      title.style.cssText = 'font-size:17px;font-weight:900;margin-bottom:10px;';

      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = maxLen || 8;
      input.value = initVal;
      input.placeholder = '输入 1-8 字名讳';
      input.style.cssText =
        'width:100%;box-sizing:border-box;padding:9px 12px;border:2.5px solid #4A3120;border-radius:11px;background:#FFF9EC;font-size:16px;font-weight:800;color:#2E1B0E;text-align:center;outline:none;font-family:inherit;';

      const btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:flex;gap:10px;margin-top:14px;';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.textContent = '取消';
      cancelBtn.style.cssText =
        'flex:1;padding:9px 0;border-radius:11px;border:2.5px solid #4A3120;background:#EFE0C2;color:#4E341F;font-weight:800;font-size:14px;cursor:pointer;font-family:inherit;';

      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.textContent = '确定';
      okBtn.style.cssText =
        'flex:1;padding:9px 0;border-radius:11px;border:2.5px solid #4A3120;background:linear-gradient(180deg,#FFE08A,#E8B04B);color:#422711;font-weight:900;font-size:14px;cursor:pointer;font-family:inherit;';

      const finish = (apply) => {
        const val = String(input.value || '').trim().slice(0, maxLen || 8);
        mask.remove();
        if (apply) onConfirm(val || initVal);
      };

      cancelBtn.onclick = () => finish(false);
      okBtn.onclick = () => finish(true);
      input.onkeydown = (ev) => {
        if (ev.key === 'Enter') finish(true);
        if (ev.key === 'Escape') finish(false);
      };

      btnRow.appendChild(cancelBtn);
      btnRow.appendChild(okBtn);
      card.appendChild(title);
      card.appendChild(input);
      card.appendChild(btnRow);
      mask.appendChild(card);
      document.body.appendChild(mask);
      setTimeout(() => {
        try {
          input.focus();
          input.select();
        } catch (e) {}
      }, 20);
      return;
    }

    if (typeof window !== 'undefined' && typeof window.prompt === 'function') {
      const ans = window.prompt('输入小法师名讳：', initVal);
      if (ans !== null) {
        onConfirm(String(ans).trim().slice(0, maxLen || 8) || initVal);
      }
    } else {
      onConfirm(initVal);
    }
  }

  /**
   * 初始化主画布与 1:1 等比无畸变逻辑坐标系
   * 核心保证：任何手机/平板/模拟器窗口尺寸下 canvas.width / logicalWidth === canvas.height / logicalHeight，
   * 彻底杜绝画面被纵向压扁或横向拉伸！
   */
  function createStageRuntime(options = {}) {
    let logicalWidth = 390;
    let logicalHeight = 720;
    let uniformScale = 2;
    let canvas = null;
    let ctx = null;
    let screenW = 390;
    let screenH = 720;
    let dpr = 2;
    let safeTop = 12;
    let safeBottom = 10;

    const computeMetrics = (sw, sh, rawDpr) => {
      screenW = Math.max(240, sw || 390);
      screenH = Math.max(400, sh || 720);
      dpr = Math.min(2.5, Math.max(1.5, rawDpr || 2));

      const physW = Math.round(screenW * dpr);
      const physH = Math.round(screenH * dpr);
      const aspect = physH / Math.max(1, physW);
      const minPortraitAspect = 670 / 390;

      if (aspect >= minPortraitAspect) {
        logicalWidth = 390;
        logicalHeight = 390 * aspect;
      } else {
        // 宽屏窗口或平板：固定最小逻辑高度 670，横向等比拓宽逻辑宽度，保持 1:1 正圆像素绝不压扁
        logicalHeight = 670;
        logicalWidth = 670 / Math.max(0.4, aspect);
      }

      uniformScale = physW / logicalWidth;
      return { physW, physH };
    };

    const useWxCanvas = isWxGame && !options.canvas && typeof wx !== 'undefined';
    if (useWxCanvas) {
      const globalObj = typeof GameGlobal !== 'undefined' ? GameGlobal : globalThis;
      canvas = globalObj.__MAIN_CANVAS__ || wx.createCanvas();
      globalObj.__MAIN_CANVAS__ = canvas;
      const sys = (wx.getSystemInfoSync && wx.getSystemInfoSync()) || {};
      const { physW, physH } = computeMetrics(
        sys.windowWidth || 390,
        sys.windowHeight || 844,
        sys.pixelRatio || 2
      );

      if (sys.safeArea && typeof sys.safeArea.top === 'number') {
        safeTop = Math.max(10, Math.round((sys.safeArea.top * logicalHeight) / screenH));
      }
      if (typeof wx.getMenuButtonBoundingClientRect === 'function') {
        try {
          const mb = wx.getMenuButtonBoundingClientRect();
          if (mb && typeof mb.bottom === 'number' && mb.bottom > 0) {
            safeTop = Math.max(safeTop, Math.round(((mb.bottom + 6) * logicalHeight) / screenH));
          }
        } catch (e) {}
      }
      if (sys.safeArea && typeof sys.safeArea.bottom === 'number') {
        const bottomInset = Math.max(0, screenH - sys.safeArea.bottom);
        safeBottom = Math.max(8, Math.round((bottomInset * logicalHeight) / screenH));
      }

      canvas.width = physW;
      canvas.height = physH;
      ctx = canvas.getContext('2d');
    } else {
      canvas = options.canvas || (typeof document !== 'undefined' ? document.getElementById('game-canvas') : null);
      if (!canvas && typeof document !== 'undefined' && document.createElement) {
        canvas = document.createElement('canvas');
        canvas.id = 'game-canvas';
        if (document.body) document.body.appendChild(canvas);
      }

      const measure = () => {
        const container =
          (canvas && canvas.parentElement) ||
          (typeof window !== 'undefined' ? { clientWidth: window.innerWidth, clientHeight: window.innerHeight } : null);
        const cw = (container && container.clientWidth) || 390;
        const ch = (container && container.clientHeight) || 720;
        const rawDpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 2;
        const { physW, physH } = computeMetrics(cw, ch, rawDpr);

        if (canvas) {
          canvas.width = physW;
          canvas.height = physH;
          if (canvas.style) {
            canvas.style.width = `${screenW}px`;
            canvas.style.height = `${screenH}px`;
          }
        }
      };

      measure();
      ctx = canvas.getContext('2d');

      if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('resize', () => {
          measure();
          if (runtime.onResize) runtime.onResize(logicalWidth, logicalHeight);
        });
      }
    }

    const runtime = {
      isWxGame,
      canvas,
      ctx,
      get width() {
        return logicalWidth;
      },
      get height() {
        return logicalHeight;
      },
      get dpr() {
        return dpr;
      },
      get safeTop() {
        return safeTop;
      },
      get safeBottom() {
        return safeBottom;
      },
      onPointerDown: null,
      onPointerMove: null,
      onPointerUp: null,
      onWheel: null,
      onResize: null,
      onVisibility: null
    };

    const toLogical = (clientX, clientY, rectLeft = 0, rectTop = 0) => ({
      x: ((clientX - rectLeft) / Math.max(1, screenW)) * logicalWidth,
      y: ((clientY - rectTop) / Math.max(1, screenH)) * logicalHeight
    });

    if (useWxCanvas) {
      wx.onTouchStart((e) => {
        const t = e.touches && e.touches[0];
        if (!t || !runtime.onPointerDown) return;
        const p = toLogical(t.clientX, t.clientY);
        runtime.onPointerDown(p.x, p.y, e.touches.length);
      });
      wx.onTouchMove((e) => {
        const t = e.touches && e.touches[0];
        if (!t || !runtime.onPointerMove) return;
        const p = toLogical(t.clientX, t.clientY);
        runtime.onPointerMove(p.x, p.y, e.touches.length);
      });
      const endFn = (e) => {
        const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
        if (!runtime.onPointerUp) return;
        const p = t ? toLogical(t.clientX, t.clientY) : { x: 0, y: 0 };
        runtime.onPointerUp(p.x, p.y);
      };
      wx.onTouchEnd(endFn);
      wx.onTouchCancel(endFn);

      if (wx.onShow) wx.onShow(() => runtime.onVisibility && runtime.onVisibility(true));
      if (wx.onHide) wx.onHide(() => runtime.onVisibility && runtime.onVisibility(false));
    } else if (canvas && canvas.addEventListener) {
      let isDown = false;
      const getRect = () =>
        canvas.getBoundingClientRect
          ? canvas.getBoundingClientRect()
          : { left: 0, top: 0, width: screenW, height: screenH };

      canvas.addEventListener('pointerdown', (e) => {
        isDown = true;
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        }
        const r = getRect();
        screenW = r.width || screenW;
        screenH = r.height || screenH;
        const p = toLogical(e.clientX, e.clientY, r.left, r.top);
        if (runtime.onPointerDown) runtime.onPointerDown(p.x, p.y, 1);
      });

      canvas.addEventListener('pointermove', (e) => {
        if (!isDown && e.pointerType === 'mouse') {
          const r = getRect();
          const p = toLogical(e.clientX, e.clientY, r.left, r.top);
          if (runtime.onPointerMove) runtime.onPointerMove(p.x, p.y, 0);
          return;
        }
        if (!isDown) return;
        const r = getRect();
        const p = toLogical(e.clientX, e.clientY, r.left, r.top);
        if (runtime.onPointerMove) runtime.onPointerMove(p.x, p.y, 1);
      });

      const finishPtr = (e) => {
        if (!isDown) return;
        isDown = false;
        const r = getRect();
        const p = toLogical(e.clientX, e.clientY, r.left, r.top);
        if (runtime.onPointerUp) runtime.onPointerUp(p.x, p.y);
      };
      canvas.addEventListener('pointerup', finishPtr);
      canvas.addEventListener('pointercancel', finishPtr);

      canvas.addEventListener(
        'wheel',
        (e) => {
          if (runtime.onWheel) {
            e.preventDefault();
            runtime.onWheel(e.deltaY);
          }
        },
        { passive: false }
      );

      if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('visibilitychange', () => {
          if (runtime.onVisibility) runtime.onVisibility(!document.hidden);
        });
      }
    }

    const raf =
      (typeof requestAnimationFrame === 'function' && requestAnimationFrame) ||
      ((cb) => setTimeout(() => cb(Date.now()), 16));

    runtime.startLoop = function (tickFn) {
      let lastTs = Date.now();
      let running = true;
      const frame = () => {
        if (!running) return;
        const now = Date.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;

        ctx.save();
        ctx.setTransform(uniformScale, 0, 0, uniformScale, 0, 0);
        tickFn(dt, ctx);
        ctx.restore();

        raf(frame);
      };
      raf(frame);
      return () => {
        running = false;
      };
    };

    return runtime;
  }

  const exported = {
    isWxGame,
    setAssetPrefix,
    resolveAssetUrl,
    loadImage,
    preloadImages,
    getTexture,
    vibrate,
    promptNickname,
    createStageRuntime
  };

  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.bridge = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
