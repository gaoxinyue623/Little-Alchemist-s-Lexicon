/**
 * 轻奢毛玻璃 + 细腻香槟鎏金细线 Canvas 2D UI 引擎与八大科目视觉主题系统 (StorybookUI)
 * - 统一提供：半透明磨砂暗色琉璃面板、柔光珍珠雾面面板、1px 金属渐变细描边、微发光宝石质感按钮
 * - 内置八大科目独立视觉识别套件（专属色板、专属徽记、节点几何造型、山径踏步材质、底纹肌理与专属原画映射）
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const bridge = mods.bridge || require('../platform/bridge');

  let uiClock = 0;
  let activeSubjectId = 'all';

  function tickUiClock(dt = 0.016) {
    uiClock = (uiClock + dt) % 3600;
  }

  /**
   * 八大科目完整差异化视觉套件：
   * 每个科目拥有唯一主题色、磨砂玻璃底色、专属徽章图标、专属地图、专属战斗舞台、关卡节点几何形态、山径材质与底纹
   */
  const SUBJECT_THEMES = {
    english: {
      id: 'english',
      name: '语灵溪谷',
      shortName: '英语真言',
      icon: 'assets/ui/biome-english.png',
      mapArt: 'assets/art/map-english.jpg',
      stageArt: 'assets/art/stage-english.jpg',
      accent: '#F4A940',
      accentBright: '#FFE49E',
      accentDeep: '#185858',
      glow: 'rgba(244, 169, 64, 0.52)',
      glassDarkTop: 'rgba(18, 52, 56, 0.84)',
      glassDarkBot: 'rgba(11, 31, 38, 0.91)',
      glassLightTint: 'rgba(244, 178, 78, 0.14)',
      rimStart: '#FFF5D2',
      rimMid: '#F0BC68',
      rimEnd: '#7E9E8E',
      btnTop: '#FFE79E',
      btnMid: '#EEAA42',
      btnBot: '#B86E18',
      btnText: '#2A1604',
      trailBase: '#F6DEB0',
      trailAccent: '#4ED8C8',
      trailRim: '#D89A42',
      nodeShape: 'hexagon',
      trailStyle: 'amber_pebble',
      patternKind: 'quill_waves'
    },
    math: {
      id: 'math',
      name: '数理浮岛',
      shortName: '数理几何',
      icon: 'assets/ui/biome-math.png',
      mapArt: 'assets/art/map-math.jpg',
      stageArt: 'assets/art/stage-math.jpg',
      accent: '#46C6F8',
      accentBright: '#C8F6FF',
      accentDeep: '#193D6E',
      glow: 'rgba(70, 198, 248, 0.54)',
      glassDarkTop: 'rgba(22, 48, 86, 0.84)',
      glassDarkBot: 'rgba(13, 28, 56, 0.91)',
      glassLightTint: 'rgba(82, 196, 255, 0.14)',
      rimStart: '#F0FCFF',
      rimMid: '#86DCFF',
      rimEnd: '#CFA85C',
      btnTop: '#DDF9FF',
      btnMid: '#58C6F6',
      btnBot: '#247CC0',
      btnText: '#0B2340',
      trailBase: '#F2F8FF',
      trailAccent: '#56D8FF',
      trailRim: '#9AC6E8',
      nodeShape: 'diamond',
      trailStyle: 'marble_prism',
      patternKind: 'sacred_poly'
    },
    general: {
      id: 'general',
      name: '云梦竹林',
      shortName: '语文文史',
      icon: 'assets/ui/biome-general.png',
      mapArt: 'assets/art/map-general.jpg',
      stageArt: 'assets/art/stage-general.jpg',
      accent: '#4ED4A4',
      accentBright: '#C8FCE6',
      accentDeep: '#164E3F',
      glow: 'rgba(78, 212, 164, 0.50)',
      glassDarkTop: 'rgba(19, 60, 50, 0.84)',
      glassDarkBot: 'rgba(11, 36, 31, 0.91)',
      glassLightTint: 'rgba(78, 212, 164, 0.14)',
      rimStart: '#EEFFF7',
      rimMid: '#8CE2BE',
      rimEnd: '#CFA75E',
      btnTop: '#DDFCEB',
      btnMid: '#52CA9C',
      btnBot: '#248564',
      btnText: '#0A291E',
      trailBase: '#DFF7EC',
      trailAccent: '#F0CA78',
      trailRim: '#6EC4A3',
      nodeShape: 'lotus',
      trailStyle: 'jade_tablet',
      patternKind: 'bamboo_cloud'
    },
    life: {
      id: 'life',
      name: '生活百科镇',
      shortName: '生活百科',
      icon: 'assets/ui/biome-life.png',
      mapArt: 'assets/art/map-life.jpg',
      stageArt: 'assets/art/stage-life.jpg',
      accent: '#F9845B',
      accentBright: '#FFE0CE',
      accentDeep: '#6E2B20',
      glow: 'rgba(249, 132, 91, 0.52)',
      glassDarkTop: 'rgba(82, 38, 30, 0.84)',
      glassDarkBot: 'rgba(48, 22, 19, 0.91)',
      glassLightTint: 'rgba(250, 140, 98, 0.14)',
      rimStart: '#FFF5EC',
      rimMid: '#F8B084',
      rimEnd: '#D69E4E',
      btnTop: '#FFE4CE',
      btnMid: '#F68D60',
      btnBot: '#C44D2B',
      btnText: '#2E1008',
      trailBase: '#F8DEC8',
      trailAccent: '#90E09A',
      trailRim: '#D8835B',
      nodeShape: 'sunburst',
      trailStyle: 'terracotta_cobble',
      patternKind: 'sun_leaf'
    },
    science: {
      id: 'science',
      name: '星海博物湾',
      shortName: '自然科学',
      icon: 'assets/ui/biome-science.png',
      mapArt: 'assets/art/map-science.jpg',
      stageArt: 'assets/art/stage-science.jpg',
      accent: '#2CE0E6',
      accentBright: '#C4FEFF',
      accentDeep: '#0D3659',
      glow: 'rgba(44, 224, 230, 0.55)',
      glassDarkTop: 'rgba(14, 48, 76, 0.85)',
      glassDarkBot: 'rgba(8, 26, 48, 0.92)',
      glassLightTint: 'rgba(44, 224, 230, 0.14)',
      rimStart: '#EAFFFF',
      rimMid: '#66E8F2',
      rimEnd: '#C8A65C',
      btnTop: '#D8FEFF',
      btnMid: '#36CEDC',
      btnBot: '#157A96',
      btnText: '#062432',
      trailBase: '#D6F6FA',
      trailAccent: '#58F6FF',
      trailRim: '#4EB8D4',
      nodeShape: 'orbit',
      trailStyle: 'seaglass_star',
      patternKind: 'star_orbit'
    },
    logic: {
      id: 'logic',
      name: '奇巧机关城',
      shortName: '逻辑推演',
      icon: 'assets/ui/biome-logic.png',
      mapArt: 'assets/art/map-logic.jpg',
      stageArt: 'assets/art/stage-logic.jpg',
      accent: '#E8B654',
      accentBright: '#FFF0C2',
      accentDeep: '#36244A',
      glow: 'rgba(232, 182, 84, 0.54)',
      glassDarkTop: 'rgba(52, 36, 70, 0.85)',
      glassDarkBot: 'rgba(28, 19, 42, 0.92)',
      glassLightTint: 'rgba(232, 182, 84, 0.15)',
      rimStart: '#FFF7DC',
      rimMid: '#E6B860',
      rimEnd: '#9872A8',
      btnTop: '#FFF1BF',
      btnMid: '#E4AE48',
      btnBot: '#9E681C',
      btnText: '#261604',
      trailBase: '#EED8AE',
      trailAccent: '#6CEEFF',
      trailRim: '#B88438',
      nodeShape: 'gear',
      trailStyle: 'brass_gear',
      patternKind: 'clock_gear'
    },
    art: {
      id: 'art',
      name: '幻彩音画廊',
      shortName: '音乐美学',
      icon: 'assets/ui/biome-art.png',
      mapArt: 'assets/art/map-art.jpg',
      stageArt: 'assets/art/stage-art.jpg',
      accent: '#EC82C8',
      accentBright: '#FFE0F5',
      accentDeep: '#4E225E',
      glow: 'rgba(236, 130, 200, 0.54)',
      glassDarkTop: 'rgba(68, 32, 82, 0.84)',
      glassDarkBot: 'rgba(38, 18, 52, 0.91)',
      glassLightTint: 'rgba(236, 130, 200, 0.15)',
      rimStart: '#FFF2FB',
      rimMid: '#F29AD6',
      rimEnd: '#E2BC76',
      btnTop: '#FFE4F6',
      btnMid: '#E67EC2',
      btnBot: '#9E3E84',
      btnText: '#2C0A24',
      trailBase: '#F8E2F0',
      trailAccent: '#9CF4FF',
      trailRim: '#D684BC',
      nodeShape: 'rosette',
      trailStyle: 'stained_mosaic',
      patternKind: 'harp_stave'
    },
    all: {
      id: 'all',
      name: '万象星坛',
      shortName: '万象全科',
      icon: 'assets/ui/biome-all.png',
      mapArt: 'assets/art/map-all.jpg',
      stageArt: 'assets/art/stage-all.jpg',
      accent: '#F2C55C',
      accentBright: '#FFF4CC',
      accentDeep: '#241B52',
      glow: 'rgba(242, 197, 92, 0.56)',
      glassDarkTop: 'rgba(34, 27, 72, 0.85)',
      glassDarkBot: 'rgba(18, 14, 44, 0.92)',
      glassLightTint: 'rgba(242, 197, 92, 0.14)',
      rimStart: '#FFF8E2',
      rimMid: '#E6BE6A',
      rimEnd: '#8B7AE0',
      btnTop: '#FFF3C4',
      btnMid: '#ECC056',
      btnBot: '#B47A1E',
      btnText: '#261504',
      trailBase: '#F2DFB4',
      trailAccent: '#86ECFF',
      trailRim: '#C89B46',
      nodeShape: 'star8',
      trailStyle: 'astral_constellation',
      patternKind: 'astral_compass'
    }
  };

  function getSubjectTheme(subjectId) {
    return SUBJECT_THEMES[subjectId] || SUBJECT_THEMES[activeSubjectId] || SUBJECT_THEMES.all;
  }

  function setActiveSubject(subjectId) {
    if (subjectId && SUBJECT_THEMES[subjectId]) {
      activeSubjectId = subjectId;
    }
    return getSubjectTheme(activeSubjectId);
  }

  function getActiveSubject() {
    return activeSubjectId;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function createGoldRimGradient(ctx, x, y, w, h, theme) {
    const th = theme || getSubjectTheme();
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, th.rimStart || '#FFF7DF');
    g.addColorStop(0.5, th.rimMid || '#E5BE73');
    g.addColorStop(1, th.rimEnd || '#9E7636');
    return g;
  }

  function drawFourPointStar(ctx, cx, cy, outerR, innerR) {
    const ir = innerR || outerR * 0.36;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 0.25) * i - Math.PI * 0.5;
      const rad = i % 2 === 0 ? outerR : ir;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  /**
   * 在面板/顶栏内部绘制极其克制细腻的科目专属鎏金暗纹，一眼区分当前科目氛围
   */
  function drawSubjectPattern(ctx, x, y, w, h, subjectId, alpha = 0.12) {
    const th = getSubjectTheme(subjectId);
    ctx.save();
    roundRectPath(ctx, x + 1, y + 1, Math.max(2, w - 2), Math.max(2, h - 2), 12);
    ctx.clip();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = th.accentBright;
    ctx.fillStyle = th.accentBright;
    ctx.lineWidth = 1;

    const rx = x + w - 34;
    const ry = y + h * 0.5;

    if (th.patternKind === 'clock_gear') {
      ctx.beginPath();
      ctx.arc(rx, ry, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([4, 3.2]);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(rx, ry, 23, uiClock * 0.15, uiClock * 0.15 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (th.patternKind === 'sacred_poly') {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + uiClock * 0.08;
        const px = rx + Math.cos(a) * 21;
        const py = ry + Math.sin(a) * 21;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx, ry - 22);
      ctx.lineTo(rx + 18, ry);
      ctx.lineTo(rx, ry + 22);
      ctx.lineTo(rx - 18, ry);
      ctx.closePath();
      ctx.stroke();
    } else if (th.patternKind === 'bamboo_cloud') {
      for (let i = 0; i < 3; i++) {
        const bx = rx - 14 + i * 11;
        ctx.beginPath();
        ctx.moveTo(bx, y + 4);
        ctx.lineTo(bx, y + h - 4);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(rx - 22, ry + 8, 9, Math.PI, 0);
      ctx.arc(rx - 10, ry + 8, 11, Math.PI, 0);
      ctx.stroke();
    } else if (th.patternKind === 'harp_stave') {
      for (let s = -1; s <= 1; s++) {
        ctx.beginPath();
        ctx.moveTo(x + w * 0.52, ry + s * 6);
        ctx.bezierCurveTo(x + w * 0.68, ry + s * 6 - 8, x + w * 0.84, ry + s * 6 + 8, x + w - 6, ry + s * 6 - 3);
        ctx.stroke();
      }
    } else if (th.patternKind === 'star_orbit') {
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(-0.35);
      ctx.beginPath();
      ctx.ellipse(0, 0, 25, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (th.patternKind === 'sun_leaf') {
      ctx.beginPath();
      ctx.arc(rx, ry, 14, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i;
        ctx.beginPath();
        ctx.moveTo(rx + Math.cos(a) * 17, ry + Math.sin(a) * 17);
        ctx.lineTo(rx + Math.cos(a) * 23, ry + Math.sin(a) * 23);
        ctx.stroke();
      }
    } else if (th.patternKind === 'quill_waves') {
      for (let r = 0; r < 2; r++) {
        ctx.beginPath();
        ctx.ellipse(rx, ry + 4, 14 + r * 8, 6 + r * 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawFourPointStar(ctx, rx, ry - 8, 6, 2.2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(rx, ry, 19, 0, Math.PI * 2);
      ctx.stroke();
      drawFourPointStar(ctx, rx, ry, 13, 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * 轻奢磨砂暗色琉璃面板（兼容原 drawWoodPlaque 全部调用点，白金浅色文字在其上拥有极高对比度与通透高级感）
   */
  function drawWoodPlaque(ctx, x, y, w, h, r = 14, opts = {}) {
    const pressed = Boolean(opts.pressed);
    const th = getSubjectTheme(opts.subject);
    const py = pressed ? y + 1.4 : y;

    ctx.save();
    if (pressed) {
      const cx = x + w * 0.5;
      const cy = py + h * 0.5;
      ctx.translate(cx, cy);
      ctx.scale(0.978, 0.978);
      ctx.translate(-cx, -cy);
    }

    // 柔和弥散悬浮阴影（彻底取消厚重粗黑木块底棱）
    roundRectPath(ctx, x, py, w, h, r);
    const grad = ctx.createLinearGradient(x, py, x, py + h);
    if (opts.dark) {
      grad.addColorStop(0, th.glassDarkTop);
      grad.addColorStop(1, th.glassDarkBot);
    } else {
      grad.addColorStop(0, 'rgba(42, 40, 68, 0.80)');
      grad.addColorStop(0.55, th.glassDarkTop);
      grad.addColorStop(1, th.glassDarkBot);
    }
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(8, 10, 26, 0.32)';
    ctx.shadowBlur = pressed ? 6 : 14;
    ctx.shadowOffsetY = pressed ? 1.5 : 4;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // 顶部玻璃微反光雾化高光层
    if (h >= 22) {
      ctx.save();
      roundRectPath(ctx, x + 1, py + 1, Math.max(2, w - 2), Math.max(2, h * 0.46), Math.max(2, r - 1));
      const glassSheen = ctx.createLinearGradient(x, py, x, py + h * 0.48);
      glassSheen.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
      glassSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glassSheen;
      ctx.fill();
      ctx.restore();
    }

    if (w >= 110 && h >= 30 && !opts.noPattern) {
      drawSubjectPattern(ctx, x, py, w, h, th.id, 0.11);
    }

    // 1.15px 细腻香槟鎏金 + 科目极光渐变细描边
    roundRectPath(ctx, x, py, w, h, r);
    ctx.lineWidth = opts.borderWidth ? Math.min(1.5, opts.borderWidth * 0.5) : 1.15;
    ctx.strokeStyle = createGoldRimGradient(ctx, x, py, w, h, th);
    ctx.stroke();

    // 0.75px 内侧柔光丝线
    if (w >= 36 && h >= 24) {
      roundRectPath(ctx, x + 2.2, py + 2.2, w - 4.4, h - 4.4, Math.max(2, r - 2.2));
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = 'rgba(255, 248, 228, 0.20)';
      ctx.stroke();
    }

    // 大卡片四角微星芒点缀
    if (w >= 120 && h >= 44) {
      const inset = Math.min(8.5, r * 0.52 + 2.5);
      ctx.fillStyle = 'rgba(255, 238, 186, 0.68)';
      const pts = [
        [x + inset, py + inset],
        [x + w - inset, py + inset]
      ];
      for (const [sx, sy] of pts) {
        drawFourPointStar(ctx, sx, sy, 2.6, 0.9);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * 轻奢柔光珍珠磨砂面板（兼容原 drawParchmentPanel 全部调用点，确保深色题干/弹窗正文护眼且极高清晰度）
   */
  function drawParchmentPanel(ctx, x, y, w, h, r = 18, opts = {}) {
    const th = getSubjectTheme(opts.subject);
    ctx.save();

    roundRectPath(ctx, x, y, w, h, r);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, 'rgba(254, 253, 255, 0.94)');
    grad.addColorStop(0.55, 'rgba(248, 245, 252, 0.92)');
    grad.addColorStop(1, 'rgba(239, 234, 246, 0.90)');
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(12, 14, 34, 0.24)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // 顶部柔和科目极光晕染带
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();
    const aura = ctx.createLinearGradient(x, y, x, y + Math.min(92, h * 0.55));
    aura.addColorStop(0, th.glassLightTint);
    aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(x, y, w, Math.min(92, h * 0.55));
    ctx.restore();

    if (w >= 160 && h >= 72 && !opts.noPattern) {
      drawSubjectPattern(ctx, x, y, w, Math.min(84, h), th.id, 0.14);
    }

    // 外层 1.25px 细腻金属渐变边线
    roundRectPath(ctx, x, y, w, h, r);
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = createGoldRimGradient(ctx, x, y, w, h, th);
    ctx.stroke();

    // 内层 0.85px 鎏金细丝框
    if (w >= 80 && h >= 48) {
      roundRectPath(ctx, x + 4.5, y + 4.5, w - 9, h - 9, Math.max(3, r - 4));
      ctx.lineWidth = 0.85;
      ctx.strokeStyle = 'rgba(212, 176, 106, 0.46)';
      ctx.stroke();
    }

    // 四角精致十字星芒鎏金花饰
    if (w >= 120 && h >= 64) {
      const ci = 10;
      const corners = [
        [x + ci, y + ci],
        [x + w - ci, y + ci],
        [x + ci, y + h - ci],
        [x + w - ci, y + h - ci]
      ];
      ctx.fillStyle = 'rgba(204, 160, 82, 0.78)';
      for (const [cx, cy] of corners) {
        drawFourPointStar(ctx, cx, cy, 3.8, 1.2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * 通用毛玻璃面板辅助（支持 mode: 'dark' | 'light'）
   */
  function drawGlassPanel(ctx, x, y, w, h, r = 16, opts = {}) {
    if (opts.mode === 'light') {
      drawParchmentPanel(ctx, x, y, w, h, r, opts);
    } else {
      drawWoodPlaque(ctx, x, y, w, h, r, { ...opts, dark: true });
    }
  }

  /**
   * 微发光宝石/鎏金质感按钮（支持主题宝石色 opts.themed、主鎏金按钮与次级珍珠毛玻璃按钮）
   */
  function drawGoldButton(ctx, x, y, w, h, label, opts = {}) {
    const pressed = Boolean(opts.pressed);
    const th = getSubjectTheme(opts.subject);
    const py = pressed ? y + 1.6 : y;
    const rad = opts.r || Math.min(14, h * 0.45);
    ctx.save();

    if (pressed) {
      const cx = x + w * 0.5;
      const cy = py + h * 0.5;
      ctx.translate(cx, cy);
      ctx.scale(0.976, 0.976);
      ctx.translate(-cx, -cy);
    }

    roundRectPath(ctx, x, py, w, h, rad);
    const grad = ctx.createLinearGradient(x, py, x, py + h);
    if (opts.secondary) {
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      grad.addColorStop(0.6, 'rgba(244, 239, 250, 0.88)');
      grad.addColorStop(1, 'rgba(229, 222, 240, 0.86)');
      ctx.shadowColor = 'rgba(14, 16, 36, 0.16)';
      ctx.shadowBlur = pressed ? 4 : 10;
      ctx.shadowOffsetY = pressed ? 1 : 3;
    } else if (opts.themed) {
      grad.addColorStop(0, th.btnTop);
      grad.addColorStop(0.48, th.btnMid);
      grad.addColorStop(1, th.btnBot);
      ctx.shadowColor = th.glow;
      ctx.shadowBlur = pressed ? 6 : 14;
      ctx.shadowOffsetY = pressed ? 1 : 3;
    } else {
      grad.addColorStop(0, '#FFF5C8');
      grad.addColorStop(0.46, '#F2C564');
      grad.addColorStop(1, '#C48828');
      ctx.shadowColor = 'rgba(236, 182, 74, 0.38)';
      ctx.shadowBlur = pressed ? 5 : 13;
      ctx.shadowOffsetY = pressed ? 1 : 3.5;
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // 主按钮动态丝绸流光
    if (!opts.secondary && !pressed && w >= 68) {
      ctx.save();
      roundRectPath(ctx, x + 1, py + 1, w - 2, h - 2, Math.max(2, rad - 1));
      ctx.clip();
      const phase = ((uiClock * 0.36) % 2.0) - 0.5;
      const sx = x + w * phase;
      const sheen = ctx.createLinearGradient(sx - 24, py, sx + 24, py + h);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.34)');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(x, py, w, h);
      ctx.restore();
    }

    // 顶沿宝石曲面高光胶囊
    roundRectPath(ctx, x + 2.5, py + 1.8, Math.max(4, w - 5), Math.max(3, h * 0.36), Math.max(2, rad - 2.5));
    const cap = ctx.createLinearGradient(x, py + 1.5, x, py + h * 0.42);
    cap.addColorStop(0, opts.secondary ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.48)');
    cap.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = cap;
    ctx.fill();

    // 1.15px 香槟金金属细描边
    roundRectPath(ctx, x, py, w, h, rad);
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = opts.secondary ? 'rgba(196, 160, 96, 0.72)' : createGoldRimGradient(ctx, x, py, w, h, th);
    ctx.stroke();

    ctx.font = `700 ${opts.fontSize || 13.5}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (!opts.secondary) {
      ctx.fillStyle = 'rgba(255, 252, 238, 0.45)';
      ctx.fillText(label, x + w * 0.5, py + h * 0.5 + 1.0);
    }
    ctx.fillStyle = opts.secondary ? '#2D2844' : opts.themed ? th.btnText : '#2B1704';
    ctx.fillText(label, x + w * 0.5, py + h * 0.5);
    ctx.restore();
  }

  /**
   * 磨砂星曜琉璃符石方块按钮
   */
  function drawRuneStoneButton(ctx, x, y, size, iconRelPath, label, opts = {}) {
    const pressed = Boolean(opts.pressed);
    const glowing = Boolean(opts.glow);
    const th = getSubjectTheme(opts.subject);
    const py = pressed ? y + 1.8 : y;

    ctx.save();
    if (glowing) {
      ctx.shadowColor = th.glow;
      ctx.shadowBlur = 16;
    } else {
      ctx.shadowColor = 'rgba(10, 12, 28, 0.28)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
    }

    roundRectPath(ctx, x, py, size, size, 14);
    const g = ctx.createLinearGradient(x, py, x, py + size);
    if (glowing) {
      g.addColorStop(0, th.glassDarkTop);
      g.addColorStop(1, th.accentDeep);
    } else {
      g.addColorStop(0, 'rgba(38, 38, 62, 0.86)');
      g.addColorStop(1, 'rgba(22, 22, 40, 0.92)');
    }
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    roundRectPath(ctx, x, py, size, size, 14);
    ctx.lineWidth = glowing ? 1.5 : 1.1;
    ctx.strokeStyle = createGoldRimGradient(ctx, x, py, size, size, th);
    ctx.stroke();

    if (iconRelPath) {
      const tex = bridge.getTexture(iconRelPath);
      if (tex && tex.loaded) {
        const pad = size * 0.12;
        ctx.drawImage(tex.img, x + pad, py + pad, size - pad * 2, size - pad * 2);
      }
    }

    if (label) {
      ctx.font = '700 11px "PingFang SC", "Hiragino Sans GB", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = 'rgba(14, 14, 28, 0.78)';
      ctx.strokeText(label, x + size * 0.5, y + size + 5);
      ctx.fillStyle = '#FFF9EC';
      ctx.fillText(label, x + size * 0.5, y + size + 5);
    }
    ctx.restore();
  }

  /**
   * 绘制八大科目专属关卡节点宝石几何外框路径（中心在 0,0，半径 r）
   */
  function traceSubjectNodePath(ctx, shape, r) {
    ctx.beginPath();
    if (shape === 'hexagon') {
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI * 0.5;
        const px = Math.cos(a) * r * 1.06;
        const py = Math.sin(a) * r * 1.06;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shape === 'diamond') {
      ctx.moveTo(0, -r * 1.14);
      ctx.lineTo(r * 1.04, -r * 0.24);
      ctx.lineTo(r * 0.82, r * 0.94);
      ctx.lineTo(-r * 0.82, r * 0.94);
      ctx.lineTo(-r * 1.04, -r * 0.24);
      ctx.closePath();
    } else if (shape === 'lotus') {
      const petals = 8;
      for (let i = 0; i <= petals * 4; i++) {
        const a = (Math.PI * 2 * i) / (petals * 4);
        const wave = 1 + Math.abs(Math.cos(a * (petals * 0.5))) * 0.12;
        const px = Math.cos(a) * r * wave;
        const py = Math.sin(a) * r * wave;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shape === 'gear') {
      const teeth = 10;
      const step = (Math.PI * 2) / teeth;
      for (let i = 0; i < teeth; i++) {
        const a0 = i * step;
        const rIn = r * 0.92;
        const rOut = r * 1.09;
        const p0 = [Math.cos(a0) * rIn, Math.sin(a0) * rIn];
        const p1 = [Math.cos(a0 + step * 0.2) * rOut, Math.sin(a0 + step * 0.2) * rOut];
        const p2 = [Math.cos(a0 + step * 0.55) * rOut, Math.sin(a0 + step * 0.55) * rOut];
        const p3 = [Math.cos(a0 + step * 0.75) * rIn, Math.sin(a0 + step * 0.75) * rIn];
        if (i === 0) ctx.moveTo(p0[0], p0[1]);
        else ctx.lineTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]);
      }
      ctx.closePath();
    } else if (shape === 'star8') {
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI / 8) * i - Math.PI * 0.5;
        const rad = i % 2 === 0 ? r * 1.12 : r * 0.88;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shape === 'rosette') {
      const lobes = 6;
      for (let i = 0; i <= lobes * 6; i++) {
        const a = (Math.PI * 2 * i) / (lobes * 6);
        const rad = r * (0.94 + Math.sin(a * lobes) * 0.11);
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shape === 'sunburst') {
      roundRectPath(ctx, -r, -r, r * 2, r * 2, r * 0.68);
    } else {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    }
  }

  /**
   * 绘制科目专属胶囊铭牌（用于顶栏与大世界当前秘境标识）
   */
  function drawSubjectPill(ctx, x, y, w, h, subjectId, subtitleText) {
    const th = getSubjectTheme(subjectId);
    ctx.save();
    drawWoodPlaque(ctx, x, y, w, h, h * 0.5, { subject: th.id, dark: true });
    drawIcon(ctx, th.icon, x + 5, y + (h - 24) * 0.5, 24, 24);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 11.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
    ctx.fillStyle = '#FFF9EE';
    const text = subtitleText ? `${th.name} · ${subtitleText}` : `${th.name} · ${th.shortName}`;
    ctx.fillText(text, x + 34, y + h * 0.5);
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
   * 支持中英混排自动换行的细腻排版器，返回占用的总高度
   */
  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, opts = {}) {
    const str = String(text == null ? '' : text);
    ctx.save();
    const rawFont = opts.font || '600 15px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
    ctx.font = rawFont.replace(/"Songti SC",\s*/g, '');
    ctx.fillStyle = opts.color || '#28243C';
    ctx.textAlign = opts.align || 'left';
    ctx.textBaseline = 'top';

    const tokenizeParagraph = (para) => {
      const tokens = [];
      const re = /\[[ _]+\]|_{2,}|[A-Za-z0-9][A-Za-z0-9'._/-]*|\s+|./gu;
      let m;
      while ((m = re.exec(para)) !== null) {
        tokens.push(m[0]);
      }
      return tokens;
    };

    const lines = [];
    const paragraphs = str.split('\n');
    for (const para of paragraphs) {
      const tokens = tokenizeParagraph(para);
      let line = '';
      for (let ti = 0; ti < tokens.length; ti++) {
        const tk = tokens[ti];
        if (!line && /^\s+$/.test(tk)) continue;
        const test = line + tk;
        if (ctx.measureText(test).width > maxWidth && line.length > 0) {
          lines.push(line.replace(/\s+$/g, ''));
          line = /^\s+$/.test(tk) ? '' : tk;
          while (line.length > 1 && ctx.measureText(line).width > maxWidth) {
            let cut = 1;
            while (cut < line.length && ctx.measureText(line.slice(0, cut + 1)).width <= maxWidth) {
              cut++;
            }
            lines.push(line.slice(0, cut));
            line = line.slice(cut);
          }
        } else if (!line && ctx.measureText(tk).width > maxWidth && tk.length > 1) {
          let rem = tk;
          while (rem.length > 1 && ctx.measureText(rem).width > maxWidth) {
            let cut = 1;
            while (cut < rem.length && ctx.measureText(rem.slice(0, cut + 1)).width <= maxWidth) {
              cut++;
            }
            lines.push(rem.slice(0, cut));
            rem = rem.slice(cut);
          }
          line = rem;
        } else {
          line = test;
        }
      }
      lines.push(line.replace(/\s+$/g, ''));
    }

    const maxLines = opts.maxLines || lines.length;
    const count = Math.min(lines.length, maxLines);
    if (lines.length > maxLines && count > 0) {
      let last = lines[count - 1].replace(/[，。、；：,.!?\s]+$/g, '');
      while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) {
        last = last.slice(0, -1);
      }
      lines[count - 1] = last + '…';
    }
    for (let i = 0; i < count; i++) {
      const ly = y + i * lineHeight;
      if (opts.strokeColor) {
        ctx.lineWidth = opts.strokeWidth || 2.4;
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
    SUBJECT_THEMES,
    getSubjectTheme,
    setActiveSubject,
    getActiveSubject,
    tickUiClock,
    roundRectPath,
    createGoldRimGradient,
    drawFourPointStar,
    drawSubjectPattern,
    traceSubjectNodePath,
    drawSubjectPill,
    drawGlassPanel,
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
