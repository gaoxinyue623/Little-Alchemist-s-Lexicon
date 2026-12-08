/**
 * 微信小游戏环境轻量 Adapter (weapp-adapter)
 * 在 GameGlobal 上补齐 globalThis / window / 主屏 Canvas / Image / requestAnimationFrame
 */
(function () {
  if (typeof wx === 'undefined' || typeof wx.createCanvas !== 'function') {
    return;
  }

  const g = typeof GameGlobal !== 'undefined' ? GameGlobal : globalThis;
  if (!g.globalThis) g.globalThis = g;
  if (!g.window) g.window = g;

  if (!g.__MAIN_CANVAS__) {
    g.__MAIN_CANVAS__ = wx.createCanvas();
  }
  if (!g.canvas) {
    g.canvas = g.__MAIN_CANVAS__;
  }

  if (typeof g.Image === 'undefined' && typeof wx.createImage === 'function') {
    g.Image = function () {
      return wx.createImage();
    };
  }

  if (typeof g.requestAnimationFrame === 'undefined') {
    g.requestAnimationFrame =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame
        : function (cb) {
            return setTimeout(function () {
              cb(Date.now());
            }, 16);
          };
  }

  if (typeof g.cancelAnimationFrame === 'undefined') {
    g.cancelAnimationFrame =
      typeof cancelAnimationFrame === 'function'
        ? cancelAnimationFrame
        : function (id) {
            clearTimeout(id);
          };
  }
})();
