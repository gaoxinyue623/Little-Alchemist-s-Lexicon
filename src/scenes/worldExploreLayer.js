/**
 * 大世界探索趣味层 (worldExploreLayer.js)
 * - 轻量环境动效：秘境路标冒星光（在 WorldMapScene 图腾内绘制）、木桥落叶、溪谷萤火虫、装饰物微光提示
 * - 点击非关卡装饰物：小法师跑过去 -> 童谣 / 知识点（低龄段：图片 + 语音 + 极短字幕；中高龄段：短文字）
 * - 每日一处"迷雾小径"：1 题轻量事件，只奖励星辉碎片，不奖励 / 不消耗体力，每天仅结算一次
 * - 全部随机以日期为种子（见 data/worldExploreConfig.js），同一天刷新结果不变
 * - 性能：环境动效全部为无分配的确定性正弦动画，点击只切换状态，不创建大批粒子
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const ui = mods.storybookUi || require('../ui/storybookUi');
  const cfgMod = mods.worldExploreConfig || require('../../data/worldExploreConfig');
  const { EXPLORE, getDailyPlan, seededRandom, formatLine } = cfgMod;

  const RUN_SPEED = 160; // 小法师小跑速度（世界像素/秒）
  const STAY_SECONDS = 2.8; // 到达装饰物后停留展示反馈的时长
  const DECO_TAP_RADIUS = 30;
  const FOG_TAP_RADIUS = 36;

  class WorldExploreLayer {
    constructor(scene) {
      this.scene = scene;
      this.app = scene.app;
      this.plan = null;
      this.planKey = '';
      this.detour = null; // { rx, ry, phase: 'go'|'stay'|'back', stayT, onArrive }
      this.bubble = null; // { junior, icon, caption, text, timer }
      this.decoTaps = {};
      this.fogEvent = null; // { spot, q, picked, result }
      this.time = 0;
    }

    refreshPlan() {
      const key = this.app.storage.getTodayKey();
      if (key !== this.planKey || !this.plan) {
        this.planKey = key;
        this.plan = getDailyPlan(key);
        this.decoTaps = {};
      }
      return this.plan;
    }

    getHighlight(regionId, gender) {
      const plan = this.refreshPlan();
      const hl = plan.highlights[regionId] || plan.highlights.all;
      if (!hl) return '';
      return formatLine(hl.text, { spark: gender === 'boy' ? '星尘' : '星露' });
    }

    get controlsMage() {
      return Boolean(this.detour);
    }

    cancelDetour() {
      this.detour = null;
      this.bubble = null;
    }

    _pt(rx, ry, wf) {
      return this.scene._normToWorld(rx, ry, wf);
    }

    /** 地图点击：迷雾小径优先，其次装饰物；返回 true 表示已处理 */
    handleTap(worldPt, wf) {
      if (this.fogEvent) return true;
      const plan = this.refreshPlan();
      const fs = plan.fogSpot;
      const fp = this._pt(fs.rx, fs.ry, wf);
      if (Math.hypot(worldPt.x - fp.x, worldPt.y - fp.y) <= FOG_TAP_RADIUS) {
        const de = this.app.storage.getDailyExplore();
        if (de.fogDone) {
          this.app.showToast(EXPLORE.texts.fogDoneToast, 2.4);
          if (this.app.audio) this.app.audio.playTap();
          return true;
        }
        this._goTo(fs.rx, fs.ry + 0.014, () => this._openFog());
        return true;
      }
      for (const d of EXPLORE.decorations) {
        const p = this._pt(d.rx, d.ry, wf);
        if (Math.hypot(worldPt.x - p.x, worldPt.y - p.y) <= DECO_TAP_RADIUS) {
          this._goTo(d.rx, d.ry + 0.022, () => this._showDecoFeedback(d));
          return true;
        }
      }
      return false;
    }

    _goTo(rx, ry, onArrive) {
      this.detour = { rx, ry, phase: 'go', stayT: 0, onArrive };
      this.bubble = null;
      if (this.app.audio) this.app.audio.playTap();
    }

    /** 由 WorldMapScene.update 在非飞行状态下调用；anchor 为当前秘境站位世界坐标 */
    updateMage(dt, wf, anchor) {
      const d = this.detour;
      if (!d) return;
      const mage = this.scene.mage;
      mage.setFlying(false);
      if (d.phase === 'stay') {
        const p = this._pt(d.rx, d.ry, wf);
        mage.x = p.x;
        mage.y = p.y;
        mage.setWalking(false);
        if (!this.fogEvent) {
          d.stayT -= dt;
          if (d.stayT <= 0) d.phase = 'back';
        }
        return;
      }
      const target = d.phase === 'go' ? this._pt(d.rx, d.ry, wf) : anchor;
      const dx = target.x - mage.x;
      const dy = target.y - mage.y;
      const dist = Math.hypot(dx, dy);
      const step = RUN_SPEED * dt;
      if (dist <= step || dist < 0.5) {
        mage.x = target.x;
        mage.y = target.y;
        mage.setWalking(false);
        if (d.phase === 'go') {
          d.phase = 'stay';
          d.stayT = STAY_SECONDS;
          if (d.onArrive) d.onArrive();
        } else {
          this.detour = null;
        }
        return;
      }
      mage.x += (dx / dist) * step;
      mage.y += (dy / dist) * step;
      if (Math.abs(dx) > 1) mage.setFacing(dx < 0 ? -1 : 1);
      mage.setWalking(true);
    }

    _showDecoFeedback(d) {
      const { storage, audio, vfx } = this.app;
      const plan = this.refreshPlan();
      const profile = storage.loadProfile();
      const n = this.decoTaps[d.id] || 0;
      this.decoTaps[d.id] = n + 1;
      const idx = (plan.decoOffsets[d.id] || 0) + n;
      const mage = this.scene.mage;
      if (profile.ageTier === 'junior') {
        const entry = d.junior[idx % d.junior.length];
        this.bubble = { junior: true, icon: d.icon, caption: entry.caption, timer: STAY_SECONDS };
        if (audio && audio.speakPraise) audio.speakPraise(entry.voice);
      } else {
        const list =
          d[profile.ageTier] ||
          (profile.ageTier === 'upper' ? (d.middle || []).concat(d.senior || []) : d.middle);
        this.bubble = { junior: false, text: list[idx % list.length], timer: STAY_SECONDS };
        if (audio) audio.playTap();
      }
      mage.playWin();
      if (vfx) vfx.spawnBurst(mage.x, mage.y - 58, 'gold', 6);
    }

    // ---------------- 迷雾小径 ----------------
    _pickFogQuestion(spot) {
      const { storage, gameEngine } = this.app;
      const profile = storage.loadProfile();
      const rng = seededRandom(this.planKey, `fogq:${profile.ageTier}`);
      const origRandom = Math.random;
      let list = [];
      try {
        // 以日期种子临时接管随机，保证当天首次出题可复现；出题后立即持久化
        Math.random = rng;
        list = gameEngine.getQuizRound({ subject: spot.subject, ageTier: profile.ageTier, count: 1, questionStyle: 'choice' });
      } finally {
        Math.random = origRandom;
      }
      const raw = list && list[0];
      if (!raw) return null;
      const q = {
        id: raw.id,
        subject: raw.subject,
        ageTier: raw.ageTier || profile.ageTier,
        qType: raw.qType,
        prompt: raw.prompt || raw.stem || '',
        stem: raw.prompt || raw.stem || '',
        options: raw.options.slice(),
        answerIndex: raw.answerIndex,
        answerText: raw.answerText,
        explain: raw.explain || raw.explanation || '',
        explanation: raw.explain || raw.explanation || ''
      };
      storage.saveDailyFogQuestion(q);
      return q;
    }

    _openFog() {
      const { storage } = this.app;
      const plan = this.refreshPlan();
      const de = storage.getDailyExplore();
      if (de.fogDone) {
        this.app.showToast(EXPLORE.texts.fogDoneToast, 2.4);
        return;
      }
      const q = de.fogQuestion || this._pickFogQuestion(plan.fogSpot);
      if (!q) {
        this.app.showToast('迷雾太浓了，稍后再来看看');
        return;
      }
      this.fogEvent = { spot: plan.fogSpot, q, picked: -1, result: null };
    }

    answerFog(optIdx) {
      const fe = this.fogEvent;
      if (!fe || fe.result) return;
      const { storage, audio, vfx } = this.app;
      const correct = optIdx === fe.q.answerIndex;
      storage.recordAnswer({ question: fe.q, isCorrect: correct, isReviewMode: false });
      const res = storage.completeDailyFog({
        correct,
        rewardCorrect: EXPLORE.fogReward.correct,
        rewardTry: EXPLORE.fogReward.tryAgain
      });
      fe.picked = optIdx;
      fe.result = { correct, gained: res.gained, total: res.total };
      const line = formatLine(correct ? EXPLORE.texts.fogCorrect : EXPLORE.texts.fogWrong, { n: res.gained });
      fe.result.line = line;
      if (audio) {
        if (correct) audio.playMatch();
        else audio.playTap();
        if (storage.loadProfile().ageTier === 'junior' && audio.speakPraise) audio.speakPraise(line);
      }
      const mage = this.scene.mage;
      if (correct) mage.playWin();
      if (vfx) vfx.spawnBurst(mage.x, mage.y - 50, correct ? 'gold' : 'cyan', 10);
    }

    closeFog() {
      this.fogEvent = null;
      if (this.detour && this.detour.phase === 'stay') this.detour.phase = 'back';
    }

    update(dt) {
      this.time += dt;
      if (this.bubble && this.bubble.timer > 0) {
        this.bubble.timer -= dt;
        if (this.bubble.timer <= 0) this.bubble = null;
      }
    }

    // ---------------- 渲染：地表层（世界坐标） ----------------
    renderGround(ctx, wf) {
      const t = this.time;
      const plan = this.refreshPlan();

      // 1. 溪谷萤火虫（确定性正弦轨迹 + 呼吸闪烁）
      const glen = this._pt(0.70, 0.70, wf);
      for (let i = 0; i < 9; i++) {
        const fx = glen.x + Math.sin(t * 0.7 * (1 + i * 0.13) + i * 1.7) * 54;
        const fy = glen.y - 8 + Math.cos(t * 0.9 * (1 + i * 0.11) + i) * 28;
        const blink = Math.max(0, Math.sin(t * 2.6 + i * 2.1));
        ctx.globalAlpha = 0.18 + blink * 0.3;
        ctx.fillStyle = '#FFF6A0';
        ctx.beginPath();
        ctx.arc(fx, fy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.45 + blink * 0.55;
        ctx.fillStyle = '#FFFDE0';
        ctx.beginPath();
        ctx.arc(fx, fy, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 2. 木桥落叶（两座桥各 4 片秋叶缓缓飘落）
      const bridges = [this._pt(0.39, 0.49, wf), this._pt(0.34, 0.62, wf)];
      const leafCols = ['#E8A040', '#D9702E', '#F2C14E', '#C9572A'];
      bridges.forEach((bp, bi) => {
        for (let i = 0; i < 4; i++) {
          const p = (t * 0.32 + i / 4 + bi * 0.13) % 1;
          const lx = bp.x - 14 + i * 9 + Math.sin(t * 2 + i + bi) * 6;
          const ly = bp.y - 30 + p * 36;
          ctx.save();
          ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
          ctx.translate(lx, ly);
          ctx.rotate(Math.sin(t * 3 + i) * 0.9);
          ctx.fillStyle = leafCols[(i + bi) % leafCols.length];
          ctx.beginPath();
          ctx.moveTo(-4, 0);
          ctx.quadraticCurveTo(0, -2.4, 4, 0);
          ctx.quadraticCurveTo(0, 2.4, -4, 0);
          ctx.fill();
          ctx.restore();
        }
      });

      // 3. 装饰物微光提示（提示"这里可以点"）
      for (const d of EXPLORE.decorations) {
        const p = this._pt(d.rx, d.ry, wf);
        const tw = 0.5 + Math.sin(t * 2.4 + d.rx * 20) * 0.5;
        this._drawSparkle(ctx, p.x, p.y - 4, 3 + tw * 2.5, 0.35 + tw * 0.5);
      }

      // 4. 今日迷雾小径 / 蛋仔惊喜盲盒
      const fs = plan.fogSpot;
      const fp = this._pt(fs.rx, fs.ry, wf);
      const done = this.app.storage.getDailyExplore().fogDone;
      const isEggy = ui.isEggyStyle && ui.isEggyStyle();
      ctx.save();
      if (isEggy) {
        const hop = done ? 0 : Math.abs(Math.sin(t * 3.8)) * 4.5;
        ctx.globalAlpha = done ? 0.55 : 1;
        ctx.fillStyle = 'rgba(42, 72, 138, 0.22)';
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y + 8, 15, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(fp.x, fp.y - hop);
        ctx.rotate(done ? 0 : Math.sin(t * 4.5) * 0.08);
        ui.roundRectPath(ctx, -12, -10, 24, 18, 5);
        ctx.fillStyle = done ? '#B8C4D8' : '#FFE04A';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();
        // 丝带十字与蝴蝶结
        ctx.fillStyle = done ? '#8A96AC' : '#FF66A2';
        ctx.fillRect(-2.5, -10, 5, 18);
        ui.roundRectPath(ctx, -13.5, -13, 27, 6, 3);
        ctx.fill();
        ctx.stroke();
        if (!done) {
          ctx.beginPath();
          ctx.ellipse(-5, -15, 5, 3, -0.35, 0, Math.PI * 2);
          ctx.ellipse(5, -15, 5, 3, 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      } else {
        ctx.globalAlpha = done ? 0.35 : 0.8;
        for (let k = 0; k < 3; k++) {
          const a = t * (0.6 + k * 0.25) + k * 2.1;
          const mx = fp.x + Math.cos(a) * 9;
          const my = fp.y + Math.sin(a) * 4;
          const mg = ctx.createRadialGradient(mx, my, 2, mx, my, 26 - k * 4);
          mg.addColorStop(0, 'rgba(236, 240, 250, 0.85)');
          mg.addColorStop(1, 'rgba(236, 240, 250, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.ellipse(mx, my, 26 - k * 4, (26 - k * 4) * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (!done) {
          ctx.strokeStyle = 'rgba(160, 140, 220, 0.75)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 4]);
          ctx.lineDashOffset = -t * 18;
          ctx.beginPath();
          ctx.ellipse(fp.x, fp.y, 22, 10, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.globalAlpha = 1;
      const tag = done
        ? (isEggy ? '已拆盲盒' : EXPLORE.texts.fogDoneTag)
        : (isEggy ? '惊喜盲盒' : EXPLORE.texts.fogTag);
      ctx.font = isEggy ? '800 9.5px "PingFang SC", sans-serif' : '900 9.5px "Songti SC", "PingFang SC", serif';
      const tagW = ctx.measureText(tag).width + 14;
      ui.roundRectPath(ctx, fp.x - tagW * 0.5, fp.y - 33 + Math.sin(t * 2.2) * 2, tagW, 16, 8);
      ctx.fillStyle = done ? 'rgba(80, 70, 60, 0.7)' : (isEggy ? '#FF629A' : 'rgba(86, 66, 140, 0.9)');
      ctx.fill();
      if (isEggy) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFDF5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, fp.x, fp.y - 25 + Math.sin(t * 2.2) * 2);
      ctx.restore();
    }

    _drawSparkle(ctx, x, y, r, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#FFF3B0';
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.28, y - r * 0.28);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x + r * 0.28, y + r * 0.28);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r * 0.28, y + r * 0.28);
      ctx.lineTo(x - r, y);
      ctx.lineTo(x - r * 0.28, y - r * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /** 小法师头顶反馈气泡（世界坐标） */
    renderBubble(ctx) {
      const b = this.bubble;
      if (!b) return;
      const mage = this.scene.mage;
      const appear = Math.min(1, (STAY_SECONDS - b.timer) / 0.18);
      const fade = Math.min(1, b.timer / 0.3);
      ctx.save();
      ctx.globalAlpha = Math.min(appear, fade);
      const cx = mage.x;
      const by = mage.y - 96;
      if (b.junior) {
        // 低龄段：大图标 + 极短字幕（配合语音）
        const bw = 78;
        const bh = 68;
        ctx.translate(cx, by);
        const pop = 0.7 + 0.3 * appear;
        ctx.scale(pop, pop);
        ui.roundRectPath(ctx, -bw * 0.5, -bh, bw, bh, 14);
        ctx.fillStyle = 'rgba(255, 250, 236, 0.97)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#4B321C';
        ctx.stroke();
        ui.drawIcon(ctx, b.icon, -19, -bh + 6, 38, 38);
        ctx.font = '900 11px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#382210';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.caption, 0, -12);
      } else {
        // 中高龄段：短文字
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        const maxW = 190;
        const tw = Math.min(maxW, ctx.measureText(b.text).width);
        const lines = ctx.measureText(b.text).width > maxW ? 2 : 1;
        const bw = tw + 20;
        const bh = 10 + lines * 15;
        ui.roundRectPath(ctx, cx - bw * 0.5, by - bh, bw, bh, 10);
        ctx.fillStyle = 'rgba(255, 250, 236, 0.96)';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#4B321C';
        ctx.stroke();
        ui.drawWrappedText(ctx, b.text, cx, by - bh + 6, maxW, 15, {
          font: '800 10.5px "Songti SC", "PingFang SC", serif',
          color: '#382210',
          maxLines: 2,
          align: 'center'
        });
      }
      ctx.restore();
    }

    // ---------------- 渲染：迷雾小径事件面板（屏幕坐标） ----------------
    renderScreen(ctx, hitZones, W, H) {
      const fe = this.fogEvent;
      if (!fe) return;
      const tx = EXPLORE.texts;
      const q = fe.q;
      const junior = this.app.storage.loadProfile().ageTier === 'junior';

      ctx.save();
      ctx.fillStyle = 'rgba(30, 24, 40, 0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      hitZones.add('fog-blocker', 0, 0, W, H, () => {});

      const pw = W - 40;
      const px = 20;
      ctx.save();
      ctx.font = '800 13px "Songti SC", "PingFang SC", serif';
      const promptLines = Math.min(4, Math.ceil(ctx.measureText(q.prompt).width / (pw - 40)) || 1);
      ctx.restore();
      const promptH = promptLines * 18;
      const optH = 38;
      const optGap = 8;
      const nOpt = q.options.length;
      const resultH = fe.result ? 96 : 40;
      const ph = 66 + promptH + 12 + nOpt * (optH + optGap) + resultH + 14;
      const py = Math.max(20, (H - ph) * 0.5);

      ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);
      ctx.font = '900 17px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#3A2650';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(ui.isEggyStyle && ui.isEggyStyle() ? '派对岛惊喜盲盒问答' : fe.spot.name, W * 0.5, py + 14);
      ctx.font = '700 10.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#6A5A80';
      ctx.fillText(ui.t(tx.fogSubtitle), W * 0.5, py + 38);

      ui.drawWrappedText(ctx, q.prompt, px + 20, py + 60, pw - 40, 18, {
        font: '800 13px "Songti SC", "PingFang SC", serif',
        color: '#2E1E12',
        maxLines: 4
      });

      let oy = py + 66 + promptH + 6;
      q.options.forEach((opt, i) => {
        const ox = px + 18;
        const ow = pw - 36;
        let label = String(opt);
        ctx.font = '800 12.5px "Songti SC", "PingFang SC", serif';
        while (label.length > 2 && ctx.measureText(label).width > ow - 30) label = label.slice(0, -2) + '…';
        if (!fe.result) {
          ui.drawGoldButton(ctx, ox, oy, ow, optH, label, { secondary: true, fontSize: 12.5, rawLabel: true });
          hitZones.add(`fog-opt-${i}`, ox, oy, ow, optH, () => this.answerFog(i));
        } else {
          const isAns = i === q.answerIndex;
          const isPicked = i === fe.picked;
          ui.roundRectPath(ctx, ox, oy, ow, optH, 12);
          ctx.fillStyle = isAns ? 'rgba(120, 200, 140, 0.9)' : isPicked ? 'rgba(220, 170, 150, 0.85)' : 'rgba(230, 216, 190, 0.7)';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = '#4B321C';
          ctx.stroke();
          ctx.fillStyle = '#2E1E12';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, ox + ow * 0.5, oy + optH * 0.5);
        }
        oy += optH + optGap;
      });

      if (!fe.result) {
        const lw = 110;
        ui.drawGoldButton(ctx, W * 0.5 - lw * 0.5, oy + 2, lw, 32, tx.fogLater, { secondary: true, fontSize: 11.5 });
        hitZones.add('fog-later', W * 0.5 - lw * 0.5, oy + 2, lw, 32, () => {
          if (this.app.audio) this.app.audio.playTap();
          this.closeFog();
        });
        return;
      }

      const r = fe.result;
      let ry = oy + 2;
      if (junior) {
        ui.drawIcon(ctx, 'assets/ui/star-gem.png', px + 20, ry, 26, 26);
      }
      ctx.font = '900 12.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = r.correct ? '#2F7A45' : '#6A4A2A';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(ui.t(r.line), px + (junior ? 52 : 20), ry + 5);
      ry += 28;
      if (!junior && q.explain) {
        ui.drawWrappedText(ctx, q.explain, px + 20, ry, pw - 40, 14, {
          font: '700 10.5px "Songti SC", "PingFang SC", serif',
          color: '#4A3A2A',
          maxLines: 1
        });
      }
      ctx.font = '700 10px "PingFang SC", sans-serif';
      ctx.fillStyle = '#7A6040';
      ctx.textAlign = 'right';
      ctx.fillText(formatLine(tx.fogTotal, { total: r.total }), px + pw - 20, ry + 16);

      const cw = 128;
      const cy = py + ph - 46;
      ui.drawGoldButton(ctx, W * 0.5 - cw * 0.5, cy, cw, 36, tx.fogClose, { fontSize: 13 });
      hitZones.add('fog-close', W * 0.5 - cw * 0.5, cy, cw, 36, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.closeFog();
      });
    }
  }

  const exported = { WorldExploreLayer };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.worldExploreLayer = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
