/**
 * 2D 摄像机系统 (拖拽平移 / 缩放 / 寻路镜头平滑跟随 / 打击停顿 Hit-stop / 震屏)
 * + 60fps 魔法弹道与绘本粒子特效池 (贝塞尔追踪飞弹 / 星辉水墨爆裂 / 星盘电弧 / 魔药液流 / 坩埚气泡 / 飘字)
 */
(function () {
  class Camera2D {
    constructor() {
      this.x = 0;
      this.y = 0;
      this.zoom = 1;
      this.targetX = 0;
      this.targetY = 0;
      this.targetZoom = 1;
      this.shakeTime = 0;
      this.shakeMag = 0;
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
      this.hitStopTimer = 0;
    }

    reset() {
      this.x = 0;
      this.y = 0;
      this.zoom = 1;
      this.targetX = 0;
      this.targetY = 0;
      this.targetZoom = 1;
      this.shakeTime = 0;
      this.hitStopTimer = 0;
    }

    shake(magnitude = 6, duration = 0.24) {
      this.shakeMag = Math.max(this.shakeMag, magnitude);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    hitStop(seconds = 0.048) {
      this.hitStopTimer = Math.max(this.hitStopTimer, seconds);
    }

    clampToBounds(viewW, viewH, worldW, worldH, padTop = 0, padRight = 0, padBottom = 0, padLeft = 0) {
      const scaledW = worldW * this.targetZoom;
      const scaledH = worldH * this.targetZoom;
      const baseX = Math.max(0, (scaledW - viewW) * 0.5);
      const baseY = Math.max(0, (scaledH - viewH) * 0.5);
      const minX = -baseX - padRight;
      const maxX = baseX + padLeft;
      const minY = -baseY - padBottom;
      const maxY = baseY + padTop;
      this.targetX = Math.max(minX, Math.min(maxX, this.targetX));
      this.targetY = Math.max(minY, Math.min(maxY, this.targetY));
    }

    update(dt) {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      }

      const lerp = 1 - Math.exp(-dt * 9.5);
      this.x += (this.targetX - this.x) * lerp;
      this.y += (this.targetY - this.y) * lerp;
      this.zoom += (this.targetZoom - this.zoom) * lerp;

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        const decay = this.shakeTime / 0.26;
        const angle = Math.random() * Math.PI * 2;
        this.shakeOffsetX = Math.cos(angle) * this.shakeMag * Math.min(1, decay);
        this.shakeOffsetY = Math.sin(angle) * this.shakeMag * Math.min(1, decay);
        if (this.shakeTime <= 0) this.shakeMag = 0;
      } else {
        this.shakeOffsetX = 0;
        this.shakeOffsetY = 0;
      }
    }

    applyTransform(ctx, centerX, centerY) {
      ctx.translate(centerX + this.x + this.shakeOffsetX, centerY + this.y + this.shakeOffsetY);
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-centerX, -centerY);
    }

    screenToWorld(sx, sy, centerX, centerY) {
      return {
        x: (sx - centerX - this.x) / this.zoom + centerX,
        y: (sy - centerY - this.y) / this.zoom + centerY
      };
    }
  }

  class VfxSystem {
    constructor() {
      this.particles = [];
      this.projectiles = [];
      this.floatTexts = [];
      this.arcs = [];
      this.rings = [];
      this.time = 0;
    }

    clear() {
      this.particles.length = 0;
      this.projectiles.length = 0;
      this.floatTexts.length = 0;
      this.arcs.length = 0;
      this.rings.length = 0;
    }

    spawnDust(x, y, count = 3) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          kind: 'circle',
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 24,
          vy: -8 - Math.random() * 18,
          r: 3 + Math.random() * 3.5,
          color: 'rgba(246, 236, 214, 0.78)',
          life: 0,
          maxLife: 0.38 + Math.random() * 0.16,
          gravity: -10
        });
      }
    }

    spawnChargeRunes(x, y, color = '#FFE07D') {
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6 + Math.random() * 0.5;
        const dist = 22 + Math.random() * 14;
        const sx = x + Math.cos(ang) * dist;
        const sy = y + Math.sin(ang) * dist;
        this.particles.push({
          kind: 'star',
          x: sx,
          y: sy,
          vx: (x - sx) * 4.2,
          vy: (y - sy) * 4.2,
          r: 3.5 + Math.random() * 2.5,
          color,
          life: 0,
          maxLife: 0.24,
          gravity: 0
        });
      }
    }

    /**
     * 发射二次贝塞尔曲线追踪魔法彗星（从魔杖顶端飞向怪物，带水墨与星辉双色粒子拖尾）
     */
    spawnSpellProjectile({ sx, sy, tx, ty, theme = 'gold', onImpact }) {
      const midX = (sx + tx) * 0.5;
      const midY = Math.min(sy, ty) - 64 - Math.random() * 26;
      this.projectiles.push({
        sx,
        sy,
        cx: midX,
        cy: midY,
        tx,
        ty,
        x: sx,
        y: sy,
        t: 0,
        duration: 0.44,
        theme,
        trail: [],
        onImpact
      });
    }

    spawnBurst(x, y, theme = 'gold', count = 20) {
      const palettes = {
        gold: ['#FFE680', '#F8B84E', '#FFFDF0', '#543822'],
        cyan: ['#9CF6FF', '#53C7E0', '#FFE885', '#FFFFFF'],
        sakura: ['#FFB7D5', '#FF7EB3', '#FFF0F6', '#FFE49E'],
        violet: ['#DFB8FF', '#A36BFF', '#F7EEFF', '#FFE699'],
        crimson: ['#FF9E80', '#E05A47', '#FFD57E'],
        emerald: ['#A7F5B8', '#52B778', '#FFF2A6']
      };
      const cols = palettes[theme] || palettes.gold;

      this.rings.push({
        x,
        y,
        r: 6,
        maxR: 54,
        color: cols[0],
        life: 0,
        maxLife: 0.36
      });

      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const spd = 55 + Math.random() * 135;
        this.particles.push({
          kind: i % 2 === 0 ? 'star' : 'circle',
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          r: 3.2 + Math.random() * 4.5,
          color: cols[i % cols.length],
          life: 0,
          maxLife: 0.42 + Math.random() * 0.28,
          gravity: 165
        });
      }
    }

    /**
     * 星盘共鸣金色闪电光束 + 飞向小法师魔杖的魔力光球
     */
    spawnResonanceArc(x1, y1, x2, y2, staffX, staffY, onArrive) {
      this.arcs.push({ x1, y1, x2, y2, life: 0, maxLife: 0.38 });
      this.spawnBurst(x1, y1, 'cyan', 10);
      this.spawnBurst(x2, y2, 'cyan', 10);
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      this.spawnSpellProjectile({
        sx: mx,
        sy: my,
        tx: staffX,
        ty: staffY,
        theme: 'cyan',
        onImpact: onArrive
      });
    }

    /**
     * 树屋炼金：药水倾倒液滴流 + 坩埚沸腾气泡
     */
    spawnPotionStream(sx, sy, tx, ty, color = '#FF6B7A') {
      for (let i = 0; i < 14; i++) {
        const delay = i * 0.018;
        this.particles.push({
          kind: 'circle',
          x: sx + (Math.random() - 0.5) * 8,
          y: sy + (Math.random() - 0.5) * 6,
          vx: (tx - sx) * (1.8 + Math.random() * 0.4),
          vy: (ty - sy) * 1.4 - 35,
          r: 4 + Math.random() * 3.5,
          color,
          delay,
          life: 0,
          maxLife: 0.44,
          gravity: 280
        });
      }
    }

    spawnCauldronBubble(x, y, color = '#B9F6CA') {
      this.particles.push({
        kind: 'bubble',
        x: x + (Math.random() - 0.5) * 52,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 14,
        vy: -22 - Math.random() * 26,
        r: 3.5 + Math.random() * 5,
        color,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.4,
        gravity: -8
      });
    }

    spawnFloatText(x, y, text, color = '#FFE57F', size = 18) {
      this.floatTexts.push({
        x,
        y,
        text,
        color,
        size,
        life: 0,
        maxLife: 0.88
      });
    }

    update(dt) {
      this.time += dt;

      // 1. 追踪飞弹
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.t += dt / p.duration;
        const t = Math.min(1, p.t);
        const inv = 1 - t;
        p.x = inv * inv * p.sx + 2 * inv * t * p.cx + t * t * p.tx;
        p.y = inv * inv * p.sy + 2 * inv * t * p.cy + t * t * p.ty;
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 9) p.trail.shift();

        if (Math.random() < 0.85) {
          this.particles.push({
            kind: 'star',
            x: p.x + (Math.random() - 0.5) * 8,
            y: p.y + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.5) * 32,
            vy: (Math.random() - 0.5) * 32,
            r: 2.5 + Math.random() * 3,
            color:
              p.theme === 'cyan'
                ? '#8CF4FF'
                : p.theme === 'sakura'
                ? '#FFB2D2'
                : p.theme === 'violet'
                ? '#D6A8FF'
                : '#FFE37E',
            life: 0,
            maxLife: 0.26,
            gravity: 20
          });
        }

        if (p.t >= 1) {
          this.projectiles.splice(i, 1);
          this.spawnBurst(p.tx, p.ty, p.theme, 22);
          if (p.onImpact) p.onImpact();
        }
      }

      // 2. 粒子池
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        if (pt.delay && pt.delay > 0) {
          pt.delay -= dt;
          continue;
        }
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.vy += (pt.gravity || 0) * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }

      // 3. 扩散波纹环
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const rg = this.rings[i];
        rg.life += dt;
        if (rg.life >= rg.maxLife) this.rings.splice(i, 1);
      }

      // 4. 共鸣电弧
      for (let i = this.arcs.length - 1; i >= 0; i--) {
        const a = this.arcs[i];
        a.life += dt;
        if (a.life >= a.maxLife) this.arcs.splice(i, 1);
      }

      // 5. 飘字
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.life += dt;
        ft.y -= 34 * dt;
        if (ft.life >= ft.maxLife) this.floatTexts.splice(i, 1);
      }
    }

    /**
     * 连击旋转金色魔导法阵（绘于小法师脚下）
     */
    drawComboAura(ctx, x, y, combo, opts = {}) {
      if (combo < 2) return;
      // 法阵等级：2 连击 Lv1，3 连击点亮第二环 Lv2，5 连击点亮第三环 Lv3
      const level = opts.level || (combo >= 5 ? 3 : combo >= 3 ? 2 : 1);
      const flash = Math.max(0, Math.min(1, opts.flash || 0));
      if (level >= 2) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, 0.38);
        for (let lv = 2; lv <= level; lv++) {
          ctx.save();
          ctx.rotate(-this.time * (1.2 + lv * 0.4));
          const rr = 44 + Math.min(14, combo * 2) + (lv - 1) * 14 + flash * 10;
          ctx.strokeStyle = lv >= 3 ? `rgba(140, 244, 255, ${0.7 + flash * 0.3})` : `rgba(255, 236, 150, ${0.66 + flash * 0.34})`;
          ctx.lineWidth = 2.2 + flash * 3;
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, Math.PI * 2);
          ctx.stroke();
          // 环上符文刻点
          ctx.fillStyle = ctx.strokeStyle;
          for (let k = 0; k < 8; k++) {
            const a = (Math.PI * 2 * k) / 8;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 2.6 + flash * 2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.38);
      ctx.rotate(this.time * 1.9);
      const radius = 44 + Math.min(14, combo * 2);
      ctx.strokeStyle = 'rgba(255, 222, 112, 0.78)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 245, 196, 0.62)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const nx = Math.cos(a) * (radius - 7);
        const ny = Math.sin(a) * (radius - 7);
        if (i === 0) ctx.moveTo(nx, ny);
        else ctx.lineTo(nx, ny);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    render(ctx) {
      // 波纹环
      for (const rg of this.rings) {
        const p = rg.life / rg.maxLife;
        const r = rg.r + (rg.maxR - rg.r) * (1 - Math.pow(1 - p, 2));
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 3 * (1 - p) + 1;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 共鸣闪电光弧
      for (const a of this.arcs) {
        const alpha = 1 - a.life / a.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#FFF3A1';
        ctx.shadowColor = '#5FE3FF';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(a.x1, a.y1);
        const steps = 6;
        for (let s = 1; s < steps; s++) {
          const t = s / steps;
          const jx = (Math.random() - 0.5) * 16;
          const jy = (Math.random() - 0.5) * 16;
          ctx.lineTo(a.x1 + (a.x2 - a.x1) * t + jx, a.y1 + (a.y2 - a.y1) * t + jy);
        }
        ctx.lineTo(a.x2, a.y2);
        ctx.stroke();
        ctx.restore();
      }

      // 粒子
      for (const pt of this.particles) {
        if (pt.delay && pt.delay > 0) continue;
        const p = pt.life / pt.maxLife;
        const alpha = 1 - p * p;
        const r = pt.r * (pt.kind === 'bubble' ? 0.8 + p * 0.5 : 1 - p * 0.45);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        if (pt.kind === 'star') {
          ctx.fillStyle = pt.color;
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.life * 6);
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const a = (Math.PI * 0.5) * k;
            ctx.lineTo(Math.cos(a) * r * 1.45, Math.sin(a) * r * 1.45);
            ctx.lineTo(Math.cos(a + Math.PI * 0.25) * r * 0.5, Math.sin(a + Math.PI * 0.25) * r * 0.5);
          }
          ctx.closePath();
          ctx.fill();
        } else if (pt.kind === 'bubble') {
          ctx.strokeStyle = pt.color;
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(0.5, r), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 追踪飞弹
      for (const p of this.projectiles) {
        if (p.trail.length > 1) {
          ctx.save();
          for (let i = 1; i < p.trail.length; i++) {
            const ratio = i / p.trail.length;
            ctx.strokeStyle =
              p.theme === 'cyan'
                ? `rgba(118, 240, 255, ${ratio * 0.78})`
                : p.theme === 'sakura'
                ? `rgba(255, 152, 198, ${ratio * 0.82})`
                : p.theme === 'violet'
                ? `rgba(196, 140, 255, ${ratio * 0.82})`
                : `rgba(255, 214, 98, ${ratio * 0.8})`;
            ctx.lineWidth = ratio * 9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
            ctx.lineTo(p.trail[i].x, p.trail[i].y);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 水墨外环 + 璀璨金核
        ctx.save();
        const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 16);
        if (p.theme === 'cyan') {
          grad.addColorStop(0, '#FFFFFF');
          grad.addColorStop(0.45, '#7CF2FF');
          grad.addColorStop(1, 'rgba(56, 178, 214, 0)');
        } else if (p.theme === 'sakura') {
          grad.addColorStop(0, '#FFF7FB');
          grad.addColorStop(0.45, '#FF8EC0');
          grad.addColorStop(1, 'rgba(235, 100, 160, 0)');
        } else if (p.theme === 'violet') {
          grad.addColorStop(0, '#FBF5FF');
          grad.addColorStop(0.45, '#C48CFF');
          grad.addColorStop(1, 'rgba(138, 82, 232, 0)');
        } else {
          grad.addColorStop(0, '#FFFDF5');
          grad.addColorStop(0.45, '#FFD966');
          grad.addColorStop(1, 'rgba(72, 48, 28, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 飘字
      for (const ft of this.floatTexts) {
        const p = ft.life / ft.maxLife;
        const scale = p < 0.18 ? 0.6 + (p / 0.18) * 0.65 : 1.25 - p * 0.25;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - Math.pow(p, 2));
        ctx.translate(ft.x, ft.y);
        ctx.scale(scale, scale);
        ctx.font = `900 ${ft.size}px "Songti SC", "PingFang SC", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#382212';
        ctx.strokeText(ft.text, 0, 0);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, 0, 0);
        ctx.restore();
      }
    }
  }

  const exported = { Camera2D, VfxSystem };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.cameraAndVfx = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
