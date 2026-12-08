/**
 * 吉卜力手绘绘本风 Canvas 2D UI 绘制与触控命中系统 (StorybookUI)
 * 提供：圆角手绘墨线原木牌匾、羊皮纸古卷、发光石刻符石按钮、自动换行排版与按压回弹手感
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const bridge = mods.bridge || require('../platform/bridge');

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawWoodPlaque(ctx, x, y, w, h, r = 14, opts = {}) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, opts.dark ? '#A6784D' : '#CFA376');
    grad.addColorStop(0.5, opts.dark ? '#8E623B' : '#B68659');
    grad.addColorStop(1, opts.dark ? '#734B2A' : '#94673E');
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(42, 24, 10, 0.30)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 3;
    ctx.fill();

    ctx.shadowColor = 'transparent';

    // 柔和手绘木纹笔触（仅在大尺寸木牌上绘制，增强绘本手作质感）
    if (w >= 76 && h >= 28) {
      ctx.save();
      roundRectPath(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(2, r - 2));
      ctx.clip();
      ctx.strokeStyle = opts.dark ? 'rgba(62, 34, 14, 0.22)' : 'rgba(92, 54, 24, 0.16)';
      ctx.lineWidth = 1.1;
      for (let gy = y + 9; gy < y + h - 6; gy += 10) {
        ctx.beginPath();
        ctx.moveTo(x + 4, gy);
        ctx.quadraticCurveTo(x + w * 0.5, gy + (gy % 20 === 0 ? 2 : -1.5), x + w - 4, gy + 0.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.lineWidth = opts.borderWidth || 2.6;
    ctx.strokeStyle = '#3B2516';
    ctx.stroke();

    // 顶部暖阳内高光
    roundRectPath(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(2, r - 2));
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = 'rgba(255, 244, 216, 0.48)';
    ctx.stroke();

    // 四角精致黄铜小铆钉
    if (w >= 90 && h >= 36) {
      const inset = Math.min(8, r * 0.6 + 2);
      const pts = [
        [x + inset, y + inset],
        [x + w - inset, y + inset],
        [x + inset, y + h - inset],
        [x + w - inset, y + h - inset]
      ];
      for (const [rx, ry] of pts) {
        ctx.fillStyle = '#E8C272';
        ctx.strokeStyle = '#4A2F19';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(rx, ry, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawParchmentPanel(ctx, x, y, w, h, r = 18) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#FFFDF7');
    grad.addColorStop(0.55, '#FBF0D9');
    grad.addColorStop(1, '#F1DDB8');
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(46, 28, 14, 0.25)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#4A3120';
    ctx.stroke();

    roundRectPath(ctx, x + 4.5, y + 4.5, w - 9, h - 9, Math.max(3, r - 4));
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(208, 162, 92, 0.62)';
    ctx.stroke();

    // 羊皮卷四角鎏金小花点装饰
    if (w >= 120 && h >= 68) {
      const ci = 10;
      const corners = [
        [x + ci, y + ci],
        [x + w - ci, y + ci],
        [x + ci, y + h - ci],
        [x + w - ci, y + h - ci]
      ];
      ctx.fillStyle = 'rgba(196, 144, 68, 0.55)';
      for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawGoldButton(ctx, x, y, w, h, label, opts = {}) {
    const pressed = Boolean(opts.pressed);
    const py = pressed ? y + 2 : y;
    ctx.save();

    // 底部立体木棱
    roundRectPath(ctx, x, y + 3.5, w, h, opts.r || 13);
    ctx.fillStyle = opts.secondary ? '#8B6F4F' : '#653E19';
    ctx.fill();

    roundRectPath(ctx, x, py, w, h, opts.r || 13);
    const grad = ctx.createLinearGradient(x, py, x, py + h);
    if (opts.secondary) {
      grad.addColorStop(0, '#FFFDF7');
      grad.addColorStop(1, '#E8D3AE');
    } else {
      grad.addColorStop(0, '#FFEB9F');
      grad.addColorStop(0.5, '#F5C45B');
      grad.addColorStop(1, '#DF9B31');
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#3B2516';
    ctx.stroke();

    // 按钮顶沿柔和日光反光条
    roundRectPath(ctx, x + 3, py + 2.5, w - 6, Math.max(4, h * 0.28), Math.max(3, (opts.r || 13) - 3));
    ctx.fillStyle = opts.secondary ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 252, 232, 0.36)';
    ctx.fill();

    ctx.fillStyle = opts.secondary ? '#4A311E' : '#3B200B';
    ctx.font = `900 ${opts.fontSize || 14}px "Songti SC", "PingFang SC", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w * 0.5, py + h * 0.5 + 0.5);
    ctx.restore();
  }

  /**
   * 绘制参考图同款：暗石鎏金发光符石方块按钮
   */
  function drawRuneStoneButton(ctx, x, y, size, iconRelPath, label, opts = {}) {
    const pressed = Boolean(opts.pressed);
    const glowing = Boolean(opts.glow);
    const py = pressed ? y + 2.5 : y;

    ctx.save();
    if (glowing) {
      ctx.shadowColor = 'rgba(255, 219, 110, 0.92)';
      ctx.shadowBlur = 14;
    }

    // 底部岩石厚度
    roundRectPath(ctx, x, y + 3.5, size, size, 13);
    ctx.fillStyle = '#2B1B10';
    ctx.fill();

    ctx.shadowBlur = 0;
    roundRectPath(ctx, x, py, size, size, 13);
    const g = ctx.createLinearGradient(x, py, x, py + size);
    if (glowing) {
      g.addColorStop(0, '#9B8C79');
      g.addColorStop(1, '#716353');
    } else {
      g.addColorStop(0, '#8A7F74');
      g.addColorStop(1, '#645A51');
    }
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#2E1D11';
    ctx.stroke();

    if (iconRelPath) {
      const tex = bridge.getTexture(iconRelPath);
      if (tex && tex.loaded) {
        const pad = size * 0.11;
        ctx.drawImage(tex.img, x + pad, py + pad, size - pad * 2, size - pad * 2);
      }
    }

    if (label) {
      ctx.font = '900 11.5px "Songti SC", "PingFang SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(38, 21, 9, 0.8)';
      ctx.strokeText(label, x + size * 0.5, y + size + 6);
      ctx.fillStyle = '#FFF7E5';
      ctx.fillText(label, x + size * 0.5, y + size + 6);
    }
    ctx.restore();
  }

  function drawIcon(ctx, relPath, x, y, w, h, roundRadius = 0) {
    const tex = bridge.getTexture(relPath);
    if (!tex || !tex.loaded) return;
    if (roundRadius > 0) {
      ctx.save();
      roundRectPath(ctx, x, y, w, h, roundRadius);
      ctx.clip();
      ctx.drawImage(tex.img, x, y, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(tex.img, x, y, w, h);
    }
  }

  /**
   * 等比铺满背景图 (object-fit: cover)，彻底防止任何长宽比容器下背景图被压扁或拉宽
   */
  function drawCoverImage(ctx, relPath, x, y, w, h, alignX = 0.5, alignY = 0.5) {
    const tex = bridge.getTexture(relPath);
    if (!tex || !tex.loaded || !tex.img) return false;
    const iw = tex.width || tex.img.naturalWidth || tex.img.width || w;
    const ih = tex.height || tex.img.naturalHeight || tex.img.height || h;
    const imgAspect = iw / Math.max(1, ih);
    const boxAspect = w / Math.max(1, h);
    let dw = w;
    let dh = h;
    if (imgAspect > boxAspect) {
      dw = h * imgAspect;
    } else {
      dh = w / imgAspect;
    }
    const dx = x + (w - dw) * alignX;
    const dy = y + (h - dh) * alignY;
    ctx.drawImage(tex.img, dx, dy, dw, dh);
    return true;
  }

  /**
   * 支持中英混排自动换行的绘本文字排版器，返回占用的总高度
   */
  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, opts = {}) {
    const str = String(text == null ? '' : text);
    ctx.save();
    ctx.font = opts.font || '800 15px "Songti SC", "PingFang SC", serif';
    ctx.fillStyle = opts.color || '#382314';
    ctx.textAlign = opts.align || 'left';
    ctx.textBaseline = 'top';

    const lines = [];
    const paragraphs = str.split('\n');
    for (const para of paragraphs) {
      let line = '';
      for (let i = 0; i < para.length; i++) {
        const ch = para[i];
        const test = line + ch;
        if (ctx.measureText(test).width > maxWidth && line.length > 0) {
          lines.push(line);
          line = ch;
        } else {
          line = test;
        }
      }
      lines.push(line);
    }

    const maxLines = opts.maxLines || lines.length;
    const count = Math.min(lines.length, maxLines);
    for (let i = 0; i < count; i++) {
      const ly = y + i * lineHeight;
      if (opts.strokeColor) {
        ctx.lineWidth = opts.strokeWidth || 3;
        ctx.strokeStyle = opts.strokeColor;
        ctx.strokeText(lines[i], x, ly);
      }
      ctx.fillText(lines[i], x, ly);
    }
    ctx.restore();
    return count * lineHeight;
  }

  /**
   * 触控命中区域管理器
   */
  class HitZoneRegistry {
    constructor() {
      this.zones = [];
      this.activeId = null;
    }

    clear() {
      this.zones.length = 0;
    }

    add(id, x, y, w, h, onTap, data = null) {
      this.zones.push({ id, x, y, w, h, onTap, data });
    }

    isPressed(id) {
      return this.activeId === id;
    }

    hitTest(px, py) {
      // 后添加的顶层弹窗按钮优先命中
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i];
        if (px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h) {
          return z;
        }
      }
      return null;
    }
  }

  const exported = {
    roundRectPath,
    drawWoodPlaque,
    drawParchmentPanel,
    drawGoldButton,
    drawRuneStoneButton,
    drawIcon,
    drawCoverImage,
    drawWrappedText,
    HitZoneRegistry
  };

  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.storybookUi = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
