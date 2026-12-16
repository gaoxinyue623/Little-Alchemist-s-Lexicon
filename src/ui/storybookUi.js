/**
 * 轻奢毛玻璃 + 细腻香槟鎏金细线 Canvas 2D UI 引擎与八大科目视觉主题系统 (StorybookUI)
 * - 统一提供：半透明磨砂暗色琉璃面板、柔光珍珠雾面面板、1px 金属渐变细描边、微发光宝石质感按钮
 * - 内置八大科目独立视觉识别套件（专属色板、专属徽记、节点几何造型、山径踏步材质、底纹肌理与专属原画映射）
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const bridge = mods.bridge || require('../platform/bridge');
  const themeCfg = mods.themeEditionConfig || require('../../data/themeEditionConfig');

  let uiClock = 0;
  let activeSubjectId = 'all';
  let manualStyleOverride = null;

  function tickUiClock(dt = 0.016) {
    uiClock = (uiClock + dt) % 3600;
  }

  function getUiStyle() {
    if (manualStyleOverride) return manualStyleOverride;
    const stMod = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES && globalThis.FLA_MODULES.storage) || mods.storage;
    if (stMod && typeof stMod.getUiStyle === 'function') {
      return stMod.getUiStyle();
    }
    return 'storybook';
  }

  function setUiStyle(style) {
    manualStyleOverride = style === 'eggy' ? 'eggy' : style === 'storybook' ? 'storybook' : null;
    return getUiStyle();
  }

  function isEggyStyle() {
    return getUiStyle() === 'eggy';
  }

  function t(text) {
    if (!themeCfg) return String(text == null ? '' : text);
    return themeCfg.translateText(text, getUiStyle());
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

  const EGGY_SUBJECT_THEMES = {
    english: {
      name: '欢唱字母岛',
      shortName: '快乐学英语',
      accent: '#FF9A28',
      accentBright: '#FFF3B8',
      accentDeep: '#3E58CF',
      glow: 'rgba(255, 168, 48, 0.62)',
      glassDarkTop: 'rgba(84, 108, 224, 0.94)',
      glassDarkBot: 'rgba(56, 76, 186, 0.97)',
      plaqueLip: '#2E3FA8',
      glassLightTint: 'rgba(255, 192, 72, 0.30)',
      rimStart: '#FFFBE0',
      rimMid: '#FFCA46',
      rimEnd: '#FF8642',
      btnTop: '#FFF28C',
      btnMid: '#FFB628',
      btnBot: '#F07E10',
      btnLip: '#BA5404',
      btnText: '#3E1A04',
      trailBase: '#FFF2B2',
      trailAccent: '#4EE2FF',
      trailRim: '#FF9D2E'
    },
    math: {
      name: '数字积木岛',
      shortName: '趣味算一算',
      accent: '#2EC6FF',
      accentBright: '#E4FAFF',
      accentDeep: '#1E6AE0',
      glow: 'rgba(46, 198, 255, 0.62)',
      glassDarkTop: 'rgba(48, 132, 236, 0.94)',
      glassDarkBot: 'rgba(30, 94, 196, 0.97)',
      plaqueLip: '#184CA8',
      glassLightTint: 'rgba(64, 208, 255, 0.28)',
      rimStart: '#F5FDFF',
      rimMid: '#68DCFF',
      rimEnd: '#FFE25A',
      btnTop: '#C8F6FF',
      btnMid: '#3CC8FF',
      btnBot: '#148EE6',
      btnLip: '#0B5BA8',
      btnText: '#07274E',
      trailBase: '#DFF7FF',
      trailAccent: '#FFE14D',
      trailRim: '#35B8F5'
    },
    general: {
      name: '童话故事岛',
      shortName: '开心学语文',
      accent: '#3AE298',
      accentBright: '#E2FFF0',
      accentDeep: '#1B9474',
      glow: 'rgba(58, 226, 152, 0.60)',
      glassDarkTop: 'rgba(38, 158, 126, 0.94)',
      glassDarkBot: 'rgba(22, 116, 94, 0.97)',
      plaqueLip: '#126450',
      glassLightTint: 'rgba(72, 232, 158, 0.28)',
      rimStart: '#F2FFF8',
      rimMid: '#72F0B2',
      rimEnd: '#FFDA58',
      btnTop: '#CEFFE6',
      btnMid: '#42DC92',
      btnBot: '#18A060',
      btnLip: '#0E6B3E',
      btnText: '#06321C',
      trailBase: '#D6FCEB',
      trailAccent: '#FF94B8',
      trailRim: '#3BC888'
    },
    life: {
      name: '阳光生活镇',
      shortName: '安全小常识',
      accent: '#FF7652',
      accentBright: '#FFE8DC',
      accentDeep: '#C84862',
      glow: 'rgba(255, 118, 82, 0.60)',
      glassDarkTop: 'rgba(218, 84, 108, 0.94)',
      glassDarkBot: 'rgba(174, 54, 82, 0.97)',
      plaqueLip: '#9E2846',
      glassLightTint: 'rgba(255, 138, 98, 0.28)',
      rimStart: '#FFF8F0',
      rimMid: '#FFA67E',
      rimEnd: '#FFDC5C',
      btnTop: '#FFDEC8',
      btnMid: '#FF8256',
      btnBot: '#E24A24',
      btnLip: '#A62B0E',
      btnText: '#3C1004',
      trailBase: '#FFE5D0',
      trailAccent: '#6CE89E',
      trailRim: '#F57A52'
    },
    science: {
      name: '奇妙科学湾',
      shortName: '自然大发现',
      accent: '#22E2EC',
      accentBright: '#DCFFFF',
      accentDeep: '#1A74B8',
      glow: 'rgba(34, 226, 236, 0.62)',
      glassDarkTop: 'rgba(36, 126, 202, 0.94)',
      glassDarkBot: 'rgba(22, 86, 156, 0.97)',
      plaqueLip: '#124B92',
      glassLightTint: 'rgba(46, 228, 238, 0.28)',
      rimStart: '#F2FFFF',
      rimMid: '#68F2F8',
      rimEnd: '#FFE268',
      btnTop: '#CCFDFF',
      btnMid: '#2AD6E4',
      btnBot: '#0F92AC',
      btnLip: '#086076',
      btnText: '#052936',
      trailBase: '#D6FAFF',
      trailAccent: '#FFE258',
      trailRim: '#2EC4D6'
    },
    logic: {
      name: '脑力玩具城',
      shortName: '动脑找规律',
      accent: '#FFD038',
      accentBright: '#FFF8CE',
      accentDeep: '#6A4BD4',
      glow: 'rgba(255, 208, 56, 0.62)',
      glassDarkTop: 'rgba(124, 88, 218, 0.94)',
      glassDarkBot: 'rgba(88, 58, 174, 0.97)',
      plaqueLip: '#4C2E9E',
      glassLightTint: 'rgba(255, 214, 74, 0.28)',
      rimStart: '#FFFCE4',
      rimMid: '#FFDA4E',
      rimEnd: '#B494FF',
      btnTop: '#FFF5A6',
      btnMid: '#FFCA34',
      btnBot: '#E48C10',
      btnLip: '#A45C06',
      btnText: '#361904',
      trailBase: '#FFF1B8',
      trailAccent: '#5CEEFF',
      trailRim: '#F2B22E'
    },
    art: {
      name: '彩虹音画岛',
      shortName: '唱歌与画画',
      accent: '#FF6EBE',
      accentBright: '#FFE8F6',
      accentDeep: '#A842B8',
      glow: 'rgba(255, 110, 190, 0.62)',
      glassDarkTop: 'rgba(186, 76, 192, 0.94)',
      glassDarkBot: 'rgba(138, 50, 152, 0.97)',
      plaqueLip: '#822694',
      glassLightTint: 'rgba(255, 126, 198, 0.28)',
      rimStart: '#FFF4FC',
      rimMid: '#FF9AD2',
      rimEnd: '#FFE26A',
      btnTop: '#FFDDF2',
      btnMid: '#FF74BE',
      btnBot: '#D8388E',
      btnLip: '#9A1C60',
      btnText: '#3A0824',
      trailBase: '#FFE2F2',
      trailAccent: '#78F0FF',
      trailRim: '#F274B6'
    },
    all: {
      name: '派对中心岛',
      shortName: '全科欢乐闯',
      accent: '#FFDC38',
      accentBright: '#FFF9D4',
      accentDeep: '#5660D8',
      glow: 'rgba(255, 220, 56, 0.66)',
      glassDarkTop: 'rgba(92, 104, 224, 0.94)',
      glassDarkBot: 'rgba(62, 72, 182, 0.97)',
      plaqueLip: '#3840A8',
      glassLightTint: 'rgba(255, 220, 68, 0.30)',
      rimStart: '#FFFDE6',
      rimMid: '#FFDE4E',
      rimEnd: '#FF86BC',
      btnTop: '#FFF698',
      btnMid: '#FFCE2C',
      btnBot: '#EE8E10',
      btnLip: '#B05C04',
      btnText: '#381904',
      trailBase: '#FFF3B8',
      trailAccent: '#6CEEFF',
      trailRim: '#F5B82E'
    }
  };

  function getSubjectTheme(subjectId) {
    const key = SUBJECT_THEMES[subjectId] ? subjectId : SUBJECT_THEMES[activeSubjectId] ? activeSubjectId : 'all';
    const base = SUBJECT_THEMES[key] || SUBJECT_THEMES.all;
    if (!isEggyStyle()) return base;
    return {
      ...base,
      ...(EGGY_SUBJECT_THEMES[key] || EGGY_SUBJECT_THEMES.all)
    };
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
   * 胖乎乎 3D 软糖圆角五角星（二次贝塞尔圆润星尖，彻底告别生硬刺角多边形感）
   */
  function drawRoundedFiveStar(ctx, cx, cy, outerR, innerR) {
    const ir = innerR || outerR * 0.54;
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 0.2) * i - Math.PI * 0.5;
      const rad = i % 2 === 0 ? outerR * 1.08 : ir;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % 10];
      const mx = (p0[0] + p1[0]) * 0.5;
      const my = (p0[1] + p1[1]) * 0.5;
      if (i === 0) {
        const prev = pts[9];
        ctx.moveTo((prev[0] + p0[0]) * 0.5, (prev[1] + p0[1]) * 0.5);
      }
      ctx.quadraticCurveTo(p0[0], p0[1], mx, my);
    }
    ctx.closePath();
  }

  /**
   * 在面板/顶栏内部绘制科目氛围底纹（蛋仔模式下为 60fps 流动糖果斜纹 + 上下呼吸漂浮的软糖星与泡泡）
   */
  function drawSubjectPattern(ctx, x, y, w, h, subjectId, alpha = 0.12) {
    const th = getSubjectTheme(subjectId);
    if (isEggyStyle()) {
      ctx.save();
      roundRectPath(ctx, x + 1, y + 1, Math.max(2, w - 2), Math.max(2, h - 2), 16);
      ctx.clip();

      // 1. 柔和流动斜向冰激凌彩带纹
      ctx.globalAlpha = Math.min(0.16, alpha * 0.9);
      ctx.fillStyle = '#FFFFFF';
      const drift = (uiClock * 12) % 44;
      for (let sx = x - h - 44 + drift; sx < x + w + 44; sx += 44) {
        ctx.beginPath();
        ctx.moveTo(sx, y + h);
        ctx.lineTo(sx + h * 0.65, y);
        ctx.lineTo(sx + h * 0.65 + 15, y);
        ctx.lineTo(sx + 15, y + h);
        ctx.closePath();
        ctx.fill();
      }

      // 2. 60fps 轻盈呼吸跳动的胖五角星与透明泡泡
      ctx.globalAlpha = Math.min(0.36, alpha * 1.85);
      const colors = ['#FFE44D', '#FF88C4', '#64EAFF', '#72F5AE'];
      const step = 42;
      for (let px = x + 22; px < x + w - 10; px += step) {
        const idx = Math.floor((px - x) / step);
        const bob = Math.sin(uiClock * 2.4 + idx * 1.3) * 3.2;
        const py = y + (idx % 2 === 0 ? h * 0.30 : h * 0.70) + bob;
        const col = colors[idx % colors.length];
        if (idx % 2 === 0) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(Math.sin(uiClock * 1.5 + idx) * 0.22);
          ctx.fillStyle = col;
          drawRoundedFiveStar(ctx, 0, 0, 5.8, 3.1);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, 4.6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(px - 1.5, py - 1.5, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      return;
    }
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
    const eggy = isEggyStyle();
    const rad = eggy ? Math.min(h * 0.5, r * 1.24) : r;
    const py = pressed ? y + (eggy ? 2.2 : 1.4) : y;

    ctx.save();
    if (pressed) {
      const cx = x + w * 0.5;
      const cy = py + h * 0.5;
      ctx.translate(cx, cy);
      ctx.scale(eggy ? 0.968 : 0.978, eggy ? 0.968 : 0.978);
      ctx.translate(-cx, -cy);
    }

    if (eggy) {
      // 1. 潮玩模切贴纸白边光晕 + 3D 彩色软胶厚底
      if (!pressed) {
        roundRectPath(ctx, x - 1, py - 0.5, w + 2, h + 3.8, rad + 1);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        ctx.fill();
        roundRectPath(ctx, x, py + 2.8, w, h, rad);
        ctx.fillStyle = th.plaqueLip || 'rgba(34, 42, 118, 0.78)';
        ctx.fill();
      }
      // 2. 饱满果冻渐变胶体
      roundRectPath(ctx, x, py, w, h, rad);
      const grad = ctx.createLinearGradient(x, py, x, py + h);
      grad.addColorStop(0, th.glassDarkTop);
      grad.addColorStop(1, th.glassDarkBot);
      ctx.fillStyle = grad;
      ctx.shadowColor = 'rgba(24, 34, 96, 0.22)';
      ctx.shadowBlur = pressed ? 4 : 11;
      ctx.shadowOffsetY = pressed ? 1 : 3.5;
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // 3. 弧形果冻顶面高光 + 双水滴反光点
      if (h >= 20) {
        ctx.save();
        roundRectPath(ctx, x + 3, py + 1.8, Math.max(4, w - 6), Math.max(3, h * 0.38), Math.max(3, rad - 2));
        const sheen = ctx.createLinearGradient(x, py + 1.5, x, py + h * 0.42);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
        ctx.fillStyle = sheen;
        ctx.fill();
        if (w >= 44) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.beginPath();
          ctx.ellipse(x + Math.min(12, rad * 0.72), py + 5.2, 3.8, 1.7, -0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (w >= 110 && h >= 30 && !opts.noPattern) {
        drawSubjectPattern(ctx, x, py, w, h, th.id, 0.16);
      }

      // 4. 蛋仔奶油亮色包边 + 内圈软缝线
      roundRectPath(ctx, x, py, w, h, rad);
      ctx.lineWidth = 2.0;
      ctx.strokeStyle = th.rimMid || '#FFE258';
      ctx.stroke();

      if (w >= 40 && h >= 24) {
        roundRectPath(ctx, x + 2.4, py + 2.4, w - 4.8, h - 4.8, Math.max(2, rad - 2.4));
        ctx.lineWidth = 1.0;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.40)';
        ctx.stroke();
      }
      ctx.restore();
      return;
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
    if (isEggyStyle()) {
      const rad = Math.min(30, r * 1.28);
      ctx.save();
      // 1. 模切纯白贴纸厚外廓 + 3D 焦糖奶黄立体底座
      roundRectPath(ctx, x - 2, y - 1.5, w + 4, h + 7, rad + 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(32, 48, 122, 0.22)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 6;
      ctx.fill();
      ctx.shadowColor = 'transparent';

      roundRectPath(ctx, x, y + 4.2, w, h, rad);
      ctx.fillStyle = th.btnLip || '#E09224';
      ctx.fill();

      // 2. 棉花糖奶油白面板主体
      roundRectPath(ctx, x, y, w, h, rad);
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.68, '#FFFDF5');
      grad.addColorStop(1, '#FFF3DF');
      ctx.fillStyle = grad;
      ctx.fill();

      // 3. 顶部冰淇淋蓬蓬遮阳棚柔彩条纹头带
      ctx.save();
      roundRectPath(ctx, x, y, w, h, rad);
      ctx.clip();
      const headH = Math.min(76, h * 0.45);
      const aura = ctx.createLinearGradient(x, y, x, y + headH);
      aura.addColorStop(0, th.glassLightTint || 'rgba(255, 222, 82, 0.30)');
      aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(x, y, w, headH);

      if (h >= 120 && w >= 180) {
        // 大弹窗顶部甜品屋波浪奶油花边
        ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
        const scallopW = 28;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let sx = x; sx < x + w + scallopW; sx += scallopW) {
          ctx.arc(sx + scallopW * 0.5, y + 4, scallopW * 0.5, Math.PI, 0, true);
        }
        ctx.lineTo(x + w, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      if (w >= 160 && h >= 72 && !opts.noPattern) {
        drawSubjectPattern(ctx, x, y, w, Math.min(82, h), th.id, 0.17);
      }

      // 4. Q弹双层糖果描边 + 内圈可爱虚线缝线（仿毛绒潮玩吊牌质感）
      roundRectPath(ctx, x, y, w, h, rad);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = th.accent || '#FFCA2E';
      ctx.stroke();

      if (w >= 84 && h >= 52) {
        ctx.save();
        roundRectPath(ctx, x + 5.5, y + 5.5, w - 11, h - 11, Math.max(4, rad - 5));
        ctx.lineWidth = 1.3;
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(245, 178, 66, 0.55)';
        ctx.stroke();
        ctx.restore();
      }

      // 5. 四角立体高光胖五角糖果星铆钉
      if (w >= 120 && h >= 64) {
        const ci = 13;
        const corners = [
          [x + ci, y + ci, '#FFC828'],
          [x + w - ci, y + ci, '#FF76B6'],
          [x + ci, y + h - ci, '#3ECEFF'],
          [x + w - ci, y + h - ci, '#48E49A']
        ];
        for (const [cx, cy, col] of corners) {
          ctx.fillStyle = col;
          drawRoundedFiveStar(ctx, cx, cy, 5.2, 2.8);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
          ctx.beginPath();
          ctx.arc(cx - 1.3, cy - 1.3, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      return;
    }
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
    const eggy = isEggyStyle();
    const displayLabel = opts.rawLabel ? String(label == null ? '' : label) : t(label);
    const py = pressed ? y + (eggy ? 2.4 : 1.6) : y;
    const rad = eggy ? Math.min(h * 0.5, (opts.r || 14) * 1.28) : (opts.r || Math.min(14, h * 0.45));
    ctx.save();

    if (pressed) {
      const cx = x + w * 0.5;
      const cy = py + h * 0.5;
      ctx.translate(cx, cy);
      ctx.scale(eggy ? 0.965 : 0.976, eggy ? 0.965 : 0.976);
      ctx.translate(-cx, -cy);
    }

    if (eggy) {
      // 蛋仔派对 3D 盲盒果冻按钮：模切白贴纸外圈 + 3D 挤压底座 + 动态流光扫掠 + 双果冻水滴高光
      const lipColor = opts.secondary
        ? '#9AB8E2'
        : opts.themed
        ? (th.btnLip || '#B25C04')
        : '#D47206';
      if (!pressed) {
        roundRectPath(ctx, x - 1.2, py - 0.8, w + 2.4, h + 4.8, rad + 1.2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
        ctx.fill();
        roundRectPath(ctx, x, py + 3.4, w, h, rad);
        ctx.fillStyle = lipColor;
        ctx.fill();
      }

      roundRectPath(ctx, x, py, w, h, rad);
      const grad = ctx.createLinearGradient(x, py, x, py + h);
      if (opts.secondary) {
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.62, '#F2F8FF');
        grad.addColorStop(1, '#DCEBFF');
      } else if (opts.themed) {
        grad.addColorStop(0, th.btnTop);
        grad.addColorStop(0.46, th.btnMid);
        grad.addColorStop(1, th.btnBot);
      } else {
        grad.addColorStop(0, '#FFF78E');
        grad.addColorStop(0.45, '#FFD228');
        grad.addColorStop(1, '#F59612');
      }
      ctx.fillStyle = grad;
      ctx.shadowColor = opts.secondary ? 'rgba(28, 44, 108, 0.14)' : 'rgba(245, 152, 18, 0.36)';
      ctx.shadowBlur = pressed ? 4 : 11;
      ctx.shadowOffsetY = pressed ? 1 : 3.5;
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // 主按钮 60fps 斜向糖衣流光扫掠（赋予按钮鲜活动画呼吸感）
      if (!opts.secondary && !pressed && w >= 66) {
        ctx.save();
        roundRectPath(ctx, x + 1, py + 1, w - 2, h - 2, Math.max(2, rad - 1));
        ctx.clip();
        const phase = ((uiClock * 0.48) % 2.2) - 0.55;
        const sx = x + w * phase;
        const sheen = ctx.createLinearGradient(sx - 22, py, sx + 22, py + h);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
        sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.44)');
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(x, py, w, h);
        ctx.restore();
      }

      // 顶部圆润果冻曲面高光罩
      roundRectPath(ctx, x + 4, py + 2.0, Math.max(6, w - 8), Math.max(3, h * 0.36), Math.max(2, rad - 3));
      const cap = ctx.createLinearGradient(x, py + 1.8, x, py + h * 0.40);
      cap.addColorStop(0, 'rgba(255, 255, 255, 0.82)');
      cap.addColorStop(1, 'rgba(255, 255, 255, 0.04)');
      ctx.fillStyle = cap;
      ctx.fill();

      // 左上角标志性卡通双水滴高光豆（一长一圆）
      if (w >= 52 && h >= 24) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        const hx = x + Math.min(13, rad * 0.72);
        ctx.beginPath();
        ctx.ellipse(hx, py + 6.2, 4.6, 2.1, -0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(hx + 6.5, py + 5.2, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      roundRectPath(ctx, x, py, w, h, rad);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = opts.secondary ? '#5C7CB4' : '#683608';
      ctx.stroke();

      ctx.font = `800 ${opts.fontSize || 13.5}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (!opts.secondary) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
        ctx.fillText(displayLabel, x + w * 0.5, py + h * 0.5 + 1.0);
      }
      ctx.fillStyle = opts.secondary ? '#243260' : opts.themed ? th.btnText : '#3C1B04';
      ctx.fillText(displayLabel, x + w * 0.5, py + h * 0.5);
      ctx.restore();
      return;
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
    ctx.fillText(displayLabel, x + w * 0.5, py + h * 0.5);
    ctx.restore();
  }

  /**
   * 一键切换「蛋仔派对版 <-> 水墨绘本版」高辨识度胶囊开关按钮
   * - 当前在绘本版时：呈现明快蛋仔黄+粉萌蛋仔小脸徽章，提示一键切到「蛋仔版」
   * - 当前在蛋仔版时：呈现深邃星空蓝金+四芒星徽章，提示一键切回「绘本版」
   */
  function drawStyleToggleButton(ctx, x, y, w, h, opts = {}) {
    const eggy = isEggyStyle();
    const pressed = Boolean(opts.pressed);
    const py = pressed ? y + 1.8 : y;
    const rad = h * 0.5;
    ctx.save();
    if (pressed) {
      const cx = x + w * 0.5;
      const cy = py + h * 0.5;
      ctx.translate(cx, cy);
      ctx.scale(0.965, 0.965);
      ctx.translate(-cx, -cy);
    }

    if (!eggy) {
      // 绘本版下展示醒目的「蛋仔版」切换胶囊（吸引低龄宝贝/家长一眼发现）
      if (!pressed) {
        roundRectPath(ctx, x, py + 2.2, w, h, rad);
        ctx.fillStyle = '#C9720C';
        ctx.fill();
      }
      roundRectPath(ctx, x, py, w, h, rad);
      const g = ctx.createLinearGradient(x, py, x + w, py + h);
      g.addColorStop(0, '#FFF275');
      g.addColorStop(0.55, '#FFD034');
      g.addColorStop(1, '#FF94B8');
      ctx.fillStyle = g;
      ctx.shadowColor = 'rgba(255, 204, 52, 0.45)';
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#4A2608';
      ctx.stroke();

      // 左侧迷你Q萌蛋仔小脸图标
      const ix = x + 13;
      const iy = py + h * 0.5 + 0.5;
      ctx.fillStyle = '#FFE44D';
      ctx.strokeStyle = '#3B2008';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ix, iy, 7.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 头顶小呆毛
      ctx.beginPath();
      ctx.arc(ix, iy - 9.2, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 豆豆眼与腮红
      ctx.fillStyle = '#2B1606';
      ctx.beginPath();
      ctx.arc(ix - 2.6, iy - 0.5, 1.2, 0, Math.PI * 2);
      ctx.arc(ix + 2.6, iy - 0.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF6E98';
      ctx.beginPath();
      ctx.arc(ix - 4.4, iy + 1.8, 1.4, 0, Math.PI * 2);
      ctx.arc(ix + 4.4, iy + 1.8, 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `800 ${opts.fontSize || 10.5}px "PingFang SC", sans-serif`;
      ctx.fillStyle = '#361804';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.label || '蛋仔版', x + 24, py + h * 0.5 + 0.5);
    } else {
      // 蛋仔版下展示「绘本版」切换胶囊
      if (!pressed) {
        roundRectPath(ctx, x, py + 2.2, w, h, rad);
        ctx.fillStyle = 'rgba(14, 16, 44, 0.55)';
        ctx.fill();
      }
      roundRectPath(ctx, x, py, w, h, rad);
      const g = ctx.createLinearGradient(x, py, x + w, py + h);
      g.addColorStop(0, '#2B255A');
      g.addColorStop(1, '#183C5E');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#FFE082';
      ctx.stroke();

      const ix = x + 13;
      const iy = py + h * 0.5;
      ctx.fillStyle = '#FFE48E';
      drawFourPointStar(ctx, ix, iy, 6.8, 2.4);
      ctx.fill();

      ctx.font = `700 ${opts.fontSize || 10.5}px "PingFang SC", sans-serif`;
      ctx.fillStyle = '#FFF6DC';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.label || '绘本版', x + 23, py + h * 0.5 + 0.5);
    }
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

  /**
   * 绘制高颜值 60fps 动态琉璃手绘魔法道具与角色装扮图标
   * 覆盖：星露生命药水、圣光护盾符、时光续命沙漏、永恒生命晶核、全部头饰/面饰/披风羽翼/杖饰/伴飞灵宠/星辰光尾
   */
  function drawMagicItemArt(ctx, itemId, cx, cy, size, opts = {}) {
    const t = opts.time !== undefined ? opts.time : uiClock;
    const s = size / 44;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    const drawGlow = (c0, c1, rad = 20) => {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rad);
      g.addColorStop(0, c0);
      g.addColorStop(1, c1);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
    };

    if (itemId === 'potion_hp') {
      const bob = Math.sin(t * 3.2) * 1.3;
      ctx.translate(0, bob);
      drawGlow('rgba(255, 118, 148, 0.52)', 'rgba(255, 118, 148, 0)', 21);
      // 软木塞与鎏金瓶口
      roundRectPath(ctx, -4.5, -18, 9, 5, 2);
      ctx.fillStyle = '#C98A4B';
      ctx.fill();
      ctx.strokeStyle = '#4E2C14';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      roundRectPath(ctx, -6.5, -13.5, 13, 4, 2);
      ctx.fillStyle = '#FFE08A';
      ctx.fill();
      ctx.stroke();
      // 吹制水晶圆润瓶身
      ctx.beginPath();
      ctx.arc(0, 4, 13.5, 0, Math.PI * 2);
      const glassG = ctx.createLinearGradient(-12, -10, 12, 16);
      glassG.addColorStop(0, 'rgba(255, 245, 250, 0.92)');
      glassG.addColorStop(1, 'rgba(255, 200, 218, 0.55)');
      ctx.fillStyle = glassG;
      ctx.fill();
      // 瓶内晃动红宝石星露药液
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 4, 11.6, 0, Math.PI * 2);
      ctx.clip();
      const wave = Math.sin(t * 4.2) * 2.2;
      ctx.beginPath();
      ctx.moveTo(-14, 1 + wave);
      ctx.quadraticCurveTo(-5, -2.5 - wave, 0, 1);
      ctx.quadraticCurveTo(6, 4 + wave, 14, 0.5 - wave);
      ctx.lineTo(14, 18);
      ctx.lineTo(-14, 18);
      ctx.closePath();
      const liqG = ctx.createLinearGradient(0, -2, 0, 16);
      liqG.addColorStop(0, '#FF6B8B');
      liqG.addColorStop(0.5, '#E62E5C');
      liqG.addColorStop(1, '#9E1438');
      ctx.fillStyle = liqG;
      ctx.fill();
      // 上浮微气泡
      ctx.fillStyle = 'rgba(255, 240, 246, 0.85)';
      for (let b = 0; b < 3; b++) {
        const bp = (t * 0.9 + b * 0.33) % 1;
        ctx.beginPath();
        ctx.arc(-4 + b * 4, 13 - bp * 11, 1.3 + (1 - bp) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      // 琉璃外描边 + 高光月牙 + 瓶身金心徽记
      ctx.beginPath();
      ctx.arc(0, 4, 13.5, 0, Math.PI * 2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#FFE6A3';
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 4, 10.2, Math.PI * 1.08, Math.PI * 1.42);
      ctx.stroke();
      drawFourPointStar(ctx, 5, -2, 3.6, '#FFF7D6');
    } else if (itemId === 'shield_charm') {
      const pulse = 1 + Math.sin(t * 3.6) * 0.05;
      ctx.scale(pulse, pulse);
      drawGlow('rgba(96, 232, 255, 0.54)', 'rgba(96, 232, 255, 0)', 22);
      // 两侧鎏金小圣翼
      ctx.fillStyle = '#FFE49C';
      ctx.strokeStyle = '#6E4718';
      ctx.lineWidth = 1.1;
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.beginPath();
        ctx.moveTo(10, -6);
        ctx.quadraticCurveTo(19, -13, 18, -3);
        ctx.quadraticCurveTo(16, 3, 10, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      // 骑士圣盾主体
      const traceShield = (rScale) => {
        ctx.beginPath();
        ctx.moveTo(0, -15 * rScale);
        ctx.lineTo(12.5 * rScale, -10 * rScale);
        ctx.quadraticCurveTo(12.5 * rScale, 5 * rScale, 0, 16 * rScale);
        ctx.quadraticCurveTo(-12.5 * rScale, 5 * rScale, -12.5 * rScale, -10 * rScale);
        ctx.closePath();
      };
      traceShield(1);
      const goldG = ctx.createLinearGradient(-12, -15, 12, 16);
      goldG.addColorStop(0, '#FFF3C4');
      goldG.addColorStop(0.5, '#E5B24C');
      goldG.addColorStop(1, '#9C681C');
      ctx.fillStyle = goldG;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#4B2E0E';
      ctx.stroke();

      traceShield(0.8);
      const sapG = ctx.createLinearGradient(-8, -12, 10, 13);
      sapG.addColorStop(0, '#9CF8FF');
      sapG.addColorStop(0.45, '#29A8DF');
      sapG.addColorStop(1, '#124A7A');
      ctx.fillStyle = sapG;
      ctx.fill();
      // 中央旋转圣光星印
      ctx.save();
      ctx.rotate(t * 1.2);
      drawFourPointStar(ctx, 0, -0.5, 6.8, '#FFFDF0');
      ctx.restore();
    } else if (itemId === 'time_sand') {
      drawGlow('rgba(255, 214, 112, 0.48)', 'rgba(110, 232, 255, 0)', 21);
      // 外圈旋转星轨刻度
      ctx.save();
      ctx.rotate(t * 0.7);
      ctx.strokeStyle = 'rgba(255, 234, 166, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // 上下黄铜雕花底座与立柱
      ctx.fillStyle = '#E6B454';
      ctx.strokeStyle = '#523212';
      ctx.lineWidth = 1.3;
      roundRectPath(ctx, -11, -15.5, 22, 3.8, 1.8);
      ctx.fill();
      ctx.stroke();
      roundRectPath(ctx, -11, 11.7, 22, 3.8, 1.8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#D8A242';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-8.5, -11.7);
      ctx.lineTo(-8.5, 11.7);
      ctx.moveTo(8.5, -11.7);
      ctx.lineTo(8.5, 11.7);
      ctx.stroke();
      // 双球琉璃胆
      ctx.beginPath();
      ctx.moveTo(-7.5, -11.5);
      ctx.quadraticCurveTo(-7, -2, -1.6, 0);
      ctx.quadraticCurveTo(-7, 2, -7.5, 11.5);
      ctx.lineTo(7.5, 11.5);
      ctx.quadraticCurveTo(7, 2, 1.6, 0);
      ctx.quadraticCurveTo(7, -2, 7.5, -11.5);
      ctx.closePath();
      const hg = ctx.createLinearGradient(-7, -11, 7, 11);
      hg.addColorStop(0, 'rgba(232, 252, 255, 0.9)');
      hg.addColorStop(1, 'rgba(166, 226, 248, 0.55)');
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#FFF5D6';
      ctx.stroke();
      // 流淌金沙
      const flow = (Math.sin(t * 2.2) + 1) * 0.5;
      ctx.fillStyle = '#FFD35C';
      ctx.beginPath();
      ctx.moveTo(-5.2, -4.5 - flow * 2);
      ctx.lineTo(5.2, -4.5 - flow * 2);
      ctx.lineTo(0, -0.5);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-6.2, 11);
      ctx.quadraticCurveTo(0, 4.5 + flow * 2, 6.2, 11);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFE89A';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -0.5);
      ctx.lineTo(0, 8.5);
      ctx.stroke();
    } else if (itemId === 'max_hp_upgrade') {
      const bob = Math.sin(t * 3.4) * 1.6;
      drawGlow('rgba(255, 102, 140, 0.58)', 'rgba(255, 214, 102, 0)', 22);
      // 环绕黄金星轨环
      ctx.save();
      ctx.rotate(0.42);
      ctx.scale(1, 0.42);
      ctx.strokeStyle = '#FFE28A';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // 悬浮切面红宝石晶心
      ctx.save();
      ctx.translate(0, bob);
      ctx.beginPath();
      ctx.moveTo(0, 13);
      ctx.bezierCurveTo(-16, 3, -15, -11, -6.5, -11.5);
      ctx.bezierCurveTo(-2, -11.8, 0, -7.5, 0, -6.5);
      ctx.bezierCurveTo(0, -7.5, 2, -11.8, 6.5, -11.5);
      ctx.bezierCurveTo(15, -11, 16, 3, 0, 13);
      ctx.closePath();
      const heartG = ctx.createLinearGradient(-10, -12, 10, 13);
      heartG.addColorStop(0, '#FF9EB5');
      heartG.addColorStop(0.45, '#F22E62');
      heartG.addColorStop(1, '#8F0E34');
      ctx.fillStyle = heartG;
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = '#FFE79E';
      ctx.stroke();
      drawFourPointStar(ctx, -4.5, -4.5, 4.2, '#FFFFFF');
      ctx.restore();
    } else if (itemId === 'dress_ears_cat') {
      drawGlow('rgba(255, 168, 208, 0.45)', 'rgba(255, 168, 208, 0)', 20);
      const twitch = Math.sin(t * 4.6) * 0.08;
      // 金色发箍弧
      ctx.strokeStyle = '#E8B858';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 8, 13, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.translate(dir * 9.5, -1);
        ctx.rotate(dir * (0.22 + (dir > 0 ? twitch : -twitch * 0.6)));
        ctx.fillStyle = '#3B2854';
        ctx.strokeStyle = '#FFE08E';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-6.5, 6);
        ctx.quadraticCurveTo(-1, -11, 1, -11);
        ctx.quadraticCurveTo(6, -2, 6.5, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FF9EC4';
        ctx.beginPath();
        ctx.moveTo(-3.5, 4.5);
        ctx.lineTo(0.4, -6.5);
        ctx.lineTo(3.8, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
      // 中央小金铃
      ctx.fillStyle = '#FFD966';
      ctx.strokeStyle = '#5C3812';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 6.5, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (itemId === 'dress_crown_star') {
      const bob = Math.sin(t * 3.0) * 1.2;
      ctx.translate(0, bob);
      drawGlow('rgba(255, 218, 102, 0.56)', 'rgba(255, 218, 102, 0)', 21);
      ctx.beginPath();
      ctx.moveTo(-13, 9);
      ctx.lineTo(-15, -5);
      ctx.lineTo(-7, 2);
      ctx.lineTo(0, -12);
      ctx.lineTo(7, 2);
      ctx.lineTo(15, -5);
      ctx.lineTo(13, 9);
      ctx.closePath();
      const cg = ctx.createLinearGradient(0, -12, 0, 10);
      cg.addColorStop(0, '#FFF6C8');
      cg.addColorStop(0.55, '#F2BE4E');
      cg.addColorStop(1, '#B8781E');
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#5A3610';
      ctx.stroke();
      // 皇冠宝石
      ctx.fillStyle = '#48D2FF';
      ctx.beginPath();
      ctx.arc(0, 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF6E98';
      ctx.beginPath();
      ctx.arc(-8.5, 4.5, 2.2, 0, Math.PI * 2);
      ctx.arc(8.5, 4.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStar(ctx, 0, -13.5, 4.2, '#FFFFFF');
    } else if (itemId === 'dress_halo_moon') {
      drawGlow('rgba(164, 224, 255, 0.52)', 'rgba(255, 226, 140, 0)', 22);
      ctx.save();
      ctx.scale(1, 0.46);
      ctx.strokeStyle = '#FFE498';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 12, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // 弯月与星核
      ctx.save();
      ctx.translate(0, -3 + Math.sin(t * 3.2) * 1.4);
      ctx.fillStyle = '#FFF3B8';
      ctx.strokeStyle = '#B88428';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0.35, Math.PI * 1.85);
      ctx.arc(3.8, -2.2, 8.2, Math.PI * 1.78, 0.42, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawFourPointStar(ctx, 5.5, -3.5, 4.8, '#8EF6FF');
      ctx.restore();
    } else if (itemId === 'dress_glasses_scholar') {
      drawGlow('rgba(148, 232, 255, 0.42)', 'rgba(255, 224, 140, 0)', 20);
      [-8.5, 8.5].forEach((gx) => {
        const lg = ctx.createLinearGradient(gx - 6, -6, gx + 6, 6);
        lg.addColorStop(0, 'rgba(220, 250, 255, 0.88)');
        lg.addColorStop(1, 'rgba(116, 204, 242, 0.48)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(gx, 0, 6.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2.0;
        ctx.strokeStyle = '#E6B24C';
        ctx.stroke();
        // 镜片反光斜线
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gx - 3, -3.5);
        ctx.lineTo(gx + 1.5, 1);
        ctx.stroke();
      });
      ctx.strokeStyle = '#D49A34';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, -0.5, 2.4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      // 垂坠星链
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(14.5, 2);
      ctx.quadraticCurveTo(16, 9, 12, 13);
      ctx.stroke();
      drawFourPointStar(ctx, 12, 13.5, 3.2, '#FFE48E');
    } else if (itemId === 'dress_mask_star') {
      drawGlow('rgba(236, 140, 226, 0.48)', 'rgba(120, 230, 255, 0)', 20);
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.scale(dir, 1);
        const mg = ctx.createLinearGradient(0, -8, 16, 8);
        mg.addColorStop(0, '#FFE4F8');
        mg.addColorStop(0.5, '#E278C8');
        mg.addColorStop(1, '#6AC8F8');
        ctx.fillStyle = mg;
        ctx.strokeStyle = '#FFE294';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.quadraticCurveTo(10, -12, 16, -4);
        ctx.quadraticCurveTo(14, 5, 6, 7);
        ctx.quadraticCurveTo(2, 4, 0, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      drawFourPointStar(ctx, 0, -1, 5.2, '#FFF9D8');
    } else if (itemId === 'dress_cape_emerald' || itemId === 'dress_cape_royal') {
      const isRoyal = itemId === 'dress_cape_royal';
      drawGlow(isRoyal ? 'rgba(246, 104, 126, 0.48)' : 'rgba(84, 224, 178, 0.48)', 'rgba(255,255,255,0)', 21);
      const wave = Math.sin(t * 3.4) * 2.2;
      ctx.beginPath();
      ctx.moveTo(-7, -13);
      ctx.lineTo(7, -13);
      ctx.quadraticCurveTo(15, 0, 14 + wave * 0.6, 13);
      ctx.quadraticCurveTo(5, 10 - wave * 0.4, 0, 14);
      ctx.quadraticCurveTo(-6, 10 + wave * 0.4, -14 + wave * 0.4, 13);
      ctx.quadraticCurveTo(-15, 0, -7, -13);
      ctx.closePath();
      const cg = ctx.createLinearGradient(0, -13, 0, 15);
      if (isRoyal) {
        cg.addColorStop(0, '#D9385A');
        cg.addColorStop(0.6, '#9E1C3C');
        cg.addColorStop(1, '#58102A');
      } else {
        cg.addColorStop(0, '#52D6A8');
        cg.addColorStop(0.6, '#249672');
        cg.addColorStop(1, '#125442');
      }
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#FFE08A';
      ctx.stroke();
      // 领口宝石胸针
      ctx.fillStyle = '#FFE694';
      ctx.beginPath();
      ctx.arc(0, -11, 4, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStar(ctx, 0, 3, 4.5, '#FFF5CC');
    } else if (itemId === 'dress_wings_aurora') {
      const flap = 0.88 + Math.sin(t * 5.2) * 0.12;
      drawGlow('rgba(148, 246, 255, 0.55)', 'rgba(246, 148, 232, 0)', 22);
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.scale(dir * flap, 1);
        const wg = ctx.createLinearGradient(0, -14, 18, 12);
        wg.addColorStop(0, 'rgba(164, 252, 255, 0.92)');
        wg.addColorStop(0.5, 'rgba(232, 156, 255, 0.86)');
        wg.addColorStop(1, 'rgba(255, 224, 146, 0.85)');
        ctx.fillStyle = wg;
        ctx.strokeStyle = '#FFF8E2';
        ctx.lineWidth = 1.3;
        // 上翼
        ctx.beginPath();
        ctx.moveTo(1, -2);
        ctx.bezierCurveTo(10, -17, 19, -12, 16, -1);
        ctx.quadraticCurveTo(10, 2, 1, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 下翼
        ctx.beginPath();
        ctx.moveTo(1, 1);
        ctx.bezierCurveTo(14, 2, 15, 13, 7, 14);
        ctx.quadraticCurveTo(3, 10, 1, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      drawFourPointStar(ctx, 0, 0, 4.6, '#FFFFFF');
    } else if (itemId === 'dress_astro_ring') {
      drawGlow('rgba(255, 220, 118, 0.55)', 'rgba(136, 224, 255, 0)', 22);
      ctx.save();
      ctx.rotate(t * 0.85);
      ctx.strokeStyle = '#FFE084';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 246, 206, 0.75)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        const rx = Math.cos(a) * 14.5;
        const ry = Math.sin(a) * 14.5;
        if (i % 2 === 0) {
          drawFourPointStar(ctx, rx, ry, 3.6, '#FFFDF0');
        } else {
          ctx.fillStyle = '#78EEFF';
          ctx.beginPath();
          ctx.arc(rx, ry, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      drawFourPointStar(ctx, 0, 0, 5.2, '#FFE68C');
    } else if (itemId === 'dress_staff_phoenix') {
      drawGlow('rgba(255, 212, 110, 0.55)', 'rgba(120, 238, 255, 0)', 21);
      // 杖柄顶端
      ctx.strokeStyle = '#9E6424';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(0, 3);
      ctx.stroke();
      // 黄金双鸾羽
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.fillStyle = '#FFD96A';
        ctx.strokeStyle = '#5E3810';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(2, 4);
        ctx.quadraticCurveTo(16, 0, 14, -12);
        ctx.quadraticCurveTo(8, -5, 2, -1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      // 中央旋转棱晶星核
      ctx.save();
      ctx.translate(0, -5);
      ctx.rotate(t * 1.6);
      drawFourPointStar(ctx, 0, 0, 7.2, '#9CF8FF');
      drawFourPointStar(ctx, 0, 0, 4.2, '#FFFFFF');
      ctx.restore();
    } else if (itemId === 'dress_pet_star') {
      const bob = Math.sin(t * 4.4) * 2.0;
      ctx.translate(0, bob);
      drawGlow('rgba(255, 232, 132, 0.56)', 'rgba(255, 190, 120, 0)', 21);
      // 迷你小翅膀
      const flap = Math.sin(t * 8) * 0.25;
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.translate(dir * 10, 0);
        ctx.rotate(dir * flap);
        ctx.fillStyle = '#FFF8E8';
        ctx.strokeStyle = '#C9963B';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(dir * 3, 0, 5.2, 3.2, dir * -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      // 圆润发光团子身体
      const pg = ctx.createRadialGradient(-2, -3, 2, 0, 1, 11.5);
      pg.addColorStop(0, '#FFFDF2');
      pg.addColorStop(0.6, '#FFE07D');
      pg.addColorStop(1, '#EAA238');
      ctx.fillStyle = pg;
      ctx.strokeStyle = '#6E4214';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 1, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 灵动豆豆眼 + 腮红 + 头顶小星呆毛
      ctx.fillStyle = '#362010';
      ctx.beginPath();
      ctx.arc(-3.6, 0, 1.5, 0, Math.PI * 2);
      ctx.arc(3.6, 0, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 120, 146, 0.6)';
      ctx.beginPath();
      ctx.arc(-6, 2.6, 1.8, 0, Math.PI * 2);
      ctx.arc(6, 2.6, 1.8, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStar(ctx, 0, -12, 4.0, '#FFF8CC');
    } else if (
      itemId === 'trail_gold' ||
      itemId === 'trail_cyan' ||
      itemId === 'trail_sakura' ||
      itemId === 'trail_violet' ||
      itemId === 'gold' ||
      itemId === 'cyan' ||
      itemId === 'sakura' ||
      itemId === 'violet'
    ) {
      const key = itemId.replace('trail_', '');
      const pal =
        key === 'cyan'
          ? { glow: 'rgba(98, 238, 255, 0.56)', c0: '#FFFFFF', c1: '#56E2FF', c2: '#1B82C4' }
          : key === 'sakura'
          ? { glow: 'rgba(255, 152, 198, 0.56)', c0: '#FFF7FB', c1: '#FF8EC0', c2: '#D84B8A' }
          : key === 'violet'
          ? { glow: 'rgba(196, 140, 255, 0.56)', c0: '#FBF5FF', c1: '#C48CFF', c2: '#6E38C8' }
          : { glow: 'rgba(255, 216, 104, 0.56)', c0: '#FFFDF0', c1: '#FFD562', c2: '#C87E1E' };
      drawGlow(pal.glow, 'rgba(255,255,255,0)', 22);
      // 彗星流光绸带
      const rg = ctx.createLinearGradient(-14, 12, 10, -10);
      rg.addColorStop(0, 'rgba(255,255,255,0)');
      rg.addColorStop(0.5, pal.c2);
      rg.addColorStop(1, pal.c1);
      ctx.strokeStyle = rg;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-13, 12);
      ctx.bezierCurveTo(-10, 2, 2, 8, 8, -8);
      ctx.stroke();
      ctx.strokeStyle = pal.c0;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-9, 9);
      ctx.bezierCurveTo(-7, 2, 2, 6, 8, -8);
      ctx.stroke();
      ctx.save();
      ctx.translate(8.5, -8.5);
      ctx.rotate(t * 1.8);
      drawFourPointStar(ctx, 0, 0, 7.2, pal.c0);
      ctx.restore();
      drawFourPointStar(ctx, -6, -4, 3.2, pal.c1);
      drawFourPointStar(ctx, 2, 10, 2.8, pal.c0);
    } else {
      // 兜底星辉秘宝晶石
      drawGlow('rgba(255, 218, 120, 0.48)', 'rgba(255,255,255,0)', 20);
      drawFourPointStar(ctx, 0, 0, 10, '#FFE48E');
    }

    ctx.restore();
  }

  /**
   * 实时裁剪渲染动态 60fps 小法师半身头像框（替代原本静态 .jpg 头像，实时同步眨眼、呼吸、头饰、眼镜、披风与杖辉）
   */
  function drawDynamicMagePortrait(ctx, mageRig, x, y, w, h, roundRadius = 11, opts = {}) {
    if (!mageRig || typeof mageRig.render !== 'function') return;
    const th = getSubjectTheme(opts.subject);
    ctx.save();
    roundRectPath(ctx, x, y, w, h, roundRadius);
    ctx.clip();

    // 柔和魔法星夜底衬（蛋仔模式切换为明快晴空旋转彩虹芒线头像框底衬）
    if (isEggyStyle()) {
      const bg = ctx.createLinearGradient(x, y, x, y + h);
      bg.addColorStop(0, '#5AD2FF');
      bg.addColorStop(0.58, '#B2F0FF');
      bg.addColorStop(1, '#FFE6F4');
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, w, h);

      ctx.save();
      ctx.translate(x + w * 0.5, y + h * 0.52);
      ctx.rotate(uiClock * 0.35);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI * 0.25);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-4, -w);
        ctx.lineTo(4, -w);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else {
      const bg = ctx.createLinearGradient(x, y, x, y + h);
      bg.addColorStop(0, th.glassDarkTop || '#282048');
      bg.addColorStop(1, th.accentDeep || '#16122C');
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, w, h);

      const halo = ctx.createRadialGradient(x + w * 0.5, y + h * 0.45, 2, x + w * 0.5, y + h * 0.45, w * 0.62);
      halo.addColorStop(0, th.glow || 'rgba(255, 220, 128, 0.45)');
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(x, y, w, h);
    }

    // 临时保存骨骼实例世界坐标，缩放到头像框半身特写后立即无损还原
    const prevX = mageRig.x;
    const prevY = mageRig.y;
    const prevScale = mageRig.scale;
    const prevFacing = mageRig.renderFacing;
    const prevTurn = mageRig.turnTimer;

    mageRig.scale = (h / 146) * (opts.zoom || 1);
    mageRig.x = x + w * 0.52;
    mageRig.y = y + h * 1.62;
    mageRig.renderFacing = 1;
    mageRig.turnTimer = 0;
    mageRig.render(ctx);

    mageRig.x = prevX;
    mageRig.y = prevY;
    mageRig.scale = prevScale;
    mageRig.renderFacing = prevFacing;
    mageRig.turnTimer = prevTurn;

    // 琉璃内高光边
    roundRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, Math.max(2, roundRadius - 0.5));
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = 'rgba(255, 246, 214, 0.55)';
    ctx.stroke();
    ctx.restore();
  }

  /**
   * 绘制角色周身 60fps 六芒圣光护盾结界（使用「圣光护盾符」期间实时守护显示）
   */
  function drawSacredShieldBarrier(ctx, cx, cy, r) {
    const tClock = uiClock;
    if (isEggyStyle()) {
      // 蛋仔模式：Q弹七彩肥皂泡泡保护罩
      ctx.save();
      ctx.translate(cx, cy);
      const pulse = 1 + Math.sin(tClock * 5.2) * 0.05;
      ctx.scale(pulse, pulse);
      const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 1.05);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
      g.addColorStop(0.65, 'rgba(110, 228, 255, 0.20)');
      g.addColorStop(0.88, 'rgba(255, 146, 206, 0.34)');
      g.addColorStop(1, 'rgba(255, 230, 102, 0.45)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // 泡泡月牙反光
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, Math.PI * 1.12, Math.PI * 1.42);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const t = uiClock;
    ctx.save();
    ctx.translate(cx, cy);
    const pulse = 1 + Math.sin(t * 4.2) * 0.04;
    ctx.scale(pulse, pulse);

    const g = ctx.createRadialGradient(0, 0, r * 0.45, 0, 0, r * 1.06);
    g.addColorStop(0, 'rgba(136, 244, 255, 0.04)');
    g.addColorStop(0.75, 'rgba(92, 224, 255, 0.18)');
    g.addColorStop(1, 'rgba(164, 250, 255, 0.36)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(156, 248, 255, 0.9)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(t * 1.1);
    ctx.strokeStyle = 'rgba(255, 236, 156, 0.72)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const px = Math.cos(a) * r * 0.88;
      const py = Math.sin(a) * r * 0.88;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    drawFourPointStar(ctx, r, 0, 5.2, '#FFFDF2');
    drawFourPointStar(ctx, -r, 0, 5.2, '#9CF8FF');
    ctx.restore();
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
    EGGY_SUBJECT_THEMES,
    getUiStyle,
    setUiStyle,
    isEggyStyle,
    t,
    getSubjectTheme,
    setActiveSubject,
    getActiveSubject,
    tickUiClock,
    roundRectPath,
    createGoldRimGradient,
    drawFourPointStar,
    drawRoundedFiveStar,
    drawSubjectPattern,
    traceSubjectNodePath,
    drawSubjectPill,
    drawGlassPanel,
    drawWoodPlaque,
    drawParchmentPanel,
    drawGoldButton,
    drawStyleToggleButton,
    drawRuneStoneButton,
    drawMagicItemArt,
    drawDynamicMagePortrait,
    drawSacredShieldBarrier,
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
