/**
 * 秘境专属无尽云途闯关地图场景 (RegionMapScene)
 * - 每个秘境拥有独立 2.5D 主题地形图、八大领域专属环境动效与「看不到尽头、随进度无限向上生长」的无尽蜿蜒山径
 * - 随海拔攀升天色自然演化（晨曦山谷 -> 流云金霞 -> 璀璨星穹），顶端山径隐入动态呼吸云海
 * - 关卡节点配备玩法微缩角标、前沿召唤星柱与每 5 关一章的云纹里程碑横幅
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const bridge = mods.bridge || require('../platform/bridge');
  const ui = mods.storybookUi || require('../ui/storybookUi');
  const eggyArt = mods.eggyWorldArt || require('../ui/eggyWorldArt');
  const themeCfg = mods.themeEditionConfig || require('../../data/themeEditionConfig');
  const stageCampaign = mods.stageCampaign || require('../../utils/stageCampaign');
  const mindPuzzles = mods.mindPuzzles || require('../../utils/mindPuzzles');
  const stageEventCfg = mods.stageEventConfig || require('../../data/stageEventConfig');
  const { MagePuppetRig } = mods.actors || require('../actors/magePuppet');
  const livingMapFx = mods.livingMapFx || require('./livingMapFx');

  const STAGE_STEP_Y = 114;
  const HORIZON_CLOUD_H = 196;
  const BOT_PAD = 84;

  class RegionMapScene {
    constructor(app) {
      this.app = app;
      this.regionId = 'english';
      this.campaign = stageCampaign.getRegionCampaign('english');
      this.selectedStageIdx = 1;
      this.currentNodeIdx = 1;
      this.pathQueue = [];
      this.mage = new MagePuppetRig('girl');
      this.mage.scale = 0.37;
      this.time = 0;
      this.lanternEvent = null; // 迷路灯笼精 1 题绕路面板状态
      this.gridMenuOpen = false; // 科目专属【方格题阵】快捷选关抽屉状态

      // 连续延展地图垂直滚动与惯性状态（1~10 关自下而上无缝铺开）
      this.scrollY = 0;
      this.targetScrollY = 0;
      this.dragging = false;
      this.dragMoved = false;
      this.dragStartY = 0;
      this.dragStartScrollY = 0;
      this.lastDragY = 0;
      this.dragVelY = 0;

      this.particles = Array.from({ length: 16 }, (_, i) => ({
        rx: (i * 0.17 + 0.08) % 0.92 + 0.04,
        ry: (i * 0.23 + 0.11) % 0.84 + 0.08,
        phase: i * 1.15,
        speed: 0.015 + (i % 4) * 0.006,
        size: 2.2 + (i % 3) * 1.1
      }));

      this.leaves = Array.from({ length: 18 }, (_, i) => ({
        rx: (i * 0.19 + 0.05) % 0.94,
        ry: (i * 0.13 + 0.04) % 0.90,
        phase: i * 1.37,
        vx: 0.024 + (i % 4) * 0.009,
        vy: 0.028 + (i % 3) * 0.008,
        size: 4.5 + (i % 3) * 1.6
      }));
      this.ambientTaps = new livingMapFx.AmbientTapLayer();

      // 预加载八大科目各自完全独立的 2.5D 厚涂主题地图
      for (const rid of ['english', 'math', 'general', 'life', 'science', 'logic', 'art', 'all']) {
        bridge.loadImage(`assets/art/map-${rid}.jpg`);
      }
    }

    _getDrawerHeight() {
      return 118 + this.app.runtime.safeBottom * 0.45;
    }

    _getMapRect() {
      const W = this.app.runtime.width;
      const H = this.app.runtime.height;
      const drawerH = this._getDrawerHeight();
      return { x: 0, y: 0, w: W, h: Math.max(400, H - drawerH) };
    }

    _getUnlockedStage() {
      const profile = this.app.storage.loadProfile();
      const summary = this.app.storage.getRegionProgressSummary(profile, this.regionId);
      return Math.max(1, summary.unlockedStage || 1);
    }

    _getStage(stageIndex) {
      return stageCampaign.getStageConfig(this.regionId, stageIndex);
    }

    _getVisibleStages(unlockedOverride) {
      const unlocked = unlockedOverride || this._getUnlockedStage();
      if (stageCampaign.getVisibleStages) {
        return stageCampaign.getVisibleStages(this.regionId, unlocked, 8);
      }
      return this.campaign.stages;
    }

    _getWorldHeight(mapRect, visibleCount) {
      const count = visibleCount || this._getVisibleStages().length;
      const topSafe = this.app.runtime.safeTop + 82;
      return Math.max(
        Math.round(mapRect.h * 1.85),
        topSafe + HORIZON_CLOUD_H + Math.max(1, count - 1) * STAGE_STEP_Y + BOT_PAD
      );
    }

    _getMaxScrollY(mapRect, visibleCount) {
      return Math.max(0, this._getWorldHeight(mapRect, visibleCount) - mapRect.h);
    }

    _clampScrollY(val, mapRect, visibleCount) {
      return Math.max(0, Math.min(this._getMaxScrollY(mapRect, visibleCount), val));
    }

    _stageToPoint(stage, mapRect, visibleCount) {
      const worldH = this._getWorldHeight(mapRect, visibleCount);
      return {
        x: mapRect.x + stage.rx * mapRect.w,
        y: worldH - BOT_PAD - (stage.index - 1) * STAGE_STEP_Y
      };
    }

    _focusStage(stageIndex, immediate = false) {
      const mapRect = this._getMapRect();
      const vis = this._getVisibleStages();
      const st = this._getStage(stageIndex);
      if (!st) return;
      const pt = this._stageToPoint(st, mapRect, vis.length);
      const desired = this._clampScrollY(pt.y - mapRect.h * 0.56, mapRect, vis.length);
      this.targetScrollY = desired;
      if (immediate) this.scrollY = desired;
    }

    enter(params = {}) {
      const { storage, audio, camera, vfx } = this.app;
      const profile = storage.loadProfile();
      this.regionId = params.regionId || profile.selectedSubject || 'english';
      storage.setSelectedSubject(this.regionId);
      if (ui.setActiveSubject) ui.setActiveSubject(this.regionId);
      this.campaign = stageCampaign.getRegionCampaign(this.regionId);
      const summary = storage.getRegionProgressSummary(profile, this.regionId);

      const targetIdx = params.focusStage
        ? Math.max(1, Math.min(summary.unlockedStage, params.focusStage))
        : summary.unlockedStage;

      this.selectedStageIdx = targetIdx;
      const vis = this._getVisibleStages(summary.unlockedStage);
      this.currentNodeIdx = params.walkFromStage && params.walkFromStage !== targetIdx
        ? Math.max(1, Math.min(vis.length, params.walkFromStage))
        : targetIdx;

      this.mage.setGender(profile.gender);
      camera.reset();
      vfx.clear();
      this.dragging = false;
      this.dragMoved = false;
      this.dragVelY = 0;

      const mapRect = this._getMapRect();
      const startStage = this._getStage(this.currentNodeIdx);
      const startPt = this._stageToPoint(startStage, mapRect, vis.length);
      this.mage.x = startPt.x - 28;
      this.mage.y = startPt.y + 8;
      this.mage.setWalking(false);
      this.pathQueue = [];
      this.lanternEvent = null;
      this.gridMenuOpen = false;
      this._focusStage(this.currentNodeIdx, true);

      if (this.currentNodeIdx !== this.selectedStageIdx) {
        this._queueWalkToStage(this.selectedStageIdx);
      }

      if (audio) audio.playBgm('world');
    }

    _queueWalkToStage(targetIdx) {
      this.selectedStageIdx = targetIdx;
      this._focusStage(targetIdx, false);
      if (this.currentNodeIdx === targetIdx && this.pathQueue.length === 0) {
        this.mage.playCast();
        return;
      }
      const step = targetIdx > this.currentNodeIdx ? 1 : -1;
      const q = [];
      let cur = this.currentNodeIdx;
      while (cur !== targetIdx) {
        cur += step;
        q.push(cur);
      }
      this.pathQueue = q;
    }

    _getStageEvent(stageIndex) {
      const { storage } = this.app;
      const vis = this._getVisibleStages();
      return stageEventCfg.getStageEvent({
        dateKey: storage.getTodayKey(),
        regionId: this.regionId,
        stageIndex,
        stageModes: vis.map((s) => s.mode)
      });
    }

    _openLostLantern(stageIndex) {
      const { storage, gameEngine, audio } = this.app;
      if (storage.isLanternClaimed(this.regionId, stageIndex)) {
        this.app.showToast('已经帮这只小灯笼精指过路啦！');
        if (audio) audio.playTap();
        return;
      }
      const profile = storage.loadProfile();
      const dateKey = storage.getTodayKey();
      const rng = stageEventCfg.mulberry32(stageEventCfg.hashString(`${dateKey}|lantern_q|${this.regionId}|${stageIndex}|${profile.ageTier}`));
      const origRandom = Math.random;
      let list = [];
      try {
        Math.random = rng;
        list = gameEngine.getQuizRound({ subject: this.regionId, ageTier: profile.ageTier, count: 1, questionStyle: 'choice' });
      } finally {
        Math.random = origRandom;
      }
      const q = list && list[0];
      if (!q) {
        this.app.showToast('小灯笼精自己找到路飞走啦~');
        return;
      }
      this.lanternEvent = { stageIndex, q, picked: -1, result: null };
      if (audio) {
        audio.playTap();
        const ev = this._getStageEvent(stageIndex);
        const ep = stageEventCfg.getEventPresentation(ev, profile.ageTier);
        if (ep && ep.isJunior && ep.voice && audio.speakPraise) audio.speakPraise(ep.voice);
      }
    }

    _answerLostLantern(optIdx) {
      const le = this.lanternEvent;
      if (!le || le.result) return;
      const { storage, audio } = this.app;
      const ok = optIdx === le.q.answerIndex;
      const rew = stageEventCfg.STAGE_EVENTS.lanternReward;
      const coins = ok ? rew.correctCoins : rew.tryCoins;
      const res = storage.claimLanternReward({ regionId: this.regionId, stageIndex: le.stageIndex, coins });
      le.picked = optIdx;
      le.result = {
        ok,
        coins: res.coins,
        line: ok ? `灯笼精找到路啦！送你 +${res.coins} 魔力水晶` : `谢谢陪伴！灯笼精送你 +${res.coins} 魔力水晶`
      };
      if (audio) {
        if (ok) audio.playMatch();
        else audio.playTap();
      }
    }

    _renderLostLanternPanel(ctx, hitZones, W, H) {
      const le = this.lanternEvent;
      if (!le) return;
      const q = le.q;
      const profile = this.app.storage.loadProfile();
      const isJunior = profile.ageTier === 'junior';

      ctx.save();
      ctx.fillStyle = 'rgba(26, 18, 12, 0.6)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      hitZones.add('lantern-blocker', 0, 0, W, H, () => {});

      const pw = W - 40;
      const px = 20;
      const optH = 38;
      const optGap = 8;
      const ph = 136 + q.options.length * (optH + optGap) + (le.result ? 62 : 42);
      const py = Math.max(24, (H - ph) * 0.5);

      ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);
      ui.drawIcon(ctx, 'assets/ui/mana-crystal.png', px + 18, py + 14, 24, 24);
      ctx.font = '900 16px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#5A3410';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(ui.t('迷路灯笼精 · 绕路小事件'), px + 46, py + 16);

      ctx.font = '700 10.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#7A5A3A';
      ctx.fillText(ui.t('答 1 题送魔力水晶 · 不消耗体力 · 可随时直行闯关'), px + 20, py + 44);

      ui.drawWrappedText(ctx, q.prompt || q.stem || '', px + 20, py + 66, pw - 40, 18, {
        font: '800 13px "Songti SC", "PingFang SC", serif',
        color: '#2E1E12',
        maxLines: 3
      });

      let oy = py + 124;
      q.options.forEach((opt, i) => {
        const ox = px + 18;
        const ow = pw - 36;
        let label = String(opt);
        ctx.font = '800 12.5px "Songti SC", "PingFang SC", serif';
        while (label.length > 2 && ctx.measureText(label).width > ow - 28) label = label.slice(0, -2) + '…';
        if (!le.result) {
          ui.drawGoldButton(ctx, ox, oy, ow, optH, label, { secondary: true, fontSize: 12.5, rawLabel: true });
          hitZones.add(`lantern-opt-${i}`, ox, oy, ow, optH, () => this._answerLostLantern(i));
        } else {
          const isAns = i === q.answerIndex;
          const isPicked = i === le.picked;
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

      if (!le.result) {
        const bw = 128;
        ui.drawGoldButton(ctx, W * 0.5 - bw * 0.5, oy + 4, bw, 34, '直行不绕路', { secondary: true, fontSize: 12 });
        hitZones.add('lantern-skip', W * 0.5 - bw * 0.5, oy + 4, bw, 34, () => {
          if (this.app.audio) this.app.audio.playTap();
          this.lanternEvent = null;
        });
      } else {
        ctx.font = '900 12.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = le.result.ok ? '#2F7A45' : '#7A4A1A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(ui.t(le.result.line), W * 0.5, oy + 4);
        const bw = 126;
        ui.drawGoldButton(ctx, W * 0.5 - bw * 0.5, oy + 26, bw, 34, isJunior ? '收下金币' : '收下并返回', { fontSize: 12.5 });
        hitZones.add('lantern-close', W * 0.5 - bw * 0.5, oy + 26, bw, 34, () => {
          if (this.app.audio) this.app.audio.playTap();
          this.lanternEvent = null;
        });
      }
    }

    _launchSelectedStage() {
      const { storage, audio } = this.app;
      const profile = storage.loadProfile();
      const summary = storage.getRegionProgressSummary(profile, this.regionId);
      if (this.selectedStageIdx > summary.unlockedStage) {
        this.app.showToast('先通关前序关卡即可解锁此试炼！');
        return;
      }
      const st = this._getStage(this.selectedStageIdx);
      if (!st) return;
      if (audio) audio.playTap();
      bridge.vibrate(true);

      this.app.startCampaignStage({
        regionId: this.regionId,
        stageIndex: st.index
      });
    }

    onPointerDown(x, y) {
      if (this.lanternEvent || this.gridMenuOpen) return;
      const mapRect = this._getMapRect();
      if (y <= mapRect.h) {
        this.dragging = true;
        this.dragMoved = false;
        this.dragStartY = y;
        this.lastDragY = y;
        this.dragStartScrollY = this.scrollY;
        this.dragVelY = 0;
      }
    }

    onPointerMove(x, y) {
      if (!this.dragging || this.lanternEvent || this.gridMenuOpen) return;
      const dy = y - this.dragStartY;
      if (Math.abs(dy) > 6) {
        this.dragMoved = true;
      }
      if (this.dragMoved) {
        const mapRect = this._getMapRect();
        this.dragVelY = (this.lastDragY - y) * 16;
        this.lastDragY = y;
        this.scrollY = this._clampScrollY(this.dragStartScrollY - dy, mapRect);
        this.targetScrollY = this.scrollY;
      }
    }

    onPointerUp(x, y) {
      const wasDrag = this.dragMoved;
      this.dragging = false;
      this.dragMoved = false;
      const mapRect = this._getMapRect();
      if (wasDrag) {
        this.targetScrollY = this._clampScrollY(this.scrollY + this.dragVelY * 0.2, mapRect);
        this.dragVelY = 0;
        return true;
      }
      if (this.lanternEvent || this.gridMenuOpen) return false;
      if (y > mapRect.h || y < this.app.runtime.safeTop + 74) return false;
      const { storage, audio } = this.app;
      const profile = storage.loadProfile();
      const summary = storage.getRegionProgressSummary(profile, this.regionId);
      const worldY = y + this.scrollY;

      const visibleStages = this._getVisibleStages(summary.unlockedStage);
      for (const st of visibleStages) {
        const pt = this._stageToPoint(st, mapRect, visibleStages.length);
        const radius = st.isBoss ? 34 : 28;
        if (Math.hypot(x - pt.x, worldY - pt.y) <= radius) {
          if (st.index > summary.unlockedStage) {
            if (audio) audio.playWrong();
            const prevStage = this._getStage(st.index - 1);
            this.app.showToast(`通关 ${prevStage ? prevStage.code : '前序关卡'} 后拨开迷雾解锁【${st.name}】`);
            return true;
          }
          if (audio) audio.playTap();
          bridge.vibrate(true);
          if (st.index === this.selectedStageIdx) {
            if (this.pathQueue.length > 0) {
              this.pathQueue.length = 0;
              this.mage.x = pt.x;
              this.mage.y = pt.y - 16;
              this.mage.setWalking(false);
            }
            this._launchSelectedStage();
          } else {
            this._queueWalkToStage(st.index);
          }
          return true;
        }
      }
      // 轻触秘境地形任意空白处，绽放当前科目专属灵动反馈（音符 / 齿轮 / 彩蝶 / 星涟）
      this.ambientTaps.spawn(x, worldY, this.regionId);
      if (audio) audio.playTap();
      return true;
    }

    onWheel(deltaY) {
      if (this.lanternEvent || this.gridMenuOpen) return;
      const mapRect = this._getMapRect();
      this.targetScrollY = this._clampScrollY(this.targetScrollY + deltaY * 0.85, mapRect);
    }

    update(dt) {
      this.time += dt;
      const mapRect = this._getMapRect();

      for (const p of this.particles) {
        p.ry += p.speed * dt;
        if (p.ry > 0.96) p.ry = 0.06;
      }

      const windGust = 0.7 + Math.sin(this.time * 1.1) * 0.45;
      for (const lf of this.leaves) {
        lf.rx += lf.vx * windGust * dt;
        lf.ry += lf.vy * dt;
        if (lf.rx > 1.06) lf.rx = -0.06;
        if (lf.ry > 0.98) {
          lf.ry = 0.02;
          lf.rx = (lf.rx + 0.37) % 0.95;
        }
      }

      const visCount = this._getVisibleStages().length;
      if (this.pathQueue.length > 0) {
        const nextIdx = this.pathQueue[0];
        const nextStage = this._getStage(nextIdx);
        const nextPt = this._stageToPoint(nextStage, mapRect, visCount);
        const goalX = nextPt.x - 28;
        const goalY = nextPt.y + 8;
        const dx = goalX - this.mage.x;
        const dy = goalY - this.mage.y;
        const dist = Math.hypot(dx, dy);
        const speed = Math.min(340, 195 + this.pathQueue.length * 24);

        if (Math.abs(dx) > 1.5) {
          this.mage.setFacing(dx < 0 ? -1 : 1);
        }
        this.mage.setFlying(true);

        if (dist <= speed * dt) {
          this.mage.x = goalX;
          this.mage.y = goalY;
          this.currentNodeIdx = nextIdx;
          this.pathQueue.shift();
          if (this.pathQueue.length === 0) {
            this.mage.setFlying(false);
            this.app.vfx.spawnBurst(nextPt.x, nextPt.y - 8, 'gold', 12);
          }
        } else {
          this.mage.x += (dx / dist) * speed * dt;
          this.mage.y += (dy / dist) * speed * dt;
        }
      } else {
        const anchorStage = this._getStage(this.currentNodeIdx);
        if (anchorStage) {
          const anchorPt = this._stageToPoint(anchorStage, mapRect, visCount);
          this.mage.x = anchorPt.x - 28;
          this.mage.y = anchorPt.y + 8;
        }
        this.mage.setFlying(false);
        this.mage.setWalking(false);
      }

      if (!this.dragging) {
        if (this.pathQueue.length > 0) {
          this.targetScrollY = this._clampScrollY(this.mage.y - mapRect.h * 0.54, mapRect, visCount);
        }
        this.targetScrollY = this._clampScrollY(this.targetScrollY, mapRect, visCount);
        const diff = this.targetScrollY - this.scrollY;
        if (Math.abs(diff) < 0.4) this.scrollY = this.targetScrollY;
        else this.scrollY += diff * Math.min(1, dt * 10);
      }

      this.mage.update(dt, this.app.vfx);
      this.ambientTaps.update(dt);
    }

    _drawPadlock(ctx, cx, cy) {
      ctx.save();
      ctx.strokeStyle = '#4B3A2C';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy - 4, 5.5, Math.PI, 0);
      ctx.stroke();
      ui.roundRectPath(ctx, cx - 7.5, cy - 3, 15, 11.5, 3);
      ctx.fillStyle = '#7A6A5B';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F7E7C8';
      ctx.beginPath();
      ctx.arc(cx, cy + 2.5, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _renderAmbientBiome(ctx, mapRect, altitudeRatio = 0) {
      const pal = this.campaign.themePalette;
      const t = this.time;

      // 主题色微光空气透视渐变 + 高海拔星穹梦幻天色融合（越往上闯，天色越通透深邃）
      const tint = ctx.createLinearGradient(0, 0, 0, mapRect.h);
      tint.addColorStop(0, pal.tintTop);
      tint.addColorStop(1, pal.tintBottom);
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, mapRect.w, mapRect.h);

      if (altitudeRatio > 0.25) {
        const skyAlpha = Math.min(0.68, (altitudeRatio - 0.25) * 0.85);
        ctx.save();
        ctx.globalAlpha = skyAlpha;
        const astral = ctx.createLinearGradient(0, 0, 0, mapRect.h * 0.78);
        astral.addColorStop(0, pal.skyHighTop || 'rgba(24, 22, 68, 0.52)');
        astral.addColorStop(1, 'rgba(24, 22, 68, 0)');
        ctx.fillStyle = astral;
        ctx.fillRect(0, 0, mapRect.w, mapRect.h * 0.78);

        // 高空闪烁微星群
        for (let s = 0; s < 14; s++) {
          const sx = ((s * 67 + 23) % 96) * 0.01 * mapRect.w;
          const sy = ((s * 43 + 11) % 58) * 0.01 * mapRect.h;
          const tw = 0.35 + Math.sin(t * 3.2 + s * 1.7) * 0.35;
          ctx.fillStyle = `rgba(255, 248, 214, ${tw})`;
          ctx.beginPath();
          ctx.arc(sx, sy, (s % 2) + 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 左上角柔和丁达尔暖阳斜射光束（赋予手绘主题地图电影级立体空气纵深）
      if (this.campaign.ambientType !== 'starlight') {
        ctx.save();
        const sun = ctx.createLinearGradient(0, 0, mapRect.w * 0.72, mapRect.h * 0.52);
        sun.addColorStop(0, 'rgba(255, 246, 206, 0.24)');
        sun.addColorStop(0.55, 'rgba(255, 240, 188, 0.06)');
        sun.addColorStop(1, 'rgba(255, 240, 188, 0)');
        ctx.fillStyle = sun;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(mapRect.w * 0.62, 0);
        ctx.lineTo(mapRect.w * 0.96, mapRect.h * 0.56);
        ctx.lineTo(0, mapRect.h * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (this.campaign.ambientType === 'creek') {
        // 语灵溪谷：蜿蜒流动的动态溪水流带 + 同心涟漪 + 微风风丝 + 随风飘舞的金秋花叶
        for (let f = 0; f < 2; f++) {
          ctx.save();
          ctx.strokeStyle = f === 0 ? 'rgba(224, 252, 255, 0.65)' : 'rgba(130, 224, 238, 0.48)';
          ctx.lineWidth = f === 0 ? 2.6 : 1.7;
          ctx.lineCap = 'round';
          ctx.setLineDash([14, 14]);
          ctx.lineDashOffset = -t * (28 + f * 9);
          ctx.beginPath();
          ctx.moveTo(mapRect.w * 0.12, mapRect.h * (0.28 + f * 0.02));
          ctx.bezierCurveTo(
            mapRect.w * 0.56,
            mapRect.h * 0.42,
            mapRect.w * 0.24,
            mapRect.h * 0.68,
            mapRect.w * 0.86,
            mapRect.h * (0.86 + f * 0.02)
          );
          ctx.stroke();
          ctx.restore();
        }
        for (let r = 0; r < 3; r++) {
          const rt = (t * 0.48 + r * 0.33) % 1;
          const rx = mapRect.w * (0.34 + r * 0.18);
          const ry = mapRect.h * (0.46 + r * 0.16);
          ctx.save();
          ctx.globalAlpha = (1 - rt) * 0.52;
          ctx.strokeStyle = '#F2FDFF';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.ellipse(rx, ry, 5 + rt * 15, 2.5 + rt * 6, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        // 微风掠过树梢风丝
        for (let w = 0; w < 2; w++) {
          const wt = (t * 0.26 + w * 0.5) % 1;
          const wx = mapRect.w * (0.04 + wt * 0.68);
          const wy = mapRect.h * (0.26 + w * 0.36);
          ctx.save();
          ctx.globalAlpha = Math.sin(wt * Math.PI) * 0.36;
          ctx.strokeStyle = '#FFFDF0';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.bezierCurveTo(wx + 24, wy - 10, wx + 52, wy + 10, wx + 76, wy - 4);
          ctx.stroke();
          ctx.restore();
        }
        // 随风翻滚飘落的暖绿/金叶
        for (const lf of this.leaves) {
          const lx = lf.rx * mapRect.w;
          const ly = lf.ry * mapRect.h + Math.sin(t * 2.4 + lf.phase) * 5;
          const fl = Math.sin(t * 3.6 + lf.phase);
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(fl * 0.9 + 0.4);
          ctx.scale(1, 0.5 + Math.abs(fl) * 0.5);
          ctx.fillStyle = lf.phase % 2 > 1 ? 'rgba(248, 198, 92, 0.85)' : 'rgba(118, 196, 114, 0.82)';
          ctx.beginPath();
          ctx.moveTo(-lf.size, 0);
          ctx.quadraticCurveTo(0, -lf.size * 0.48, lf.size, 0);
          ctx.quadraticCurveTo(0, lf.size * 0.48, -lf.size, 0);
          ctx.fill();
          ctx.restore();
        }
      } else if (this.campaign.ambientType === 'starlight') {
        // 万象星坛：璀璨金色星轨圆环 + 星座微光连线 + 划过天际的流星
        ctx.save();
        const cx = mapRect.w * 0.52;
        const cy = mapRect.h * 0.46;
        ctx.strokeStyle = 'rgba(255, 224, 146, 0.32)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, 122, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.arc(cx, cy, 86, t * 0.22, t * 0.22 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        // 流星光尾
        const meteorT = (t * 0.35) % 1;
        if (meteorT < 0.28) {
          const mx = mapRect.w * (0.88 - meteorT * 2.1);
          const my = mapRect.h * (0.10 + meteorT * 0.9);
          const mg = ctx.createLinearGradient(mx, my, mx + 36, my - 18);
          mg.addColorStop(0, 'rgba(255, 248, 210, 0.92)');
          mg.addColorStop(1, 'rgba(255, 248, 210, 0)');
          ctx.strokeStyle = mg;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(mx + 36, my - 18);
          ctx.stroke();
        }
        ctx.restore();
      } else if (this.campaign.ambientType === 'sky') {
        // 数理浮岛：天际旋转黄铜星环 + 多处浮岛倾泻飞瀑 + 飘云 + 远空飞鸟
        const ringTex = bridge.getTexture('assets/ui/prism-ring.png');
        if (ringTex && ringTex.loaded) {
          ctx.save();
          ctx.globalAlpha = 0.52;
          ctx.translate(mapRect.w * 0.84, mapRect.h * 0.20);
          ctx.rotate(t * 0.38);
          ctx.drawImage(ringTex.img, -44, -44, 88, 88);
          ctx.restore();
        }
        const falls = [
          [0.72, 0.45, 58],
          [0.32, 0.58, 52],
          [0.62, 0.20, 44]
        ];
        for (const [fx, fy, fh] of falls) {
          const wx = mapRect.w * fx;
          const wy = mapRect.h * fy;
          ctx.save();
          ctx.strokeStyle = 'rgba(228, 250, 255, 0.72)';
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.setLineDash([7, 7]);
          ctx.lineDashOffset = -t * 46;
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx, wy + fh);
          ctx.stroke();
          ctx.restore();
          const mt = (t * 0.6 + fx) % 1;
          ctx.save();
          ctx.globalAlpha = Math.sin(mt * Math.PI) * 0.35;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(wx, wy + fh, 5 + mt * 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        // 高空翱翔飞鸟
        for (let b = 0; b < 3; b++) {
          const bt = (t * 0.055 + b * 0.34) % 1;
          const bx = mapRect.w * (0.04 + bt * 0.92);
          const by = mapRect.h * (0.14 + b * 0.07 + Math.sin(t * 2.5 + b) * 0.012);
          const wing = Math.sin(t * 10 + b * 2) * 3.5;
          ctx.save();
          ctx.strokeStyle = 'rgba(54, 72, 92, 0.64)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bx - 6, by + wing);
          ctx.quadraticCurveTo(bx - 2.5, by - 2.5, bx, by);
          ctx.quadraticCurveTo(bx + 2.5, by - 2.5, bx + 6, by + wing);
          ctx.stroke();
          ctx.restore();
        }
      } else if (this.campaign.ambientType === 'town') {
        // 生活百科镇：暖阳微风蒲公英绒毛 + 暖橙集市灯晕
        for (let l = 0; l < 3; l++) {
          const lx = mapRect.w * (0.26 + l * 0.24);
          const ly = mapRect.h * (0.34 + (l % 2) * 0.32);
          const pulse = 0.24 + Math.sin(t * 2.8 + l * 1.4) * 0.08;
          const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 42);
          lg.addColorStop(0, `rgba(255, 224, 138, ${pulse})`);
          lg.addColorStop(1, 'rgba(255, 200, 110, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(lx, ly, 42, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const lf of this.leaves) {
          const dx = lf.rx * mapRect.w;
          const dy = lf.ry * mapRect.h + Math.sin(t * 2.0 + lf.phase) * 7;
          ctx.save();
          ctx.globalAlpha = 0.75;
          ctx.fillStyle = '#FFFDF4';
          ctx.beginPath();
          ctx.arc(dx, dy, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 248, 224, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(dx, dy);
          ctx.lineTo(dx - 4, dy + 5);
          ctx.stroke();
          ctx.restore();
        }
      } else if (this.campaign.ambientType === 'ocean') {
        // 星海博物湾：流动海浪波光 + 扩散涟漪 + 翱翔海鸥
        for (let f = 0; f < 3; f++) {
          ctx.save();
          ctx.strokeStyle = f === 0 ? 'rgba(220, 252, 255, 0.62)' : 'rgba(130, 224, 246, 0.45)';
          ctx.lineWidth = 2.0;
          ctx.lineCap = 'round';
          ctx.setLineDash([14, 16]);
          ctx.lineDashOffset = -t * (24 + f * 8);
          const wy = mapRect.h * (0.42 + f * 0.18);
          ctx.beginPath();
          ctx.moveTo(mapRect.w * 0.06, wy);
          ctx.bezierCurveTo(mapRect.w * 0.36, wy - 12, mapRect.w * 0.64, wy + 12, mapRect.w * 0.94, wy);
          ctx.stroke();
          ctx.restore();
        }
        for (let b = 0; b < 3; b++) {
          const bt = (t * 0.06 + b * 0.33) % 1;
          const bx = mapRect.w * (0.04 + bt * 0.92);
          const by = mapRect.h * (0.12 + b * 0.08 + Math.sin(t * 2.8 + b) * 0.012);
          const wing = Math.sin(t * 10.5 + b * 1.8) * 3.8;
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 252, 242, 0.85)';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(bx - 6.5, by + wing);
          ctx.quadraticCurveTo(bx - 2.5, by - 2.8, bx, by);
          ctx.quadraticCurveTo(bx + 2.5, by - 2.8, bx + 6.5, by + wing);
          ctx.stroke();
          ctx.restore();
        }
      } else if (this.campaign.ambientType === 'bamboo') {
        // 云梦竹林：山岚流动薄雾 + 微风风丝 + 成群翻飞的翠绿竹叶
        for (let m = 0; m < 2; m++) {
          const mx = ((t * (14 + m * 6) + m * 190) % (mapRect.w + 180)) - 90;
          const my = mapRect.h * (0.34 + m * 0.34);
          const mg = ctx.createRadialGradient(mx, my, 8, mx, my, 92);
          mg.addColorStop(0, 'rgba(246, 255, 242, 0.28)');
          mg.addColorStop(1, 'rgba(246, 255, 242, 0)');
          ctx.save();
          ctx.translate(mx, my);
          ctx.scale(1.6, 0.42);
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(0, 0, 92, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        for (let w = 0; w < 2; w++) {
          const wt = (t * 0.28 + w * 0.5) % 1;
          const wx = mapRect.w * (0.05 + wt * 0.65);
          const wy = mapRect.h * (0.28 + w * 0.38);
          ctx.save();
          ctx.globalAlpha = Math.sin(wt * Math.PI) * 0.38;
          ctx.strokeStyle = '#F4FFE8';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.bezierCurveTo(wx + 28, wy - 12, wx + 56, wy + 12, wx + 84, wy - 5);
          ctx.stroke();
          ctx.restore();
        }
        for (const lf of this.leaves) {
          const lx = lf.rx * mapRect.w;
          const ly = lf.ry * mapRect.h + Math.sin(t * 2.6 + lf.phase) * 6;
          const fl = Math.sin(t * 3.8 + lf.phase);
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(fl * 0.95 + 0.5);
          ctx.scale(1, 0.48 + Math.abs(fl) * 0.52);
          ctx.fillStyle = lf.phase % 2 > 1 ? 'rgba(78, 166, 94, 0.86)' : 'rgba(130, 206, 120, 0.80)';
          ctx.beginPath();
          ctx.moveTo(-lf.size * 1.25, 0);
          ctx.quadraticCurveTo(0, -lf.size * 0.42, lf.size * 1.25, 0);
          ctx.quadraticCurveTo(0, lf.size * 0.42, -lf.size * 1.25, 0);
          ctx.fill();
          ctx.restore();
        }
      } else if (this.campaign.ambientType === 'clockwork') {
        // 奇巧机关城：云端啮合旋转大黄铜星盘齿轮 + 金色发条脉冲波
        const gears = [
          [0.82, 0.24, 48, 12, 0.32],
          [0.18, 0.58, 38, 10, -0.45]
        ];
        for (const [gx, gy, gr, teeth, spd] of gears) {
          ctx.save();
          ctx.translate(mapRect.w * gx, mapRect.h * gy);
          ctx.rotate(t * spd);
          ctx.strokeStyle = 'rgba(255, 224, 146, 0.36)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, gr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, gr * 0.68, 0, Math.PI * 2);
          ctx.stroke();
          for (let i = 0; i < teeth; i++) {
            const a = (Math.PI * 2 * i) / teeth;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * gr * 0.95, Math.sin(a) * gr * 0.95);
            ctx.lineTo(Math.cos(a) * (gr + 6), Math.sin(a) * (gr + 6));
            ctx.stroke();
          }
          ctx.restore();
        }
      } else if (this.campaign.ambientType === 'gallery') {
        // 幻彩音画廊：柔和水彩极光丝带 + 飘浮金色八分音符
        for (let b = 0; b < 2; b++) {
          ctx.save();
          ctx.strokeStyle = b === 0 ? 'rgba(255, 198, 234, 0.42)' : 'rgba(174, 228, 255, 0.36)';
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          const wy = mapRect.h * (0.28 + b * 0.34);
          ctx.beginPath();
          ctx.moveTo(-10, wy);
          ctx.bezierCurveTo(
            mapRect.w * 0.35,
            wy - 28 + Math.sin(t * 1.2 + b) * 14,
            mapRect.w * 0.68,
            wy + 28 - Math.sin(t * 1.2 + b) * 14,
            mapRect.w + 10,
            wy - 6
          );
          ctx.stroke();
          ctx.restore();
        }
        for (let n = 0; n < 5; n++) {
          const nt = (t * 0.08 + n * 0.21) % 1;
          const nx = mapRect.w * (0.14 + ((n * 0.23) % 0.74)) + Math.sin(t * 2 + n) * 10;
          const ny = mapRect.h * (0.92 - nt * 0.82);
          ctx.save();
          ctx.globalAlpha = Math.sin(nt * Math.PI) * 0.72;
          ctx.fillStyle = '#FFE999';
          ctx.strokeStyle = '#FFF6D6';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(nx + 2.8, ny);
          ctx.lineTo(nx + 2.8, ny - 10);
          ctx.lineTo(nx + 8, ny - 8);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 动态漂浮光尘 / 竹叶 / 溪谷流萤
      ctx.save();
      for (const p of this.particles) {
        const px = p.rx * mapRect.w + Math.sin(t * 1.4 + p.phase) * 14;
        const py = p.ry * mapRect.h;
        const glowAlpha = 0.35 + Math.sin(t * 3.1 + p.phase) * 0.25;
        ctx.fillStyle =
          this.campaign.ambientType === 'bamboo'
            ? `rgba(195, 245, 168, ${glowAlpha})`
            : this.campaign.ambientType === 'sky'
            ? `rgba(170, 242, 255, ${glowAlpha})`
            : `rgba(255, 236, 164, ${glowAlpha})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _renderTrail(ctx, mapRect, unlockedStage, stages) {
      const th = ui.getSubjectTheme(this.regionId);
      const isEggy = ui.isEggyStyle && ui.isEggyStyle();
      const count = stages.length;

      if (isEggy) {
        // 蛋仔派对冲关彩虹传送带滑梯赛道（双侧立体纯白防撞护栏 + 3D 糖果底厚 + 60fps 滚动加速箭头）
        const trackCols = ['#FFE042', '#FF7AB8', '#4AD2FF', '#5CE89C'];
        const lipCols = ['#DF8F16', '#D64686', '#2894D4', '#2CB470'];
        for (let i = 0; i < count - 1; i++) {
          const pA = this._stageToPoint(stages[i], mapRect, count);
          const pB = this._stageToPoint(stages[i + 1], mapRect, count);
          if (Math.min(pA.y, pB.y) > this.scrollY + mapRect.h + 80 || Math.max(pA.y, pB.y) < this.scrollY - 80) {
            continue;
          }
          const segUnlocked = stages[i + 1].index <= unlockedStage;
          const distAhead = Math.max(0, stages[i + 1].index - unlockedStage);
          const fade = segUnlocked ? 1 : Math.max(0.32, 0.8 - distAhead * 0.06);
          const midX = (pA.x + pB.x) * 0.5 + (i % 2 === 0 ? 22 : -22);
          const midY = (pA.y + pB.y) * 0.5;

          ctx.save();
          ctx.globalAlpha = fade;
          ctx.lineCap = 'round';
          // 赛道投影
          ctx.strokeStyle = 'rgba(42, 76, 148, 0.16)';
          ctx.lineWidth = 19;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y + 6);
          ctx.quadraticCurveTo(midX, midY + 6, pB.x, pB.y + 6);
          ctx.stroke();

          // 3D 侧壁底厚
          ctx.strokeStyle = segUnlocked ? lipCols[i % 4] : '#9EB4D8';
          ctx.lineWidth = 17.5;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y + 3.2);
          ctx.quadraticCurveTo(midX, midY + 3.2, pB.x, pB.y + 3.2);
          ctx.stroke();

          // 纯白软胶护栏
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 17;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.quadraticCurveTo(midX, midY, pB.x, pB.y);
          ctx.stroke();

          // 糖果赛道内芯带
          ctx.strokeStyle = segUnlocked ? trackCols[i % 4] : '#DCE8FA';
          ctx.lineWidth = 11;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.quadraticCurveTo(midX, midY, pB.x, pB.y);
          ctx.stroke();

          // 60fps 动态向前滚动的加速箭头
          if (segUnlocked) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
            ctx.lineWidth = 2.2;
            ctx.lineJoin = 'round';
            for (let c = 0; c < 3; c++) {
              const u = ((c + this.time * 0.75) % 3) / 3;
              if (u < 0.16 || u > 0.84) continue;
              const inv = 1 - u;
              const cx = inv * inv * pA.x + 2 * inv * u * midX + u * u * pB.x;
              const cy = inv * inv * pA.y + 2 * inv * u * midY + u * u * pB.y;
              const tx = 2 * inv * (midX - pA.x) + 2 * u * (pB.x - midX);
              const ty = 2 * inv * (midY - pA.y) + 2 * u * (pB.y - midY);
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(Math.atan2(ty, tx));
              ctx.beginPath();
              ctx.moveTo(-3, -3.2);
              ctx.lineTo(2.4, 0);
              ctx.lineTo(-3, 3.2);
              ctx.stroke();
              ctx.restore();
            }
          }
          ctx.restore();
        }
        return;
      }

      for (let i = 0; i < count - 1; i++) {
        const pA = this._stageToPoint(stages[i], mapRect, count);
        const pB = this._stageToPoint(stages[i + 1], mapRect, count);
        if (Math.min(pA.y, pB.y) > this.scrollY + mapRect.h + 80 || Math.max(pA.y, pB.y) < this.scrollY - 80) {
          continue;
        }
        const segUnlocked = stages[i + 1].index <= unlockedStage;
        const distAhead = Math.max(0, stages[i + 1].index - unlockedStage);
        const mistFade = segUnlocked ? 1 : Math.max(0.22, 0.72 - distAhead * 0.06);

        const midX = (pA.x + pB.x) * 0.5 + (i % 2 === 0 ? 18 : -18);
        const midY = (pA.y + pB.y) * 0.5;
        const steps = 8;

        // 星海博物湾与万象星坛在解锁路段叠加星轨柔光丝线
        if (segUnlocked && (th.trailStyle === 'seaglass_star' || th.trailStyle === 'astral_constellation' || th.trailStyle === 'marble_prism')) {
          ctx.save();
          ctx.strokeStyle = th.glow;
          ctx.lineWidth = 2.0;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.quadraticCurveTo(midX, midY, pB.x, pB.y);
          ctx.stroke();
          ctx.restore();
        }

        for (let k = 1; k < steps; k++) {
          const u = k / steps;
          const inv = 1 - u;
          const sx = inv * inv * pA.x + 2 * inv * u * midX + u * u * pB.x;
          const sy = inv * inv * pA.y + 2 * inv * u * midY + u * u * pB.y;

          ctx.save();
          ctx.translate(sx, sy);
          if (segUnlocked) {
            ctx.fillStyle = 'rgba(12, 16, 32, 0.28)';
            ctx.beginPath();
            ctx.ellipse(0, 2.2, 8.2, 4.4, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = th.trailBase;
            ctx.strokeStyle = th.trailRim;
            ctx.lineWidth = 1.1;

            if (th.trailStyle === 'marble_prism') {
              // 数理浮岛：悬浮白玉菱晶踏板 + 青色几何内芯
              ctx.beginPath();
              ctx.moveTo(0, -4.6);
              ctx.lineTo(8.5, 0);
              ctx.lineTo(0, 4.6);
              ctx.lineTo(-8.5, 0);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = th.trailAccent;
              ctx.beginPath();
              ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
              ctx.fill();
            } else if (th.trailStyle === 'brass_gear') {
              // 奇巧机关城：黄铜微缩齿轮踏板 + 蓝宝石轴承点
              ctx.beginPath();
              ctx.ellipse(0, 0, 7.6, 4.5, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.setLineDash([2.5, 2]);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.fillStyle = th.trailAccent;
              ctx.beginPath();
              ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
              ctx.fill();
            } else if (th.trailStyle === 'jade_tablet') {
              // 云梦竹林：温润青玉简牍石阶
              ui.roundRectPath(ctx, -7.8, -3.8, 15.6, 7.6, 3.6);
              ctx.fill();
              ctx.stroke();
            } else if (th.trailStyle === 'stained_mosaic') {
              // 幻彩音画廊：琉璃彩窗拼花踏石
              const mosaicCols = ['#FFD8EE', '#D8F6FF', '#EDE0FF'];
              ctx.fillStyle = mosaicCols[(i + k) % 3];
              ui.roundRectPath(ctx, -7.2, -3.8, 14.4, 7.6, 4);
              ctx.fill();
              ctx.stroke();
            } else if (th.trailStyle === 'terracotta_cobble') {
              // 生活百科镇：暖阳红陶鹅卵石阶
              ui.roundRectPath(ctx, -7.4, -4.0, 14.8, 8.0, 4.2);
              ctx.fill();
              ctx.stroke();
            } else {
              // 语灵溪谷 / 星海博物湾 / 万象星坛：发光星纹圆石
              ctx.beginPath();
              ctx.ellipse(0, 0, 7.5, 4.2, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = th.trailAccent;
              ctx.beginPath();
              ctx.arc(0, 0, 1.6, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            ctx.fillStyle = `rgba(244, 240, 250, ${mistFade * 0.68})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, 5.2, 2.9, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      if (count > 0) {
        const topStage = stages[count - 1];
        const pTop = this._stageToPoint(topStage, mapRect, count);
        if (pTop.y >= this.scrollY - 120 && pTop.y <= this.scrollY + mapRect.h + 180) {
          for (let k = 1; k <= 7; k++) {
            const u = k / 7;
            const sx = pTop.x + Math.sin(u * Math.PI * 1.4 + topStage.index) * 44;
            const sy = pTop.y - k * 19;
            ctx.save();
            ctx.globalAlpha = Math.max(0.06, (1 - u) * 0.46);
            ctx.fillStyle = th.accentBright;
            ctx.beginPath();
            ctx.ellipse(sx, sy, 5.2 * (1 - u * 0.35), 3.0 * (1 - u * 0.35), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    }

    _renderEndlessHorizonCloud(ctx, mapRect, stages) {
      if (!stages.length) return;
      const topStage = stages[stages.length - 1];
      const pTop = this._stageToPoint(topStage, mapRect, stages.length);
      const cloudBaseY = pTop.y - 96;
      if (cloudBaseY > this.scrollY + mapRect.h + 120 || cloudBaseY < this.scrollY - 220) return;

      const W = mapRect.w;
      const t = this.time;
      ctx.save();

      // 多层呼吸涌动的绘本暖白流云带，遮掩山径尽头
      const puffs = [
        { x: W * 0.18, y: cloudBaseY + 18, rx: 98, ry: 38, spd: 0.7 },
        { x: W * 0.52, y: cloudBaseY + 4, rx: 126, ry: 44, spd: -0.6 },
        { x: W * 0.84, y: cloudBaseY + 20, rx: 96, ry: 36, spd: 0.8 },
        { x: W * 0.36, y: cloudBaseY - 26, rx: 132, ry: 46, spd: 0.5 },
        { x: W * 0.70, y: cloudBaseY - 22, rx: 118, ry: 42, spd: -0.5 }
      ];
      for (let i = 0; i < puffs.length; i++) {
        const pf = puffs[i];
        const dx = Math.sin(t * pf.spd + i * 1.4) * 14;
        const cg = ctx.createRadialGradient(pf.x + dx, pf.y, 8, pf.x + dx, pf.y, pf.rx);
        cg.addColorStop(0, 'rgba(255, 251, 240, 0.86)');
        cg.addColorStop(0.6, 'rgba(246, 236, 214, 0.48)');
        cg.addColorStop(1, 'rgba(246, 236, 214, 0)');
        ctx.fillStyle = cg;
        ctx.save();
        ctx.translate(pf.x + dx, pf.y);
        ctx.scale(1, pf.ry / pf.rx);
        ctx.beginPath();
        ctx.arc(0, 0, pf.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 云海中央呼吸悬浮的「无尽云途」星引卷轴签 / 蛋仔彩虹终点横幅
      const bob = Math.sin(t * 2.2) * 3.5;
      const cardW = Math.min(W - 48, 260);
      const cardH = 46;
      const cardX = (W - cardW) * 0.5;
      const cardY = cloudBaseY - 22 + bob;
      const isEggyCloud = ui.isEggyStyle && ui.isEggyStyle();
      if (isEggyCloud) {
        ui.roundRectPath(ctx, cardX - 2, cardY - 2, cardW + 4, cardH + 6, 24);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ui.roundRectPath(ctx, cardX, cardY + 3, cardW, cardH, 23);
        ctx.fillStyle = '#E07814';
        ctx.fill();
        ui.roundRectPath(ctx, cardX, cardY, cardW, cardH, 23);
        const eg = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
        eg.addColorStop(0, '#FFF176');
        eg.addColorStop(1, '#FFC832');
        ctx.fillStyle = eg;
        ctx.fill();
      } else {
        ui.roundRectPath(ctx, cardX, cardY, cardW, cardH, 22);
        ctx.fillStyle = 'rgba(52, 34, 20, 0.86)';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#F0CA78';
        ctx.stroke();
      }

      ctx.font = isEggyCloud ? '900 11.5px "PingFang SC", sans-serif' : '900 11.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = isEggyCloud ? '#4A2206' : '#FFEAA4';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        isEggyCloud ? '彩虹云端 · 无限冲关赛道持续延伸中' : '云海深处 · 无尽星路持续延展中',
        W * 0.5,
        cardY + 15.5
      );

      ctx.font = '700 9.5px "PingFang SC", sans-serif';
      ctx.fillStyle = isEggyCloud ? '#7A3E0C' : 'rgba(255, 246, 224, 0.85)';
      ctx.fillText(
        isEggyCloud
          ? `闯过前面的关卡就能一直往上冲哦 (已显第 ${topStage.index} 关)`
          : `破除前路迷雾即可不断开启更高重天 (已显第 ${topStage.index} 阶)`,
        W * 0.5,
        cardY + 31.5
      );
      ctx.restore();
    }

    _renderStageNode(ctx, st, pt, unlockedStage, earnedStars, isSelected) {
      const pal = this.campaign.themePalette;
      const unlocked = st.index <= unlockedStage;
      const isFrontier = st.index === unlockedStage;
      const distAhead = Math.max(0, st.index - unlockedStage);
      const nodeAlpha = unlocked ? 1 : Math.max(0.46, 0.94 - distAhead * 0.065);
      const r = st.isBoss ? 26 : 21.5;
      const pulse = isSelected || isFrontier ? Math.sin(this.time * 4.2) * 3 : 0;
      const hoverBob = unlocked ? Math.sin(this.time * 2.7 + st.index * 1.15) * 2.8 : 0;

      ctx.save();
      ctx.globalAlpha = nodeAlpha;
      ctx.translate(pt.x, pt.y);

      // 前沿可挑战关卡：柔和呼吸通天召唤星柱光束
      if (isFrontier) {
        const beamPulse = 0.24 + Math.sin(this.time * 3.4) * 0.08;
        const beam = ctx.createLinearGradient(0, -64, 0, 12);
        beam.addColorStop(0, 'rgba(255, 238, 158, 0)');
        beam.addColorStop(0.6, `rgba(255, 236, 152, ${beamPulse})`);
        beam.addColorStop(1, 'rgba(255, 220, 108, 0.05)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(-r * 0.9, 10);
        ctx.lineTo(-r * 0.52, -64);
        ctx.lineTo(r * 0.52, -64);
        ctx.lineTo(r * 0.9, 10);
        ctx.closePath();
        ctx.fill();
      }

      // 2.5D 地面柔光投影底座（随节点悬浮呼吸反向缩放，呈现真实离地悬浮感）
      const th = ui.getSubjectTheme(this.regionId);
      const shadowScale = 1 - hoverBob * 0.028;
      ctx.fillStyle = unlocked ? 'rgba(14, 16, 36, 0.32)' : 'rgba(14, 16, 36, 0.20)';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.78, (r + 6) * shadowScale, r * 0.40 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // 选中或当前推进关卡的地面自转星轨法阵
      if (isSelected || isFrontier) {
        ctx.save();
        ctx.translate(0, r * 0.58);
        ctx.scale(1, 0.45);
        ctx.rotate(this.time * (isSelected ? 1.1 : -0.8));
        ctx.strokeStyle = isSelected ? '#FFF3AE' : th.accentBright;
        ctx.lineWidth = isSelected ? 2.4 : 1.7;
        ctx.setLineDash([7, 5]);
        ctx.globalAlpha = 0.90;
        ctx.beginPath();
        ctx.arc(0, 0, r + 9 + pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        ctx.globalAlpha = nodeAlpha;
      }

      // 节点宝石本体进入悬浮呼吸高度层
      ctx.translate(0, hoverBob);

      // 星海博物湾专属动态倾角行星赤道金环外饰
      if (th.nodeShape === 'orbit' && unlocked) {
        ctx.save();
        ctx.rotate(-0.34 + Math.sin(this.time * 1.4 + st.index) * 0.08);
        ctx.strokeStyle = 'rgba(255, 238, 178, 0.78)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.38, r * 0.46, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 八大科目各自专属的宝石几何节点主体 / 蛋仔派对 3D 软垫弹簧蹦床关卡台
      const isEggyNode = ui.isEggyStyle && ui.isEggyStyle();
      if (isEggyNode) {
        // 3D 模切白贴纸外圈 + 糖果厚底座 + 果冻软垫顶面
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = isSelected ? 'rgba(255, 184, 28, 0.55)' : 'rgba(32, 64, 132, 0.24)';
        ctx.shadowBlur = isSelected ? 14 : 8;
        ctx.shadowOffsetY = 3;
        ctx.beginPath();
        ctx.arc(0, 2, r + 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = 'transparent';

        ctx.fillStyle = !unlocked ? '#8E9BB8' : st.isBoss ? '#C82E62' : (th.btnLip || '#D67818');
        ctx.beginPath();
        ctx.arc(0, 4, r + 0.5, 0, Math.PI * 2);
        ctx.fill();

        const padG = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 2, 0, 0, r * 1.1);
        if (!unlocked) {
          padG.addColorStop(0, '#DCE4F2');
          padG.addColorStop(1, '#AAB8D0');
        } else if (st.isBoss) {
          padG.addColorStop(0, '#FF9EC6');
          padG.addColorStop(0.55, '#FF548E');
          padG.addColorStop(1, '#E0346E');
        } else if (earnedStars > 0) {
          padG.addColorStop(0, '#FFF69E');
          padG.addColorStop(0.55, '#FFD638');
          padG.addColorStop(1, '#F59E1D');
        } else {
          padG.addColorStop(0, '#FFFFFF');
          padG.addColorStop(0.35, th.accentBright || '#AEE8FF');
          padG.addColorStop(1, th.accent);
        }
        ctx.fillStyle = padG;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // 蹦床内圈缝线与果冻高光点
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, r - 3.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.36, -r * 0.38, r * 0.24, r * 0.12, -0.55, 0, Math.PI * 2);
        ctx.fill();

        // BOSS 关头顶立体黄金小皇冠
        if (st.isBoss) {
          ctx.fillStyle = unlocked ? '#FFE042' : '#CBD4E6';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-10, -r + 1);
          ctx.lineTo(-12, -r - 9);
          ctx.lineTo(-4, -r - 4);
          ctx.lineTo(0, -r - 12);
          ctx.lineTo(4, -r - 4);
          ctx.lineTo(12, -r - 9);
          ctx.lineTo(10, -r + 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else {
        if (unlocked && (isSelected || st.isBoss)) {
          ctx.shadowColor = st.isBoss ? 'rgba(255, 138, 92, 0.72)' : th.glow;
          ctx.shadowBlur = 14;
        }
        const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.3, 2, 0, 0, r * 1.15);
        if (!unlocked) {
          grad.addColorStop(0, 'rgba(92, 92, 114, 0.82)');
          grad.addColorStop(1, 'rgba(46, 46, 66, 0.88)');
        } else if (st.isBoss) {
          grad.addColorStop(0, '#FFF1B8');
          grad.addColorStop(0.5, '#F2784B');
          grad.addColorStop(1, '#8C2430');
        } else if (earnedStars > 0) {
          grad.addColorStop(0, th.btnTop);
          grad.addColorStop(0.55, th.btnMid);
          grad.addColorStop(1, th.btnBot);
        } else {
          grad.addColorStop(0, th.glassDarkTop);
          grad.addColorStop(1, th.accentDeep);
        }
        ctx.save();
        if (unlocked && th.nodeShape === 'gear') {
          ctx.rotate(this.time * (st.index % 2 === 0 ? 0.35 : -0.35));
        }
        ctx.fillStyle = grad;
        ui.traceSubjectNodePath(ctx, th.nodeShape, r);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.lineWidth = isSelected ? 2.0 : 1.25;
        ctx.strokeStyle = isSelected ? '#FFF8D8' : unlocked ? th.rimMid : 'rgba(216, 206, 226, 0.42)';
        ctx.stroke();
        ctx.restore();
      }

      if (!unlocked) {
        this._drawPadlock(ctx, 0, 0);
      } else {
        ctx.font = isEggyNode
          ? (st.isBoss ? '900 11.5px "PingFang SC", sans-serif' : '900 11.5px "PingFang SC", sans-serif')
          : (st.isBoss ? '700 11.5px "PingFang SC", sans-serif' : '700 11px "PingFang SC", sans-serif');
        ctx.fillStyle = isEggyNode
          ? (st.isBoss ? '#FFFFFF' : earnedStars > 0 ? '#5C2C06' : '#FFFFFF')
          : (st.isBoss ? '#FFFDF5' : earnedStars > 0 ? th.btnText : '#FFF9F0');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.isBoss ? (isEggyNode ? '魔王' : 'BOSS') : st.code, 0, 0.5);
      }

      // 右上角玩法类型磨砂微缩圆章（方格解谜关卡绘制精致 2x2 香槟金宫格徽记）
      const isSquareGrid =
        st.mode === 'mind' &&
        [
          'sudoku',
          'alpha_sudoku',
          'word_cross',
          'poem_cross',
          'word_search',
          'poem_grid',
          'idiom_cross',
          'calc_cross',
          'magic_square',
          'schulte'
        ].includes(st.questionStyle);
      const modeIcon =
        st.mode === 'match'
          ? 'assets/ui/mode-runes.png'
          : st.mode === 'spell'
          ? 'assets/ui/mode-cauldron.png'
          : st.mode === 'mind'
          ? 'assets/ui/prism-core.png'
          : 'assets/ui/mode-battle.png';
      ctx.save();
      ctx.translate(r * 0.78, -r * 0.64);
      ctx.fillStyle = isEggyNode
        ? (unlocked ? '#4A3B8E' : '#96A4C0')
        : (unlocked ? 'rgba(24, 24, 46, 0.90)' : 'rgba(56, 56, 74, 0.76)');
      ctx.strokeStyle = isEggyNode ? '#FFFFFF' : (unlocked ? th.rimMid : 'rgba(200, 194, 212, 0.45)');
      ctx.lineWidth = isEggyNode ? 1.8 : 1.0;
      ctx.beginPath();
      ctx.arc(0, 0, 9.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (isSquareGrid) {
        ctx.strokeStyle = unlocked ? '#FFE8A6' : 'rgba(220, 214, 232, 0.65)';
        ctx.lineWidth = 1.15;
        ctx.strokeRect(-4.5, -4.5, 9, 9);
        ctx.beginPath();
        ctx.moveTo(0, -4.5);
        ctx.lineTo(0, 4.5);
        ctx.moveTo(-4.5, 0);
        ctx.lineTo(4.5, 0);
        ctx.stroke();
      } else {
        ui.drawIcon(ctx, modeIcon, -6, -6, 12, 12);
      }
      ctx.restore();

      // 关卡名称轻奢毛玻璃细边胶囊 / 蛋仔 3D 模切贴纸铭牌
      const tagW = st.isBoss ? 94 : 82;
      const tagY = r + 7;
      if (isEggyNode) {
        ui.roundRectPath(ctx, -tagW * 0.5, tagY + 2.2, tagW, 19.5, 10);
        ctx.fillStyle = unlocked ? (isSelected ? '#D97B08' : (th.plaqueLip || th.accent)) : '#8E9CB8';
        ctx.fill();
        ui.roundRectPath(ctx, -tagW * 0.5, tagY, tagW, 19.5, 10);
        ctx.fillStyle = unlocked ? (isSelected ? '#FFE14A' : '#FFFFFF') : '#E2E8F4';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = unlocked ? (isSelected ? '#6E3608' : '#FFFFFF') : '#FFFFFF';
        ctx.stroke();
      } else {
        ui.roundRectPath(ctx, -tagW * 0.5, tagY, tagW, 19, 9.5);
        ctx.fillStyle = unlocked
          ? isSelected
            ? th.btnTop
            : th.glassDarkBot
          : 'rgba(38, 38, 56, 0.74)';
        ctx.fill();
        ctx.lineWidth = 1.0;
        ctx.strokeStyle = isSelected ? '#FFF7D6' : unlocked ? th.rimMid : 'rgba(190, 184, 206, 0.35)';
        ctx.stroke();
      }

      ctx.font = isEggyNode ? '800 10px "PingFang SC", sans-serif' : '600 10px "PingFang SC", "Hiragino Sans GB", sans-serif';
      ctx.fillStyle = isEggyNode
        ? (unlocked ? (isSelected ? '#421E04' : '#242E5C') : '#687694')
        : (unlocked ? (isSelected ? th.btnText : '#FFF9F0') : 'rgba(226, 222, 236, 0.78)');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ui.t(st.name), 0, tagY + 9.8);

      if (unlocked) {
        const starBaseY = isEggyNode && st.isBoss ? -r - 24 : -r - 15;
        for (let s = 0; s < 3; s++) {
          const icon = s < earnedStars ? 'assets/ui/star-wood-on.png' : 'assets/ui/star-wood-off.png';
          ui.drawIcon(ctx, icon, -19 + s * 13, starBaseY, 12, 12);
        }
        if (isFrontier && earnedStars === 0) {
          const fy = starBaseY - 16 + Math.sin(this.time * 4.5) * 2.5;
          ui.roundRectPath(ctx, -26, fy, 52, 14, 7);
          ctx.fillStyle = isEggyNode ? '#FF5E96' : th.accent;
          ctx.fill();
          ctx.lineWidth = isEggyNode ? 1.5 : 0.9;
          ctx.strokeStyle = isEggyNode ? '#FFFFFF' : '#FFF8DE';
          ctx.stroke();
          ctx.font = '800 8.5px "PingFang SC", sans-serif';
          ctx.fillStyle = isEggyNode ? '#FFFFFF' : th.btnText;
          ctx.fillText(isEggyNode ? '新关卡' : '新试炼', 0, fy + 7.2);
        }
      }

      ctx.restore();
    }

    render(ctx, hitZones) {
      const { storage, runtime, vfx } = this.app;
      const profile = storage.loadProfile();
      const summary = storage.getRegionProgressSummary(profile, this.regionId);
      const tierMeta = storage.getAgeTierMeta(profile.ageTier);
      const W = runtime.width;
      const H = runtime.height;
      const topY = runtime.safeTop;
      const mapRect = this._getMapRect();

      const visibleStages = this._getVisibleStages(summary.unlockedStage);
      const visCount = visibleStages.length;

      // ====== 1. 专属秘境独立背景图 + 随海拔演化的星穹视差画卷 + 无尽延展山径 ======
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, mapRect.h);
      ctx.clip();

      const isEggy = ui.isEggyStyle && ui.isEggyStyle();
      const maxScrollY = this._getMaxScrollY(mapRect, visCount);
      const scrollRatio = maxScrollY > 0 ? this.scrollY / maxScrollY : 1;
      const altitudeRatio = 1 - scrollRatio; // 0=山谷起点 -> 1=高空云海最顶端
      if (isEggy && eggyArt && eggyArt.renderEggyRegionBackdrop) {
        eggyArt.renderEggyRegionBackdrop(ctx, mapRect, altitudeRatio, this.regionId, this.time);
      } else {
        const bgH = Math.round(mapRect.h * 1.44);
        const breathX = Math.sin(this.time * 0.54) * 3.5;
        const breathY = Math.cos(this.time * 0.42) * 2.5;
        const bgOffsetY = -scrollRatio * (bgH - mapRect.h) + breathY;
        if (!ui.drawCoverImage(ctx, this.campaign.bgArt, breathX - 5, bgOffsetY - 4, W + 10, bgH + 8, 0.5, 0.5)) {
          ctx.fillStyle = '#1C223B';
          ctx.fillRect(0, 0, W, mapRect.h);
        }
        this._renderAmbientBiome(ctx, mapRect, altitudeRatio);
        livingMapFx.renderRegionRichBiome(
          ctx,
          mapRect,
          this.scrollY,
          this._getWorldHeight(mapRect, visCount),
          this.regionId,
          this.time,
          visibleStages,
          summary.unlockedStage
        );
      }

      // 进入无尽延展世界坐标系（裁剪顶部双层导航栏区域，防止上滚关卡节点与 Boss 横幅穿入半透明顶栏背后）
      const scrollViewportTop = topY + 74;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, scrollViewportTop, W, Math.max(80, mapRect.h - scrollViewportTop));
      ctx.clip();
      ctx.translate(0, -this.scrollY);

      this._renderTrail(ctx, mapRect, summary.unlockedStage, visibleStages);
      livingMapFx.renderTrailEnergyPulses(
        ctx,
        visibleStages,
        summary.unlockedStage,
        (st, mr, cnt) => this._stageToPoint(st, mr, cnt),
        mapRect,
        this.scrollY,
        this.regionId,
        this.time
      );
      this.ambientTaps.render(ctx);

      // 每 5 关绘制一道绘本章回云纹里程碑横幅（第 10 与 11 关之间呈现「开启无尽云途」金匾！）
      for (let boundary = 5; boundary < visCount; boundary += 5) {
        const stLow = visibleStages[boundary - 1];
        const stHigh = visibleStages[boundary];
        if (!stLow || !stHigh) continue;
        const pLow = this._stageToPoint(stLow, mapRect, visCount);
        const pHigh = this._stageToPoint(stHigh, mapRect, visCount);
        const my = (pLow.y + pHigh.y) * 0.5;
        if (my < this.scrollY - 36 || my > this.scrollY + mapRect.h + 36) continue;

        const nextChapterIdx = Math.floor(boundary / 5) + 1;
        const isEndlessGate = boundary === 10;
        const rawBanner = isEndlessGate
          ? '无尽云途开启 · 星渊远征无上限'
          : stageCampaign.getChapterTitle
          ? stageCampaign.getChapterTitle(nextChapterIdx)
          : `第 ${nextChapterIdx} 章 · 第 ${boundary + 1}~${boundary + 5} 关`;
        const bannerText = ui.t(rawBanner);

        ctx.save();
        ctx.strokeStyle = isEndlessGate ? 'rgba(255, 226, 128, 0.72)' : 'rgba(255, 240, 198, 0.46)';
        ctx.lineWidth = isEndlessGate ? 1.8 : 1.3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(20, my);
        ctx.lineTo(W - 20, my);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '900 10.5px "Songti SC", "PingFang SC", serif';
        const bw = Math.min(W - 48, Math.max(142, ctx.measureText(bannerText).width + 28));
        ui.roundRectPath(ctx, W * 0.5 - bw * 0.5, my - 11.5, bw, 23, 11.5);
        ctx.fillStyle = isEndlessGate ? 'rgba(88, 46, 16, 0.92)' : 'rgba(54, 34, 18, 0.85)';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = isEndlessGate ? '#FFE07D' : '#E6C27A';
        ctx.stroke();
        ctx.fillStyle = isEndlessGate ? '#FFF3B0' : '#FFE9A8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bannerText, W * 0.5, my + 0.5);
        ctx.restore();
      }

      // Y 轴深度排序绘制视野内关卡节点与小法师
      const renderables = [];
      for (const st of visibleStages) {
        const pt = this._stageToPoint(st, mapRect, visCount);
        if (pt.y < this.scrollY - 95 || pt.y > this.scrollY + mapRect.h + 95) continue;
        const earned = Number(summary.starsMap[String(st.index)] || 0);
        renderables.push({
          y: pt.y,
          draw: () =>
            this._renderStageNode(
              ctx,
              st,
              pt,
              summary.unlockedStage,
              earned,
              this.selectedStageIdx === st.index
            )
        });
      }
      renderables.push({
        y: this.mage.y + 4,
        draw: () => this.mage.render(ctx)
      });
      renderables.sort((a, b) => a.y - b.y);
      for (const item of renderables) item.draw();

      // 最顶端动态呼吸云海消隐带（营造山径直入云霄看不到尽头的纵深感）
      this._renderEndlessHorizonCloud(ctx, mapRect, visibleStages);

      // 秘境地图上的「迷路灯笼精」轻遭遇（可点击绕路答 1 题送金币，也可直接开始闯关直行）
      for (const st of visibleStages) {
        if (st.index > summary.unlockedStage) continue;
        const ev = this._getStageEvent(st.index);
        if (!ev || ev.id !== 'lost_lantern') continue;
        const pt = this._stageToPoint(st, mapRect, visCount);
        const claimed = storage.isLanternClaimed(this.regionId, st.index);
        const side = pt.x > W * 0.55 ? -56 : 56;
        const lx = Math.max(30, Math.min(W - 30, pt.x + side));
        const ly = pt.y - 8 + Math.sin(this.time * 3.4 + st.index) * 4;
        const screenY = ly - this.scrollY;
        if (screenY < -40 || screenY > mapRect.h + 40) continue;
        ctx.save();
        ctx.globalAlpha = claimed ? 0.5 : 1;
        const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 24);
        lg.addColorStop(0, 'rgba(255, 224, 120, 0.85)');
        lg.addColorStop(1, 'rgba(255, 200, 80, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 24, 0, Math.PI * 2);
        ctx.fill();
        ui.drawIcon(ctx, 'assets/ui/mana-crystal.png', lx - 12, ly - 12, 24, 24);
        const tag = ui.t(claimed ? '已引路' : '迷路灯笼精');
        ctx.font = '900 9px "Songti SC", "PingFang SC", serif';
        const tw = ctx.measureText(tag).width + 10;
        ui.roundRectPath(ctx, lx - tw * 0.5, ly + 12, tw, 15, 7);
        ctx.fillStyle = claimed ? 'rgba(80, 68, 56, 0.8)' : 'rgba(176, 98, 22, 0.94)';
        ctx.fill();
        ctx.fillStyle = '#FFF9E8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, lx, ly + 19.5);
        ctx.restore();
        if (screenY >= topY + 42 && screenY <= mapRect.h - 14) {
          hitZones.add(`region-lantern-${st.index}`, lx - 24, screenY - 22, 48, 52, () => {
            this._openLostLantern(st.index);
          });
        }
      }

      vfx.render(ctx);
      ctx.restore(); // 退出世界坐标系

      // 右侧星轨高度计（直观传达无尽云途当前攀登高度）
      if (maxScrollY > 10) {
        const trackTop = topY + 86;
        const trackH = Math.max(80, mapRect.h - trackTop - 20);
        const worldH = this._getWorldHeight(mapRect, visCount);
        const thumbH = Math.max(22, (mapRect.h / worldH) * trackH);
        const thumbY = trackTop + scrollRatio * (trackH - thumbH);
        ctx.save();
        ui.roundRectPath(ctx, W - 9, trackTop, 4, trackH, 2);
        ctx.fillStyle = 'rgba(42, 28, 16, 0.30)';
        ctx.fill();
        ui.roundRectPath(ctx, W - 10, thumbY, 6, thumbH, 3);
        ctx.fillStyle = 'rgba(255, 236, 174, 0.90)';
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // ====== 2. 顶部轻奢科目主题磨砂导航栏（含专属科目徽章、学科名与星辉总览） ======
      const th = ui.getSubjectTheme(this.regionId);
      ui.drawWoodPlaque(ctx, 10, topY, 40, 40, 20, {
        subject: this.regionId,
        noPattern: true,
        pressed: hitZones.isPressed('region-back-world')
      });
      ui.drawIcon(ctx, 'assets/ui/wood-back.png', 18, topY + 8, 24, 24);
      hitZones.add('region-back-world', 8, topY - 2, 46, 46, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.app.switchScene('world');
      });

      ui.drawWoodPlaque(ctx, 56, topY + 2, W - 154, 36, 18, { dark: true, subject: this.regionId });
      ui.drawIcon(ctx, th.icon, 62, topY + 7, 26, 26);
      ctx.font = '700 12px "PingFang SC", "Hiragino Sans GB", sans-serif';
      ctx.fillStyle = '#FFF9F0';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${th.name} · ${th.shortName}`, 93, topY + 20);

      ui.drawWoodPlaque(ctx, W - 92, topY + 2, 82, 36, 18, { dark: true, subject: this.regionId, noPattern: true });
      ui.drawIcon(ctx, 'assets/ui/star-wood-on.png', W - 82, topY + 11, 18, 18);
      ctx.font = '700 11.5px "PingFang SC", sans-serif';
      ctx.fillStyle = th.accentBright;
      ctx.textAlign = 'left';
      ctx.fillText(`${summary.earnedStars} 星`, W - 58, topY + 20);

      // 第二行：一键切换版图 + 定位前沿 + 【方格题阵】一键专练 + 道具坊
      const tabY = topY + 44;
      const styleBtnW = 78;
      const shopBtnW = 84;
      const gridBtnW = 74;
      const locX = 12 + styleBtnW + 5;
      const locW = Math.max(88, W - 12 - shopBtnW - gridBtnW - styleBtnW - 22);

      if (ui.drawStyleToggleButton) {
        ui.drawStyleToggleButton(ctx, 12, tabY, styleBtnW, 26, {
          label: isEggy ? '绘本版' : '蛋仔版',
          fontSize: 10,
          pressed: hitZones.isPressed('region-toggle-style')
        });
      }
      hitZones.add('region-toggle-style', 12, tabY, styleBtnW, 26, () => {
        this.app.toggleEditionStyle();
      });

      ui.drawWoodPlaque(ctx, locX, tabY, locW, 26, 13, { dark: true, subject: this.regionId, noPattern: true });
      ctx.font = '600 9.6px "PingFang SC", sans-serif';
      ctx.fillStyle = th.accentBright;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const totalGoalStages = Math.max(10, summary.unlockedStage);
      const locLabel = locW < 118
        ? `第${this.selectedStageIdx}/${totalGoalStages}关`
        : ui.t(`第 ${this.selectedStageIdx}/${totalGoalStages} 关 · 定位前沿`);
      ctx.fillText(locLabel, locX + locW * 0.5, tabY + 13);
      hitZones.add('region-focus-mage', locX, tabY, locW, 26, () => {
        if (this.app.audio) this.app.audio.playTap();
        if (this.selectedStageIdx !== summary.unlockedStage) {
          this._queueWalkToStage(summary.unlockedStage);
        } else {
          this._focusStage(summary.unlockedStage, false);
        }
      });

      const gridBtnX = W - 12 - shopBtnW - 5 - gridBtnW;
      ui.drawGoldButton(ctx, gridBtnX, tabY, gridBtnW, 26, '方格题阵', {
        fontSize: 10.2,
        r: 13,
        themed: true,
        subject: this.regionId,
        pressed: hitZones.isPressed('region-open-grid-menu')
      });
      hitZones.add('region-open-grid-menu', gridBtnX, tabY, gridBtnW, 26, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.gridMenuOpen = !this.gridMenuOpen;
      });

      const anti = storage.getAntiAddictionStatus();
      const shopBtnX = W - 12 - shopBtnW;
      ui.drawGoldButton(ctx, shopBtnX, tabY, shopBtnW, 26, `道具坊·体力${anti.energy}`, {
        fontSize: 9.6,
        r: 13,
        themed: true,
        subject: this.regionId
      });
      hitZones.add('region-open-shop', shopBtnX, tabY, shopBtnW, 26, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.app.openShopModal();
      });

      // 关卡模式微图例条（帮玩家在选关前一眼看懂节点图标代表的四大玩法）
      const legendW = Math.min(W - 24, 342);
      const legendX = (W - legendW) * 0.5;
      const legendY = mapRect.h - 22;
      ctx.save();
      ui.roundRectPath(ctx, legendX, legendY, legendW, 18, 9);
      ctx.fillStyle = 'rgba(18, 20, 38, 0.76)';
      ctx.fill();
      ctx.font = '600 9.6px "PingFang SC", sans-serif';
      ctx.fillStyle = 'rgba(255, 245, 220, 0.9)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ui.t('图标图例：魔杖·问答战  |  星盘·配对  |  坩埚·炼金  |  方格·思维阵'), W * 0.5, legendY + 9.5, legendW - 12);
      ctx.restore();

      // ====== 3. 底部科目专属磨砂琉璃关卡抽屉与微发光宝石【开始闯关】按钮 ======
      const drawerY = mapRect.h;
      const drawerH = H - drawerY;
      ctx.save();
      const grad = ctx.createLinearGradient(0, drawerY, 0, H);
      grad.addColorStop(0, th.glassDarkTop);
      grad.addColorStop(1, th.glassDarkBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, drawerY, W, drawerH);

      ui.drawSubjectPattern(ctx, 0, drawerY, W, drawerH, this.regionId, 0.13);

      ctx.strokeStyle = ui.createGoldRimGradient(ctx, 0, drawerY, W, 2, th);
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(0, drawerY + 0.8);
      ctx.lineTo(W, drawerY + 0.8);
      ctx.stroke();
      ctx.restore();

      const selStage = this._getStage(this.selectedStageIdx) || this.campaign.stages[0];
      const selStars = Number(summary.starsMap[String(selStage.index)] || 0);

      // 左侧柔光珍珠毛玻璃卡片：关卡名、科目题型徽章、简介
      const infoW = W - 142;
      ui.drawParchmentPanel(ctx, 12, drawerY + 12, infoW, 92, 15, { subject: this.regionId });

      ctx.font = '700 14.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
      ctx.fillStyle = '#201C34';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`${selStage.code} ${ui.t(selStage.name)}`, 24, drawerY + 21);

      const curStyle = ui.getUiStyle ? ui.getUiStyle() : 'storybook';
      const pillTxt = themeCfg && curStyle === 'eggy'
        ? themeCfg.getQuestionTypeLabel(selStage.questionStyle, selStage.styleLabel, 'eggy')
        : selStage.styleLabel;
      ctx.font = '600 10px "PingFang SC", sans-serif';
      const pillW = Math.min(infoW - 24, ctx.measureText(pillTxt).width + 18);
      ui.roundRectPath(ctx, 24, drawerY + 44, pillW, 20, 10);
      ctx.fillStyle = this.campaign.themePalette.badgeBg;
      ctx.fill();
      ctx.fillStyle = '#FFFDF8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillTxt, 24 + pillW * 0.5, drawerY + 54);

      ctx.font = '600 10px "PingFang SC", sans-serif';
      ctx.fillStyle = '#5B5478';
      ctx.textAlign = 'left';
      const seniorChallengeTag =
        profile.ageTier === 'senior'
          ? selStage.isBoss
            ? ' · 贤者挑战'
            : selStage.mode === 'match'
            ? ' · 速配共鸣'
            : ' · 无伤三星'
          : profile.ageTier === 'upper'
          ? selStage.isBoss
            ? ' · 高阶试炼'
            : ' · 进阶试炼'
          : '';
      ctx.fillText(`${tierMeta.label} · ${selStars}/3星${seniorChallengeTag}`, 24 + pillW + 8, drawerY + 54);

      const selEvent = this._getStageEvent(selStage.index);
      const selEvPres = selEvent ? stageEventCfg.getEventPresentation(selEvent, profile.ageTier) : null;
      const descLine = ui.t(selEvPres ? `今日奇遇：${selEvPres.text}` : selStage.desc);
      ui.drawWrappedText(ctx, descLine, 24, drawerY + 70, infoW - 24, 14, {
        font: '500 10.8px "PingFang SC", sans-serif',
        color: selEvPres ? '#B85420' : '#453F62',
        maxLines: 2
      });

      const btnX = W - 120;
      const btnY = drawerY + 24;
      const btnW = 108;
      const btnH = 68;
      ui.drawGoldButton(ctx, btnX, btnY, btnW, btnH, selStage.isBoss ? '挑战 Boss' : '开始闯关', {
        fontSize: 14.5,
        themed: true,
        subject: this.regionId,
        pressed: hitZones.isPressed('region-start-stage')
      });
      hitZones.add('region-start-stage', btnX, btnY, btnW, btnH, () => {
        this._launchSelectedStage();
      });

      // 科目专属【方格题阵】一键选玩面板 & 迷路灯笼精绕路面板（最顶层）
      this._renderGridPuzzleMenu(ctx, hitZones, W, H, tierMeta);
      this._renderLostLanternPanel(ctx, hitZones, W, H);
    }

    _renderGridPuzzleMenu(ctx, hitZones, W, H, tierMeta) {
      if (!this.gridMenuOpen) return;
      const modes = mindPuzzles.getSubjectGridModes
        ? mindPuzzles.getSubjectGridModes(this.regionId)
        : [{ style: 'sudoku', title: '经典宫格数独', desc: '4x4 / 6x6 行列宫数字不重复' }];
      const th = ui.getSubjectTheme(this.regionId);

      ctx.save();
      ctx.fillStyle = 'rgba(12, 14, 30, 0.66)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      hitZones.add('grid-menu-blocker', 0, 0, W, H, () => {
        this.gridMenuOpen = false;
      });

      const pw = Math.min(352, W - 28);
      const px = (W - pw) * 0.5;
      const itemH = modes.length >= 5 ? 50 : modes.length >= 4 ? 53 : 56;
      const itemGap = modes.length >= 5 ? 6 : 8;
      const ph = 114 + modes.length * (itemH + itemGap);
      const py = Math.max(24, (H - ph) * 0.5);

      ui.drawParchmentPanel(ctx, px, py, pw, ph, 20, { subject: this.regionId });
      hitZones.add('grid-menu-card-guard', px, py, pw, ph, () => {});

      ui.drawIcon(ctx, th.icon, px + 16, py + 14, 26, 26);
      ctx.font = '700 15.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
      ctx.fillStyle = '#221C38';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(ui.t(`${th.name} · 方格题阵`), px + 48, py + 15);

      ctx.font = '500 10.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#5E547A';
      ctx.fillText(`随选即玩 · 已适配【${(tierMeta && tierMeta.label) || '当前年级'}】难度 · 不消耗体力`, px + 18, py + 44);

      let cy = py + 66;
      modes.forEach((item, idx) => {
        const cx = px + 14;
        const cw = pw - 28;
        ui.roundRectPath(ctx, cx, cy, cw, itemH, 13);
        ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
        ctx.fill();
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = 'rgba(198, 162, 98, 0.58)';
        ctx.stroke();

        // 左侧 2x2 香槟金方格小纹章
        const gx = cx + 12;
        const gy = cy + 14;
        ui.roundRectPath(ctx, gx, gy, 28, 28, 7);
        ctx.fillStyle = th.glassDarkBot;
        ctx.fill();
        ctx.strokeStyle = '#E8C57B';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(gx + 6, gy + 6, 16, 16);
        ctx.beginPath();
        ctx.moveTo(gx + 14, gy + 6);
        ctx.lineTo(gx + 14, gy + 22);
        ctx.moveTo(gx + 6, gy + 14);
        ctx.lineTo(gx + 22, gy + 14);
        ctx.stroke();

        ctx.font = '700 13px "PingFang SC", sans-serif';
        ctx.fillStyle = '#231D38';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const curSt = ui.getUiStyle ? ui.getUiStyle() : 'storybook';
        const gTitle = themeCfg && curSt === 'eggy'
          ? themeCfg.getQuestionTypeLabel(item.style, item.title, 'eggy')
          : item.title;
        ctx.fillText(gTitle, cx + 48, cy + 11);

        ctx.font = '500 10.2px "PingFang SC", sans-serif';
        ctx.fillStyle = '#5E5678';
        ctx.fillText(ui.t(item.desc), cx + 48, cy + 31);

        const btnW = 68;
        const btnH = 30;
        const btnX = cx + cw - btnW - 10;
        const btnY = cy + (itemH - btnH) * 0.5;
        ui.drawGoldButton(ctx, btnX, btnY, btnW, btnH, '开启方格', {
          fontSize: 11,
          r: 10,
          themed: true,
          subject: this.regionId,
          pressed: hitZones.isPressed(`grid-mode-${item.style}`)
        });

        const launch = () => {
          this.gridMenuOpen = false;
          this.app.startTrial('mind', {
            subject: this.regionId,
            regionId: this.regionId,
            questionStyle: item.style
          });
        };
        hitZones.add(`grid-mode-${item.style}`, cx, cy, cw, itemH, launch);
        hitZones.add(`grid-mode-idx-${idx}`, btnX, btnY, btnW, btnH, launch);
        cy += itemH + itemGap;
      });

      const closeW = 124;
      ui.drawGoldButton(ctx, W * 0.5 - closeW * 0.5, cy + 4, closeW, 32, '返回秘境地图', {
        fontSize: 11.5,
        r: 12,
        secondary: true
      });
      hitZones.add('grid-menu-close', W * 0.5 - closeW * 0.5, cy + 4, closeW, 32, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.gridMenuOpen = false;
      });
    }
  }

  const exported = { RegionMapScene };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.regionMapScene = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
