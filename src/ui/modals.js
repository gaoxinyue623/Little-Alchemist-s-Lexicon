/**
 * 绘本古卷弹层系统：
 * 1. CreatorModal: 《入学缔约古卷》—— 实时渲染动态呼吸眨眼的图2小女孩（默认）与图1小男孩，支持微信原生键盘输入名讳
 * 2. NotebookModal: 《魔导错题手札·迷雾小精灵净化》—— 学科小精灵、净化小远征、真言衣橱与图鉴故事（渲染见 purifyNotebook.js）
 * 3. CampModal: 《魔导学徒营地》—— 实时骨骼角色展示、一键切换男女形象、阶位经验、三科掌握度与 6 枚火漆勋章墙
 * 4. SettlementModal: 《试炼通关结算古卷》—— 5 秒结算小剧场（三星 / 一二星 / 失败三套剧本，可轻触跳过），渲染见 settlementTheater.js
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const bridge = mods.bridge || require('../platform/bridge');
  const ui = mods.storybookUi || require('../ui/storybookUi');
  const { MagePuppetRig, BossActor, OwlActor } = mods.actors || require('../actors/magePuppet');
  const { VfxSystem } = mods.cameraAndVfx || require('../core/cameraAndVfx');
  const settleCfg = mods.settlementConfig || require('../../data/settlementConfig');
  const { SETTLEMENT_THEATER } = settleCfg;
  const settlementTheater = mods.settlementTheater || require('./settlementTheater');
  const purifyNotebook = mods.purifyNotebook || require('./purifyNotebook');
  const bossPhaseCfg = mods.bossPhaseConfig || require('../../data/bossPhaseConfig');
  const campHome = mods.campHome || require('./campHome');
  const stageStoryCfg = mods.stageStoryConfig || require('../../data/stageStoryConfig');

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }
  function easeOutCubic(p) {
    return 1 - Math.pow(1 - p, 3);
  }

  class StorybookModals {
    constructor(app) {
      this.app = app;
      this.activeModal = null; // null | 'creator' | 'notebook' | 'camp' | 'settlement'

      // 缔约弹窗草稿与两个实时骨骼预览角色
      this.draftGender = 'girl';
      this.draftNickname = '星露';
      this.draftAgeTier = 'junior';
      this.previewGirl = new MagePuppetRig('girl');
      this.previewGirl.scale = 0.34;
      this.previewBoy = new MagePuppetRig('boy');
      this.previewBoy.scale = 0.34;

      // 营地与结算骨骼预览角色
      this.campMage = new MagePuppetRig('girl');
      this.campMage.scale = 0.38;
      this.settleMage = new MagePuppetRig('girl');
      this.settleMage.scale = 0.4;
      // 结算小剧场演员与独立粒子层（绘制于弹层之上）
      this.settleBoss = new BossActor('junior');
      this.settleOwl = new OwlActor();
      this.theaterVfx = new VfxSystem();
      this.theater = null;
      this.theaterLayout = null;

      // 错题手札筛选与分页/滚动
      this.nbSubject = 'all';
      this.nbPage = 0;

      // 结算数据
      this.settlementData = null;
    }

    openCreator() {
      const p = this.app.storage.loadProfile();
      this.draftGender = p.gender || 'girl';
      this.draftNickname = p.nickname || '星露';
      this.draftAgeTier = p.ageTier || 'junior';
      this.draftStyle = p.uiStyle === 'eggy' ? 'eggy' : 'storybook';
      this.activeModal = 'creator';
    }

    openNotebook() {
      this.nbSubject = 'all';
      this.nbPage = 0;
      this.nbView = 'list';
      this.nbStoryIdx = 0;
      this.nbTime = 0;
      const p = this.app.storage.loadProfile();
      this.campMage.setGender(p.gender);
      this.activeModal = 'notebook';
    }

    openCamp() {
      const p = this.app.storage.loadProfile();
      this.campMage.setGender(p.gender);
      this.campMage.cosmeticsOverride = undefined;
      this.campView = 'home';
      this.campBadgeId = null;
      this.campMageBubble = '';
      this.campMageBubbleTimer = 0;
      this.activeModal = 'camp';
    }

    openShop(initialTab) {
      const p = this.app.storage.loadProfile();
      this.campMage.setGender(p.gender);
      this.campMage.cosmeticsOverride = undefined;
      this.shopTab = initialTab || this.shopTab || 'props';
      this.shopPreview = null;
      this.activeModal = 'shop';
    }

    openRest(reason = 'time') {
      this.restReason = reason;
      this.activeModal = 'rest';
    }

    openBestiary() {
      this.bestiaryStoryId = null;
      this.bestiaryPage = 0;
      this.activeModal = 'bestiary';
    }

    openParent() {
      this.parentUnlocked = false;
      this.activeModal = 'parent';
    }

    openSettlement(payload) {
      const p = this.app.storage.loadProfile();
      this.settleMage.setGender(p.gender);
      this.settleMage.charmGlow = 0;
      this.settlementData = payload;
      this.activeModal = 'settlement';
      this._initTheater(payload || {});
    }

    /** 初始化 5 秒结算小剧场（三星 / 一二星 / 失败 三套剧本） */
    _initTheater(data) {
      const { storage } = this.app;
      const cfg = SETTLEMENT_THEATER;
      const stars = Math.max(0, Math.min(3, Number(data.stars) || 0));
      const res = data.settlement || {};
      const xpGain = res.earnedXp !== undefined ? res.earnedXp : res.xpGain || 0;
      const xpNow = res.profile && typeof res.profile.xp === 'number' ? res.profile.xp : storage.loadProfile().xp;
      const xpPrev = Math.max(0, xpNow - xpGain);
      const kind = stars === 0 ? 'fail' : stars === 3 ? 'three' : stars === 2 ? 'two' : 'one';
      this.theater = {
        t: 0,
        dur: cfg.duration,
        kind,
        stars,
        // 净化小远征不出现图鉴卡（避免误以为收录了怪兽图鉴），小精灵统一化作星尘消散
        bossMode: kind === 'fail' ? 'stay' : data.expedition ? 'fade' : stars === 3 || data.bestiaryNew ? 'card' : 'fade',
        xpGain,
        xpPrev,
        xpNow,
        prevRankLevel: storage.getRankInfo(xpPrev).level,
        rankUpFired: false,
        starLanded: [false, false, false],
        cardLanded: false,
        cheer2: false,
        satchelBounce: 0,
        sparkleTimer: 0,
        mistTimer: 0,
        owlCheerTimer: 0,
        storyUnlock:
          stars >= 1 && !data.expedition && data.regionId && data.stageIndex
            ? (stageStoryCfg.getStageNarrative(data.regionId, data.stageIndex) || {}).unlock || ''
            : '',
        nextPreview:
          stars >= 1 && !data.expedition && data.regionId && data.stageIndex
            ? (() => {
                const nextSt =
                  this.app.stageCampaign && this.app.stageCampaign.getStageConfig
                    ? this.app.stageCampaign.getStageConfig(data.regionId, data.stageIndex + 1)
                    : null;
                if (nextSt) {
                  return `下一关：${nextSt.code} ${nextSt.name}（${nextSt.styleLabel}）`;
                }
                const nl = stageStoryCfg.getStageNarrative(data.regionId, data.stageIndex + 1);
                return nl ? `下一关：${nl.name}，${nl.monsterLine}` : '';
              })()
            : '',
        line:
          (stars >= 1 && !data.expedition && data.regionId && data.stageIndex
            ? stageStoryCfg.getChapterClearLine(data.regionId, data.stageIndex)
            : '') || settleCfg.pickLine(cfg.lines[kind])
      };
      this.settleBoss.setAppearance(data.bossKind || 'lantern', data.bossName || '');
      this.settleOwl.cheerTimer = 0;
      this.theaterVfx.clear();
      if (kind === 'fail') this.settleMage.playHit();
      else this.settleMage.playWin();
      // 结算小剧场同步播放拟人化小女孩情感庆祝/鼓励语音
      if (this.app.audio && this.app.audio.speakPraise) {
        const settleHint =
          kind === 'three'
            ? 'settle_3star'
            : kind === 'two'
            ? 'settle_2star'
            : kind === 'one'
            ? 'settle_1star'
            : 'settle_fail';
        this.app.audio.speakPraise(this.theater.line, settleHint);
      }
    }

    _theaterXpAt(t) {
      const th = this.theater;
      const tl = SETTLEMENT_THEATER.timeline;
      const s = th.kind === 'fail' ? tl.failXpStart : tl.xpStart;
      const e = th.kind === 'fail' ? tl.failXpEnd : tl.xpEnd;
      const p = easeOutCubic(clamp01((t - s) / Math.max(0.01, e - s)));
      return th.xpPrev + (th.xpNow - th.xpPrev) * p;
    }

    _starLandTime(i) {
      const tl = SETTLEMENT_THEATER.timeline;
      return tl.starFirstPop + i * tl.starInterval + tl.starPopDur + tl.starFlyDur;
    }

    /** 时间轴事件（落星 / 卡片入包 / 晋升发光 / 猫头鹰撒星）；silent=true 用于跳过时只结算状态 */
    _theaterEvents(dt, silent) {
      const th = this.theater;
      const L = this.theaterLayout;
      if (!th || !L) return;
      const tl = SETTLEMENT_THEATER.timeline;
      const { audio } = this.app;
      const fx = this.theaterVfx;
      const t = th.t;

      if (th.kind !== 'fail' && !th.cheer2 && t >= 1.95) {
        th.cheer2 = true;
        if (!silent) this.settleMage.playWin();
      }

      // 怪兽变小消散：飘散星尘
      if (th.bossMode === 'fade' && !silent && t >= tl.bossStart && t <= tl.bossEnd) {
        th.mistTimer -= dt;
        if (th.mistTimer <= 0) {
          th.mistTimer = 0.1;
          fx.spawnBurst(L.bossX + (Math.random() - 0.5) * 30, L.bossY + (Math.random() - 0.5) * 30, 'cyan', 4);
        }
      }

      // 图鉴卡飞入背包
      if (th.bossMode === 'card' && !th.cardLanded && t >= tl.bossEnd) {
        th.cardLanded = true;
        if (!silent) {
          th.satchelBounce = 1;
          fx.spawnBurst(L.bagX, L.bagY - 8, 'gold', 16);
          if (audio) audio.playMatch();
        }
      }

      // 星章落入背包
      for (let i = 0; i < th.stars; i++) {
        if (!th.starLanded[i] && t >= this._starLandTime(i)) {
          th.starLanded[i] = true;
          if (!silent) {
            th.satchelBounce = 1;
            fx.spawnBurst(L.bagX, L.bagY - 10, 'gold', 12);
            if (audio) audio.playTap();
          }
        }
      }

      // 经验条上涨过程中跨过阶位线 -> 帽尖吊坠发光
      if (!th.rankUpFired) {
        const lv = this.app.storage.getRankInfo(this._theaterXpAt(t)).level;
        if (lv > th.prevRankLevel) {
          th.rankUpFired = true;
          this.settleMage.charmGlow = 1;
          if (!silent) {
            const cw = this.settleMage.charmWorld;
            fx.spawnBurst(cw.x, cw.y, 'gold', 22);
            if (audio) audio.playVictory();
          }
        }
      }

      // 三星：猫头鹰扑翼撒星辉
      if (th.kind === 'three' && t >= tl.owlStart && !silent) {
        th.owlCheerTimer -= dt;
        if (th.owlCheerTimer <= 0) {
          th.owlCheerTimer = 0.85;
          this.settleOwl.cheer();
        }
        th.sparkleTimer -= dt;
        if (th.sparkleTimer <= 0 && L.owlX !== undefined) {
          th.sparkleTimer = 0.07;
          fx.spawnBurst(L.owlX + (Math.random() - 0.5) * 40, L.owlY + 18, Math.random() < 0.5 ? 'gold' : 'cyan', 3);
        }
      }
    }

    _updateTheater(dt) {
      const th = this.theater;
      if (!th) return;
      this.settleMage.update(dt, null);
      this.settleBoss.update(dt);
      this.settleOwl.update(dt);
      this.theaterVfx.update(dt);
      if (th.satchelBounce > 0) th.satchelBounce = Math.max(0, th.satchelBounce - dt * 3);
      // 晋升后吊坠保持柔和微光
      if (th.rankUpFired && this.settleMage.charmGlow > 0.65) {
        this.settleMage.charmGlow = Math.max(0.65, this.settleMage.charmGlow - dt * 0.25);
      }
      if (th.t >= th.dur) return;
      th.t = Math.min(th.dur, th.t + dt);
      this._theaterEvents(dt, false);
    }

    /** 轻触跳过：直接进入剧终状态（奖励早已发放，跳过不影响任何数值） */
    skipSettlementTheater() {
      const th = this.theater;
      if (!th || th.t >= th.dur) return false;
      th.t = th.dur;
      th.skipped = true;
      this._theaterEvents(0, true);
      this.theaterVfx.clear();
      if (th.rankUpFired) this.settleMage.charmGlow = 0.8;
      return true;
    }

    isSettlementTheaterPlaying() {
      return Boolean(this.theater && this.theater.t < this.theater.dur);
    }

    close() {
      this.campMage.cosmeticsOverride = undefined;
      this.shopPreview = null;
      if (ui && ui.setUiStyle) ui.setUiStyle(null);
      this.activeModal = null;
    }

    update(dt) {
      if (!this.activeModal) return;
      if (this.activeModal === 'creator') {
        this.previewGirl.update(dt, null);
        this.previewBoy.update(dt, null);
      } else if (this.activeModal === 'camp') {
        this.campMage.update(dt, null);
        this.settleOwl.update(dt);
        if (this.campMageBubbleTimer > 0) this.campMageBubbleTimer = Math.max(0, this.campMageBubbleTimer - dt);
      } else if (this.activeModal === 'notebook') {
        this.nbTime = (this.nbTime || 0) + dt;
        if (this.nbView === 'wardrobe') this.campMage.update(dt, null);
      } else if (this.activeModal === 'settlement') {
        this._updateTheater(dt);
      } else if (this.activeModal === 'shop') {
        this.campMage.update(dt, null);
      } else if (this.activeModal === 'bestiary') {
        this.settleBoss.update(dt);
      }
    }

    render(ctx, hitZones) {
      if (!this.activeModal) return false;
      const W = this.app.runtime.width;
      const H = this.app.runtime.height;

      // 半透明暖墨遮罩（拦截底层点击）
      ctx.save();
      ctx.fillStyle = 'rgba(26, 16, 9, 0.68)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      hitZones.add('modal-backdrop', 0, 0, W, H, () => {});

      if (this.activeModal === 'creator') {
        this._renderCreator(ctx, hitZones, W, H);
      } else if (this.activeModal === 'notebook') {
        this._renderNotebook(ctx, hitZones, W, H);
      } else if (this.activeModal === 'camp') {
        this._renderCamp(ctx, hitZones, W, H);
      } else if (this.activeModal === 'settlement') {
        this._renderSettlement(ctx, hitZones, W, H);
      } else if (this.activeModal === 'shop') {
        this._renderShop(ctx, hitZones, W, H);
      } else if (this.activeModal === 'rest') {
        this._renderRest(ctx, hitZones, W, H);
      } else if (this.activeModal === 'bestiary') {
        this._renderBestiary(ctx, hitZones, W, H);
      } else if (this.activeModal === 'parent') {
        this._renderParent(ctx, hitZones, W, H);
      }
      return true;
    }

    _renderCreator(ctx, hitZones, W, H) {
      const { storage, audio } = this.app;
      const curDraftStyle = this.draftStyle === 'eggy' ? 'eggy' : 'storybook';
      if (ui && ui.setUiStyle) ui.setUiStyle(curDraftStyle);
      const isEggy = curDraftStyle === 'eggy';

      const pw = W - 32;
      const ph = 520;
      const px = 16;
      const py = Math.max(16, (H - ph) * 0.5);

      ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);

      const alreadyCreated = Boolean(storage.loadProfile().characterCreated);
      if (alreadyCreated) {
        ui.drawGoldButton(ctx, px + pw - 68, py + 12, 54, 28, '关闭', { secondary: true, fontSize: 11.5, r: 10 });
        hitZones.add('creator-close', px + pw - 72, py + 8, 62, 36, () => {
          if (audio) audio.playTap();
          this.close();
        });
      }

      ctx.font = '700 17px "PingFang SC", "Hiragino Sans GB", sans-serif';
      ctx.fillStyle = '#221E38';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        ui.t(alreadyCreated ? '小法师档案 · 形象与年级' : '魔导学堂 · 入学缔约星卷'),
        W * 0.5 - (alreadyCreated ? 18 : 0),
        py + 16
      );

      // ====== 双版图风格一键切换卡片（蛋仔派对版·低龄推荐 vs 水墨绘本版·高阶奇幻） ======
      const stY = py + 44;
      const stGap = 8;
      const stW = (pw - 28 - stGap) * 0.5;
      const styleOptions = [
        { id: 'eggy', title: '蛋仔派对版', sub: '低龄推荐 · Q弹大白话' },
        { id: 'storybook', title: '水墨绘本版', sub: '高阶奇幻 · 唯美秘境' }
      ];
      styleOptions.forEach((opt, idx) => {
        const sx = px + 14 + idx * (stW + stGap);
        const on = curDraftStyle === opt.id;
        ui.roundRectPath(ctx, sx, stY, stW, 42, 12);
        if (on) {
          ctx.fillStyle = opt.id === 'eggy' ? '#FFE248' : '#2C2658';
        } else {
          ctx.fillStyle = 'rgba(242, 238, 250, 0.92)';
        }
        ctx.fill();
        ctx.lineWidth = on ? 2.0 : 1.1;
        ctx.strokeStyle = on ? (opt.id === 'eggy' ? '#4A2608' : '#E6BC64') : 'rgba(182, 170, 204, 0.65)';
        ctx.stroke();

        ctx.font = '800 11.8px "PingFang SC", sans-serif';
        ctx.fillStyle = on ? (opt.id === 'eggy' ? '#381B04' : '#FFF6DC') : '#2D2848';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(opt.title, sx + stW * 0.5, stY + 6);

        ctx.font = '600 9.4px "PingFang SC", sans-serif';
        ctx.fillStyle = on ? (opt.id === 'eggy' ? '#6E3A0C' : '#F4CF7E') : '#6A6288';
        ctx.fillText(opt.sub, sx + stW * 0.5, stY + 24);

        hitZones.add(`draft-style-${opt.id}`, sx, stY, stW, 42, () => {
          const prevDef = storage.getGenderMeta(this.draftGender, this.draftStyle).defaultName;
          this.draftStyle = opt.id;
          const nextDef = storage.getGenderMeta(this.draftGender, opt.id).defaultName;
          if (!this.draftNickname || this.draftNickname === prevDef) {
            this.draftNickname = nextDef;
          }
          if (audio) audio.playTap();
        });
      });

      // 男女小法师 / 蛋小粉蛋小黄 动态立绘卡片
      const cardW = (pw - 36) * 0.5;
      const cardH = 186;
      const cardY = py + 94;

      storage.GENDERS.forEach((rawG, idx) => {
        const g = storage.getGenderMeta(rawG.id, curDraftStyle);
        const cx = px + 14 + idx * (cardW + 8);
        const active = this.draftGender === g.id;

        ctx.save();
        if (active) {
          ctx.shadowColor = isEggy ? 'rgba(255, 198, 42, 0.52)' : 'rgba(236, 186, 84, 0.46)';
          ctx.shadowBlur = 16;
        }
        ui.roundRectPath(ctx, cx, cardY, cardW, cardH, 16);
        ctx.fillStyle = active ? (isEggy ? '#FFFBE6' : 'rgba(255, 250, 236, 0.98)') : 'rgba(242, 238, 250, 0.85)';
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = active ? 2.0 : 1.0;
        ctx.strokeStyle = active ? (isEggy ? '#FF9A2E' : '#DCA442') : 'rgba(182, 168, 204, 0.65)';
        ctx.stroke();
        ctx.restore();

        const rig = g.id === 'boy' ? this.previewBoy : this.previewGirl;
        rig.x = cx + cardW * 0.5 + 4;
        rig.y = cardY + 120;
        rig.render(ctx);

        ctx.font = '700 12.6px "PingFang SC", sans-serif';
        ctx.fillStyle = '#221E38';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`${g.shortLabel} · ${g.label}`, cx + cardW * 0.5, cardY + 130);

        ui.drawWrappedText(ctx, g.desc, cx + cardW * 0.5, cardY + 150, cardW - 14, 13.5, {
          font: '500 10px "PingFang SC", sans-serif',
          color: '#5B5378',
          align: 'center',
          maxLines: 2
        });

        hitZones.add(`pick-gender-${g.id}`, cx, cardY, cardW, cardH, () => {
          const prevDef = storage.getGenderMeta(this.draftGender, curDraftStyle).defaultName;
          const nextDef = g.defaultName;
          if (!this.draftNickname || this.draftNickname === prevDef) {
            this.draftNickname = nextDef;
          }
          this.draftGender = g.id;
          rig.playCast();
          if (audio) audio.playTap();
        });
      });

      // 学徒名讳点击输入栏
      const nameY = cardY + cardH + 14;
      ui.roundRectPath(ctx, px + 14, nameY, pw - 28, 42, 12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.fill();
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = 'rgba(208, 168, 96, 0.72)';
      ctx.stroke();

      ctx.font = '600 12px "PingFang SC", sans-serif';
      ctx.fillStyle = '#5E567A';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ui.t('学徒名讳'), px + 26, nameY + 21);

      ctx.font = '700 14.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#201C36';
      ctx.fillText(this.draftNickname || '星露', px + 94, nameY + 21);

      ctx.font = '500 11px "PingFang SC", sans-serif';
      ctx.fillStyle = '#8A7E9E';
      ctx.textAlign = 'right';
      ctx.fillText('点击修改', px + pw - 26, nameY + 21);

      hitZones.add('edit-nickname', px + 14, nameY, pw - 28, 42, () => {
        if (audio) audio.playTap();
        bridge.promptNickname(this.draftNickname, 8, (val) => {
          this.draftNickname = val;
        });
      });

      // 四档年级难度选择
      const ageY = nameY + 54;
      const tierCount = storage.AGE_TIERS.length;
      const tierGap = 6;
      const pillW = (pw - 28 - tierGap * (tierCount - 1)) / tierCount;
      storage.AGE_TIERS.forEach((rawT, i) => {
        const t = storage.getAgeTierMeta(rawT.id, curDraftStyle);
        const ax = px + 14 + i * (pillW + tierGap);
        const on = this.draftAgeTier === t.id;
        ui.roundRectPath(ctx, ax, ageY, pillW, 42, 11);
        ctx.fillStyle = on ? (isEggy ? '#FFE042' : 'rgba(38, 32, 74, 0.94)') : 'rgba(242, 238, 250, 0.90)';
        ctx.fill();
        ctx.lineWidth = on ? 1.7 : 1.0;
        ctx.strokeStyle = on ? (isEggy ? '#4A2608' : '#E6BC64') : 'rgba(182, 170, 204, 0.62)';
        ctx.stroke();

        ctx.font = '700 11px "PingFang SC", sans-serif';
        ctx.fillStyle = on ? (isEggy ? '#381B04' : '#FFF6DC') : '#322C4E';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(t.label, ax + pillW * 0.5, ageY + 7);
        ctx.font = '500 9.2px "PingFang SC", sans-serif';
        ctx.fillStyle = on ? (isEggy ? '#6E3A0C' : '#F4CF7E') : '#6A6288';
        ctx.fillText(t.badge, ax + pillW * 0.5, ageY + 24);

        hitZones.add(`draft-age-${t.id}`, ax, ageY, pillW, 42, () => {
          this.draftAgeTier = t.id;
          if (audio) audio.playTap();
        });
      });

      // 缔结契约按钮
      const btnY = ageY + 52;
      const confirmLabel = alreadyCreated ? '保存小法师档案' : '缔结契约 · 踏入奇幻大陆';
      ui.drawGoldButton(ctx, px + 14, btnY, pw - 28, 46, confirmLabel, {
        fontSize: 15,
        pressed: hitZones.isPressed('confirm-creator')
      });
      hitZones.add('confirm-creator', px + 14, btnY, pw - 28, 46, () => {
        const wasCreated = Boolean(storage.loadProfile().characterCreated);
        storage.completeCharacterCreation({
          gender: this.draftGender,
          nickname: this.draftNickname,
          ageTier: this.draftAgeTier,
          uiStyle: this.draftStyle
        });
        if (ui && ui.setUiStyle) ui.setUiStyle(null);
        this.app.worldScene.mage.setGender(this.draftGender);
        this.app.worldScene.mage.playWin();
        if (audio) {
          audio.playCreate();
          audio.playBgm('world');
        }
        this.close();
        this.app.showToast(wasCreated ? `已更新档案：${this.draftNickname}` : `欢迎踏入大陆，${this.draftNickname}！`);
      });
    }

    _renderNotebook(ctx, hitZones, W, H) {
      return purifyNotebook.renderNotebook(this, ctx, hitZones, W, H);
    }

    _renderCamp(ctx, hitZones, W, H) {
      return campHome.renderCamp(this, ctx, hitZones, W, H);
    }

    _renderSettlement(ctx, hitZones, W, H) {
      return settlementTheater.renderSettlement(this, ctx, hitZones, W, H);
    }

    _renderShop(ctx, hitZones, W, H) {
      const { storage, audio } = this.app;
      const profile = storage.loadProfile();
      const eq = storage.getEquippedCosmetics();
      const pw = W - 22;
      const ph = Math.min(652, H - 24);
      const px = 11;
      const py = (H - ph) * 0.5;

      ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);

      ctx.font = '900 17.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#2B1B10';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(ui.t('魔法秘宝与角色装扮坊'), px + 16, py + 14);

      ui.drawGoldButton(ctx, px + pw - 72, py + 10, 58, 28, '关闭', {
        secondary: true,
        fontSize: 11.5
      });
      hitZones.add('close-shop', px + pw - 72, py + 10, 58, 28, () => {
        if (audio) audio.playTap();
        this.close();
      });

      // ====== 1. 顶部实时动态主角试穿舞台 + 资产与已穿戴总览 ======
      const stX = px + 12;
      const stY = py + 44;
      const stW = pw - 24;
      const stH = 122;
      ctx.save();
      ui.roundRectPath(ctx, stX, stY, stW, stH, 15);
      const stGrad = ctx.createLinearGradient(stX, stY, stX + stW, stY + stH);
      stGrad.addColorStop(0, '#271D46');
      stGrad.addColorStop(0.55, '#1B2848');
      stGrad.addColorStop(1, '#17132E');
      ctx.fillStyle = stGrad;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#D9AC54';
      ctx.stroke();
      ctx.clip();

      // 角色聚光星台（下移站位并微缩比例，为帽顶皇冠/弦月星冕留足顶部净空，提示文字置于左下角绝不遮挡头饰）
      const stageCx = stX + 68;
      const stageCy = stY + stH - 9;
      const spot = ctx.createRadialGradient(stageCx, stY + 64, 6, stageCx, stY + 66, 72);
      spot.addColorStop(0, 'rgba(255, 232, 156, 0.36)');
      spot.addColorStop(1, 'rgba(255, 232, 156, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(stX, stY, 146, stH);

      const mergedCosmetics = this.shopPreview ? { ...eq, ...this.shopPreview } : eq;
      this.campMage.setGender(profile.gender);
      this.campMage.cosmeticsOverride = mergedCosmetics;
      const prevScale = this.campMage.scale;
      this.campMage.scale = 0.305;
      this.campMage.x = stageCx;
      this.campMage.y = stageCy;
      this.campMage.render(ctx);
      this.campMage.scale = prevScale;

      ui.roundRectPath(ctx, stX + 8, stY + stH - 19, 118, 15, 7.5);
      ctx.fillStyle = 'rgba(10, 8, 22, 0.62)';
      ctx.fill();
      ctx.font = '700 8.8px "PingFang SC", sans-serif';
      ctx.fillStyle = this.shopPreview ? '#9CF6FF' : 'rgba(255, 242, 200, 0.9)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ui.t(this.shopPreview ? '混搭试穿中 · 点此还原' : '点小法师转圈互动'), stX + 67, stY + stH - 11.5);

      // 右侧资产与当前穿戴状态面板
      const infoX = stX + 136;
      const infoW = stW - 146;
      ui.roundRectPath(ctx, infoX, stY + 10, infoW, 30, 9);
      ctx.fillStyle = 'rgba(12, 10, 26, 0.56)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(240, 200, 118, 0.45)';
      ctx.stroke();

      ctx.font = '700 11px "PingFang SC", sans-serif';
      ctx.fillStyle = '#FFE9A8';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ui.t(`星辉 ${profile.stars}  |  水晶 ${profile.coins}`), infoX + 10, stY + 25);

      ctx.font = '700 10.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#FFF5E4';
      ctx.fillText(ui.t(`护心上限 ${profile.playerMaxHp}/5`), infoX + 4, stY + 53);
      for (let h = 0; h < 5; h++) {
        const hx = infoX + 86 + h * 18;
        const hy = stY + 53;
        const active = h < profile.playerMaxHp;
        const isBonus = h >= 3;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.fillStyle = active ? (isBonus ? '#FF477E' : '#E83A5E') : 'rgba(255,255,255,0.16)';
        ctx.strokeStyle = active && isBonus ? '#FFE885' : 'rgba(255, 232, 184, 0.55)';
        ctx.lineWidth = active && isBonus ? 1.6 : 1;
        ctx.beginPath();
        ctx.moveTo(0, 5.5);
        ctx.bezierCurveTo(-7, 1, -6.5, -4.5, -2.8, -4.5);
        ctx.bezierCurveTo(-0.8, -4.5, 0, -2.5, 0, -2);
        ctx.bezierCurveTo(0, -2.5, 0.8, -4.5, 2.8, -4.5);
        ctx.bezierCurveTo(6.5, -4.5, 7, 1, 0, 5.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 已装备装扮与行囊秘宝摘要
      const styledShopItems = storage.getStyledShopItems ? storage.getStyledShopItems() : storage.SHOP_ITEMS;
      const equippedNames = [];
      ['headwear', 'face', 'back', 'staffSkin', 'pet'].forEach((slot) => {
        const id = mergedCosmetics[slot];
        if (id) {
          const found = styledShopItems.find((it) => it.id === id);
          if (found) equippedNames.push(found.name);
        }
      });
      if (mergedCosmetics.trail && mergedCosmetics.trail !== 'gold') {
        const trItem = styledShopItems.find((it) => it.trailKey === mergedCosmetics.trail);
        if (trItem) equippedNames.push(trItem.name);
      }
      const eqSummary =
        equippedNames.length > 0
          ? `${this.shopPreview ? '预览装扮' : '当前穿戴'}：${equippedNames.join(' · ')}`
          : ui.t('当前穿戴：见习法师星纹装（点击下方装扮可试穿）');
      ui.drawWrappedText(ctx, eqSummary, infoX + 4, stY + 70, infoW - 6, 14, {
        font: '600 10px "PingFang SC", sans-serif',
        color: this.shopPreview ? '#9CF6FF' : '#E9DEC4',
        maxLines: 2
      });

      const inv = profile.inventory || {};
      ctx.font = '600 9.8px "PingFang SC", sans-serif';
      ctx.fillStyle = '#B9F5C8';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        `行囊秘宝：药水x${inv.potion_hp || 0} · 护盾x${inv.shield_charm || 0} · 沙漏x${inv.time_sand || 0}`,
        infoX + 4,
        stY + 101
      );
      ctx.restore();

      hitZones.add('shop-mage-spin', stX, stY, 134, stH, () => {
        if (audio) audio.playTap();
        this.shopPreview = null;
        this.campMage.cosmeticsOverride = undefined;
        this.campMage.setFacing(-(this.campMage.facing || 1));
        this.campMage.playWin();
      });

      // ====== 2. 四大分类标签栏（闯关秘宝 / 头饰面饰 / 披风羽翼 / 杖饰灵宠） ======
      const tabs = (storage.getStyledShopTabs && storage.getStyledShopTabs()) || storage.SHOP_TABS || [
        { id: 'props', label: '闯关秘宝' },
        { id: 'head', label: '头饰面饰' },
        { id: 'back', label: '披风羽翼' },
        { id: 'aura', label: '杖饰灵宠' }
      ];
      const activeTab = tabs.some((t) => t.id === this.shopTab) ? this.shopTab : 'props';
      const tabY = stY + stH + 8;
      const tabGap = 6;
      const tabW = (pw - 24 - tabGap * (tabs.length - 1)) / tabs.length;

      tabs.forEach((tb, idx) => {
        const tx = px + 12 + idx * (tabW + tabGap);
        const on = tb.id === activeTab;
        ui.roundRectPath(ctx, tx, tabY, tabW, 30, 10);
        if (on) {
          const tg = ctx.createLinearGradient(tx, tabY, tx, tabY + 30);
          tg.addColorStop(0, '#FFE79A');
          tg.addColorStop(1, '#E2A43B');
          ctx.fillStyle = tg;
        } else {
          ctx.fillStyle = 'rgba(238, 226, 202, 0.9)';
        }
        ctx.fill();
        ctx.lineWidth = on ? 1.8 : 1.1;
        ctx.strokeStyle = on ? '#7A4C14' : '#B59B78';
        ctx.stroke();

        ctx.font = on ? '800 11.5px "PingFang SC", sans-serif' : '700 11px "PingFang SC", sans-serif';
        ctx.fillStyle = on ? '#2D1908' : '#5E4730';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tb.label, tx + tabW * 0.5, tabY + 15.5);

        hitZones.add(`shop-tab-${tb.id}`, tx, tabY, tabW, 30, () => {
          if (audio) audio.playTap();
          this.shopTab = tb.id;
        });
      });

      // ====== 3. 当前分类高颜值动态道具/装扮卡片列表 ======
      const visibleItems = styledShopItems.filter((it) => (it.category || 'props') === activeTab);
      let cy = tabY + 38;
      const availH = py + ph - 12 - cy;
      const cardGap = 6;
      const cardH = Math.min(82, Math.floor((availH - cardGap * Math.max(0, visibleItems.length - 1)) / Math.max(1, visibleItems.length)));

      const unlockedDress = profile.unlockedDress || [];
      const equippedDress = profile.equippedDress || {};
      const unlockedTrails = profile.unlockedTrails || ['gold'];

      visibleItems.forEach((item) => {
        const isTrail = item.type === 'trail';
        const isDress = item.type === 'dress';
        const isOwned =
          isTrail
            ? unlockedTrails.indexOf(item.trailKey) !== -1
            : isDress
            ? unlockedDress.indexOf(item.id) !== -1
            : item.id === 'max_hp_upgrade'
            ? profile.playerMaxHp >= 5
            : ((profile.inventory && profile.inventory[item.id]) || 0) > 0;
        const isEquipped =
          isTrail
            ? profile.equippedTrail === item.trailKey
            : isDress
            ? equippedDress[item.slot] === item.id
            : item.id === 'max_hp_upgrade' && profile.playerMaxHp > 3;

        const rarity = item.rarity || 'common';
        const cardX = px + 12;
        const cardW = pw - 24;

        ctx.save();
        ui.roundRectPath(ctx, cardX, cy, cardW, cardH, 13);
        const cg = ctx.createLinearGradient(cardX, cy, cardX + cardW, cy + cardH);
        if (isEquipped && (isDress || isTrail)) {
          cg.addColorStop(0, '#FFF7D6');
          cg.addColorStop(1, '#FBE6AE');
        } else if (rarity === 'epic') {
          cg.addColorStop(0, '#FFF9FE');
          cg.addColorStop(1, '#F8ECD8');
        } else if (rarity === 'rare') {
          cg.addColorStop(0, '#F7FCFF');
          cg.addColorStop(1, '#FBF1DC');
        } else {
          cg.addColorStop(0, '#FFFDF7');
          cg.addColorStop(1, '#F8EED8');
        }
        ctx.fillStyle = cg;
        ctx.fill();
        ctx.lineWidth = isEquipped ? 2.3 : 1.4;
        ctx.strokeStyle = isEquipped ? '#D4921E' : rarity === 'epic' ? '#B678C4' : rarity === 'rare' ? '#6D9EC0' : '#9C7C58';
        ctx.stroke();
        ctx.restore();

        // 左侧宝石底座 + 60fps 动态手绘道具/装扮图标
        const icoSize = Math.min(54, cardH - 14);
        const icoX = cardX + 9;
        const icoY = cy + (cardH - icoSize) * 0.5;
        ctx.save();
        ui.roundRectPath(ctx, icoX, icoY, icoSize, icoSize, 12);
        const pedG = ctx.createLinearGradient(icoX, icoY, icoX, icoY + icoSize);
        if (rarity === 'epic') {
          pedG.addColorStop(0, '#3D2258');
          pedG.addColorStop(1, '#201334');
        } else if (rarity === 'rare') {
          pedG.addColorStop(0, '#1B3E5C');
          pedG.addColorStop(1, '#12243A');
        } else {
          pedG.addColorStop(0, '#3C2A1E');
          pedG.addColorStop(1, '#241810');
        }
        ctx.fillStyle = pedG;
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = isEquipped ? '#FFE07D' : '#CFA866';
        ctx.stroke();
        ui.drawMagicItemArt(ctx, item.id, icoX + icoSize * 0.5, icoY + icoSize * 0.5, icoSize * 0.88);
        ctx.restore();

        // 中部标题 + 稀有度/状态徽签 + 描述
        const textX = icoX + icoSize + 10;
        const btnW = 78;
        const textMaxW = Math.max(92, cardW - (icoSize + 19) - btnW - 14);

        const badgeTxt =
          item.id === 'max_hp_upgrade'
            ? `${profile.playerMaxHp}/5 心`
            : isDress || isTrail
            ? (isEquipped ? '穿戴中' : isOwned ? '已拥有' : rarity === 'epic' ? '典藏装扮' : '精巧装扮')
            : `持有 ${(profile.inventory && profile.inventory[item.id]) || 0}`;

        ctx.font = '800 12.8px "PingFang SC", sans-serif';
        ctx.fillStyle = '#2A1A0E';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(item.name, textX, cy + 8);

        const nameW = ctx.measureText(item.name).width;
        const pillX = textX + nameW + 6;
        if (pillX + 42 < cardX + cardW - btnW - 8) {
          ctx.font = '700 9.2px "PingFang SC", sans-serif';
          const pwTag = ctx.measureText(badgeTxt).width + 10;
          ui.roundRectPath(ctx, pillX, cy + 8.5, pwTag, 15, 7.5);
          ctx.fillStyle = isEquipped ? '#2E7D47' : isOwned ? '#7A5B34' : rarity === 'epic' ? '#7E429E' : '#3B6E8C';
          ctx.fill();
          ctx.fillStyle = '#FFFDF6';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(badgeTxt, pillX + pwTag * 0.5, cy + 16);
        }

        ui.drawWrappedText(ctx, item.desc, textX, cy + 28, textMaxW, 13.5, {
          font: '600 10.2px "PingFang SC", sans-serif',
          color: '#5C432B',
          maxLines: 2
        });

        // 点击装扮卡片左侧即可直接在上方小法师身上跨分页自由混搭试穿预览（再次点击取消该槽位试穿）！
        if (isDress || isTrail) {
          hitZones.add(`shop-preview-${item.id}`, cardX, cy, cardW - btnW - 12, cardH, () => {
            if (audio) audio.playTap();
            const curPrev = { ...(this.shopPreview || {}) };
            if (isDress) {
              if (curPrev[item.slot] === item.id) delete curPrev[item.slot];
              else curPrev[item.slot] = item.id;
            } else if (isTrail) {
              if (curPrev.trail === item.trailKey) delete curPrev.trail;
              else curPrev.trail = item.trailKey;
            }
            this.shopPreview = Object.keys(curPrev).length > 0 ? curPrev : null;
            this.campMage.playCast();
          });
        }

        // 右侧购买 / 穿戴 / 卸下按钮
        const costLabel =
          item.id === 'max_hp_upgrade' && profile.playerMaxHp >= 5
            ? '已满级'
            : (isDress || isTrail) && isEquipped
            ? '穿戴中·卸'
            : (isDress || isTrail) && isOwned
            ? '点击穿戴'
            : item.costStars > 0
            ? `${item.costStars}星+${item.costCoins}晶`
            : `${item.costCoins} 水晶`;

        const bx = cardX + cardW - btnW - 8;
        const by = cy + (cardH - 34) * 0.5;
        ui.drawGoldButton(ctx, bx, by, btnW, 34, costLabel, {
          fontSize: 10.5,
          secondary: (item.id === 'max_hp_upgrade' && profile.playerMaxHp >= 5) || ((isDress || isTrail) && isEquipped)
        });
        hitZones.add(`shop-buy-${item.id}`, bx, by, btnW, 34, () => {
          const res = storage.buyShopItem(item.id);
          if (audio) {
            if (res.ok) audio.playWin();
            else audio.playWrong();
          }
          if (res.ok) {
            this.shopPreview = null;
            this.campMage.cosmeticsOverride = undefined;
            this.campMage.playWin();
          }
          this.app.showToast(res.msg);
        });

        cy += cardH + cardGap;
      });
    }

    _renderRest(ctx, hitZones, W, H) {
      const { storage, audio } = this.app;
      const anti = storage.getAntiAddictionStatus();
      const pw = W - 40;
      const ph = 310;
      const px = 20;
      const py = (H - ph) * 0.5;

      ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);
      ctx.font = '900 19px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#321F13';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(ui.t('护眼防沉迷 · 休息时刻'), W * 0.5, py + 22);

      ui.drawIcon(ctx, 'assets/ui/hourglass.png', W * 0.5 - 26, py + 58, 52, 52);

      const msg = ui.t(
        this.restReason === 'time'
          ? '今日累计修行已满 30 分钟！为了保护小法师的视力，请放下屏幕远眺放松，明天再来探索秘境吧。'
          : `今日冒险体力已用完（${anti.energy}/${anti.maxEnergy}）。每 15 分钟自动恢复 1 点体力（约 ${anti.nextEnergyMin} 分钟后恢复），先活动眼睛休息一下吧！`
      );

      ui.drawWrappedText(ctx, msg, px + 24, py + 126, pw - 48, 22, {
        font: '800 13.5px "Songti SC", "PingFang SC", serif',
        color: '#4B311D',
        align: 'left',
        maxLines: 4
      });

      ui.drawGoldButton(ctx, px + 40, py + ph - 66, pw - 80, 44, '好的，去休息一下', {
        fontSize: 14
      });
      hitZones.add('close-rest', px + 40, py + ph - 66, pw - 80, 44, () => {
        if (audio) audio.playTap();
        this.close();
        this.app.switchScene('world');
      });
    }

    _renderBestiary(ctx, hitZones, W, H) {
      return campHome.renderBestiary(this, ctx, hitZones, W, H);
    }

    _renderParent(ctx, hitZones, W, H) {
      const { storage, audio } = this.app;
      const profile = storage.loadProfile();
      const anti = storage.getAntiAddictionStatus();
      const pw = W - 28;
      const ph = 420;
      const px = 14;
      const py = (H - ph) * 0.5;

      ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);
      ctx.font = '900 18px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#321F13';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(ui.t('家长小站 · 护眼与学情'), px + 18, py + 16);

      ui.drawGoldButton(ctx, px + pw - 74, py + 12, 58, 30, '返回', { secondary: true, fontSize: 12 });
      hitZones.add('close-parent', px + pw - 74, py + 12, 58, 30, () => {
        if (audio) audio.playTap();
        this.openCamp();
      });

      if (!this.parentUnlocked) {
        ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#3B2314';
        ctx.textAlign = 'center';
        ctx.fillText('家长验证：请回答 7 × 8 等于多少？', W * 0.5, py + 96);

        const opts = [54, 56, 63];
        const bw = (pw - 56) / 3;
        opts.forEach((val, idx) => {
          const bx = px + 18 + idx * (bw + 10);
          const by = py + 144;
          ui.drawGoldButton(ctx, bx, by, bw, 46, String(val), { fontSize: 16 });
          hitZones.add(`parent-gate-${val}`, bx, by, bw, 46, () => {
            if (val === 56) {
              this.parentUnlocked = true;
              if (audio) audio.playWin();
            } else {
              if (audio) audio.playWrong();
              this.app.showToast('验证未通过，请由家长操作哦~');
            }
          });
        });
        return;
      }

      // 已通过家长验证：设置每日防沉迷时长 + 今日学习简报
      ctx.font = '900 13.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#321F13';
      ctx.textAlign = 'left';
      ctx.fillText(`每日护眼时长上限（当前：${anti.dailyLimitMinutes} 分钟）`, px + 20, py + 62);

      const limits = [15, 30, 45, 60];
      const lw = (pw - 58) / 4;
      limits.forEach((m, idx) => {
        const lx = px + 18 + idx * (lw + 7);
        const ly = py + 88;
        const active = anti.dailyLimitMinutes === m;
        ui.drawGoldButton(ctx, lx, ly, lw, 34, `${m}分钟`, { secondary: !active, fontSize: 12 });
        hitZones.add(`parent-limit-${m}`, lx, ly, lw, 34, () => {
          storage.setDailyLimitMinutes(m);
          if (audio) audio.playTap();
          this.app.showToast(`已将每日护眼上限调整为 ${m} 分钟`);
        });
      });

      ui.drawWoodPlaque(ctx, px + 18, py + 138, pw - 36, 206, 14, { dark: true });
      ctx.font = '900 13.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFE499';
      ctx.textAlign = 'left';
      ctx.fillText(ui.t('今日学情简报'), px + 32, py + 150);

      // 家长报告「今日高光」（复用营地/秘境日记，一句就够）
      const hl = storage.getTodayHighlight();
      ctx.font = '900 12px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#A8F5B8';
      ctx.fillText(`今日高光：${hl}`.slice(0, 28), px + 32, py + 174);

      ctx.font = '800 11.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFF6E3';
      ctx.fillText(
        `今日已完成 ${profile.todayGames} 局试炼 · 答对 ${profile.todayCorrect} 题 · 已修行 ${Math.ceil((profile.dailyPlaySeconds || 0) / 60)} 分钟`,
        px + 32,
        py + 198
      );
      ctx.fillText(
        `错题手札待巩固：${profile.mistakes.length} 题  |  连续打卡：${profile.streakDays} 天`,
        px + 32,
        py + 220
      );
      ctx.fillText(
        `当前年级：${storage.getAgeTierMeta(profile.ageTier).label}  |  怪兽图鉴：${(profile.defeatedMonsters || []).length}/${storage.MONSTER_BESTIARY.length}  |  星辉：${profile.stars}`,
        px + 32,
        py + 242
      );
      ui.drawWrappedText(
        ctx,
        '建议：可在手札中点击“净化小远征”陪伴孩子复习薄弱知识点，不消耗每日冒险体力。',
        px + 32,
        py + 266,
        pw - 64,
        17,
        {
          font: '700 11px "Songti SC", "PingFang SC", serif',
          color: '#F5DFB6',
          maxLines: 3
        }
      );
    }
  }

  const exported = { StorybookModals };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.modals = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
