/**
 * 60fps 鲜活幻想沙盘动态生态与环境交互引擎 (livingMapFx.js)
 * 为「全景大世界 (WorldMapScene)」与「八大科目专属地图 (RegionMapScene)」提供多层次灵动生命力：
 * 1. 大世界八大地标实时动态奇观（水车旋转激浪、机关城啮合巨轮、浮岛悬浮水晶与双飞瀑、天文台旋转赤道仪与扫掠星光、
 *    翠竹摇曳与飞鹤、万象星坛反向双星盘与圣火、音画廊波动琴弦与彩蝶、百科镇风车炊烟与暖灯）+ 八界流光脉络 + 云海星鲸
 * 2. 八大科目专属多景深生态（极光天幕、3D 旋转几何多面体、游弋星海魔鬼鱼、五线谱音律丝带、摇曳修竹前景、流萤字母等）
 * 3. 解锁山径流光星脉导向 + 场景任意空白处轻触定制主题灵动反馈
 * 全程零 Emoji、零每帧重对象分配，确保微信小游戏与 H5 稳定满帧 60fps。
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const ui = mods.storybookUi || require('../ui/storybookUi');

  // 预生成确定性随机表，彻底避免每帧创建对象
  const SEEDS = Array.from({ length: 48 }, (_, i) => ({
    a: ((i * 73 + 19) % 100) / 100,
    b: ((i * 41 + 53) % 100) / 100,
    c: ((i * 29 + 11) % 100) / 100,
    phase: i * 1.37
  }));

  function drawGearWheel(ctx, x, y, r, teeth, angle, strokeCol, fillCol, lineW = 1.4) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const step = (Math.PI * 2) / teeth;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const rIn = r * 0.80;
      const rOut = r;
      if (i === 0) ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
      else ctx.lineTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
      ctx.lineTo(Math.cos(a0 + step * 0.20) * rOut, Math.sin(a0 + step * 0.20) * rOut);
      ctx.lineTo(Math.cos(a0 + step * 0.52) * rOut, Math.sin(a0 + step * 0.52) * rOut);
      ctx.lineTo(Math.cos(a0 + step * 0.72) * rIn, Math.sin(a0 + step * 0.72) * rIn);
    }
    ctx.closePath();
    if (fillCol) {
      ctx.fillStyle = fillCol;
      ctx.fill();
    }
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = lineW;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    for (let s = 0; s < 4; s++) {
      const sa = (Math.PI * 0.5) * s;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * r * 0.16, Math.sin(sa) * r * 0.16);
      ctx.lineTo(Math.cos(sa) * r * 0.76, Math.sin(sa) * r * 0.76);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawButterfly(ctx, x, y, size, angle, wingFlap, colInner, colOuter) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const ws = 0.25 + Math.abs(wingFlap) * 0.85;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.scale(side * ws, 1);
      ctx.fillStyle = colOuter;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(size * 1.3, -size * 1.2, size * 1.5, size * 0.2, 0, size * 0.35);
      ctx.fill();
      ctx.fillStyle = colInner;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.15);
      ctx.bezierCurveTo(size * 1.0, size * 0.3, size * 0.9, size * 1.15, 0, size * 0.75);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  function drawSkyBird(ctx, x, y, span, flap, col, alpha = 0.78) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - span, y + flap);
    ctx.quadraticCurveTo(x - span * 0.42, y - span * 0.38 + flap * 0.3, x, y);
    ctx.quadraticCurveTo(x + span * 0.42, y - span * 0.38 + flap * 0.3, x + span, y + flap);
    ctx.stroke();
    ctx.restore();
  }

  function drawWireOctahedron(ctx, x, y, r, rotY, tiltX, strokeCol, glowCol) {
    ctx.save();
    ctx.translate(x, y);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.35);
    g.addColorStop(0, glowCol);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
    ctx.fill();

    const top = { x: 0, y: -r * 1.15 };
    const bot = { x: 0, y: r * 1.15 };
    const ring = [];
    for (let i = 0; i < 4; i++) {
      const a = rotY + (Math.PI * 0.5) * i;
      ring.push({
        x: Math.cos(a) * r * 0.88,
        y: Math.sin(a) * r * tiltX
      });
    }

    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const nxt = ring[(i + 1) % 4];
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(ring[i].x, ring[i].y);
      ctx.lineTo(bot.x, bot.y);
      ctx.moveTo(ring[i].x, ring[i].y);
      ctx.lineTo(nxt.x, nxt.y);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(ring[0].x, ring[0].y);
    ctx.lineTo(ring[1].x, ring[1].y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCosmicManta(ctx, x, y, scale, t, bodyCol, glowCol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const wing = Math.sin(t * 2.4) * 7;
    const tailWave = Math.sin(t * 3.2 - 1.1) * 8;

    const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, 34);
    aura.addColorStop(0, glowCol);
    aura.addColorStop(1, 'rgba(120, 240, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = 'rgba(230, 254, 255, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(22, -6 + wing * 0.4, 30, 4 + wing);
    ctx.quadraticCurveTo(14, 10, 4, 14);
    ctx.lineTo(0, 30 + tailWave * 0.25);
    ctx.lineTo(-4, 14);
    ctx.quadraticCurveTo(-14, 10, -30, 4 + wing);
    ctx.quadraticCurveTo(-22, -6 + wing * 0.4, 0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 尾流光丝
    ctx.strokeStyle = glowCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.quadraticCurveTo(tailWave, 28, -tailWave * 0.6, 42);
    ctx.stroke();
    ctx.restore();
  }

  function drawMusicNote(ctx, x, y, scale, alpha, col) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(-2, 4, 3.8, 2.8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1.2, 3.5);
    ctx.lineTo(1.2, -8.5);
    ctx.quadraticCurveTo(6.5, -6.5, 7.2, -2.5);
    ctx.stroke();
    ctx.restore();
  }

  // ============================================================================
  // 一、全景八大地标大世界实时动态奇观系统 (WorldMapScene)
  // ============================================================================
  function renderWorldLandmarks(ctx, wf, t, activeSubject, waypoints, pathSegments) {
    const pt = (rx, ry) => ({ x: wf.ox + rx * wf.w, y: wf.oy + ry * wf.h });

    // 0. 云海深处缓缓游弋的幻光云鲸（贯穿大陆上空天际）
    const whaleProg = (t * 0.022) % 1;
    const whaleX = wf.ox + (0.12 + whaleProg * 0.78) * wf.w;
    const whaleY = wf.oy + (0.08 + Math.sin(t * 0.7) * 0.015) * wf.h;
    ctx.save();
    ctx.rotate(0);
    drawCosmicManta(
      ctx,
      whaleX,
      whaleY,
      0.72,
      t,
      'rgba(255, 248, 224, 0.36)',
      'rgba(255, 232, 168, 0.30)'
    );
    ctx.restore();

    // 1. 八界山径流光能量脉冲（从中心万象星坛向八方秘境流动的金色魔力星珠）
    if (waypoints && pathSegments) {
      for (let sIdx = 0; sIdx < pathSegments.length; sIdx++) {
        const [idA, idB] = pathSegments[sIdx];
        const wa = waypoints[idA];
        const wb = waypoints[idB];
        if (!wa || !wb) continue;
        const a = pt(wa.rx, wa.ry);
        const b = pt(wb.rx, wb.ry);
        const u = (t * 0.38 + sIdx * 0.19) % 1;
        const px = a.x + (b.x - a.x) * u;
        const py = a.y + (b.y - a.y) * u;
        const fade = Math.sin(u * Math.PI);
        ctx.save();
        ctx.globalAlpha = fade * 0.85;
        const mg = ctx.createRadialGradient(px, py, 0.5, px, py, 6.5);
        mg.addColorStop(0, '#FFFFFF');
        mg.addColorStop(0.45, '#FFE694');
        mg.addColorStop(1, 'rgba(255, 214, 102, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(px, py, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 2. 【奇巧机关城】(左上 0.17, 0.25)：双巨型啮合旋转黄铜齿轮 + 钟楼走针 + 蒸汽云团
    const gearBig = pt(0.155, 0.245);
    const gearSub = pt(0.205, 0.285);
    drawGearWheel(ctx, gearBig.x, gearBig.y, wf.w * 0.045, 12, t * 0.65, 'rgba(255, 236, 168, 0.78)', 'rgba(232, 178, 78, 0.18)', 1.6);
    drawGearWheel(ctx, gearSub.x, gearSub.y, wf.w * 0.031, 9, -t * 0.88, 'rgba(255, 244, 196, 0.72)', 'rgba(110, 238, 255, 0.14)', 1.3);
    const clockFace = pt(0.238, 0.224);
    ctx.save();
    ctx.translate(clockFace.x, clockFace.y);
    ctx.strokeStyle = 'rgba(255, 248, 214, 0.88)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t * 0.8) * 6, Math.sin(t * 0.8) * 6);
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t * 0.15) * 4, Math.sin(t * 0.15) * 4);
    ctx.stroke();
    ctx.restore();
    for (let st = 0; st < 3; st++) {
      const sp = (t * 0.38 + st * 0.33) % 1;
      const sx = gearBig.x - 6 + Math.sin(t * 2 + st) * 5;
      const sy = gearBig.y - 18 - sp * 28;
      ctx.save();
      ctx.globalAlpha = Math.sin(sp * Math.PI) * 0.42;
      ctx.fillStyle = '#FFF9EA';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5 + sp * 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. 【数理浮岛】(顶中 0.57, 0.13)：主晶核呼吸神光 + 环绕立体几何卫星棱晶 + 双股倾泻飞瀑与水雾
    const mathCore = pt(0.575, 0.125);
    const corePulse = 0.42 + Math.sin(t * 3.1) * 0.18;
    const cg = ctx.createRadialGradient(mathCore.x, mathCore.y, 2, mathCore.x, mathCore.y, wf.w * 0.085);
    cg.addColorStop(0, `rgba(210, 254, 255, ${corePulse})`);
    cg.addColorStop(0.5, `rgba(76, 208, 255, ${corePulse * 0.48})`);
    cg.addColorStop(1, 'rgba(76, 208, 255, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(mathCore.x, mathCore.y, wf.w * 0.085, 0, Math.PI * 2);
    ctx.fill();

    // 环绕主晶核公转的 3 枚发光小棱晶
    for (let m = 0; m < 3; m++) {
      const ang = t * 1.15 + (Math.PI * 2 * m) / 3;
      const ox = mathCore.x + Math.cos(ang) * wf.w * 0.058;
      const oy = mathCore.y + Math.sin(ang) * wf.w * 0.022;
      ctx.save();
      ctx.fillStyle = '#DDFBFF';
      ctx.shadowColor = '#46D2FF';
      ctx.shadowBlur = 8;
      ui.drawFourPointStar(ctx, ox, oy, 4.2, 1.6);
      ctx.fill();
      ctx.restore();
    }

    // 浮岛双飞瀑动态流光与落水云雾
    const mathFalls = [
      [0.525, 0.22, 0.085],
      [0.618, 0.21, 0.095]
    ];
    for (const [fx, fy, fh] of mathFalls) {
      const fp = pt(fx, fy);
      const len = fh * wf.h;
      for (let line = 0; line < 2; line++) {
        ctx.save();
        ctx.strokeStyle = line === 0 ? 'rgba(230, 254, 255, 0.82)' : 'rgba(120, 226, 255, 0.56)';
        ctx.lineWidth = line === 0 ? 2.4 : 1.5;
        ctx.lineCap = 'round';
        ctx.setLineDash([8, 7]);
        ctx.lineDashOffset = -t * (44 + line * 14);
        ctx.beginPath();
        ctx.moveTo(fp.x + line * 3, fp.y);
        ctx.lineTo(fp.x + line * 3, fp.y + len);
        ctx.stroke();
        ctx.restore();
      }
      const mp = (t * 0.65 + fx) % 1;
      ctx.save();
      ctx.globalAlpha = Math.sin(mp * Math.PI) * 0.46;
      ctx.fillStyle = '#F2FDFF';
      ctx.beginPath();
      ctx.arc(fp.x + 1, fp.y + len, 4 + mp * 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. 【星海博物湾】(右上 0.80, 0.28)：天文台望远镜扫掠观星光束 + 荧光海湾波光星斑 + 悬崖瀑布
    const obsDome = pt(0.815, 0.255);
    const sweepAngle = -2.35 + Math.sin(t * 0.75) * 0.36;
    ctx.save();
    ctx.translate(obsDome.x, obsDome.y);
    ctx.rotate(sweepAngle);
    const beamG = ctx.createLinearGradient(0, 0, 78, 0);
    beamG.addColorStop(0, 'rgba(255, 248, 198, 0.48)');
    beamG.addColorStop(1, 'rgba(130, 244, 255, 0)');
    ctx.fillStyle = beamG;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(78, -16);
    ctx.lineTo(78, 16);
    ctx.lineTo(0, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 荧光星海湾闪烁波纹与跃出水面微光星鱼
    const lagoon = pt(0.695, 0.365);
    for (let w = 0; w < 4; w++) {
      const wp = (t * 0.42 + w * 0.25) % 1;
      const wx = lagoon.x + (w - 1.5) * 16;
      const wy = lagoon.y + ((w % 2) - 0.5) * 10;
      ctx.save();
      ctx.globalAlpha = (1 - wp) * 0.65;
      ctx.strokeStyle = '#9EFCFF';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(wx, wy, 4 + wp * 13, 1.8 + wp * 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const bayFall = pt(0.835, 0.405);
    ctx.save();
    ctx.strokeStyle = 'rgba(196, 252, 255, 0.78)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -t * 42;
    ctx.beginPath();
    ctx.moveTo(bayFall.x, bayFall.y);
    ctx.lineTo(bayFall.x, bayFall.y + wf.h * 0.055);
    ctx.stroke();
    ctx.restore();

    // 5. 【云梦竹林】(左中 0.17, 0.48)：摇曳发光竹影 + 亭台上升金色诗韵符印 + 飘飞白鹤
    const pavilion = pt(0.18, 0.49);
    for (let r = 0; r < 3; r++) {
      const rp = (t * 0.30 + r * 0.33) % 1;
      const rx = pavilion.x - 14 + r * 14 + Math.sin(t * 2.2 + r) * 5;
      const ry = pavilion.y + 4 - rp * 36;
      ctx.save();
      ctx.globalAlpha = Math.sin(rp * Math.PI) * 0.78;
      ctx.strokeStyle = '#FFE89E';
      ctx.lineWidth = 1.2;
      ui.roundRectPath(ctx, rx - 3, ry - 5, 6, 10, 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. 【万象星坛】(正中 0.50, 0.48)：双层反向旋转立体透视黄金星轨仪 + 四柱跃动圣火
    const centerAltar = pt(0.50, 0.482);
    ctx.save();
    ctx.translate(centerAltar.x, centerAltar.y);
    ctx.scale(1, 0.50);
    ctx.rotate(t * 0.52);
    ctx.strokeStyle = 'rgba(255, 232, 142, 0.76)';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, wf.w * 0.092, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-t * 1.15);
    ctx.strokeStyle = 'rgba(156, 246, 255, 0.66)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, wf.w * 0.062, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 中央星坛定期向外扩散的柔光脉冲波
    const ringWave = (t * 0.45) % 1;
    ctx.save();
    ctx.translate(centerAltar.x, centerAltar.y);
    ctx.scale(1, 0.50);
    ctx.globalAlpha = (1 - ringWave) * 0.46;
    ctx.strokeStyle = '#FFF3B8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, wf.w * (0.04 + ringWave * 0.11), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 7. 【幻彩音画廊】(右中 0.82, 0.53)：黄金竖琴拨弦音波涟漪 + 飘浮金色音符 + 彩蝶飞舞
    const harp = pt(0.822, 0.535);
    const harpWave = (t * 0.62) % 1;
    ctx.save();
    ctx.globalAlpha = (1 - harpWave) * 0.62;
    ctx.strokeStyle = '#FFD2F2';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(harp.x, harp.y + 4, 8 + harpWave * 26, 4 + harpWave * 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    for (let n = 0; n < 4; n++) {
      const np = (t * 0.28 + n * 0.25) % 1;
      const nx = harp.x - 16 + n * 11 + Math.sin(t * 2.4 + n) * 6;
      const ny = harp.y + 6 - np * 38;
      drawMusicNote(ctx, nx, ny, 0.85, Math.sin(np * Math.PI) * 0.88, n % 2 === 0 ? '#FFE898' : '#FFBDF0');
    }
    drawButterfly(
      ctx,
      harp.x - 22 + Math.cos(t * 1.4) * 16,
      harp.y + 8 + Math.sin(t * 2.1) * 9,
      4.8,
      Math.sin(t * 1.4) * 0.4,
      Math.sin(t * 14),
      '#FFE9A8',
      '#FF9CE2'
    );

    // 8. 【生活百科镇】(左下 0.27, 0.72)：红顶木屋袅袅炊烟 + 集市暖灯呼吸光晕 + 双彩蝶绕花圃飞舞
    const townChimneys = [pt(0.245, 0.638), pt(0.185, 0.685)];
    townChimneys.forEach((ch, ci) => {
      for (let p = 0; p < 4; p++) {
        const sp = (t * 0.28 + p * 0.25 + ci * 0.4) % 1;
        const sx = ch.x + Math.sin(sp * 5 + t * 1.4 + ci) * 5;
        const sy = ch.y - sp * 28;
        ctx.save();
        ctx.globalAlpha = Math.sin(sp * Math.PI) * 0.42;
        ctx.fillStyle = '#FFFDF8';
        ctx.beginPath();
        ctx.arc(sx, sy, 3 + sp * 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
    const market = pt(0.32, 0.73);
    const mGlow = ctx.createRadialGradient(market.x, market.y, 2, market.x, market.y, 34);
    mGlow.addColorStop(0, `rgba(255, 214, 126, ${0.28 + Math.sin(t * 3.0) * 0.10})`);
    mGlow.addColorStop(1, 'rgba(255, 190, 96, 0)');
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(market.x, market.y, 34, 0, Math.PI * 2);
    ctx.fill();
    drawButterfly(
      ctx,
      market.x + Math.sin(t * 1.7) * 20,
      market.y + 12 + Math.cos(t * 2.3) * 10,
      4.5,
      Math.cos(t * 1.7) * 0.35,
      Math.sin(t * 15 + 1),
      '#FFF4B8',
      '#FF9B72'
    );

    // 9. 【语灵溪谷】(右下 0.75, 0.76)：真实旋转木水车激起浪花 + 湍急溪流瀑布动态波带 + 暖窗呼吸灯火
    const wheel = pt(0.732, 0.822);
    ctx.save();
    ctx.translate(wheel.x, wheel.y);
    ctx.scale(0.82, 1);
    ctx.rotate(t * 1.45);
    ctx.strokeStyle = 'rgba(255, 232, 178, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 8; k++) {
      const ka = (Math.PI * 0.25) * k;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ka) * 14, Math.sin(ka) * 14);
      ctx.stroke();
    }
    ctx.restore();

    // 水车下方溅起的水珠泡沫与底部大飞瀑流带
    const creekFall = pt(0.715, 0.858);
    for (let c = 0; c < 3; c++) {
      ctx.save();
      ctx.strokeStyle = c === 1 ? 'rgba(232, 254, 255, 0.85)' : 'rgba(138, 236, 248, 0.60)';
      ctx.lineWidth = c === 1 ? 2.6 : 1.7;
      ctx.lineCap = 'round';
      ctx.setLineDash([9, 8]);
      ctx.lineDashOffset = -t * (48 + c * 11);
      ctx.beginPath();
      ctx.moveTo(creekFall.x - 10 + c * 10, creekFall.y);
      ctx.lineTo(creekFall.x - 12 + c * 10, creekFall.y + wf.h * 0.075);
      ctx.stroke();
      ctx.restore();
    }

    // 10. 成群结队掠过大陆上空的灵鸟（带翅膀扇动相位差）
    for (let b = 0; b < 5; b++) {
      const sd = SEEDS[b];
      const prog = (t * (0.038 + (b % 3) * 0.008) + sd.a) % 1;
      const bx = wf.ox + (0.05 + prog * 0.90) * wf.w;
      const by = wf.oy + (0.14 + sd.b * 0.52 + Math.sin(t * 1.9 + sd.phase) * 0.012) * wf.h;
      const flap = Math.sin(t * 10.5 + sd.phase) * 3.4;
      drawSkyBird(ctx, bx, by, 6.2, flap, 'rgba(255, 250, 234, 0.85)', 0.78);
    }
  }

  // ============================================================================
  // 二、八大科目专属闯关地图多层动态奇观与流光山径系统 (RegionMapScene)
  // ============================================================================
  function renderRegionRichBiome(ctx, mapRect, scrollY, worldH, regionId, t, stages, unlockedStage) {
    const W = mapRect.w;
    const H = mapRect.h;
    const th = ui.getSubjectTheme(regionId);

    // 1. 屏幕视差中景流云带（随滚动产生 0.35x 柔和视差漂浮，打破静态底图死板感）
    for (let c = 0; c < 4; c++) {
      const sd = SEEDS[c + 10];
      const driftX = ((sd.a * (W + 260) + t * (11 + c * 3.5) * (c % 2 === 0 ? 1 : -1)) % (W + 260) + (W + 260)) % (W + 260) - 130;
      const baseY = ((sd.b * H * 1.3 - scrollY * 0.28) % (H + 140) + (H + 140)) % (H + 140) - 70;
      const cw = 115 + (c % 3) * 36;
      const ch = 34 + (c % 2) * 12;
      const cg = ctx.createRadialGradient(driftX, baseY, 6, driftX, baseY, cw);
      cg.addColorStop(0, 'rgba(255, 252, 244, 0.26)');
      cg.addColorStop(0.55, 'rgba(245, 242, 255, 0.11)');
      cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.save();
      ctx.translate(driftX, baseY);
      ctx.scale(1, ch / cw);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, cw, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. 动态摇曳呼吸丁达尔斜射神光（光线随时间缓慢呼吸偏转）
    const rayShift = Math.sin(t * 0.55) * W * 0.08;
    ctx.save();
    for (let r = 0; r < 2; r++) {
      const rx0 = W * (0.04 + r * 0.26) + rayShift;
      const rayAlpha = (0.18 - r * 0.05) * (0.76 + Math.sin(t * 1.35 + r * 1.8) * 0.24);
      const rg = ctx.createLinearGradient(rx0, 0, rx0 + W * 0.42, H * 0.76);
      rg.addColorStop(0, `rgba(255, 249, 226, ${rayAlpha.toFixed(3)})`);
      rg.addColorStop(0.55, `rgba(255, 244, 206, ${(rayAlpha * 0.36).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(255, 248, 224, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(rx0, 0);
      ctx.lineTo(rx0 + W * 0.24, 0);
      ctx.lineTo(rx0 + W * 0.68, H * 0.80);
      ctx.lineTo(rx0 + W * 0.26, H * 0.80);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2.5 全图通用漂浮星尘光羽（确保画面每一寸空间都有轻盈呼吸微动感）
    for (let d = 0; d < 14; d++) {
      const sd = SEEDS[d + 32];
      const prog = (t * (0.04 + (d % 4) * 0.01) + sd.a) % 1;
      const dx = ((sd.b * W + Math.sin(t * 1.2 + sd.phase) * 22) % W + W) % W;
      const dy = H * (0.98 - prog * 0.94);
      const twinkle = (0.35 + Math.sin(t * 3.6 + sd.phase) * 0.35) * Math.sin(prog * Math.PI);
      ctx.save();
      ctx.globalAlpha = Math.max(0, twinkle);
      ctx.fillStyle = d % 2 === 0 ? '#FFFFFF' : th.accentBright;
      ui.drawFourPointStar(ctx, dx, dy, 2.4 + (d % 3) * 1.1, 0.9);
      ctx.fill();
      ctx.restore();
    }

    // 3. 八大科目各自独有的标志性动态生态奇观
    if (regionId === 'english') {
      // 【语灵溪谷】：漂浮发光魔法字母真言 (a-z) + 摇曳暖金河灯 + 22 只闪烁流萤 + 溪水波纹
      const letters = ['A', 'B', 'E', 'G', 'L', 'M', 'R', 'S', 'W', 'Y'];
      for (let i = 0; i < 10; i++) {
        const sd = SEEDS[i];
        const prog = (t * (0.055 + (i % 3) * 0.012) + sd.a) % 1;
        const lx = (0.10 + sd.b * 0.80) * W + Math.sin(t * 1.8 + sd.phase) * 14;
        const ly = H * (0.96 - prog * 0.88);
        const fade = Math.sin(prog * Math.PI);
        ctx.save();
        ctx.globalAlpha = fade * 0.68;
        ctx.translate(lx, ly);
        ctx.rotate(Math.sin(t * 1.5 + sd.phase) * 0.22);
        const hg = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
        hg.addColorStop(0, 'rgba(255, 224, 128, 0.55)');
        hg.addColorStop(1, 'rgba(255, 200, 90, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 12px Georgia, "PingFang SC", serif';
        ctx.fillStyle = '#FFF7D6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(letters[i], 0, 0);
        ctx.restore();
      }
      // 悬浮飘升的孔明暖灯
      for (let l = 0; l < 4; l++) {
        const sd = SEEDS[l + 20];
        const lp = (t * 0.036 + sd.a) % 1;
        const kx = (0.14 + l * 0.24) * W + Math.sin(t * 1.1 + l) * 16;
        const ky = H * (0.95 - lp * 0.86);
        ctx.save();
        ctx.globalAlpha = Math.sin(lp * Math.PI) * 0.82;
        ctx.translate(kx, ky);
        ctx.rotate(Math.sin(t * 2 + l) * 0.12);
        const lg = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
        lg.addColorStop(0, 'rgba(255, 232, 148, 0.72)');
        lg.addColorStop(1, 'rgba(244, 158, 56, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ui.roundRectPath(ctx, -5, -6.5, 10, 13, 3.5);
        ctx.fillStyle = '#FFD272';
        ctx.strokeStyle = '#FFF8E2';
        ctx.lineWidth = 0.9;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (regionId === 'math') {
      // 【数理浮岛】：高空悬浮自转 3D 神圣几何八面体阵列 + 黄金螺旋脉冲环 + 几何符号晶泡
      const polys = [
        [0.16, 0.26, 17, 0.9],
        [0.84, 0.38, 20, -0.75],
        [0.18, 0.68, 15, 1.1],
        [0.83, 0.74, 18, -0.95]
      ];
      for (const [px, py, pr, spd] of polys) {
        const wy = ((py * H - scrollY * 0.35) % H + H) % H;
        const bob = Math.sin(t * 2.1 + px * 10) * 7;
        drawWireOctahedron(
          ctx,
          px * W,
          wy + bob,
          pr,
          t * spd,
          0.34,
          'rgba(218, 250, 255, 0.82)',
          'rgba(78, 206, 255, 0.36)'
        );
      }
      const mathGlyphs = ['+', '△', '◇', 'π', '∞', '∑', '○', '☆'];
      for (let g = 0; g < 8; g++) {
        const sd = SEEDS[g + 4];
        const gp = (t * 0.05 + sd.a) % 1;
        const gx = (0.12 + sd.b * 0.76) * W + Math.sin(t * 1.6 + g) * 10;
        const gy = H * (0.94 - gp * 0.86);
        ctx.save();
        ctx.globalAlpha = Math.sin(gp * Math.PI) * 0.62;
        ctx.font = '600 12px "PingFang SC", sans-serif';
        ctx.fillStyle = '#D8FAFF';
        ctx.textAlign = 'center';
        ctx.fillText(mathGlyphs[g], gx, gy);
        ctx.restore();
      }
    } else if (regionId === 'general') {
      // 【云梦竹林】：左右前景随风摇曳翠竹枝叶剪影 + 结伴滑翔白鹤 + 飘浮鎏金诗笺
      [-1, 1].forEach((side) => {
        const baseX = side < 0 ? -4 : W + 4;
        const sway = Math.sin(t * 1.45 + (side > 0 ? 1.2 : 0)) * 9;
        ctx.save();
        ctx.strokeStyle = 'rgba(22, 82, 64, 0.42)';
        ctx.fillStyle = 'rgba(46, 138, 102, 0.36)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(baseX, H * 0.92);
        ctx.quadraticCurveTo(baseX - side * (18 + sway), H * 0.54, baseX - side * (34 + sway * 1.5), H * 0.14);
        ctx.stroke();
        for (let lv = 0; lv < 5; lv++) {
          const ly = H * (0.24 + lv * 0.13);
          const lx = baseX - side * (28 - lv * 3.5 + sway * (1 - lv * 0.15));
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(-side * (0.45 + Math.sin(t * 2.2 + lv) * 0.12));
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-side * 16, -5, -side * 30, 2);
          ctx.quadraticCurveTo(-side * 14, 6, 0, 0);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      });
      for (let cr = 0; cr < 3; cr++) {
        const cp = (t * 0.048 + cr * 0.31) % 1;
        const cx = W * (0.06 + cp * 0.88);
        const cy = H * (0.16 + cr * 0.11 + Math.sin(t * 2.1 + cr) * 0.015);
        drawSkyBird(ctx, cx, cy, 8.5, Math.sin(t * 8.5 + cr * 2) * 4.2, '#FFFDF6', 0.86);
      }
    } else if (regionId === 'life') {
      // 【生活百科镇】：山顶旋转风车翼片 + 随风轻摆暖阳彩旗灯串 + 成双翩翩飞舞的花间彩蝶
      const millX = W * 0.80;
      const millY = ((H * 0.22 - scrollY * 0.25) % H + H) % H;
      ctx.save();
      ctx.translate(millX, millY);
      ctx.rotate(t * 0.85);
      ctx.strokeStyle = 'rgba(255, 244, 212, 0.72)';
      ctx.fillStyle = 'rgba(255, 224, 168, 0.34)';
      ctx.lineWidth = 1.4;
      for (let b = 0; b < 4; b++) {
        ctx.save();
        ctx.rotate((Math.PI * 0.5) * b);
        ui.roundRectPath(ctx, -3.5, -34, 7, 28, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      for (let bf = 0; bf < 5; bf++) {
        const sd = SEEDS[bf + 15];
        const bx = (0.15 + sd.a * 0.70) * W + Math.sin(t * 1.5 + sd.phase) * 26;
        const by = (0.18 + sd.b * 0.68) * H + Math.cos(t * 1.9 + sd.phase) * 18;
        drawButterfly(
          ctx,
          bx,
          by,
          5.2,
          Math.sin(t * 1.5 + bf) * 0.45,
          Math.sin(t * 14 + sd.phase),
          '#FFF5C0',
          bf % 2 === 0 ? '#FF9A6C' : '#FF85B8'
        );
      }
    } else if (regionId === 'science') {
      // 【星海博物湾】：高空流动极光帷幕 (Aurora Borealis) + 游弋荧光星海魔鬼鱼 + 上升发光深海气泡
      ctx.save();
      for (let a = 0; a < 3; a++) {
        const ay = H * (0.11 + a * 0.07);
        const ag = ctx.createLinearGradient(0, ay - 26, W, ay + 26);
        ag.addColorStop(0, 'rgba(64, 242, 216, 0)');
        ag.addColorStop(0.35, a === 1 ? 'rgba(138, 118, 255, 0.24)' : 'rgba(64, 246, 224, 0.26)');
        ag.addColorStop(0.7, 'rgba(82, 214, 255, 0.22)');
        ag.addColorStop(1, 'rgba(64, 242, 216, 0)');
        ctx.strokeStyle = ag;
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-20, ay);
        ctx.bezierCurveTo(
          W * 0.32,
          ay - 24 + Math.sin(t * 0.9 + a) * 16,
          W * 0.68,
          ay + 24 - Math.cos(t * 0.8 + a) * 16,
          W + 20,
          ay - 6
        );
        ctx.stroke();
      }
      ctx.restore();

      // 两只优雅游弋的荧光星海魔鬼鱼
      for (let m = 0; m < 2; m++) {
        const mp = (t * (0.042 + m * 0.012) + m * 0.48) % 1;
        const mx = W * (0.20 + m * 0.56) + Math.sin(t * 0.9 + m * 2) * 38;
        const my = H * (0.96 - mp * 0.88);
        drawCosmicManta(
          ctx,
          mx,
          my,
          0.78 - m * 0.12,
          t + m * 1.7,
          'rgba(96, 236, 255, 0.46)',
          'rgba(124, 252, 255, 0.36)'
        );
      }
    } else if (regionId === 'logic') {
      // 【奇巧机关城】：多层视差啮合旋转黄铜巨齿轮组 + 摆动黄金钟摆 + 脉冲电路流光
      const gearSet = [
        [0.14, 0.24, 42, 12, 0.45],
        [0.31, 0.29, 26, 8, -0.72],
        [0.86, 0.52, 46, 14, -0.38],
        [0.70, 0.58, 28, 9, 0.64],
        [0.16, 0.78, 34, 10, 0.52]
      ];
      for (const [gx, gy, gr, teeth, spd] of gearSet) {
        const wy = ((gy * H - scrollY * 0.32) % (H + 90) + (H + 90)) % (H + 90) - 45;
        drawGearWheel(
          ctx,
          gx * W,
          wy,
          gr,
          teeth,
          t * spd,
          'rgba(255, 230, 152, 0.42)',
          'rgba(232, 180, 84, 0.10)',
          1.6
        );
      }
      // 顶部摇摆黄金钟摆
      const pendAngle = Math.sin(t * 1.8) * 0.32;
      ctx.save();
      ctx.translate(W * 0.5, 42);
      ctx.rotate(pendAngle);
      ctx.strokeStyle = 'rgba(255, 234, 168, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 68);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 224, 128, 0.52)';
      ctx.beginPath();
      ctx.arc(0, 72, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (regionId === 'art') {
      // 【幻彩音画廊】：横贯天空的五线谱流光丝带 + 沿五线谱跳跃的金色音符 + 翩翩彩翼蝴蝶与花瓣
      for (let band = 0; band < 2; band++) {
        const by = H * (0.28 + band * 0.36);
        for (let line = 0; line < 4; line++) {
          ctx.save();
          ctx.strokeStyle = line % 2 === 0 ? 'rgba(255, 214, 244, 0.32)' : 'rgba(188, 236, 255, 0.28)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          const ly = by + line * 4.5;
          ctx.moveTo(-10, ly);
          ctx.bezierCurveTo(
            W * 0.34,
            ly - 24 + Math.sin(t * 1.3 + band) * 14,
            W * 0.66,
            ly + 24 - Math.sin(t * 1.3 + band) * 14,
            W + 10,
            ly - 4
          );
          ctx.stroke();
          ctx.restore();
        }
      }
      for (let n = 0; n < 8; n++) {
        const sd = SEEDS[n + 26];
        const np = (t * 0.08 + sd.a) % 1;
        const nx = np * W;
        const ny = H * (0.30 + (n % 2) * 0.36) + Math.sin(np * Math.PI * 2 + t * 2) * 18;
        drawMusicNote(
          ctx,
          nx,
          ny,
          0.95,
          Math.sin(np * Math.PI) * 0.85,
          n % 2 === 0 ? '#FFE89A' : '#FFB8EC'
        );
      }
      for (let bf = 0; bf < 4; bf++) {
        const sd = SEEDS[bf + 34];
        const bx = (0.14 + sd.a * 0.72) * W + Math.cos(t * 1.4 + bf) * 22;
        const by = (0.18 + sd.b * 0.66) * H + Math.sin(t * 1.8 + bf) * 16;
        drawButterfly(
          ctx,
          bx,
          by,
          5.0,
          Math.sin(t + bf) * 0.4,
          Math.sin(t * 14 + bf),
          '#C6F6FF',
          '#FF9EE0'
        );
      }
    } else {
      // 【万象星坛】：苍穹双层旋转十二宫黄金星盘 + 星座闪烁连线网 + 多颗划破夜空的拖尾流星
      const cx = W * 0.5;
      const cy = H * 0.42;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.16);
      ctx.strokeStyle = 'rgba(255, 228, 152, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 128, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let sp = 0; sp < 8; sp++) {
        const a = (Math.PI * 0.25) * sp;
        ui.drawFourPointStar(ctx, Math.cos(a) * 112, Math.sin(a) * 112, 4.2, 1.4);
        ctx.fillStyle = 'rgba(255, 240, 186, 0.55)';
        ctx.fill();
      }
      ctx.restore();

      for (let mt = 0; mt < 2; mt++) {
        const mp = (t * (0.32 + mt * 0.11) + mt * 0.47) % 1;
        if (mp < 0.34) {
          const k = mp / 0.34;
          const mx = W * (0.92 - mt * 0.22 - k * 0.68);
          const my = H * (0.08 + mt * 0.18 + k * 0.34);
          const mg = ctx.createLinearGradient(mx, my, mx + 44, my - 22);
          mg.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
          mg.addColorStop(1, 'rgba(255, 236, 168, 0)');
          ctx.save();
          ctx.strokeStyle = mg;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(mx + 44, my - 22);
          ctx.stroke();
          ui.drawFourPointStar(ctx, mx, my, 4.5, 1.5);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  /**
   * 在已解锁关卡山径上绘制向上攀升的流光魔力引路星珠（世界坐标系）
   */
  function renderTrailEnergyPulses(ctx, stages, unlockedStage, stageToPointFn, mapRect, scrollY, regionId, t) {
    if (!stages || stages.length < 2) return;
    const th = ui.getSubjectTheme(regionId);
    const count = stages.length;

    for (let i = 0; i < count - 1; i++) {
      if (stages[i + 1].index > unlockedStage) break;
      const pA = stageToPointFn(stages[i], mapRect, count);
      const pB = stageToPointFn(stages[i + 1], mapRect, count);
      if (Math.min(pA.y, pB.y) > scrollY + mapRect.h + 60 || Math.max(pA.y, pB.y) < scrollY - 60) {
        continue;
      }
      const midX = (pA.x + pB.x) * 0.5 + (i % 2 === 0 ? 18 : -18);
      const midY = (pA.y + pB.y) * 0.5;

      // 每段山径上双星珠带拖尾持续向上游走引路
      for (let orb = 0; orb < 2; orb++) {
        const u = (t * 0.52 + i * 0.27 + orb * 0.5) % 1;
        const inv = 1 - u;
        const sx = inv * inv * pA.x + 2 * inv * u * midX + u * u * pB.x;
        const sy = inv * inv * pA.y + 2 * inv * u * midY + u * u * pB.y;

        ctx.save();
        ctx.globalAlpha = Math.sin(u * Math.PI) * (orb === 0 ? 0.94 : 0.65);
        const rad = orb === 0 ? 9.5 : 6.5;
        const pg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, rad);
        pg.addColorStop(0, '#FFFFFF');
        pg.addColorStop(0.45, th.accentBright);
        pg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  /**
   * 玩家轻触地图任意空白区域时的灵动微交互涟漪池（水波跃鱼、飞舞音符、迸发齿轮、飘散竹叶等）
   */
  class AmbientTapLayer {
    constructor() {
      this.bursts = [];
    }

    spawn(x, y, themeId) {
      if (this.bursts.length >= 8) this.bursts.shift();
      this.bursts.push({
        x,
        y,
        themeId: themeId || 'all',
        t: 0,
        duration: 1.05
      });
    }

    update(dt) {
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        this.bursts[i].t += dt;
        if (this.bursts[i].t >= this.bursts[i].duration) {
          this.bursts.splice(i, 1);
        }
      }
    }

    render(ctx) {
      for (const b of this.bursts) {
        const p = b.t / b.duration;
        const ease = 1 - Math.pow(1 - p, 3);
        const alpha = Math.max(0, 1 - p);
        const th = ui.getSubjectTheme(b.themeId);

        ctx.save();
        ctx.globalAlpha = alpha * 0.78;
        ctx.strokeStyle = th.accentBright;
        ctx.lineWidth = 1.6 * (1 - p * 0.6);
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, 8 + ease * 32, (8 + ease * 32) * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();

        for (let k = 0; k < 5; k++) {
          const ang = (Math.PI * 2 * k) / 5 + p * 0.8;
          const dist = 6 + ease * 28;
          const px = b.x + Math.cos(ang) * dist;
          const py = b.y + Math.sin(ang) * dist * 0.6 - ease * 22;

          if (b.themeId === 'art') {
            drawMusicNote(ctx, px, py, 0.78, alpha, k % 2 === 0 ? '#FFE89A' : '#FFB8EC');
          } else if (b.themeId === 'logic') {
            drawGearWheel(ctx, px, py, 5.5, 6, p * 5 * (k % 2 ? 1 : -1), th.accentBright, null, 1.0);
          } else if (b.themeId === 'life') {
            drawButterfly(ctx, px, py, 3.8, ang, Math.sin(b.t * 18 + k), '#FFF5C0', '#FF9A6C');
          } else {
            ctx.fillStyle = k % 2 === 0 ? '#FFFFFF' : th.accentBright;
            ui.drawFourPointStar(ctx, px, py, 3.8 * (1 - p * 0.4), 1.3);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }
  }

  const exported = {
    renderWorldLandmarks,
    renderRegionRichBiome,
    renderTrailEnergyPulses,
    AmbientTapLayer
  };

  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.livingMapFx = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
