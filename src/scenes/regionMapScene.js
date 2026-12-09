/**
 * 秘境专属独立闯关地图场景 (RegionMapScene)
 * - 每个秘境（语灵溪谷 / 数理浮岛 / 云梦竹林 / 万象星坛）拥有各自独立的 2.5D 主题地形图、环境动效与 6 关递进山径
 * - 未通关的前序关卡锁封在薄雾之中；小法师沿专属山径真实跑动至选中关卡节点
 * - 底部展示紧凑的关卡详情木匾（关卡名 + 多元题型标签 + 简介 + 【开始闯关】按钮）
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const bridge = mods.bridge || require('../platform/bridge');
  const ui = mods.storybookUi || require('../ui/storybookUi');
  const stageCampaign = mods.stageCampaign || require('../../utils/stageCampaign');
  const stageEventCfg = mods.stageEventConfig || require('../../data/stageEventConfig');
  const { MagePuppetRig } = mods.actors || require('../actors/magePuppet');

  class RegionMapScene {
    constructor(app) {
      this.app = app;
      this.regionId = 'english';
      this.campaign = stageCampaign.getRegionCampaign('english');
      this.chapterPage = 0; // 0: 1~5关, 1: 6~10关
      this.selectedStageIdx = 1;
      this.currentNodeIdx = 1;
      this.pathQueue = [];
      this.mage = new MagePuppetRig('girl');
      this.mage.scale = 0.37;
      this.time = 0;
      this.lanternEvent = null; // 迷路灯笼精 1 题绕路面板状态

      this.particles = Array.from({ length: 16 }, (_, i) => ({
        rx: (i * 0.17 + 0.08) % 0.92 + 0.04,
        ry: (i * 0.23 + 0.11) % 0.84 + 0.08,
        phase: i * 1.15,
        speed: 0.015 + (i % 4) * 0.006,
        size: 2.2 + (i % 3) * 1.1
      }));

      this.leaves = Array.from({ length: 14 }, (_, i) => ({
        rx: (i * 0.19 + 0.05) % 0.94,
        ry: (i * 0.13 + 0.04) % 0.90,
        phase: i * 1.37,
        vx: 0.022 + (i % 4) * 0.009,
        vy: 0.026 + (i % 3) * 0.008,
        size: 4.5 + (i % 3) * 1.6
      }));

      // 预加载四大秘境专属 2.5D 主题地图底图
      bridge.loadImage('assets/art/map-english.jpg');
      bridge.loadImage('assets/art/map-math.jpg');
      bridge.loadImage('assets/art/map-general.jpg');
      bridge.loadImage('assets/art/map-all.jpg');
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

    _stageToPoint(stage, mapRect) {
      const topPad = this.app.runtime.safeTop + 86;
      const botPad = 30;
      const usableH = Math.max(240, mapRect.h - topPad - botPad);
      return {
        x: mapRect.x + stage.rx * mapRect.w,
        y: topPad + stage.ry * usableH
      };
    }

    _getVisibleStages() {
      return this.campaign.stages.filter((s) => (s.page || 0) === this.chapterPage);
    }

    enter(params = {}) {
      const { storage, audio, camera, vfx } = this.app;
      const profile = storage.loadProfile();
      this.regionId = params.regionId || profile.selectedSubject || 'english';
      storage.setSelectedSubject(this.regionId);
      this.campaign = stageCampaign.getRegionCampaign(this.regionId);
      const summary = storage.getRegionProgressSummary(profile, this.regionId);

      const targetIdx = params.focusStage
        ? Math.max(1, Math.min(summary.unlockedStage, params.focusStage))
        : summary.unlockedStage;

      this.selectedStageIdx = targetIdx;
      this.chapterPage = targetIdx > 5 ? 1 : 0;
      this.currentNodeIdx = params.walkFromStage && params.walkFromStage !== targetIdx
        ? Math.max(1, Math.min(this.campaign.stages.length, params.walkFromStage))
        : targetIdx;

      this.mage.setGender(profile.gender);
      camera.reset();
      vfx.clear();

      const mapRect = this._getMapRect();
      const startStage = this.campaign.stages[this.currentNodeIdx - 1];
      const startPt = this._stageToPoint(startStage, mapRect);
      this.mage.x = startPt.x - 28;
      this.mage.y = startPt.y + 8;
      this.mage.setWalking(false);
      this.pathQueue = [];
      this.lanternEvent = null;

      if (this.currentNodeIdx !== this.selectedStageIdx) {
        this._queueWalkToStage(this.selectedStageIdx);
      }

      if (audio) audio.playBgm('world');
    }

    _queueWalkToStage(targetIdx) {
      this.selectedStageIdx = targetIdx;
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
      return stageEventCfg.getStageEvent({
        dateKey: storage.getTodayKey(),
        regionId: this.regionId,
        stageIndex,
        stageModes: this.campaign.stages.map((s) => s.mode)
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
      ctx.fillText('迷路灯笼精 · 绕路小事件', px + 46, py + 16);

      ctx.font = '700 10.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#7A5A3A';
      ctx.fillText('答 1 题送魔力水晶 · 不消耗体力 · 可随时直行闯关', px + 20, py + 44);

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
          ui.drawGoldButton(ctx, ox, oy, ow, optH, label, { secondary: true, fontSize: 12.5 });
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
        ctx.fillText(le.result.line, W * 0.5, oy + 4);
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
      const st = this.campaign.stages[this.selectedStageIdx - 1];
      if (!st) return;
      if (audio) audio.playTap();
      bridge.vibrate(true);

      this.app.startCampaignStage({
        regionId: this.regionId,
        stageIndex: st.index
      });
    }

    onPointerDown() {}
    onPointerMove() {}

    onPointerUp(x, y) {
      const mapRect = this._getMapRect();
      if (y > mapRect.h) return false;
      const { storage, audio } = this.app;
      const profile = storage.loadProfile();
      const summary = storage.getRegionProgressSummary(profile, this.regionId);

      const visibleStages = this._getVisibleStages();
      for (const st of visibleStages) {
        const pt = this._stageToPoint(st, mapRect);
        const radius = st.isBoss ? 34 : 28;
        if (Math.hypot(x - pt.x, y - pt.y) <= radius) {
          if (st.index > summary.unlockedStage) {
            if (audio) audio.playWrong();
            const prevStage = this.campaign.stages[st.index - 2];
            this.app.showToast(`通关 ${prevStage ? prevStage.code : '前序关卡'} 后解锁【${st.name}】`);
            return true;
          }
          if (audio) audio.playTap();
          bridge.vibrate(true);
          if (st.index === this.selectedStageIdx && this.pathQueue.length === 0) {
            this._launchSelectedStage();
          } else {
            this._queueWalkToStage(st.index);
          }
          return true;
        }
      }
      return false;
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

      if (this.pathQueue.length > 0) {
        const nextIdx = this.pathQueue[0];
        const nextStage = this.campaign.stages[nextIdx - 1];
        const nextPt = this._stageToPoint(nextStage, mapRect);
        const goalX = nextPt.x - 28;
        const goalY = nextPt.y + 8;
        const dx = goalX - this.mage.x;
        const dy = goalY - this.mage.y;
        const dist = Math.hypot(dx, dy);
        const speed = 185;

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
        const anchorStage = this.campaign.stages[this.currentNodeIdx - 1];
        if (anchorStage) {
          const anchorPt = this._stageToPoint(anchorStage, mapRect);
          this.mage.x = anchorPt.x - 28;
          this.mage.y = anchorPt.y + 8;
        }
        this.mage.setFlying(false);
        this.mage.setWalking(false);
      }

      this.mage.update(dt, this.app.vfx);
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

    _renderAmbientBiome(ctx, mapRect) {
      const pal = this.campaign.themePalette;
      const t = this.time;

      // 主题色微光空气透视渐变（保留高清手绘原画通透感，不压暗画面）
      const tint = ctx.createLinearGradient(0, 0, 0, mapRect.h);
      tint.addColorStop(0, pal.tintTop);
      tint.addColorStop(1, pal.tintBottom);
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, mapRect.w, mapRect.h);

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

    _renderTrail(ctx, mapRect, unlockedStage) {
      const stages = this._getVisibleStages();
      const pal = this.campaign.themePalette;

      for (let i = 0; i < stages.length - 1; i++) {
        const pA = this._stageToPoint(stages[i], mapRect);
        const pB = this._stageToPoint(stages[i + 1], mapRect);
        const segUnlocked = stages[i + 1].index <= unlockedStage;

        // 柔和 S 形贝塞尔山径
        const midX = (pA.x + pB.x) * 0.5 + (i % 2 === 0 ? 18 : -18);
        const midY = (pA.y + pB.y) * 0.5;
        const steps = 8;

        for (let k = 1; k < steps; k++) {
          const u = k / steps;
          const inv = 1 - u;
          const sx = inv * inv * pA.x + 2 * inv * u * midX + u * u * pB.x;
          const sy = inv * inv * pA.y + 2 * inv * u * midY + u * u * pB.y;

          ctx.save();
          if (segUnlocked) {
            ctx.fillStyle = pal.trailStroke;
            ctx.beginPath();
            ctx.ellipse(sx, sy + 2.4, 7.5, 4.4, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = pal.trailBase;
            ctx.strokeStyle = pal.trailStroke;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(sx, sy, 7.2, 4.1, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(235, 224, 200, 0.52)';
            ctx.beginPath();
            ctx.ellipse(sx, sy, 5.2, 3.0, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    _renderStageNode(ctx, st, pt, unlockedStage, earnedStars, isSelected) {
      const pal = this.campaign.themePalette;
      const unlocked = st.index <= unlockedStage;
      const isFrontier = st.index === unlockedStage;
      const r = st.isBoss ? 26 : 21;
      const pulse = isSelected || isFrontier ? Math.sin(this.time * 4.2) * 3 : 0;

      ctx.save();
      ctx.translate(pt.x, pt.y);

      // 2.5D 地面投影底座
      ctx.fillStyle = 'rgba(32, 20, 12, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.72, r + 6, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      // 选中或当前推进关卡的发光魔法环
      if (isSelected || isFrontier) {
        ctx.strokeStyle = isSelected ? '#FFE985' : pal.trailGlow;
        ctx.lineWidth = isSelected ? 3.2 : 2.2;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.ellipse(0, r * 0.56, r + 9 + pulse, (r + 5) * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // 立体石质奖章底边厚度
      ctx.fillStyle = unlocked ? '#4A2F1C' : '#4E463F';
      ctx.beginPath();
      ctx.arc(0, 4, r, 0, Math.PI * 2);
      ctx.fill();

      // 奖章主面
      const grad = ctx.createRadialGradient(-4, -6, 3, 0, 0, r);
      if (!unlocked) {
        grad.addColorStop(0, '#B9AFA2');
        grad.addColorStop(1, '#857A6D');
      } else if (st.isBoss) {
        grad.addColorStop(0, '#FFD479');
        grad.addColorStop(1, '#B85432');
      } else if (earnedStars > 0) {
        grad.addColorStop(0, '#FFF2B8');
        grad.addColorStop(1, '#D69F3D');
      } else {
        grad.addColorStop(0, '#FFF8E4');
        grad.addColorStop(1, '#CFA668');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = isSelected ? 3 : 2.2;
      ctx.strokeStyle = isSelected ? '#FFF4BD' : '#3A2313';
      ctx.stroke();

      if (!unlocked) {
        this._drawPadlock(ctx, 0, 0);
      } else {
        // 关卡编号
        ctx.font = st.isBoss ? '900 13px "Songti SC", "PingFang SC", serif' : '900 12px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = st.isBoss ? '#FFF8E8' : '#352010';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.isBoss ? 'BOSS' : st.code, 0, -1);
      }

      // 关卡名称木签
      const tagW = st.isBoss ? 86 : 74;
      const tagY = r + 6;
      ui.roundRectPath(ctx, -tagW * 0.5, tagY, tagW, 20, 8);
      ctx.fillStyle = unlocked ? (isSelected ? '#FFF2C6' : 'rgba(62, 38, 22, 0.88)') : 'rgba(92, 82, 72, 0.78)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#382314';
      ctx.stroke();

      ctx.font = '900 10.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = unlocked ? (isSelected ? '#321D0E' : '#FFF7E5') : '#E4DBCE';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.name, 0, tagY + 10.5);

      // 已解锁关卡显示三枚迷你星辉
      if (unlocked) {
        for (let s = 0; s < 3; s++) {
          const icon = s < earnedStars ? 'assets/ui/star-wood-on.png' : 'assets/ui/star-wood-off.png';
          ui.drawIcon(ctx, icon, -19 + s * 13, -r - 14, 12, 12);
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

      // ====== 1. 专属秘境独立背景图 + 2.5D 动态环境 ======
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, mapRect.h);
      ctx.clip();

      if (!ui.drawCoverImage(ctx, this.campaign.bgArt, 0, 0, W, mapRect.h, 0.5, 0.5)) {
        ctx.fillStyle = '#CFE0CE';
        ctx.fillRect(0, 0, W, mapRect.h);
      }
      this._renderAmbientBiome(ctx, mapRect);
      this._renderTrail(ctx, mapRect, summary.unlockedStage);

      // Y 轴深度排序绘制当前章节 5 个关卡节点与小法师
      const visibleStages = this._getVisibleStages();
      const renderables = visibleStages.map((st) => {
        const pt = this._stageToPoint(st, mapRect);
        const earned = Number(summary.starsMap[String(st.index)] || 0);
        return {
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
        };
      });
      const mageStage = this.campaign.stages[this.currentNodeIdx - 1];
      if (!mageStage || (mageStage.page || 0) === this.chapterPage) {
        renderables.push({
          y: this.mage.y + 4,
          draw: () => this.mage.render(ctx)
        });
      }
      renderables.sort((a, b) => a.y - b.y);
      for (const item of renderables) item.draw();

      // 秘境地图上的「迷路灯笼精」轻遭遇（可点击绕路答 1 题送金币，也可直接开始闯关直行）
      for (const st of visibleStages) {
        if (st.index > summary.unlockedStage) continue;
        const ev = this._getStageEvent(st.index);
        if (!ev || ev.id !== 'lost_lantern') continue;
        const pt = this._stageToPoint(st, mapRect);
        const claimed = storage.isLanternClaimed(this.regionId, st.index);
        const side = pt.x > W * 0.55 ? -56 : 56;
        const lx = Math.max(30, Math.min(W - 30, pt.x + side));
        const ly = pt.y - 8 + Math.sin(this.time * 3.4 + st.index) * 4;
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
        const tag = claimed ? '已引路' : '迷路灯笼精';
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
        hitZones.add(`region-lantern-${st.index}`, lx - 24, ly - 22, 48, 52, () => {
          this._openLostLantern(st.index);
        });
      }

      vfx.render(ctx);
      ctx.restore();

      // ====== 2. 顶部悬浮返回大陆按钮 + 秘境星辉总览牌 + 前/后章切换条 ======
      ui.drawWoodPlaque(ctx, 10, topY, 40, 40, 20);
      ui.drawIcon(ctx, 'assets/ui/wood-back.png', 19, topY + 9, 22, 22);
      hitZones.add('region-back-world', 8, topY - 2, 46, 46, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.app.switchScene('world');
      });

      ui.drawWoodPlaque(ctx, 58, topY + 2, W - 156, 36, 16, { dark: true });
      ctx.font = '900 13px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFF8E8';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${this.campaign.name} (${summary.clearedCount}/10关)`, 70, topY + 20.5);

      ui.drawWoodPlaque(ctx, W - 92, topY + 2, 82, 36, 16, { dark: true });
      ui.drawIcon(ctx, 'assets/ui/star-wood-on.png', W - 82, topY + 11, 18, 18);
      ctx.font = '900 12px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFE58A';
      ctx.textAlign = 'left';
      ctx.fillText(`${summary.earnedStars}/${summary.maxStars}`, W - 59, topY + 20.5);

      // 第二行：前章(1~5关) / 进阶(6~10关) 切换药丸 + 魔法道具坊入口
      const tabY = topY + 44;
      const tabW = 92;
      [
        { p: 0, label: '前章 1~5关' },
        { p: 1, label: '进阶 6~10关' }
      ].forEach((tab, idx) => {
        const tx = 14 + idx * (tabW + 8);
        const active = this.chapterPage === tab.p;
        ui.roundRectPath(ctx, tx, tabY, tabW, 26, 13);
        ctx.fillStyle = active ? '#FFF2C6' : 'rgba(64, 42, 24, 0.84)';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#3B2516';
        ctx.stroke();
        ctx.font = '900 11px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = active ? '#321D0E' : '#F3DFBE';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tab.label, tx + tabW * 0.5, tabY + 13.5);
        hitZones.add(`region-page-${tab.p}`, tx, tabY, tabW, 26, () => {
          if (this.app.audio) this.app.audio.playTap();
          this.chapterPage = tab.p;
          const firstInPage = tab.p === 0 ? 1 : 6;
          if (this.selectedStageIdx < firstInPage || this.selectedStageIdx > firstInPage + 4) {
            this.selectedStageIdx = Math.min(summary.unlockedStage, firstInPage);
            if (this.selectedStageIdx < firstInPage) this.selectedStageIdx = firstInPage;
          }
        });
      });

      // 右侧体力与道具坊快捷钮
      const anti = storage.getAntiAddictionStatus();
      ui.drawGoldButton(ctx, W - 92, tabY, 82, 26, `道具坊 · 体力${anti.energy}`, {
        fontSize: 10,
        r: 12
      });
      hitZones.add('region-open-shop', W - 92, tabY, 82, 26, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.app.openShopModal();
      });

      // ====== 3. 底部紧凑当前关卡详情与【开始闯关】木匾 ======
      const drawerY = mapRect.h;
      const drawerH = H - drawerY;
      ctx.save();
      const grad = ctx.createLinearGradient(0, drawerY, 0, H);
      grad.addColorStop(0, '#BC8D5F');
      grad.addColorStop(1, '#8C5E38');
      ctx.fillStyle = grad;
      ctx.fillRect(0, drawerY, W, drawerH);

      ctx.strokeStyle = '#3B2516';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, drawerY + 1.5);
      ctx.lineTo(W, drawerY + 1.5);
      ctx.stroke();
      ctx.restore();

      const selStage = this.campaign.stages[this.selectedStageIdx - 1] || this.campaign.stages[0];
      const selStars = Number(summary.starsMap[String(selStage.index)] || 0);

      // 左侧羊皮卡片：关卡名、题型标签、简介
      const infoW = W - 142;
      ui.drawParchmentPanel(ctx, 12, drawerY + 12, infoW, 92, 14);

      ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#2F1C10';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`${selStage.code} ${selStage.name}`, 24, drawerY + 22);

      // 多元题型彩色徽章
      const pillTxt = selStage.styleLabel;
      ctx.font = '900 10.5px "Songti SC", "PingFang SC", serif';
      const pillW = Math.min(infoW - 24, ctx.measureText(pillTxt).width + 18);
      ui.roundRectPath(ctx, 24, drawerY + 44, pillW, 20, 10);
      ctx.fillStyle = this.campaign.themePalette.badgeBg;
      ctx.fill();
      ctx.fillStyle = '#FFF8E8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillTxt, 24 + pillW * 0.5, drawerY + 54.5);

      ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#7A542E';
      ctx.textAlign = 'left';
      const seniorChallengeTag =
        profile.ageTier === 'senior'
          ? selStage.isBoss
            ? ' · 贤者三阶段挑战'
            : selStage.mode === 'match'
            ? ' · 速配共鸣挑战'
            : ' · 无伤三星挑战'
          : '';
      ctx.fillText(`${tierMeta.label} · ${selStars}/3星${seniorChallengeTag}`, 24 + pillW + 8, drawerY + 54.5);

      const selEvent = this._getStageEvent(selStage.index);
      const selEvPres = selEvent ? stageEventCfg.getEventPresentation(selEvent, profile.ageTier) : null;
      const descLine = selEvPres ? `今日奇遇：${selEvPres.text}` : selStage.desc;
      ui.drawWrappedText(ctx, descLine, 24, drawerY + 70, infoW - 24, 14, {
        font: '700 11px "Songti SC", "PingFang SC", serif',
        color: selEvPres ? '#9C5418' : '#5C3C24',
        maxLines: 2
      });

      // 右侧醒目鎏金【开始闯关】大按钮
      const btnX = W - 120;
      const btnY = drawerY + 24;
      const btnW = 108;
      const btnH = 68;
      ui.drawGoldButton(ctx, btnX, btnY, btnW, btnH, selStage.isBoss ? '挑战 Boss' : '开始闯关', {
        fontSize: 15,
        pressed: hitZones.isPressed('region-start-stage')
      });
      hitZones.add('region-start-stage', btnX, btnY, btnW, btnH, () => {
        this._launchSelectedStage();
      });

      // 迷路灯笼精 1 题绕路面板（最顶层）
      this._renderLostLanternPanel(ctx, hitZones, W, H);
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
