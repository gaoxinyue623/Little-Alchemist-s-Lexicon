/**
 * 《小法师炼词记》跨端 60fps 2D 游戏总导演 (GameApp)
 * 统一驱动：微信小游戏端 (dist-wxgame/game.js) 与 H5 网页端 (dist-h5/index.html)
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const storage = mods.storage || require('../../utils/storage');
  const gameEngine = mods.gameEngine || require('../../utils/gameEngine');
  const stageCampaign = mods.stageCampaign || require('../../utils/stageCampaign');
  const audio = mods.audioManager || require('../../utils/audioManager');
  const bridge = mods.bridge || require('../platform/bridge');
  const { Camera2D, VfxSystem } = mods.cameraAndVfx || require('./cameraAndVfx');
  const ui = mods.storybookUi || require('../ui/storybookUi');
  const { HitZoneRegistry, roundRectPath } = ui;
  const { WorldMapScene } = mods.worldMapScene || require('../scenes/worldMapScene');
  const { RegionMapScene } = mods.regionMapScene || require('../scenes/regionMapScene');
  const { InkBattleScene } = mods.inkBattleScene || require('../scenes/inkBattleScene');
  const { AstrolabeMatchScene } = mods.astrolabeMatchScene || require('../scenes/astrolabeMatchScene');
  const { AlchemyWorkshopScene } = mods.alchemyWorkshopScene || require('../scenes/alchemyWorkshopScene');
  const { MindTrialScene } = mods.mindTrialScene || require('../scenes/mindTrialScene');
  const { StorybookModals } = mods.modals || require('../ui/modals');

  const CORE_TEXTURES = [
    'assets/art/world-map.jpg',
    'assets/sprites/girl-portrait.jpg',
    'assets/sprites/boy-portrait.jpg',
    'assets/ui/rune-tile-0.png',
    'assets/ui/rune-tile-1.png',
    'assets/ui/rune-tile-2.png',
    'assets/ui/rune-tile-3.png',
    'assets/ui/biome-all.png',
    'assets/ui/biome-math.png',
    'assets/ui/biome-general.png',
    'assets/ui/biome-english.png',
    'assets/ui/biome-life.png',
    'assets/ui/biome-science.png',
    'assets/ui/biome-logic.png',
    'assets/ui/biome-art.png',
    'assets/ui/star-wood-on.png',
    'assets/ui/star-wood-off.png',
    'assets/ui/mana-crystal.png',
    'assets/ui/sound-on.png',
    'assets/ui/sound-off.png',
    'assets/ui/quill-scroll.png',
    'assets/ui/wax-medal.png',
    'assets/ui/hourglass.png',
    'assets/ui/wood-back.png',
    'assets/ui/mage-token.png',
    'assets/ui/mode-battle.png',
    'assets/ui/mode-runes.png',
    'assets/ui/mode-cauldron.png',
    'assets/ui/star-gem.png',
    'assets/ui/potion-red.png',
    'assets/ui/potion-blue.png',
    'assets/ui/potion-amber.png'
  ];

  class GameApp {
    constructor(options = {}) {
      if (options.assetPrefix !== undefined) {
        bridge.setAssetPrefix(options.assetPrefix);
      }
      this.storage = storage;
      this.gameEngine = gameEngine;
      this.stageCampaign = stageCampaign;
      this.audio = audio;
      this.runtime = bridge.createStageRuntime(options);
      this.camera = new Camera2D();
      this.vfx = new VfxSystem();
      this.hitZones = new HitZoneRegistry();

      this.worldScene = new WorldMapScene(this);
      this.regionScene = new RegionMapScene(this);
      this.quizScene = new InkBattleScene(this);
      this.matchScene = new AstrolabeMatchScene(this);
      this.spellScene = new AlchemyWorkshopScene(this);
      this.mindScene = new MindTrialScene(this);
      this.scenes = {
        world: this.worldScene,
        region: this.regionScene,
        quiz: this.quizScene,
        match: this.matchScene,
        spell: this.spellScene,
        mind: this.mindScene
      };

      this.currentSceneKey = 'world';
      this.currentScene = this.worldScene;
      this.modals = new StorybookModals(this);

      // 水墨云雾转场遮罩、全局触控星芒涟漪与防沉迷游玩计时累加器
      this.fadeAlpha = 0;
      this.toastText = '';
      this.toastTimer = 0;
      this.playTimeAccum = 0;
      this.warned25Min = false;
      this.touchRipples = [];

      this._bindEvents();
    }

    spawnTouchRipple(x, y, strong = false) {
      if (this.touchRipples.length > 10) this.touchRipples.shift();
      const motes = [];
      const n = strong ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
        const spd = (strong ? 34 : 22) + Math.random() * 18;
        motes.push({
          dx: 0,
          dy: 0,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 10,
          r: (strong ? 2.8 : 2.1) + Math.random() * 1.2
        });
      }
      this.touchRipples.push({
        x,
        y,
        life: 0,
        maxLife: strong ? 0.44 : 0.34,
        maxR: strong ? 28 : 20,
        motes
      });
    }

    _bindEvents() {
      this._ptrDownPos = null;
      this.runtime.onPointerDown = (x, y) => {
        const hit = this.hitZones.hitTest(x, y);
        this.hitZones.activeId = hit ? hit.id : null;
        this._ptrDownPos = { x, y, dragged: false };
        this.spawnTouchRipple(x, y, Boolean(hit));
        if (!this.modals.activeModal && this.currentScene.onPointerDown) {
          this.currentScene.onPointerDown(x, y);
        }
      };

      this.runtime.onPointerMove = (x, y) => {
        if (this._ptrDownPos && !this._ptrDownPos.dragged) {
          if (Math.hypot(x - this._ptrDownPos.x, y - this._ptrDownPos.y) > 10) {
            this._ptrDownPos.dragged = true;
            this.hitZones.activeId = null;
          }
        }
        if (!this.modals.activeModal && this.currentScene.onPointerMove) {
          this.currentScene.onPointerMove(x, y);
        }
      };

      this.runtime.onPointerUp = (x, y) => {
        const pressedId = this.hitZones.activeId;
        const wasDragged = Boolean(this._ptrDownPos && this._ptrDownPos.dragged);
        this.hitZones.activeId = null;
        this._ptrDownPos = null;

        // 若场景正处于拖拽交互（如炼金拖拽药瓶倾倒入锅），优先交由场景处理松手释放
        if (!this.modals.activeModal && this.currentScene && this.currentScene.dragBottle) {
          if (this.currentScene.onPointerUp) this.currentScene.onPointerUp(x, y);
          return;
        }

        // 仅当按下与松开落在同一按钮且未发生跨阈值拖拽时才触发点击，杜绝拖图松手误触 HUD 或弹窗滑出误点
        const hit = !wasDragged ? this.hitZones.hitTest(x, y) : null;
        if (hit && pressedId && hit.id === pressedId) {
          if (!this.modals.activeModal && this.currentScene && this.currentScene.dragging && this.currentScene.onPointerUp) {
            this.currentScene.onPointerUp(x, y);
          }
          if (hit.onTap) hit.onTap();
          return;
        }

        if (!this.modals.activeModal && this.currentScene.onPointerUp) {
          this.currentScene.onPointerUp(x, y);
        }
      };

      this.runtime.onWheel = (deltaY) => {
        if (!this.modals.activeModal && this.currentScene.onWheel) {
          this.currentScene.onWheel(deltaY);
        }
      };

      this.runtime.onVisibility = (visible) => {
        if (!this.audio) return;
        if (visible) this.audio.resumeBgm();
        else this.audio.pauseBgm();
      };
    }

    showToast(text, seconds = 1.6) {
      const raw = String(text || '');
      this.toastText = ui && ui.t ? ui.t(raw) : raw;
      this.toastTimer = seconds;
    }

    /** 一键切换「水墨绘本版 <-> 蛋仔派对版」（全UI皮肤 + 大地图/赛道/舞台 + 主角形态 + 全套儿童话术实时热切换） */
    toggleEditionStyle(targetStyle) {
      const nextProf = targetStyle
        ? this.storage.setUiStyle(targetStyle)
        : this.storage.toggleUiStyle();
      const meta = this.storage.getEditionMeta(nextProf.uiStyle);
      if (ui && ui.setUiStyle) ui.setUiStyle(null); // 跟随 storage 实时读取
      if (this.audio) {
        if (this.audio.playCreate) this.audio.playCreate();
        else this.audio.playTap();
      }
      bridge.vibrate(true);
      if (this.vfx) {
        this.vfx.spawnBurst(
          this.runtime.width * 0.5,
          this.runtime.height * 0.36,
          nextProf.uiStyle === 'eggy' ? 'sakura' : 'gold',
          22
        );
      }
      if (this.worldScene && this.worldScene.mage) this.worldScene.mage.playWin();
      if (this.regionScene && this.regionScene.mage) this.regionScene.mage.playWin();
      this.showToast(meta.toastSwitch || `已切换至${meta.name}`, 2.4);
      return nextProf.uiStyle;
    }

    /** 每日星辉委托完成轻量庆祝（只弹暖心提示 + 星辉火花，不弹复杂弹窗；低龄段配语音） */
    celebrateCommissions(list) {
      if (!Array.isArray(list) || list.length === 0) return;
      const first = list[0];
      const msg = `星辉委托完成：${first.title}（${first.rewardText}）`;
      this.showToast(msg, 2.8);
      if (this.audio) {
        this.audio.playMatch();
        if (this.audio.speakPraise) {
          this.audio.speakPraise('太好啦，今天的星辉委托完成咯，你真棒！', 'commission_done');
        }
      }
      if (this.vfx) {
        this.vfx.spawnBurst(this.runtime.width * 0.5, this.runtime.height * 0.34, 'gold', 14);
      }
    }

    openCreatorModal() {
      this.modals.openCreator();
    }

    openNotebookModal() {
      this.modals.openNotebook();
    }

    openCampModal() {
      this.modals.openCamp();
    }

    openShopModal() {
      this.modals.openShop();
    }

    openRestModal(reason = 'time') {
      this.modals.openRest(reason);
    }

    switchScene(key, params = {}) {
      const next = this.scenes[key] || this.worldScene;
      this.currentSceneKey = key;
      this.currentScene = next;
      this.fadeAlpha = 0.62;
      const activeSubj = params.regionId || params.subject || this.storage.loadProfile().selectedSubject || 'all';
      if (ui && ui.setActiveSubject) ui.setActiveSubject(activeSubj);
      next.enter(params);
    }

    openRegionMap(regionId, opts = {}) {
      const profile = this.storage.loadProfile();
      const rid = regionId || profile.selectedSubject || 'all';
      this.storage.setSelectedSubject(rid);
      this.switchScene('region', {
        regionId: rid,
        focusStage: opts.focusStage || null,
        walkFromStage: opts.walkFromStage || null
      });
    }

    startCampaignStage({ regionId, stageIndex }) {
      const anti = this.storage.consumeEnergy(1);
      if (!anti.ok) {
        this.openRestModal(anti.reason);
        return false;
      }
      this.lastCampaignTicket = {
        at: Date.now(),
        refunded: false
      };
      const profile = this.storage.loadProfile();
      const rid = regionId || profile.selectedSubject || 'all';
      const campaign = this.stageCampaign.getRegionCampaign(rid);
      const st = this.stageCampaign.getStageConfig(rid, stageIndex || 1);
      const visList = this.stageCampaign.getVisibleStages
        ? this.stageCampaign.getVisibleStages(rid, Math.max(st.index, 10))
        : campaign.stages;
      const stageEvMod = (globalThis.FLA_MODULES && globalThis.FLA_MODULES.stageEventConfig) || require('../../data/stageEventConfig');
      const stageEvent = stageEvMod.getStageEvent({
        dateKey: this.storage.getTodayKey(),
        regionId: rid,
        stageIndex: st.index,
        stageModes: visList.map((s) => s.mode)
      });
      this.switchScene(st.mode, {
        subject: rid,
        regionId: rid,
        stageIndex: st.index,
        stageConfig: st,
        stageEvent,
        questionStyle: st.questionStyle || 'choice',
        count: st.count || 6,
        ageTier: profile.ageTier || 'junior',
        reviewOnly: false
      });
      return true;
    }

    startTrial(mode, extraParams = {}) {
      // 健康守护底线：任何试炼入口均不得突破每日护眼时长上限
      const anti = this.storage.getAntiAddictionStatus();
      if (anti.timeExceeded) {
        this.openRestModal('time');
        return false;
      }
      const profile = this.storage.loadProfile();
      if (this.audio) this.audio.playTap();
      bridge.vibrate(true);

      let target = mode;
      if (target === 'random') {
        const list = ['quiz', 'match', 'spell'];
        target = list[Math.floor(Math.random() * list.length)];
      }
      this.switchScene(target, {
        subject: extraParams.subject || profile.selectedSubject || 'all',
        ageTier: extraParams.ageTier || profile.ageTier || 'junior',
        reviewOnly: Boolean(extraParams.reviewOnly),
        regionId: extraParams.regionId || null,
        stageIndex: extraParams.stageIndex || null,
        stageConfig: extraParams.stageConfig || null,
        questionStyle: extraParams.questionStyle || 'choice',
        count: extraParams.count || undefined,
        expedition: Boolean(extraParams.expedition)
      });
    }

    /**
     * 迷雾小精灵「净化小远征」：3 题一轮，只从错题手札出题
     * - 不消耗体力；护眼时长已用尽时不开启（进入后仍按常规计入护眼时长）
     */
    startPurifyExpedition(subject = 'all') {
      const anti = this.storage.getAntiAddictionStatus();
      if (anti.timeExceeded) {
        this.openRestModal('time');
        return false;
      }
      const profile = this.storage.loadProfile();
      const pool = profile.mistakes.filter(
        (m) => Array.isArray(m.options) && m.options.length >= 2 && (subject === 'all' || m.subject === subject)
      );
      if (pool.length === 0) {
        this.showToast('这个分卷暂时没有可净化的迷雾小精灵', 2.2);
        return false;
      }
      const purifyMod = (globalThis.FLA_MODULES && globalThis.FLA_MODULES.purifyConfig) || require('../../data/purifyConfig');
      this.startTrial('quiz', {
        subject,
        reviewOnly: true,
        expedition: true,
        count: purifyMod.PURIFY.roundSize,
        questionStyle: 'choice'
      });
      return true;
    }

    tryRefundUntouchedStage(hasProgress = false) {
      if (
        !hasProgress &&
        this.lastCampaignTicket &&
        !this.lastCampaignTicket.refunded &&
        typeof this.storage.refundEnergy === 'function'
      ) {
        this.lastCampaignTicket.refunded = true;
        this.storage.refundEnergy(1);
        this.showToast('未作答退出关卡，已返还 1 点冒险体力', 2.0);
        return true;
      }
      return false;
    }

    start() {
      CORE_TEXTURES.forEach((p) => bridge.loadImage(p));
      this.worldScene.enter();

      this.stopLoop = this.runtime.startLoop((dt, ctx) => {
        this.tick(dt, ctx);
      });
      return this;
    }

    tick(dt, ctx) {
      if (ui && ui.tickUiClock) ui.tickUiClock(dt);
      this.camera.update(dt);
      this.vfx.update(dt);
      this.currentScene.update(dt);
      this.modals.update(dt);

      for (let i = this.touchRipples.length - 1; i >= 0; i--) {
        const rp = this.touchRipples[i];
        rp.life += dt;
        if (rp.life >= rp.maxLife) {
          this.touchRipples.splice(i, 1);
          continue;
        }
        for (const m of rp.motes) {
          m.dx += m.vx * dt;
          m.dy += m.vy * dt;
        }
      }

      // 防沉迷健康时长统计（每累计 5 秒落盘一次，满 25 分钟提醒，正在闯关时等本局结束再温和休息，绝不中途强切抹掉进度）
      const inActiveTrial =
        this.currentSceneKey === 'quiz' ||
        this.currentSceneKey === 'match' ||
        this.currentSceneKey === 'spell' ||
        this.currentSceneKey === 'mind';
      if (inActiveTrial && !this.modals.activeModal) {
        this.playTimeAccum += dt;
        if (this.playTimeAccum >= 5) {
          this.storage.addPlaySeconds(5);
          this.playTimeAccum -= 5;
          const anti = this.storage.getAntiAddictionStatus();
          if (!this.warned25Min && anti.remainSeconds <= 300 && anti.remainSeconds > 0) {
            this.warned25Min = true;
            this.showToast('已修行 25 分钟，5 分钟后将进入护眼休息哦~', 3.2);
          } else if (anti.timeExceeded && !this.pendingRestNoticeShown) {
            this.pendingRestNoticeShown = true;
            this.showToast('护眼时长已满，完成本关结算后休息一下眼睛吧~', 3.2);
          }
        }
      } else if (this.currentSceneKey === 'region' && !this.modals.activeModal && this.pendingRestNoticeShown) {
        const anti = this.storage.getAntiAddictionStatus();
        if (anti.timeExceeded) {
          this.pendingRestNoticeShown = false;
          this.openRestModal('time');
        }
      }

      if (this.fadeAlpha > 0) {
        this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * 2.4);
      }
      if (this.toastTimer > 0) {
        this.toastTimer = Math.max(0, this.toastTimer - dt);
      }

      const W = this.runtime.width;
      const H = this.runtime.height;
      ctx.clearRect(0, 0, W, H);

      this.hitZones.clear();
      this.currentScene.render(ctx, this.hitZones);
      this.modals.render(ctx, this.hitZones);

      // 柔光星雾转场渐变
      if (this.fadeAlpha > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(18, 20, 38, ${this.fadeAlpha * 0.68})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // 全局触控星芒/糖果派对涟漪
      if (this.touchRipples.length > 0) {
        const th = ui.getSubjectTheme ? ui.getSubjectTheme() : null;
        const eggy = ui.isEggyStyle && ui.isEggyStyle();
        const eggyCols = ['#FFE042', '#FF78B8', '#46D4FF', '#5EE89E'];
        for (const rp of this.touchRipples) {
          const p = rp.life / rp.maxLife;
          const ease = 1 - Math.pow(1 - p, 3);
          const alpha = (1 - p) * (eggy ? 0.88 : 0.76);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = eggy ? '#FFE042' : ((th && th.accentBright) || '#FFE9A6');
          ctx.lineWidth = Math.max(0.9, (eggy ? 2.6 : 1.8) * (1 - p));
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, 4 + (rp.maxR - 4) * ease, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#FFF8D8';
          rp.motes.forEach((m, mi) => {
            const sr = m.r * (1 - p * 0.65);
            const mx = rp.x + m.dx;
            const my = rp.y + m.dy;
            if (eggy && ui.drawRoundedFiveStar) {
              ctx.fillStyle = eggyCols[mi % eggyCols.length];
              ui.drawRoundedFiveStar(ctx, mx, my, sr * 1.35, sr * 0.68);
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.moveTo(mx, my - sr);
              ctx.lineTo(mx + sr * 0.36, my);
              ctx.lineTo(mx, my + sr);
              ctx.lineTo(mx - sr * 0.36, my);
              ctx.closePath();
              ctx.fill();
            }
          });
          ctx.restore();
        }
      }

      // 轻奢磨砂毛玻璃鎏金细边轻提示 Toast
      if (this.toastTimer > 0 && this.toastText) {
        const alpha = Math.min(1, this.toastTimer * 3.5);
        const lift = (1 - alpha) * 8;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '600 12.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
        const tw = Math.min(W - 36, ctx.measureText(this.toastText).width + 42);
        const tx = (W - tw) * 0.5;
        const ty = H - 142 + lift;
        ui.drawWoodPlaque(ctx, tx, ty, tw, 36, 18, { dark: true, noPattern: true });
        ctx.fillStyle = '#FFF9EE';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.toastText, W * 0.5, ty + 18);
        ctx.restore();
      }
    }
  }

  const exported = { GameApp };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.gameApp = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
