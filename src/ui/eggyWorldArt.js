/**
 * 蛋仔派对潮玩乐园 60fps 3D 盲盒微缩沙盘与综艺派对擂台渲染器 (eggyWorldArt.js)
 * - 零外部贴图体积增量（严守微信小游戏 < 4MB 包体红线），纯 Canvas 2D 多层体积光影实时渲染
 * - 核心视觉升级：
 *   1. 有机云海浮空蛋糕岛（云朵托底 + 3D 锥形曲奇岩壁 + 波浪奶油滴落裙边 + 球形泡泡树 + 汽水溪流）
 *   2. 弧形 3D 彩虹传送带滑梯赛道（双侧立体白护栏 + 滚动加速箭头 + 广场蹦跳 NPC 小蛋仔）
 *   3. 八大主题岛高细节 3D 微缩潮玩奇观（皇冠巨型扭蛋机、等轴积木水上滑梯、双齿轮发条城堡、蛋仔火箭发射台、立体弹出童话书蘑菇屋、波浪钢琴键颜料桥、重力吊舱摩天轮冰淇淋屋、音响震动演唱会舞台）
 *   4. 综艺闯关充气拱门聚光灯擂台、甜品奶油搅拌锅、双色立体胶囊摩天轮
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const ui = mods.storybookUi || require('./storybookUi');

  function drawPuffyCloud(ctx, cx, cy, scale, tint) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    // 底部暖紫粉环境反光层
    ctx.fillStyle = tint || 'rgba(225, 198, 245, 0.62)';
    ctx.beginPath();
    ctx.arc(-24, 7, 15, 0, Math.PI * 2);
    ctx.arc(-6, 9, 19, 0, Math.PI * 2);
    ctx.arc(14, 8, 17, 0, Math.PI * 2);
    ctx.arc(28, 6, 13, 0, Math.PI * 2);
    ctx.fill();

    // 主体奶油白云团
    const cg = ctx.createLinearGradient(0, -24, 0, 14);
    cg.addColorStop(0, '#FFFFFF');
    cg.addColorStop(0.72, '#FFF9FD');
    cg.addColorStop(1, '#F3ECFF');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(-23, 2, 15.5, 0, Math.PI * 2);
    ctx.arc(-5, -4, 21.5, 0, Math.PI * 2);
    ctx.arc(14, -1, 18, 0, Math.PI * 2);
    ctx.arc(27, 3, 13, 0, Math.PI * 2);
    ctx.fill();

    // 顶部阳光高光弧
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.ellipse(-6, -12, 13, 6, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPartyBalloon(ctx, x, y, r, color, stringLen) {
    ctx.save();
    if (stringLen > 0) {
      ctx.strokeStyle = 'rgba(104, 78, 142, 0.5)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(x, y + r * 1.05);
      ctx.bezierCurveTo(x + 4, y + r + stringLen * 0.35, x - 4, y + r + stringLen * 0.7, x + 1, y + r + stringLen);
      ctx.stroke();
    }
    // 气球尾结
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - 2.6, y + r + 1.5);
    ctx.lineTo(x + 2.6, y + r + 1.5);
    ctx.lineTo(x, y + r - 1.5);
    ctx.closePath();
    ctx.fill();

    // 3D 球体渐变
    const bg = ctx.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.1, x, y, r * 1.08);
    bg.addColorStop(0, '#FFFFFF');
    bg.addColorStop(0.24, color);
    bg.addColorStop(1, color);
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.9, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 果冻高光窗
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.32, y - r * 0.34, r * 0.2, r * 0.32, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEggyHotAirBalloon(ctx, cx, cy, scale, mainCol, bandCol, time) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(time * 1.3 + cx * 0.02) * 0.055);
    ctx.scale(scale, scale);

    // 吊篮绳索
    ctx.strokeStyle = '#9E6B43';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-9, 14);
    ctx.lineTo(-6, 26);
    ctx.moveTo(9, 14);
    ctx.lineTo(6, 26);
    ctx.stroke();

    // 3D 藤编小吊篮
    ui.roundRectPath(ctx, -8, 25, 16, 10, 3.5);
    ctx.fillStyle = '#E59A54';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.fillStyle = '#C47735';
    ctx.fillRect(-7, 29, 14, 2);

    // 蛋仔造型气球主体
    const eg = ctx.createRadialGradient(-7, -9, 2, 0, 0, 22);
    eg.addColorStop(0, '#FFFDF5');
    eg.addColorStop(0.28, mainCol);
    eg.addColorStop(1, bandCol);
    ctx.fillStyle = eg;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -2, 18, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 气球顶部呆毛球
    ctx.fillStyle = mainCol;
    ctx.beginPath();
    ctx.arc(0, -24, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 气球上的萌萌蛋仔表情
    ctx.fillStyle = '#FFFDF6';
    ctx.beginPath();
    ctx.ellipse(0, -1, 11.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4A2512';
    ctx.beginPath();
    ctx.arc(-4.5, -2, 1.9, 0, Math.PI * 2);
    ctx.arc(4.5, -2, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 110, 156, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-7.5, 1, 2.4, 1.4, 0, 0, Math.PI * 2);
    ctx.ellipse(7.5, 1, 2.4, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4A2512';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -0.5, 2.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // 左上高光
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-8, -11, 4.2, 2.2, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBuntingFlags(ctx, x0, y0, x1, y1, count, sag) {
    const cols = ['#FFE042', '#FF72B6', '#46D4FF', '#5CE89C', '#FFA242', '#B688FF'];
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + sag, x1, y1);
    ctx.stroke();

    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const inv = 1 - t;
      const mx = inv * inv * x0 + 2 * inv * t * ((x0 + x1) * 0.5) + t * t * x1;
      const my = inv * inv * y0 + 2 * inv * t * ((y0 + y1) * 0.5 + sag) + t * t * y1;
      const dx = (x1 - x0) / count;
      const w = Math.min(8.5, Math.max(5.5, Math.abs(dx) * 0.34));
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.moveTo(mx - w, my - 0.5);
      ctx.lineTo(mx + w, my - 0.5);
      ctx.quadraticCurveTo(mx + 1.5, my + 13, mx, my + 13.5);
      ctx.quadraticCurveTo(mx - 1.5, my + 13, mx - w, my - 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * 绘制有机 3D 浮空蛋糕/糖果岛屿（彻底告别生硬同心椭圆，具备云托、曲奇厚岩壁、奶油滴落裙边与有机波浪轮廓）
   */
  function drawSculptedFloatingIsland(ctx, cx, cy, rx, ry, pal, seed) {
    ctx.save();
    const depth = Math.max(14, ry * 0.48);

    // 1. 岛底托举蓬松云朵垫与柔和投影
    ctx.fillStyle = 'rgba(54, 98, 178, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + depth + 9, rx * 0.96, ry * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    const cloudPuffs = [-0.68, -0.34, 0, 0.36, 0.7];
    ctx.fillStyle = 'rgba(235, 224, 255, 0.78)';
    ctx.beginPath();
    for (let i = 0; i < cloudPuffs.length; i++) {
      const px = cx + cloudPuffs[i] * rx * 0.92;
      const py = cy + depth * 0.82 + Math.cos(i * 1.4 + seed) * 3;
      const pr = Math.max(10, rx * (i === 2 ? 0.25 : 0.19));
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    for (let i = 0; i < cloudPuffs.length; i++) {
      const px = cx + cloudPuffs[i] * rx * 0.9;
      const py = cy + depth * 0.7 + Math.cos(i * 1.4 + seed) * 2.5;
      const pr = Math.max(9.5, rx * (i === 2 ? 0.24 : 0.18));
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    }
    ctx.fill();

    // 2. 3D 倒锥形曲奇/糖果厚岩壁底座
    const cliffG = ctx.createLinearGradient(cx - rx, cy, cx + rx * 0.8, cy + depth);
    cliffG.addColorStop(0, pal.sideLight || pal.side);
    cliffG.addColorStop(0.55, pal.side);
    cliffG.addColorStop(1, pal.sideDark || '#6D52B8');
    ctx.fillStyle = cliffG;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.98, cy + 1);
    ctx.bezierCurveTo(
      cx - rx * 0.95,
      cy + depth * 1.08,
      cx - rx * 0.38,
      cy + depth * 1.26,
      cx,
      cy + depth * 1.26
    );
    ctx.bezierCurveTo(
      cx + rx * 0.38,
      cy + depth * 1.26,
      cx + rx * 0.95,
      cy + depth * 1.08,
      cx + rx * 0.98,
      cy + 1
    );
    ctx.closePath();
    ctx.fill();

    // 岩壁立体竖向棱面高光条
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    for (let k = -2; k <= 1; k++) {
      const kx = cx + k * rx * 0.28;
      ctx.beginPath();
      ctx.ellipse(kx, cy + depth * 0.58, rx * 0.07, depth * 0.42, k * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(72, 42, 106, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.97, cy + 2);
    ctx.bezierCurveTo(cx - rx * 0.88, cy + depth * 1.18, cx + rx * 0.88, cy + depth * 1.18, cx + rx * 0.97, cy + 2);
    ctx.stroke();

    // 3. 有机波浪轮廓的奶油糖霜滴落层 (Scalloped Cream Overhang)
    const segs = 18;
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (Math.PI * 2 * i) / segs;
      const wob = 1 + Math.sin(a * 3 + seed) * 0.045 + Math.cos(a * 2 - seed * 0.7) * 0.035;
      pts.push({
        x: cx + Math.cos(a) * rx * wob,
        y: cy + Math.sin(a) * ry * wob,
        a
      });
    }

    const buildSmoothClosed = (scaleX, scaleY, offY, dripAmp) => {
      ctx.beginPath();
      for (let i = 0; i < segs; i++) {
        const p0 = pts[i];
        const p1 = pts[(i + 1) % segs];
        const drip0 = p0.a > 0.05 && p0.a < Math.PI - 0.05 ? Math.abs(Math.sin(i * 1.7 + seed)) * dripAmp : 0;
        const drip1 = p1.a > 0.05 && p1.a < Math.PI - 0.05 ? Math.abs(Math.sin((i + 1) * 1.7 + seed)) * dripAmp : 0;
        const x0 = cx + (p0.x - cx) * scaleX;
        const y0 = cy + (p0.y - cy) * scaleY + offY + drip0;
        const x1 = cx + (p1.x - cx) * scaleX;
        const y1 = cy + (p1.y - cy) * scaleY + offY + drip1;
        const mx = (x0 + x1) * 0.5;
        const my = (y0 + y1) * 0.5;
        if (i === 0) {
          const prev = pts[segs - 1];
          const xp = cx + (prev.x - cx) * scaleX;
          const yp = cy + (prev.y - cy) * scaleY + offY;
          ctx.moveTo((xp + x0) * 0.5, (yp + y0) * 0.5);
        }
        ctx.quadraticCurveTo(x0, y0, mx, my);
      }
      ctx.closePath();
    };

    // 奶油层投影
    buildSmoothClosed(1.01, 1.01, 5.5, 4.5);
    ctx.fillStyle = 'rgba(64, 38, 98, 0.18)';
    ctx.fill();

    // 奶油层主体
    buildSmoothClosed(1.01, 1.0, 3.5, 4.5);
    ctx.fillStyle = pal.rim || '#FFFDF2';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // 4. 顶层软垫草坪/糖果广场层（带左上暖阳受光渐变）
    buildSmoothClosed(0.95, 0.91, -0.5, 0);
    const topG = ctx.createLinearGradient(cx - rx * 0.6, cy - ry, cx + rx * 0.6, cy + ry);
    topG.addColorStop(0, pal.topLight || '#FFFFFF');
    topG.addColorStop(0.35, pal.top);
    topG.addColorStop(1, pal.topShade || pal.top);
    ctx.fillStyle = topG;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.stroke();

    ctx.restore();
  }

  /**
   * 3D 球形糖果泡泡树（丰富地表植被层次，消除光秃几何平台感）
   */
  function drawPuffTree(ctx, x, y, scale, cLight, cMain, cDark) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // 树影
    ctx.fillStyle = 'rgba(42, 86, 118, 0.2)';
    ctx.beginPath();
    ctx.ellipse(2, 2, 10, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // 圆润小树干
    ui.roundRectPath(ctx, -2.8, -9, 5.6, 11, 2.5);
    ctx.fillStyle = '#D48852';
    ctx.fill();
    // 树冠三团立体球簇
    const puffs = [
      { dx: -6.5, dy: -12, r: 7.2 },
      { dx: 6.5, dy: -11.5, r: 6.8 },
      { dx: 0, dy: -17, r: 9.2 }
    ];
    for (const pf of puffs) {
      const tg = ctx.createRadialGradient(pf.dx - pf.r * 0.35, pf.dy - pf.r * 0.35, 1, pf.dx, pf.dy, pf.r * 1.1);
      tg.addColorStop(0, cLight);
      tg.addColorStop(0.55, cMain);
      tg.addColorStop(1, cDark);
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(pf.dx, pf.dy, pf.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // 顶部果冻高光点与小糖果花
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.ellipse(-3.5, -21, 3.2, 1.6, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE24A';
    ctx.beginPath();
    ctx.arc(4.5, -13, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * 岛上蹦跳互动的迷你背景 NPC 小蛋仔（赋予大地图鲜活动画剧场生命感）
   */
  function drawMiniNpcEggy(ctx, x, y, scale, bodyLight, bodyMain, outlineCol, time, phase) {
    const hop = Math.abs(Math.sin(time * 4.2 + phase)) * 5.5;
    const sq = Math.sin(time * 8.4 + phase) * 0.06;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 地面动态投影
    ctx.fillStyle = 'rgba(42, 68, 128, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 8.5 * (1 - hop * 0.03), 3.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -hop);
    ctx.scale(1 - sq, 1 + sq);

    // 小脚丫
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-3.8, -0.5, 3, 1.8, 0, 0, Math.PI * 2);
    ctx.ellipse(3.8, -0.5, 3, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 圆滚滚盲盒蛋体
    const eg = ctx.createRadialGradient(-3.5, -12, 1.5, 0, -8, 11);
    eg.addColorStop(0, bodyLight);
    eg.addColorStop(0.55, bodyMain);
    eg.addColorStop(1, outlineCol);
    ctx.fillStyle = eg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(0, -8.5, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 挥舞小圆手
    const wave = Math.sin(time * 7 + phase) * 2.2;
    ctx.fillStyle = bodyMain;
    ctx.beginPath();
    ctx.arc(-9, -8 + wave, 2.3, 0, Math.PI * 2);
    ctx.arc(9, -8 - wave, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 奶白脸蛋窗与笑眼
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.ellipse(0, -8.2, 5.6, 4.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3D1E10';
    ctx.beginPath();
    ctx.arc(-2.2, -8.6, 1.1, 0, Math.PI * 2);
    ctx.arc(2.2, -8.6, 1.1, 0, Math.PI * 2);
    ctx.fill();
    // 头顶小呆毛球
    ctx.fillStyle = bodyLight;
    ctx.beginPath();
    ctx.arc(0, -18.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawToyGear(ctx, cx, cy, r, teeth, col, rimCol, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = col;
    ctx.strokeStyle = rimCol || '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const total = teeth * 2;
    for (let i = 0; i < total; i++) {
      const a0 = (Math.PI * 2 * i) / total;
      const a1 = (Math.PI * 2 * (i + 0.75)) / total;
      const rad = i % 2 === 0 ? r : r * 0.74;
      if (i === 0) ctx.moveTo(Math.cos(a0) * rad, Math.sin(a0) * rad);
      else ctx.lineTo(Math.cos(a0) * rad, Math.sin(a0) * rad);
      ctx.lineTo(Math.cos(a1) * rad, Math.sin(a1) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawVectorMusicNote(ctx, x, y, scale, col, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt || 0);
    ctx.scale(scale, scale);
    ctx.fillStyle = col;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    // 白贴纸底边
    ctx.beginPath();
    ctx.ellipse(-2, 4, 4.2, 3.1, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1.5, 3);
    ctx.lineTo(1.5, -8);
    ctx.quadraticCurveTo(7.5, -6.5, 7, -1.5);
    ctx.stroke();
    // 彩色音符主体
    ctx.beginPath();
    ctx.ellipse(-2, 4, 3.8, 2.8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1.5, 3);
    ctx.lineTo(1.5, -8);
    ctx.quadraticCurveTo(7.5, -6.5, 6.8, -1.8);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * 绘制岛间 3D 弧形彩虹传送带滑梯（带立体底厚、双侧纯白碰撞护栏与 60fps 滚动加速箭头）
   */
  function drawCurvedRainbowTrack(ctx, a, b, sIdx, count, time) {
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const bend = (sIdx % 2 === 0 ? 1 : -1) * Math.min(18, len * 0.14);
    const cx = mx + nx * bend;
    const cy = my + ny * bend;

    const ribbons = ['#FFE14D', '#FF82BE', '#54D6FF', '#62EA9E'];
    const mainRibbon = ribbons[sIdx % ribbons.length];
    const sideRibbon = ['#E0941E', '#D44A88', '#2A96D4', '#2EB472'][sIdx % 4];

    ctx.save();
    ctx.lineCap = 'round';
    // 1. 柔和云影
    ctx.strokeStyle = 'rgba(38, 72, 142, 0.16)';
    ctx.lineWidth = 13.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + 5.5);
    ctx.quadraticCurveTo(cx, cy + 5.5, b.x, b.y + 5.5);
    ctx.stroke();

    // 2. 3D 滑梯底壁厚度
    ctx.strokeStyle = sideRibbon;
    ctx.lineWidth = 12.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + 2.8);
    ctx.quadraticCurveTo(cx, cy + 2.8, b.x, b.y + 2.8);
    ctx.stroke();

    // 3. 纯白软胶双侧护栏
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(cx, cy, b.x, b.y);
    ctx.stroke();

    // 4. 糖果传送带内芯面
    ctx.strokeStyle = mainRibbon;
    ctx.lineWidth = 7.6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(cx, cy, b.x, b.y);
    ctx.stroke();

    // 5. 60fps 沿曲线滚动的白色加速箭头 (Boost Chevrons)
    const nChev = Math.max(2, count - 1);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    for (let i = 0; i < nChev; i++) {
      const t = ((i + time * 0.65) % nChev) / nChev;
      if (t < 0.12 || t > 0.88) continue;
      const inv = 1 - t;
      const px = inv * inv * a.x + 2 * inv * t * cx + t * t * b.x;
      const py = inv * inv * a.y + 2 * inv * t * cy + t * t * b.y;
      const tx = 2 * inv * (cx - a.x) + 2 * t * (b.x - cx);
      const ty = 2 * inv * (cy - a.y) + 2 * t * (b.y - cy);
      const ang = Math.atan2(ty, tx);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-2.4, -2.5);
      ctx.lineTo(1.8, 0);
      ctx.lineTo(-2.4, 2.5);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * 1. 绘制蛋仔派对大世界全景地图（严格对齐 768:1376 归一化世界坐标 wf）
   */
  function renderEggyWorldMap(ctx, wf, time, activeSubject, waypoints, pathSegments) {
    const pt = (rx, ry) => ({ x: wf.ox + rx * wf.w, y: wf.oy + ry * wf.h });

    ctx.save();
    // (1) 晴朗梦幻派对天空渐变 + 暖阳放射柔光
    const sky = ctx.createLinearGradient(wf.ox, wf.oy, wf.ox, wf.oy + wf.h);
    sky.addColorStop(0, '#4ABFFF');
    sky.addColorStop(0.32, '#8CE2FF');
    sky.addColorStop(0.68, '#D7F6FF');
    sky.addColorStop(1, '#FFE8F6');
    ctx.fillStyle = sky;
    ctx.fillRect(wf.ox, wf.oy, wf.w, wf.h);

    // 左上暖阳柔和星芒光晕
    const sunPt = pt(0.14, 0.06);
    const sunG = ctx.createRadialGradient(sunPt.x, sunPt.y, 6, sunPt.x, sunPt.y, wf.w * 0.45);
    sunG.addColorStop(0, 'rgba(255, 250, 200, 0.72)');
    sunG.addColorStop(0.45, 'rgba(255, 236, 168, 0.24)');
    sunG.addColorStop(1, 'rgba(255, 236, 168, 0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(wf.ox, wf.oy, wf.w, wf.h * 0.45);

    // 远景双跨度柔和彩虹天桥
    const rbCenter = pt(0.5, 0.35);
    const rbCols = [
      'rgba(255, 118, 178, 0.34)',
      'rgba(255, 186, 68, 0.34)',
      'rgba(255, 238, 86, 0.34)',
      'rgba(96, 236, 164, 0.34)',
      'rgba(86, 212, 255, 0.34)'
    ];
    rbCols.forEach((c, i) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = 10.5;
      ctx.beginPath();
      ctx.arc(rbCenter.x, rbCenter.y, wf.w * 0.47 - i * 10, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    });

    // 远景立体棉花糖云群与蛋仔造型热气球
    drawPuffyCloud(ctx, wf.ox + wf.w * 0.16, wf.oy + wf.h * 0.10, 1.18);
    drawPuffyCloud(ctx, wf.ox + wf.w * 0.84, wf.oy + wf.h * 0.13, 1.24);
    drawPuffyCloud(ctx, wf.ox + wf.w * 0.10, wf.oy + wf.h * 0.60, 1.05);
    drawPuffyCloud(ctx, wf.ox + wf.w * 0.90, wf.oy + wf.h * 0.65, 1.12);
    drawPuffyCloud(ctx, wf.ox + wf.w * 0.50, wf.oy + wf.h * 0.90, 1.38);

    const hab1 = pt(0.35, 0.085 + Math.sin(time * 1.1) * 0.007);
    drawEggyHotAirBalloon(ctx, hab1.x, hab1.y, 0.92, '#FFE04A', '#FF7AB8', time);
    const hab2 = pt(0.73, 0.105 + Math.cos(time * 0.95) * 0.007);
    drawEggyHotAirBalloon(ctx, hab2.x, hab2.y, 0.84, '#FF8CC6', '#52D6FF', time + 2.1);

    // (2) 中央主派对浮空蛋糕大陆（有机多湾轮廓 + 奶油裙边 + 汽水溪流 + 放射星光广场）
    const centerMain = pt(0.50, 0.525);
    drawSculptedFloatingIsland(
      ctx,
      centerMain.x,
      centerMain.y,
      wf.w * 0.43,
      wf.h * 0.255,
      {
        topLight: '#B6F99E',
        top: '#76E89B',
        topShade: '#52D28E',
        rim: '#FFFDF0',
        sideLight: '#7CCEFF',
        side: '#4CA8F0',
        sideDark: '#367CD6'
      },
      1.2
    );

    // 主大陆蜿蜒蜜桃汽水溪流（带动态泡沫波纹）
    const r0 = pt(0.56, 0.34);
    const r1 = pt(0.45, 0.57);
    const r2 = pt(0.60, 0.66);
    const r3 = pt(0.51, 0.77);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#FFFDF0';
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(r0.x, r0.y);
    ctx.bezierCurveTo(r1.x, r1.y, r2.x, r2.y, r3.x, r3.y);
    ctx.stroke();

    ctx.strokeStyle = '#5EE2FF';
    ctx.lineWidth = 12.5;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.76)';
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 10]);
    ctx.lineDashOffset = -time * 26;
    ctx.stroke();
    ctx.restore();

    // 主大陆中心放射彩砖派对圆广场
    const plazaC = pt(0.50, 0.485);
    ctx.save();
    ctx.translate(plazaC.x, plazaC.y);
    ctx.scale(1, 0.56);
    ctx.fillStyle = '#FFFDF2';
    ctx.beginPath();
    ctx.arc(0, 0, wf.w * 0.175, 0, Math.PI * 2);
    ctx.fill();
    const wedgeCols = ['#FFE885', '#FFC2DF', '#B8EEFF', '#C9F7B8'];
    for (let w = 0; w < 12; w++) {
      const a0 = (Math.PI * 2 * w) / 12;
      const a1 = (Math.PI * 2 * (w + 1)) / 12;
      ctx.fillStyle = wedgeCols[w % wedgeCols.length];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, wf.w * 0.16, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, wf.w * 0.162, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // (3) 八大主题潮玩分岛有机 3D 浮岛底座
    const islandSpecs = [
      { rx: 0.22, ry: 0.24, w: 0.185, h: 0.068, seed: 0.7, pal: { topLight: '#E3D6FF', top: '#C4AEFF', topShade: '#A88CF8', rim: '#FFF9E8', sideLight: '#A88EF6', side: '#8364E2', sideDark: '#6245C2' } }, // 脑力玩具城
      { rx: 0.53, ry: 0.17, w: 0.195, h: 0.070, seed: 1.9, pal: { topLight: '#B8F0FF', top: '#7EDBFF', topShade: '#58C4F6', rim: '#FFFDF2', sideLight: '#66C2FF', side: '#3A9CEB', sideDark: '#2675C4' } }, // 数字积木岛
      { rx: 0.80, ry: 0.30, w: 0.178, h: 0.066, seed: 3.1, pal: { topLight: '#B5FFF8', top: '#6EEEEE', topShade: '#45D8DC', rim: '#F5FFFF', sideLight: '#56D6EC', side: '#28AFCF', sideDark: '#1C85A8' } }, // 奇妙科学湾
      { rx: 0.19, ry: 0.48, w: 0.178, h: 0.066, seed: 4.2, pal: { topLight: '#B4FAD2', top: '#72ECA9', topShade: '#4ED48D', rim: '#FFFCE8', sideLight: '#5ED89C', side: '#34BA7B', sideDark: '#23935E' } }, // 童话故事岛
      { rx: 0.50, ry: 0.48, w: 0.145, h: 0.054, seed: 5.4, pal: { topLight: '#FFF5A6', top: '#FFE25E', topShade: '#FFCA3A', rim: '#FFFFFF', sideLight: '#FFB65C', side: '#F58F32', sideDark: '#D46B1A' } }, // 派对中心台
      { rx: 0.81, ry: 0.54, w: 0.178, h: 0.066, seed: 6.3, pal: { topLight: '#FFD6EE', top: '#FFA8DC', topShade: '#F684C6', rim: '#FFF8FC', sideLight: '#F88ACA', side: '#E45EA8', sideDark: '#BE3E86' } }, // 彩虹音画岛
      { rx: 0.27, ry: 0.72, w: 0.185, h: 0.068, seed: 2.5, pal: { topLight: '#FFE4C4', top: '#FFC492', topShade: '#FAA66E', rim: '#FFFBF0', sideLight: '#FA9E74', side: '#EC764C', sideDark: '#C65430' } }, // 阳光生活镇
      { rx: 0.76, ry: 0.74, w: 0.185, h: 0.068, seed: 3.8, pal: { topLight: '#FFEDB2', top: '#FFD876', topShade: '#FABC4C', rim: '#FFFDF0', sideLight: '#FBB652', side: '#ED922B', sideDark: '#C66E16' } }  // 欢唱字母岛
    ];
    for (const sp of islandSpecs) {
      const p = pt(sp.rx, sp.ry + 0.014);
      drawSculptedFloatingIsland(ctx, p.x, p.y, wf.w * sp.w, wf.h * sp.h, sp.pal, sp.seed);
    }

    // (4) 连接各岛的 3D 弧形彩虹滑梯传送带与跨溪拱桥
    if (waypoints && pathSegments) {
      for (let sIdx = 0; sIdx < pathSegments.length; sIdx++) {
        const [idA, idB, count] = pathSegments[sIdx];
        const wpA = waypoints[idA];
        const wpB = waypoints[idB];
        if (!wpA || !wpB) continue;
        drawCurvedRainbowTrack(ctx, pt(wpA.rx, wpA.ry), pt(wpB.rx, wpB.ry), sIdx, count, time);
      }
    }

    // 主大陆球形糖果树群与花丛点缀（消除空旷感，营造手绘动画立体园林）
    const trees = [
      { rx: 0.36, ry: 0.42, s: 0.95, c: ['#D2FF9E', '#7AE268', '#44B44E'] },
      { rx: 0.62, ry: 0.41, s: 0.90, c: ['#FFD4EA', '#FF8EC6', '#DF589A'] },
      { rx: 0.33, ry: 0.56, s: 0.88, c: ['#FFF29C', '#FFD24C', '#E49C28'] },
      { rx: 0.64, ry: 0.61, s: 0.96, c: ['#C6FCE2', '#64E4A8', '#34B47C'] },
      { rx: 0.44, ry: 0.69, s: 0.86, c: ['#FFD8EA', '#FF94CA', '#DC5E9E'] }
    ];
    for (const tr of trees) {
      const tp = pt(tr.rx, tr.ry);
      drawPuffTree(ctx, tp.x, tp.y, tr.s, tr.c[0], tr.c[1], tr.c[2]);
    }

    // (5) 八大岛屿高细节 3D 微缩潮玩奇观（全部带 60fps 独立动画部件）
    // ---- 1) 派对中心岛 (0.50, 0.41)：3D 皇冠巨型透明扭蛋塔 ----
    const gachaP = pt(0.50, 0.405);
    ctx.save();
    ctx.translate(gachaP.x, gachaP.y);
    // 两侧充气星星立柱
    [-26, 26].forEach((dx, idx) => {
      const bob = Math.sin(time * 3 + idx * 2) * 2;
      ctx.fillStyle = idx === 0 ? '#FF78B8' : '#4AD2FF';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      if (ui.drawRoundedFiveStar) {
        ui.drawRoundedFiveStar(ctx, dx, -6 + bob, 7.5, 3.8);
        ctx.fill();
        ctx.stroke();
      }
    });
    // 扭蛋机红色梯形立体机身
    ctx.fillStyle = '#FF5D8F';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(17, 18);
    ctx.lineTo(-17, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 出蛋口与旋转金色旋钮
    ui.roundRectPath(ctx, -6, 10, 12, 7, 3);
    ctx.fillStyle = '#4A2248';
    ctx.fill();
    ctx.save();
    ctx.translate(0, 5);
    ctx.rotate(time * 1.8);
    ctx.fillStyle = '#FFE042';
    ctx.strokeStyle = '#7A4208';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-4.5, -1.1, 9, 2.2);
    ctx.restore();
    // 巨型透明玻璃球罩与内部翻滚彩蛋
    ctx.fillStyle = 'rgba(235, 250, 255, 0.65)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -14, 16.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const miniBalls = [
      { x: -7, y: -9, c: '#FFE042' },
      { x: 0, y: -7, c: '#FF72B4' },
      { x: 7, y: -9, c: '#48D2FF' },
      { x: -4, y: -15, c: '#5EE89E' },
      { x: 4, y: -15, c: '#B588FF' }
    ];
    miniBalls.forEach((mb, mi) => {
      const jy = Math.abs(Math.sin(time * 3.4 + mi * 1.3)) * 2.6;
      ctx.fillStyle = mb.c;
      ctx.beginPath();
      ctx.arc(mb.x, mb.y - jy, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(mb.x - 1.3, mb.y - jy - 1.3, 1.2, 0, Math.PI * 2);
      ctx.fill();
    });
    // 玻璃罩弧形高光 + 顶部 3D 小皇冠
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -14, 13, Math.PI * 1.12, Math.PI * 1.48);
    ctx.stroke();
    ctx.fillStyle = '#FFD93B';
    ctx.strokeStyle = '#8C4B08';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-9, -29);
    ctx.lineTo(-11, -37);
    ctx.lineTo(-4, -33);
    ctx.lineTo(0, -39);
    ctx.lineTo(4, -33);
    ctx.lineTo(11, -37);
    ctx.lineTo(9, -29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // ---- 2) 数字积木岛 (0.53, 0.17)：立体斜切积木塔 + 3D 彩虹滑梯滚球瀑布 ----
    const mathP = pt(0.53, 0.118);
    const blocks = [
      { dx: -19, dy: 6, top: '#FF85AE', front: '#F2578B', ch: '1' },
      { dx: 0, dy: -5, top: '#FFEB68', front: '#F5B822', ch: '2' },
      { dx: 19, dy: 6, top: '#74DCFF', front: '#34A8EB', ch: '3' }
    ];
    for (const bk of blocks) {
      const bx = mathP.x + bk.dx;
      const by = mathP.y + bk.dy;
      ctx.save();
      // 3D 底厚层
      ui.roundRectPath(ctx, bx - 9.5, by - 6, 19, 19, 5);
      ctx.fillStyle = 'rgba(38, 62, 118, 0.24)';
      ctx.fill();
      ui.roundRectPath(ctx, bx - 9.5, by - 8, 19, 19, 5);
      ctx.fillStyle = bk.front;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      // 顶亮面
      ui.roundRectPath(ctx, bx - 8.5, by - 10, 17, 16, 4.5);
      ctx.fillStyle = bk.top;
      ctx.fill();
      ctx.font = '900 10.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = 'rgba(62, 28, 12, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText(bk.ch, bx, by - 1.5);
      ctx.fillText(bk.ch, bx, by - 1.5);
      ctx.restore();
    }
    // 3D 水上乐园双护栏彩虹滑梯 + 滑落的彩球与浪花池
    const slTop = pt(0.58, 0.205);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(slTop.x, slTop.y);
    ctx.bezierCurveTo(slTop.x + 18, slTop.y + 14, slTop.x - 10, slTop.y + 30, slTop.x + 6, slTop.y + 46);
    ctx.stroke();
    const slCols = ['#FF72B4', '#FFE042', '#4AD4FF'];
    slCols.forEach((sc, si) => {
      ctx.strokeStyle = sc;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(slTop.x - 3 + si * 3, slTop.y);
      ctx.bezierCurveTo(slTop.x + 15 + si * 3, slTop.y + 14, slTop.x - 13 + si * 3, slTop.y + 30, slTop.x + 3 + si * 3, slTop.y + 46);
      ctx.stroke();
    });
    // 沿滑梯滚下的动态彩球
    for (let b = 0; b < 2; b++) {
      const u = (time * 0.75 + b * 0.5) % 1;
      const inv = 1 - u;
      const bx = inv * inv * inv * slTop.x + 3 * inv * inv * u * (slTop.x + 18) + 3 * inv * u * u * (slTop.x - 10) + u * u * u * (slTop.x + 6);
      const by = inv * inv * inv * slTop.y + 3 * inv * inv * u * (slTop.y + 14) + 3 * inv * u * u * (slTop.y + 30) + u * u * u * (slTop.y + 46);
      ctx.fillStyle = b === 0 ? '#FFE042' : '#FF6FA8';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // ---- 3) 脑力玩具城 (0.22, 0.24)：双塔立体积木城堡 + 飘扬小旗 + 咬合双齿轮 ----
    const logicP = pt(0.16, 0.188);
    ctx.save();
    ctx.translate(logicP.x, logicP.y);
    // 咬合旋转双 3D 玩具齿轮
    drawToyGear(ctx, 24, -10, 10.5, 7, '#FFE042', '#8C4B08', time * 1.2);
    drawToyGear(ctx, 36, 1, 8, 6, '#48D2FF', '#1F5C8C', -time * 1.4);
    // 两侧副塔
    [-14, 14].forEach((tx) => {
      ui.roundRectPath(ctx, tx - 6, -4, 12, 20, 3);
      ctx.fillStyle = '#8566E4';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#48D2FF';
      ctx.beginPath();
      ctx.moveTo(tx - 8, -4);
      ctx.lineTo(tx, -15);
      ctx.lineTo(tx + 8, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    // 中央主城堡与拱门
    ui.roundRectPath(ctx, -11, -8, 22, 25, 4.5);
    ctx.fillStyle = '#A88BFF';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#4B2E82';
    ctx.beginPath();
    ctx.arc(0, 12, 5, Math.PI, 0);
    ctx.lineTo(5, 17);
    ctx.lineTo(-5, 17);
    ctx.closePath();
    ctx.fill();
    // 条纹圆锥主屋顶 + 飘扬三角旗
    ctx.fillStyle = '#FF72B4';
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.lineTo(0, -25);
    ctx.lineTo(14, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const flagWave = Math.sin(time * 5) * 2;
    ctx.fillStyle = '#FFE042';
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(0, -33);
    ctx.lineTo(9, -30 + flagWave);
    ctx.lineTo(0, -27);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // ---- 4) 奇妙科学湾 (0.80, 0.30)：胖萌蛋仔火箭发射台 + 喷射云团 + 土星环星球 ----
    const sciP = pt(0.85, 0.245);
    ctx.save();
    ctx.translate(sciP.x, sciP.y);
    // 环绕的迷你土星星球
    ctx.save();
    ctx.translate(-23, -15 + Math.sin(time * 2.2) * 2.5);
    ctx.fillStyle = '#FFB654';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 3, -0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // 火箭尾焰棉花云团
    for (let k = 0; k < 3; k++) {
      const pr = 4.5 + Math.sin(time * 6 + k * 2) * 1.6;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.arc((k - 1) * 6, 17 + (k === 1 ? 2 : 0), pr, 0, Math.PI * 2);
      ctx.fill();
    }
    // 悬浮胖萌火箭主体
    ctx.translate(0, Math.sin(time * 3.2) * 2.8);
    ctx.fillStyle = '#FF5A7E';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.4;
    [-1, 1].forEach((dir) => {
      ctx.beginPath();
      ctx.moveTo(dir * 9, 4);
      ctx.quadraticCurveTo(dir * 16, 10, dir * 13, 16);
      ctx.lineTo(dir * 7, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    const rkG = ctx.createRadialGradient(-4, -4, 2, 0, 0, 16);
    rkG.addColorStop(0, '#FFFFFF');
    rkG.addColorStop(0.7, '#E8F6FF');
    rkG.addColorStop(1, '#B4DCFA');
    ctx.fillStyle = rkG;
    ctx.strokeStyle = '#2B5688';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10.5, 16.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 红色鼻锥 + 蓝色舷窗
    ctx.fillStyle = '#FF5A7E';
    ctx.beginPath();
    ctx.arc(0, -10.5, 7.6, Math.PI * 1.06, Math.PI * 1.94);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#48D2FF';
    ctx.strokeStyle = '#FFE042';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -1, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-1.8, -2.6, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ---- 5) 童话故事岛 (0.19, 0.48)：立体翻开绘本书底座 + 波点胖蘑菇小屋 + 飞舞彩蝶 ----
    const genP = pt(0.135, 0.428);
    ctx.save();
    ctx.translate(genP.x, genP.y);
    // 摊开的立体童话书页底座
    ctx.fillStyle = '#FF7EB2';
    ui.roundRectPath(ctx, -20, 10, 40, 8, 3);
    ctx.fill();
    ctx.fillStyle = '#FFFDF2';
    ctx.strokeStyle = '#E0C696';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.quadraticCurveTo(-10, 7, -19, 11);
    ctx.lineTo(-19, 15);
    ctx.quadraticCurveTo(-10, 12, 0, 16);
    ctx.quadraticCurveTo(10, 12, 19, 15);
    ctx.lineTo(19, 11);
    ctx.quadraticCurveTo(10, 7, 0, 14);
    ctx.fill();
    ctx.stroke();
    // 蘑菇屋烟囱与爱心烟圈
    ui.roundRectPath(ctx, 7, -18, 5, 9, 2);
    ctx.fillStyle = '#F5B874';
    ctx.fill();
    for (let s = 0; s < 2; s++) {
      const st = (time * 0.6 + s * 0.5) % 1;
      ctx.save();
      ctx.globalAlpha = Math.sin(st * Math.PI) * 0.85;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(9.5 + Math.sin(time * 2 + s) * 2.5, -20 - st * 11, 2.2 + st * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // 奶白胖屋身 + 暖光小木门圆窗
    ui.roundRectPath(ctx, -10, -2, 20, 15, 6);
    ctx.fillStyle = '#FFF7DF';
    ctx.strokeStyle = '#8C5230';
    ctx.lineWidth = 1.3;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D98245';
    ctx.beginPath();
    ctx.arc(-2, 13, 4.2, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#FFE46B';
    ctx.beginPath();
    ctx.arc(5, 5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // 3D 草莓红大蘑菇伞盖与立体波点
    const capG = ctx.createRadialGradient(-5, -11, 2, 0, -5, 18);
    capG.addColorStop(0, '#FF9EBA');
    capG.addColorStop(0.45, '#FF5C86');
    capG.addColorStop(1, '#D63864');
    ctx.fillStyle = capG;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-17, -1);
    ctx.bezierCurveTo(-18, -19, 18, -19, 17, -1);
    ctx.quadraticCurveTo(0, 3, -17, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    [[-7, -7, 2.8], [5, -9, 3.2], [0, -3.5, 2.2], [10, -4, 2.0]].forEach(([dx, dy, dr]) => {
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    });
    // 煽动翅膀的小彩蝶
    const bfX = -18 + Math.sin(time * 2.1) * 4;
    const bfY = -12 + Math.cos(time * 2.8) * 3;
    const wingS = 0.5 + Math.abs(Math.sin(time * 11)) * 0.6;
    ctx.save();
    ctx.translate(bfX, bfY);
    ctx.scale(wingS, 1);
    ctx.fillStyle = '#FFE042';
    ctx.beginPath();
    ctx.arc(-2.4, 0, 2.6, 0, Math.PI * 2);
    ctx.arc(2.4, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    // ---- 6) 彩虹音画岛 (0.81, 0.54)：波浪律动 3D 钢琴键桥 + 挤颜料软管 + 矢量飘浮音符 ----
    const artP = pt(0.855, 0.485);
    ctx.save();
    ctx.translate(artP.x, artP.y);
    // 波浪起伏彩色琴键排
    const keyCols = ['#FFFDF8', '#FFE36E', '#FFFDF8', '#FF98C8', '#FFFDF8', '#7CE2FF'];
    for (let k = 0; k < 6; k++) {
      const kx = -18 + k * 6.5;
      const ky = Math.sin(time * 3.6 + k * 0.8) * 2.2;
      ui.roundRectPath(ctx, kx, ky, 5.8, 15, 2);
      ctx.fillStyle = keyCols[k];
      ctx.fill();
      ctx.strokeStyle = '#6B4888';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (k < 5 && k !== 2) {
        ui.roundRectPath(ctx, kx + 4.1, ky - 0.5, 3.2, 8.5, 1.2);
        ctx.fillStyle = '#3B2854';
        ctx.fill();
      }
    }
    // 彩虹拱环与飘浮矢量八分音符
    ['#FF72B6', '#FFD844', '#52D8FF'].forEach((rc, ri) => {
      ctx.strokeStyle = rc;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-1, 0, 20 - ri * 3.4, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    });
    drawVectorMusicNote(ctx, -16, -15 + Math.sin(time * 2.8) * 3, 0.82, '#FF5E9C', -0.2);
    drawVectorMusicNote(ctx, 16, -18 + Math.cos(time * 2.5) * 3, 0.78, '#3FA8F4', 0.2);
    ctx.restore();

    // ---- 7) 阳光生活镇 (0.27, 0.72)：重力垂挂蛋仔吊舱大摩天轮 + 双球冰淇淋甜品站 ----
    const lifeP = pt(0.185, 0.672);
    ctx.save();
    ctx.translate(lifeP.x, lifeP.y);
    // 摩天轮 A 字白边支架
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 21);
    ctx.lineTo(0, 0);
    ctx.lineTo(12, 21);
    ctx.stroke();
    ctx.strokeStyle = '#FF7A9E';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 轮盘外圈与辐条
    const wheelAng = time * 0.55;
    ctx.save();
    ctx.rotate(wheelAng);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 16.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFB636';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 16.5, Math.sin(a) * 16.5);
      ctx.stroke();
    }
    ctx.restore();

    // 6 个始终保持重力垂直悬挂的 3D 蛋仔彩色观光舱
    const cabCols = ['#FFE042', '#48D4FF', '#FF78B8', '#5EE89E', '#FFA844', '#B48CFF'];
    for (let k = 0; k < 6; k++) {
      const a = wheelAng + (Math.PI * 2 * k) / 6;
      const gx = Math.cos(a) * 16.5;
      const gy = Math.sin(a) * 16.5;
      ctx.fillStyle = cabCols[k];
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ui.roundRectPath(ctx, gx - 3.8, gy - 1, 7.6, 6.8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(gx - 2.2, gy + 0.6, 4.4, 2.2);
    }
    // 中心星轴 + 右侧迷你冰淇淋甜筒招牌
    ctx.fillStyle = '#FFE042';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E59D54';
    ctx.beginPath();
    ctx.moveTo(22, 11);
    ctx.lineTo(28, 11);
    ctx.lineTo(25, 21);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#72F0B4';
    ctx.beginPath();
    ctx.arc(25, 9, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF7EB6';
    ctx.beginPath();
    ctx.arc(25, 4.5, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ---- 8) 欢唱字母岛 (0.76, 0.74)：重低音律动音箱演唱会舞台 + 3D 铝箔 ABC 氦气球 ----
    const engP = pt(0.835, 0.685);
    ctx.save();
    ctx.translate(engP.x, engP.y);
    // 舞台底座与重低音节拍跳动音箱
    ui.roundRectPath(ctx, -20, 10, 40, 8, 4);
    ctx.fillStyle = '#FF6FA8';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.fill();
    ctx.stroke();
    const beat = 1 + Math.sin(time * 8.5) * 0.08;
    [-16, 16].forEach((sx) => {
      ctx.save();
      ctx.translate(sx, 6);
      ctx.scale(beat, 2 - beat);
      ui.roundRectPath(ctx, -5, -7, 10, 13, 2.8);
      ctx.fillStyle = '#4B367C';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#4AD4FF';
      ctx.beginPath();
      ctx.arc(0, 0.5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    // 飘浮的 A B C 3D 糖果气球串
    const abc = [
      { dx: -14, dy: -11, c: '#FF78B2', l: 'A' },
      { dx: 0, dy: -18, c: '#FFE042', l: 'B' },
      { dx: 14, dy: -12, c: '#48D2FF', l: 'C' }
    ];
    abc.forEach((b, idx) => {
      const by = b.dy + Math.sin(time * 2.8 + idx * 1.2) * 2.8;
      drawPartyBalloon(ctx, b.dx, by, 8.8, b.c, 13);
      ctx.font = '900 9px "PingFang SC", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = 'rgba(56, 26, 10, 0.65)';
      ctx.lineWidth = 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText(b.l, b.dx, by + 0.5);
      ctx.fillText(b.l, b.dx, by + 0.5);
    });
    ctx.restore();

    // (6) 大地图广场上欢快蹦跳的 3 只迷你 NPC 小蛋仔与派对三角旗
    const npc1 = pt(0.42, 0.45);
    drawMiniNpcEggy(ctx, npc1.x, npc1.y, 0.92, '#FFF598', '#FFD438', '#8C4808', time, 0.2);
    const npc2 = pt(0.58, 0.53);
    drawMiniNpcEggy(ctx, npc2.x, npc2.y, 0.88, '#FFD4E8', '#FF7EB6', '#8E2452', time, 2.1);
    const npc3 = pt(0.36, 0.67);
    drawMiniNpcEggy(ctx, npc3.x, npc3.y, 0.85, '#C4F4FF', '#4CC8FF', '#1F5C98', time, 4.0);

    const flagL = pt(0.29, 0.34);
    const flagR = pt(0.46, 0.365);
    drawBuntingFlags(ctx, flagL.x, flagL.y, flagR.x, flagR.y, 6, 9);

    // 选中岛屿脚下 3D Q弹充气蹦床发光波纹底座
    if (activeSubject) {
      const targetSpec = [
        { id: 'logic', rx: 0.22, ry: 0.24 },
        { id: 'math', rx: 0.53, ry: 0.17 },
        { id: 'science', rx: 0.80, ry: 0.30 },
        { id: 'general', rx: 0.19, ry: 0.48 },
        { id: 'all', rx: 0.50, ry: 0.48 },
        { id: 'art', rx: 0.81, ry: 0.54 },
        { id: 'life', rx: 0.27, ry: 0.72 },
        { id: 'english', rx: 0.76, ry: 0.74 }
      ].find((n) => n.id === activeSubject);
      if (targetSpec) {
        const gp = pt(targetSpec.rx, targetSpec.ry);
        const pulse = 1 + Math.sin(time * 4.5) * 0.08;
        ctx.save();
        ctx.translate(gp.x, gp.y + 18);
        ctx.scale(pulse, pulse * 0.46);
        ctx.fillStyle = 'rgba(255, 232, 86, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFE042';
        ctx.lineWidth = 3.8;
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 24, time * 2, time * 2 + Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  /**
   * 2. 绘制蛋仔派对版 3D 盲盒扭蛋胶囊地标图腾（带弹簧底座、赤道卡扣环、Q弹挤压拉伸与模切贴纸铭牌）
   */
  function renderEggyBiomeTotem(ctx, b, groundPt, active, time, summary, styledLabel, styledTag) {
    const th = ui.getSubjectTheme(b.id);
    const phase = time * 3.2 + b.rx * 8;
    const sinV = Math.sin(phase);
    const bounce = Math.abs(sinV) * 6;
    const squash = Math.cos(phase * 2) * 0.035;

    // 1. 地面 3D 软垫蹦床底座与投影
    ctx.save();
    ctx.translate(groundPt.x, groundPt.y + 18);
    ctx.scale(1, 0.44);
    ctx.fillStyle = active ? 'rgba(255, 192, 32, 0.46)' : 'rgba(38, 68, 136, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 3, 24 - bounce * 0.35, 0, Math.PI * 2);
    ctx.fill();

    // 糖果弹簧垫圈
    ctx.fillStyle = active ? '#FFE042' : '#FFFFFF';
    ctx.strokeStyle = active ? '#8C4808' : th.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = th.accent;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Q弹 3D 双层琉璃扭蛋球主体
    ctx.save();
    ctx.translate(groundPt.x, groundPt.y - 8 - bounce);
    const baseS = active ? 1.12 : 1.0;
    ctx.scale(baseS * (1 + squash), baseS * (1 - squash));

    // 模切纯白贴纸厚描边底圈
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = active ? 'rgba(255, 182, 24, 0.55)' : 'rgba(28, 52, 114, 0.28)';
    ctx.shadowBlur = active ? 16 : 9;
    ctx.shadowOffsetY = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // 扭蛋下半彩壳（立体径向体积渐变）
    const botG = ctx.createRadialGradient(-6, 4, 2, 0, 6, 21);
    botG.addColorStop(0, th.btnTop || '#FFF088');
    botG.addColorStop(0.55, th.accent);
    botG.addColorStop(1, th.btnLip || '#C66A10');
    ctx.fillStyle = botG;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI);
    ctx.closePath();
    ctx.fill();

    // 扭蛋上半透明亚克力罩
    const domeG = ctx.createLinearGradient(0, -20, 0, 2);
    domeG.addColorStop(0, '#FFFFFF');
    domeG.addColorStop(0.65, '#FFFDF4');
    domeG.addColorStop(1, th.accentBright || '#FFEFA8');
    ctx.fillStyle = domeG;
    ctx.beginPath();
    ctx.arc(0, 0, 20, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // 扭蛋赤道卡扣腰带
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fillRect(-19.5, -2.2, 39, 4.4);

    // 球内主题图标
    ui.drawIcon(ctx, b.icon, -14.5, -15.5, 29, 29);

    // 扭蛋球外轮廓与左上果冻高光弧
    ctx.lineWidth = active ? 2.2 : 1.7;
    ctx.strokeStyle = active ? '#6E3608' : (th.btnLip || '#3A4A8C');
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.ellipse(-9, -11.5, 5.2, 2.5, -0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-13.5, -6, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // 蹦跳胖五角星微粒
    const starCols = ['#FFE042', '#FF78B8', '#46D4FF'];
    for (let k = 0; k < 3; k++) {
      const sp = (time * 0.65 + k / 3 + b.rx) % 1;
      const sx = Math.sin(k * 2.3 + time * 1.8) * 17;
      const sy = -22 - sp * 17;
      ctx.save();
      ctx.globalAlpha = Math.sin(sp * Math.PI);
      ctx.fillStyle = starCols[k];
      if (ui.drawRoundedFiveStar) {
        ui.drawRoundedFiveStar(ctx, sx, sy, 3.8, 2.0);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();

    // 3. 3D 模切贴纸岛屿铭牌（不随球体挤压，始终清晰易读）
    ctx.save();
    ctx.translate(groundPt.x, groundPt.y - 8 - bounce * 0.55);
    const plateW = 82;
    const plateH = 21;
    // 白贴纸外框 + 3D 底唇
    ui.roundRectPath(ctx, -plateW * 0.5 - 1.5, 16, plateW + 3, plateH + 3.5, 11.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ui.roundRectPath(ctx, -plateW * 0.5, 18.2, plateW, plateH, 10.5);
    ctx.fillStyle = active ? '#D97B08' : (th.plaqueLip || th.accent);
    ctx.fill();
    ui.roundRectPath(ctx, -plateW * 0.5, 16, plateW, plateH, 10.5);
    ctx.fillStyle = active ? '#FFE14A' : '#FFFDF8';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = active ? '#6E3608' : th.accent;
    ctx.stroke();

    // 左侧胖五角星徽标
    ctx.fillStyle = active ? '#FF5E92' : th.accent;
    if (ui.drawRoundedFiveStar) {
      ui.drawRoundedFiveStar(ctx, -plateW * 0.5 + 9.5, 26.5, 4.5, 2.3);
      ctx.fill();
    }

    ctx.font = '800 10px "PingFang SC", "Hiragino Sans GB", sans-serif';
    ctx.fillStyle = active ? '#421E04' : '#242E5C';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(styledLabel, 4.5, 26.5);

    // 4. 下方糖果色关卡进度胶囊
    const progText =
      summary.clearedCount > 0
        ? `${styledTag} · 第${summary.unlockedStage}关`
        : `${styledTag} · 出发`;
    const progW = Math.max(62, progText.length * 8.6 + 14);
    ui.roundRectPath(ctx, -progW * 0.5, 39.5, progW, 15.5, 7.8);
    ctx.fillStyle = th.glassDarkTop;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.font = '800 8.8px "PingFang SC", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(progText, 0, 47.2);
    ctx.restore();
  }

  /**
   * 3. 蛋仔派对冲关赛道背景（远景云上乐园剪影 + 蛋仔热气球 + 旋转风车碰碰柱 + 甜甜圈弹跳圈）
   */
  function renderEggyRegionBackdrop(ctx, mapRect, altitudeRatio, regionId, time) {
    const W = mapRect.w;
    const H = mapRect.h;
    const th = ui.getSubjectTheme(regionId);

    ctx.save();
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, altitudeRatio > 0.6 ? '#5C82FF' : '#46C2FF');
    sky.addColorStop(0.48, '#9BE6FF');
    sky.addColorStop(0.82, '#E4F8FF');
    sky.addColorStop(1, '#FFEAF6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 动态斜向糖果流光宽条纹
    ctx.save();
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = '#FFFFFF';
    const drift = (time * 18) % 84;
    for (let sy = -84 + drift; sy < H + 120; sy += 84) {
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(W, sy - 52);
      ctx.lineTo(W, sy - 22);
      ctx.lineTo(0, sy + 30);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 远景过山车弧线与云端城堡柔和剪影
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(-10, H * 0.58);
    ctx.bezierCurveTo(W * 0.28, H * 0.42, W * 0.68, H * 0.66, W + 10, H * 0.48);
    ctx.stroke();
    ctx.restore();

    // 漂浮云朵与蛋仔热气球
    drawPuffyCloud(ctx, W * 0.16 + Math.sin(time * 0.5) * 8, H * 0.18, 1.12);
    drawPuffyCloud(ctx, W * 0.85 - Math.sin(time * 0.45) * 8, H * 0.34, 1.18);
    drawPuffyCloud(ctx, W * 0.15, H * 0.66, 1.02);
    drawPuffyCloud(ctx, W * 0.86, H * 0.78, 1.08);

    drawEggyHotAirBalloon(ctx, W * 0.82, H * 0.19 + Math.sin(time * 1.2) * 5, 0.86, '#FFE04A', th.accent || '#FF78B6', time);
    drawEggyHotAirBalloon(ctx, W * 0.16, H * 0.44 + Math.cos(time * 1.1) * 5, 0.76, '#FF94C8', '#48D2FF', time + 1.7);

    // 赛道两侧 3D 糖霜甜甜圈弹跳碰碰桩与旋转十字风车
    const bumpers = [
      { x: 26, y: H * 0.28, c: '#FF78B6', rim: '#FFE042', gear: false },
      { x: W - 26, y: H * 0.46, c: '#FFE042', rim: '#48D2FF', gear: true },
      { x: 28, y: H * 0.62, c: '#48D4FF', rim: '#FF78B6', gear: true },
      { x: W - 28, y: H * 0.74, c: '#5EE89E', rim: '#FFE042', gear: false }
    ];
    bumpers.forEach((bp, i) => {
      const s = 1 + Math.sin(time * 3.6 + i) * 0.065;
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.scale(s, s);
      if (bp.gear) {
        drawToyGear(ctx, 0, 0, 17, 6, bp.c, '#FFFFFF', time * (i % 2 === 0 ? 1.4 : -1.4));
      } else {
        // 3D 甜甜圈碰碰圈
        ctx.fillStyle = 'rgba(38, 68, 138, 0.2)';
        ctx.beginPath();
        ctx.arc(0, 3.5, 16.5, 0, Math.PI * 2);
        ctx.fill();
        const dg = ctx.createRadialGradient(-5, -5, 2, 0, 0, 17);
        dg.addColorStop(0, '#FFFFFF');
        dg.addColorStop(0.35, bp.c);
        dg.addColorStop(1, bp.c);
        ctx.fillStyle = dg;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = bp.rim;
        if (ui.drawRoundedFiveStar) {
          ui.drawRoundedFiveStar(ctx, 0, 0, 7.2, 3.6);
          ctx.fill();
        }
      }
      ctx.restore();
    });

    // 顶部横跨赛道的双层派对彩旗
    drawBuntingFlags(ctx, 6, 84, W - 6, 90, 9, 15);
    ctx.restore();
  }

  /**
   * 4. 蛋仔闯关综艺擂台背景（聚光灯束 + 充气拱门帷幕 + 跑马灯奶油蹦床大舞台）
   */
  function renderEggyStageArena(ctx, W, stageH, subjectId, time) {
    const th = ui.getSubjectTheme(subjectId);
    ctx.save();
    // 明快蓝粉综艺天空底色
    const bg = ctx.createLinearGradient(0, 0, 0, stageH);
    bg.addColorStop(0, '#49BEFF');
    bg.addColorStop(0.54, '#A4E8FF');
    bg.addColorStop(1, '#FFF2FA');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, stageH);

    // 左右摇曳的柔和综艺聚光灯束
    for (let s = 0; s < 2; s++) {
      const sx = s === 0 ? W * 0.16 : W * 0.84;
      const swing = Math.sin(time * 1.4 + s * 2.4) * 34;
      const beamG = ctx.createLinearGradient(sx, 0, W * 0.5 + swing, stageH * 0.85);
      beamG.addColorStop(0, 'rgba(255, 252, 210, 0.34)');
      beamG.addColorStop(1, 'rgba(255, 252, 210, 0)');
      ctx.fillStyle = beamG;
      ctx.beginPath();
      ctx.moveTo(sx - 16, 0);
      ctx.lineTo(sx + 16, 0);
      ctx.lineTo(W * 0.5 + swing + 56, stageH);
      ctx.lineTo(W * 0.5 + swing - 56, stageH);
      ctx.closePath();
      ctx.fill();
    }

    // 远景云朵与小热气球
    drawPuffyCloud(ctx, W * 0.20 + Math.sin(time * 0.6) * 6, stageH * 0.30, 0.92);
    drawPuffyCloud(ctx, W * 0.80 - Math.sin(time * 0.5) * 6, stageH * 0.28, 0.96);
    drawBuntingFlags(ctx, 0, 42, W, 42, 10, 14);

    // 两侧 Q 弹弹簧星星立柱（增强综艺擂台纵深）
    const floorY = stageH - 54;
    [22, W - 22].forEach((px, idx) => {
      const bob = Math.sin(time * 3.4 + idx * 1.8) * 3;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, stageH - 18);
      ctx.lineTo(px, floorY - 4 + bob);
      ctx.stroke();
      drawPartyBalloon(ctx, px, floorY - 12 + bob, 10, idx === 0 ? '#FF78B6' : '#FFE042', 0);
    });

    // 3D 多层奶油蹦床大擂台（厚糖果底唇 + 闪烁跑马灯泡 + 奶油白裙边 + 放射星光舞台垫）
    ctx.fillStyle = th.btnLip || '#D97218';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, stageH + 14, W * 0.65, 76, 0, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = th.accent || '#FFD23C';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, stageH + 16, W * 0.64, 73, 0, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#FFFDF4';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, stageH + 21, W * 0.59, 66, 0, Math.PI, 0);
    ctx.fill();

    // 舞台前缘跑马灯闪烁小彩泡 + 地毯胖星星
    const bulbCols = ['#FFE042', '#FF6FA8', '#48D4FF', '#5EE89E'];
    for (let i = 0; i < 7; i++) {
      const ang = Math.PI * (1.14 + (i / 6) * 0.72);
      const bx = W * 0.5 + Math.cos(ang) * W * 0.615;
      const by = stageH + 17 + Math.sin(ang) * 69.5;
      const lit = (Math.floor(time * 4) + i) % 2 === 0;
      ctx.fillStyle = lit ? '#FFFFFF' : bulbCols[i % bulbCols.length];
      ctx.beginPath();
      ctx.arc(bx, by, lit ? 3.4 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 5; i++) {
      const sx = W * (0.18 + i * 0.16);
      const sy = floorY + 28 + (i % 2) * 7;
      ctx.fillStyle = bulbCols[i % bulbCols.length];
      if (ui.drawRoundedFiveStar) {
        ui.drawRoundedFiveStar(ctx, sx, sy, 5.5, 2.8);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * 5. 彩虹奶油甜品搅拌锅（带立体底座、搅拌糖果勺、上升香气泡泡与灵动大眼笑脸）
   */
  function renderEggyCandyPot(ctx, cx, cy, liquidColor, time) {
    const t = time || 0;
    ctx.save();
    // 甜品底座垫盘
    ctx.fillStyle = 'rgba(62, 42, 96, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 48, 46, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF88BE';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 44, 40, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 锅内自动搅拌的棒棒糖木勺
    const stirX = Math.sin(t * 2.6) * 16;
    ctx.save();
    ctx.translate(cx + stirX, cy - 22);
    ctx.rotate(stirX * 0.018 + 0.22);
    ui.roundRectPath(ctx, -3.5, -26, 7, 28, 3.5);
    ctx.fillStyle = '#E89B54';
    ctx.strokeStyle = '#7A4216';
    ctx.lineWidth = 1.4;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFE042';
    ctx.beginPath();
    ctx.arc(0, -27, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 两侧立体草莓糖果圆环耳把
    ctx.strokeStyle = '#FFFFFF';
    ctx.fillStyle = '#FF72B2';
    ctx.lineWidth = 2.4;
    [-1, 1].forEach((dir) => {
      ctx.beginPath();
      ctx.arc(cx + dir * 46, cy - 2, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.arc(cx + dir * 46, cy - 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF72B2';
    });

    // Q弹盲盒质感蛋仔黄甜品锅肚
    const potG = ctx.createRadialGradient(cx - 14, cy - 8, 6, cx, cy + 8, 48);
    potG.addColorStop(0, '#FFF8B4');
    potG.addColorStop(0.5, '#FFD33D');
    potG.addColorStop(1, '#EC8E1E');
    ctx.fillStyle = potG;
    ctx.strokeStyle = '#6E3808';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 波浪奶油白厚锅沿
    ui.roundRectPath(ctx, cx - 50, cy - 27, 100, 17, 8.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.stroke();

    // 锅内咕嘟冒泡的彩虹糖浆与上升泡泡
    const lCol = liquidColor || '#FF78B8';
    ctx.fillStyle = lCol;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 19, 40, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - 12, cy - 21, 14, 3.5, -0.1, 0, Math.PI * 2);
    ctx.fill();

    for (let b = 0; b < 3; b++) {
      const bp = (t * 0.8 + b * 0.33) % 1;
      const bx = cx + (b - 1) * 16 + Math.sin(t * 3 + b) * 3;
      const by = cy - 22 - bp * 18;
      ctx.save();
      ctx.globalAlpha = Math.sin(bp * Math.PI);
      ctx.fillStyle = lCol;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bx, by, 3.2 + (1 - bp) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 甜品锅上的高光大眼萌笑脸
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 11, 27, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4A240C';
    ctx.beginPath();
    ctx.arc(cx - 12, cy + 8, 4.2, 0, Math.PI * 2);
    ctx.arc(cx + 12, cy + 8, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - 13.3, cy + 6.6, 1.6, 0, Math.PI * 2);
    ctx.arc(cx + 10.7, cy + 6.6, 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FF6E9C';
    ctx.beginPath();
    ctx.arc(cx, cy + 12, 5.5, 0, Math.PI);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 108, 156, 0.58)';
    ctx.beginPath();
    ctx.ellipse(cx - 19, cy + 13, 4.8, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 19, cy + 13, 4.8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * 6. 彩色双色胶囊扭蛋摩天轮（带立体 A 字底座与 6 颗半透明双色 3D 扭蛋球）
   */
  function renderEggyGachaWheel(ctx, cx, cy, angle) {
    ctx.save();
    ctx.translate(cx, cy);

    // 立体白色糖果支架
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 38);
    ctx.lineTo(0, 0);
    ctx.lineTo(22, 38);
    ctx.stroke();
    ctx.strokeStyle = '#FF82B8';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.save();
    ctx.rotate(angle);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(0, 0, 33, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFC42E';
    ctx.lineWidth = 3;
    ctx.stroke();

    const cols = ['#FF6FA8', '#FFE042', '#44D2FF', '#58E89C', '#FFA242', '#B688FF'];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const px = Math.cos(a) * 33;
      const py = Math.sin(a) * 33;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(px, py);
      ctx.stroke();

      // 双色 3D 迷你扭蛋胶囊（上半琉璃白、下半糖果色）
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-angle);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 9.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.arc(0, 0, 8.2, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.arc(0, 0, 8.2, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5C3010';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-3, -3, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 中心立体胖五角星轴心
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE042';
    ctx.strokeStyle = '#6E3808';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 11.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    if (ui.drawRoundedFiveStar) {
      ui.drawRoundedFiveStar(ctx, 0, 0, 7.2, 3.6);
      ctx.fill();
    }
    ctx.restore();
  }

  const exported = {
    drawPuffyCloud,
    drawPartyBalloon,
    drawEggyHotAirBalloon,
    drawBuntingFlags,
    renderEggyWorldMap,
    renderEggyBiomeTotem,
    renderEggyRegionBackdrop,
    renderEggyStageArena,
    renderEggyCandyPot,
    renderEggyGachaWheel
  };

  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.eggyWorldArt = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
