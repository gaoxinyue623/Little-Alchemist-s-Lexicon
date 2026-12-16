/**
 * 试炼关卡 3：树屋炼金台 (AlchemyWorkshopScene)
 * - 上半屏：温馨树洞炼金工坊 + 9 部件骨骼小法师 + 实时沸腾变色黄铜坩埚 + 扑翼欢呼猫头鹰助教
 * - 下半屏：线索羊皮卷 + 黄铜符文凹槽 + 木架彩色魔药瓶
 * - 60fps 物理交互：既可点击药水瓶，也可【手指按住药水瓶自由跟手拖拽（带惯性摇摆倾斜）】拖至坩埚上方松手倾倒彩色液滴流！
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const bridge = mods.bridge || require('../platform/bridge');
  const ui = mods.storybookUi || require('../ui/storybookUi');
  const eggyArt = mods.eggyWorldArt || require('../ui/eggyWorldArt');
  const { MagePuppetRig, OwlActor } = mods.actors || require('../actors/magePuppet');
  const stageEventCfg = mods.stageEventConfig || require('../../data/stageEventConfig');
  const trialFeedbackCfg = mods.trialFeedbackConfig || require('../../data/trialFeedbackConfig');
  const stageStoryCfg = mods.stageStoryConfig || require('../../data/stageStoryConfig');

  const POTION_THEMES = [
    { icon: 'assets/ui/potion-red.png', liquid: '#FF6F7D' },
    { icon: 'assets/ui/potion-blue.png', liquid: '#5BC8F5' },
    { icon: 'assets/ui/potion-amber.png', liquid: '#F7BD4F' }
  ];

  class AlchemyWorkshopScene {
    constructor(app) {
      this.app = app;
      this.mage = new MagePuppetRig('girl');
      this.mage.scale = 0.4;
      this.owl = new OwlActor();
      this.puzzles = [];
      this.idx = 0;
      this.slots = [];
      this.pool = [];
      this.status = 'playing'; // playing | solved | wrong
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.correctCount = 0;
      this.hintsLeft = 2;
      this.cauldronColor = '#6AD89C';
      this.bubbleTimer = 0;
      this.subject = 'all';
      this.ageTier = 'junior';
      this.regionId = null;
      this.stageIndex = null;
      this.stageConfig = null;
      this.owlBubble = '';
      this.owlBubbleTimer = 0;

      // 60fps 物理拖拽状态
      this.dragBottle = null; // { poolIdx, x, y, vx, tilt }
      this.bottleRects = [];
      this.cauldronZone = { x: 195, y: 210, r: 66 };
      this.stageBgArt = 'assets/art/stage-all.jpg';
      bridge.loadImage('assets/art/stage-all.jpg');
    }

    enter(params = {}) {
      const { storage, gameEngine, audio, camera, vfx } = this.app;
      const profile = storage.loadProfile();
      this.subject = params.subject || profile.selectedSubject || 'all';
      this.ageTier = params.ageTier || profile.ageTier || 'junior';
      this.regionId = params.regionId || null;
      this.stageIndex = params.stageIndex || null;
      this.stageConfig = params.stageConfig || null;
      const th = ui.setActiveSubject ? ui.setActiveSubject(this.regionId || this.subject) : ui.getSubjectTheme(this.subject);
      this.stageBgArt = th.stageArt || 'assets/art/stage-all.jpg';
      bridge.loadImage(this.stageBgArt);
      const tierMeta = storage.getAgeTierMeta(this.ageTier);

      this.mage.setGender(profile.gender);
      this.mage.setFacing(1);

      this.puzzles = gameEngine.getSpellRound({
        subject: this.subject,
        ageTier: this.ageTier,
        count: params.count || (this.stageConfig && this.stageConfig.count) || 4
      });

      this.idx = 0;
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.correctCount = 0;
      this.playerMaxHp = profile.playerMaxHp || 3;
      this.playerHp = this.playerMaxHp;
      this.shieldActive = false;
      this.currentHadWrong = false;
      this.wrongAttempts = [];
      this.hintsLeft = tierMeta.spellHints || 2;
      this.dragBottle = null;

      // 60 关轻量随机变化（迷雾天气 / 星辉祝福）
      this.stageEvent = params.stageEvent || null;
      this.eventPresentation = this.stageEvent && this.stageEvent.id !== 'lost_lantern'
        ? stageEventCfg.getEventPresentation(this.stageEvent, this.ageTier)
        : null;
      this.eventBannerTimer = this.eventPresentation ? 2.8 : 0;
      this.mistVeilTimer = 0;
      this.blessingReady = Boolean(this.stageEvent && this.stageEvent.id === 'star_blessing');
      this.idleTimer = 0;
      this.guidePoolIdx = -1;
      this.guideVoiceSpoken = false;
      this.mistClouds = [];
      this.alchemyBoomTimer = 0;
      this.boomTriggeredCount = 0;
      this.owl.setMood('idle', 0);
      if (this.stageIndex) {
        this.owlBubble = stageStoryCfg.getStageOpenLine(this.regionId || this.subject, this.stageIndex);
        this.owlBubbleTimer = 3.0;
      }
      if (this.eventPresentation && this.eventPresentation.isJunior && this.eventPresentation.voice && audio && audio.speakPraise) {
        audio.speakPraise(this.eventPresentation.voice);
      }

      camera.reset();
      vfx.clear();
      if (audio) audio.playBgm('workshop');
      this._loadPuzzle(0);
    }

    _loadPuzzle(i) {
      this.idx = i;
      const pz = this.puzzles[i];
      if (!pz) return;
      this.slots = new Array(pz.tokens.length).fill(null);
      const rawPool = Array.isArray(pz.tilePool)
        ? pz.tilePool.map((t) => t.text)
        : Array.isArray(pz.pool)
        ? pz.pool
        : pz.tokens;
      this.pool = rawPool.map((ch, k) => ({
        index: k,
        char: ch,
        used: false,
        theme: POTION_THEMES[k % POTION_THEMES.length]
      }));
      this.status = 'playing';
      this.currentHadWrong = false;
      this.cauldronColor = '#68D39A';
      this.dragBottle = null;
      this.idleTimer = 0;
      this.guidePoolIdx = -1;
      this.guideVoiceSpoken = false;
      this.owl.setMood('idle', 0);
      this.mistVeilTimer = this.stageEvent && this.stageEvent.id === 'mist_weather'
        ? (this.stageEvent.mistSeconds || 1.0)
        : 0;
    }

    _pourBottleIntoSlot(poolIdx, targetSlotIdx = -1) {
      if (this.status === 'solved') return;
      const item = this.pool[poolIdx];
      if (!item || item.used) return;

      let slotIdx = targetSlotIdx;
      if (slotIdx < 0 || this.slots[slotIdx] !== null) {
        slotIdx = this.slots.findIndex((s) => s === null);
      }
      if (slotIdx === -1) return;

      item.used = true;
      this.slots[slotIdx] = { char: item.char, poolIdx, theme: item.theme };
      this.cauldronColor = item.theme.liquid;

      const { audio, vfx } = this.app;
      if (audio) audio.playPour();
      bridge.vibrate(true);

      const srcRect = this.bottleRects[poolIdx] || { cx: 195, cy: 520 };
      vfx.spawnPotionStream(
        srcRect.cx,
        srcRect.cy - 20,
        this.cauldronZone.x,
        this.cauldronZone.y,
        item.theme.liquid
      );
      vfx.spawnBurst(this.cauldronZone.x, this.cauldronZone.y, 'emerald', 12);

      if (this.status === 'wrong') this.status = 'playing';
      this.idleTimer = 0;
      this.guidePoolIdx = -1;
      this.guideVoiceSpoken = false;
      if (this.owl.mood === 'pointing') this.owl.setMood('idle', 0);
      this._checkCompletion();
    }

    _removeFromSlot(slotIdx) {
      if (this.status === 'solved') return;
      const entry = this.slots[slotIdx];
      if (!entry) return;
      if (this.pool[entry.poolIdx]) {
        this.pool[entry.poolIdx].used = false;
      }
      this.slots[slotIdx] = null;
      if (this.status === 'wrong') this.status = 'playing';
      this.idleTimer = 0;
      this.guidePoolIdx = -1;
      if (this.owl.mood === 'pointing') this.owl.setMood('idle', 0);
      if (this.app.audio) this.app.audio.playTap();
    }

    _useHint() {
      if (this.status === 'solved') return;
      const { storage, audio } = this.app;
      const pz = this.puzzles[this.idx];
      if (!pz) return;

      // 找到第一个为空或填错的槽位
      let targetSlot = -1;
      for (let i = 0; i < pz.tokens.length; i++) {
        if (!this.slots[i] || this.slots[i].char !== pz.tokens[i]) {
          targetSlot = i;
          break;
        }
      }
      if (targetSlot === -1) return;

      if (this.hintsLeft <= 0) {
        if (!storage.spendCoins(12).ok) {
          this.app.showToast('需 12 魔力水晶获取猫头鹰配方提示');
          return;
        }
      } else {
        this.hintsLeft--;
      }

      if (this.slots[targetSlot]) {
        this._removeFromSlot(targetSlot);
      }
      const wantedChar = pz.tokens[targetSlot];
      const matchBottle = this.pool.find((p) => !p.used && p.char === wantedChar);
      if (matchBottle) {
        this.owl.cheer();
        this._pourBottleIntoSlot(matchBottle.index, targetSlot);
      } else if (audio) {
        audio.playTap();
      }
    }

    _checkCompletion() {
      if (this.slots.some((s) => s === null)) return;
      const { storage, gameEngine, audio, camera, vfx } = this.app;
      const pz = this.puzzles[this.idx];
      const userTokens = this.slots.map((s) => s.char);
      const ok = gameEngine.checkSpellAnswer(pz, userTokens);
      const joiner = typeof pz.displayJoiner === 'string' ? pz.displayJoiner : '';
      const answerStr = pz.tokens.join(joiner);
      const userAttemptStr = userTokens.join(joiner);
      const reviewOptions = [answerStr];
      const pushReviewOpt = (cand) => {
        if (cand && reviewOptions.indexOf(cand) === -1 && reviewOptions.length < 4) {
          reviewOptions.push(cand);
        }
      };
      if (!ok && userAttemptStr !== answerStr) pushReviewOpt(userAttemptStr);
      if (Array.isArray(pz.distractors) && pz.distractors.length > 0) {
        pz.distractors.forEach((d, di) => {
          const alt = pz.tokens.slice();
          alt[di % alt.length] = d;
          pushReviewOpt(alt.join(joiner));
        });
      }
      if (pz.tokens.length >= 2 && !pz.unordered) {
        const rev = pz.tokens.slice().reverse().join(joiner);
        pushReviewOpt(rev);
        const swap = pz.tokens.slice();
        const t0 = swap[0];
        swap[0] = swap[1];
        swap[1] = t0;
        pushReviewOpt(swap.join(joiner));
      }
      const fallbackNoise = ['顺序颠倒的伪咒配方', '掺入杂质的失衡配方', '遗漏核心要素的配方'];
      let fnIdx = 0;
      while (reviewOptions.length < 4 && fnIdx < fallbackNoise.length) {
        pushReviewOpt(fallbackNoise[fnIdx++]);
      }

      storage.recordAnswer({
        question: {
          id: pz.id,
          subject: pz.subject,
          ageTier: this.ageTier,
          qType: 'choice',
          prompt: `${pz.title || '炼金配方'}${pz.hint ? '（' + pz.hint + '）' : ''}`,
          subPrompt: '炼金错题回炉净化',
          answerText: answerStr,
          explain: pz.explain || pz.explanation || '',
          options: reviewOptions
        },
        isCorrect: ok,
        isReviewMode: false
      });

      if (ok) {
        this.status = 'solved';
        // 答错后重拼不再重复给分，防止刷分漏洞！
        const gain = this.currentHadWrong ? 0 : 30 + (this.combo + 1) * 6;
        if (!this.currentHadWrong) {
          this.combo++;
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          this.correctCount++;
          this.score += gain;
        }
        this.cauldronColor = '#FFE47A';

        this.mage.playCast();
        const mistCol = trialFeedbackCfg.ALCHEMY_FEEDBACK.mistColors[pz.subject || this.subject] || this.cauldronColor;
        this._spawnPotionMist(mistCol, 8);

        // 连续拼对触发「炼金小爆炸」彩蛋（纯趣味表现，不改判定与得分）
        const eggTarget = trialFeedbackCfg.ALCHEMY_FEEDBACK.comboEggTarget || 2;
        if (!this.currentHadWrong && this.combo >= eggTarget) {
          this.alchemyBoomTimer = 1.25;
          this.boomTriggeredCount += 1;
          this.owl.setMood('surprised', 1.8);
          ['#FFE082', '#80DEEA', '#F48FB1', '#A5D6A7'].forEach((c) => this._spawnPotionMist(c, 4));
          vfx.spawnBurst(this.cauldronZone.x, this.cauldronZone.y - 16, 'cyan', 26);
          vfx.spawnBurst(this.cauldronZone.x, this.cauldronZone.y - 16, 'gold', 24);
          camera.shake(7.5, 0.28);
          const eggText = trialFeedbackCfg.ALCHEMY_FEEDBACK.eggText[this.ageTier] || '炼金小爆炸！';
          vfx.spawnFloatText(this.cauldronZone.x, this.cauldronZone.y - 72, eggText, '#FFEB85', this.ageTier === 'junior' ? 18 : 15);
          this.owlBubble = eggText;
          this.owlBubbleTimer = 2.4;
          if (this.ageTier === 'junior' && audio && audio.speakPraise) audio.speakPraise(eggText);
        } else {
          this.owl.setMood('happy', 1.5);
          camera.shake(5, 0.2);
        }
        // 第 8 关尾题完成时，猫头鹰透露终极 Boss 封印前史伏笔
        if (this.stageIndex === 8 && this.idx + 1 >= this.puzzles.length) {
          const rStory = stageStoryCfg.getRegionStory(this.regionId || this.subject);
          if (rStory && rStory.stage8Foreshadow) {
            this.owlBubble = rStory.stage8Foreshadow;
            this.owlBubbleTimer = 3.8;
            if (this.ageTier === 'junior' && audio && audio.speakPraise) audio.speakPraise(rStory.stage8Foreshadow);
          }
        }
        vfx.spawnBurst(this.cauldronZone.x, this.cauldronZone.y - 10, 'gold', 28);
        vfx.spawnFloatText(
          this.cauldronZone.x,
          this.cauldronZone.y - 48,
          this.currentHadWrong ? '修正成功(无积分)' : `炼成! +${gain}`,
          '#FFE57F',
          17
        );
        if (audio) audio.playHit();
        const doneSpell = storage.recordCommissionProgress({ type: 'spell_solve', value: 1 })
          .concat(storage.recordCommissionProgress({ type: 'answer_correct', value: 1 }));
        if (doneSpell.length && this.app.celebrateCommissions) this.app.celebrateCommissions(doneSpell);
      } else {
        this.status = 'wrong';
        this.currentHadWrong = true;
        const rightCount = userTokens.filter((t, k) => t === pz.tokens[k]).length;
        this.wrongAttempts.push({ pz, answerStr, rightCount, total: pz.tokens.length });
        this.combo = 0;
        if (this.blessingReady) {
          this.blessingReady = false;
          vfx.spawnBurst(this.cauldronZone.x, this.cauldronZone.y - 10, 'gold', 20);
          vfx.spawnFloatText(this.cauldronZone.x, this.cauldronZone.y - 40, '星辉祝福 · 免扣血!', '#FFE88A', 14);
        } else if (this.shieldActive) {
          this.shieldActive = false;
          vfx.spawnFloatText(this.cauldronZone.x, this.cauldronZone.y - 40, '圣光护盾挡下扣血！', '#9CF6FF', 14);
        } else {
          this.playerHp = Math.max(0, this.playerHp - 1);
          vfx.spawnFloatText(this.cauldronZone.x, this.cauldronZone.y - 40, '配方失衡！-1 生命', '#FF9E80', 14);
        }
        this.cauldronColor = '#D95846';
        this.mage.playHit();
        this.owl.setMood('thinking', 1.8);
        this.owlBubble = this.ageTier === 'junior' ? '换个顺序再试试哦~' : '配方顺序差一点，再调一调';
        this.owlBubbleTimer = 2.2;
        camera.shake(6, 0.22);
        if (audio) audio.playWrong();
        if (this.playerHp <= 0) {
          this._nextOrFinish(true);
        }
      }
    }

    /** 失败结算用：摆对位置比例最高的一次配方 */
    _computeNearMiss() {
      const list = this.wrongAttempts || [];
      if (!list.length) return null;
      let best = list[0];
      list.forEach((w) => {
        if (w.rightCount / Math.max(1, w.total) >= best.rightCount / Math.max(1, best.total)) best = w;
      });
      const pz = best.pz;
      return {
        prompt: `${pz.title || ''}${pz.hint ? '（' + pz.hint + '）' : ''}`,
        answer: best.answerStr,
        explain: pz.explain || pz.explanation || '',
        detail: `已经摆对 ${best.rightCount}/${best.total} 个位置`
      };
    }

    _nextOrFinish(forceFail = false) {
      const { storage, audio } = this.app;
      if (!forceFail && this.idx + 1 < this.puzzles.length) {
        if (audio) audio.playTap();
        this._loadPuzzle(this.idx + 1);
        return;
      }

      const total = Math.max(1, this.puzzles.length);
      let stars = !forceFail && this.playerHp > 0 && this.correctCount >= 1 ? 1 : 0;
      if (stars >= 1 && this.correctCount >= Math.ceil(total * 0.65)) stars = 2;
      if (stars >= 1 && this.correctCount >= total && this.playerHp >= this.playerMaxHp - 1) stars = 3;

      const settlement = storage.settleGameSession({
        mode: 'spell',
        ageTier: this.ageTier,
        score: this.score,
        stars,
        correctCount: this.correctCount,
        maxCombo: this.maxCombo,
        regionId: this.regionId,
        stageIndex: this.stageIndex
      });

      if (settlement && settlement.newlyCompletedCommissions && settlement.newlyCompletedCommissions.length && this.app.celebrateCommissions) {
        this.app.celebrateCommissions(settlement.newlyCompletedCommissions);
      }
      if (audio) {
        if (stars > 0) audio.playWin();
        else audio.playWrong();
      }
      this.app.modals.openSettlement({
        title: stars === 0
          ? '生命耗尽 · 炼金失败'
          : this.stageConfig
          ? `${this.stageConfig.code} ${this.stageConfig.name} 通关！`
          : '树屋魔药炼金圆满！',
        stars,
        mode: 'spell',
        bossKind: (this.stageConfig && this.stageConfig.bossType) || 'flame_imp',
        bossName: (this.stageConfig && this.stageConfig.bossName) || '炉火小精',
        nearMiss: stars === 0 ? this._computeNearMiss() : null,
        score: this.score,
        correctCount: this.correctCount,
        maxCombo: this.maxCombo,
        settlement,
        regionId: this.regionId,
        stageIndex: this.stageIndex,
        onNextStage:
          stars >= 1 && this.regionId && this.stageIndex
            ? () => this.app.startCampaignStage({ regionId: this.regionId, stageIndex: this.stageIndex + 1 })
            : null,
        onReplay: () =>
          this.regionId && this.stageIndex
            ? this.app.startCampaignStage({ regionId: this.regionId, stageIndex: this.stageIndex })
            : this.app.startTrial('spell', {
                subject: this.subject,
                ageTier: this.ageTier,
                stageConfig: this.stageConfig
              })
      });
    }

    onPointerDown(x, y) {
      if (this.status === 'solved' || this.app.modals.activeModal) return;
      for (let i = 0; i < this.bottleRects.length; i++) {
        const r = this.bottleRects[i];
        const b = this.pool[i];
        if (!r || !b || b.used) continue;
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          this.dragBottle = {
            poolIdx: i,
            startX: x,
            startY: y,
            x,
            y,
            prevX: x,
            tilt: 0,
            moved: false
          };
          break;
        }
      }
    }

    onPointerMove(x, y) {
      if (!this.dragBottle) return;
      const dx = x - this.dragBottle.startX;
      const dy = y - this.dragBottle.startY;
      if (Math.hypot(dx, dy) > 16) {
        this.dragBottle.moved = true;
      }
      const vx = x - this.dragBottle.prevX;
      this.dragBottle.prevX = x;
      this.dragBottle.x = x;
      this.dragBottle.y = y;
      this.dragBottle.tilt = Math.max(-0.55, Math.min(0.55, vx * 0.035));
    }

    onPointerUp(x, y) {
      if (!this.dragBottle) return false;
      const db = this.dragBottle;
      this.dragBottle = null;

      if (!db.moved) {
        // 轻点药水瓶：直接倾倒入下一个空槽位
        this._pourBottleIntoSlot(db.poolIdx);
        return true;
      }

      // 拖拽释放：若拖至上半屏坩埚或配方槽区域，执行倾倒合成！
      if (y < this.cauldronZone.y + 245) {
        this.bottleRects[db.poolIdx] = {
          ...(this.bottleRects[db.poolIdx] || {}),
          cx: x,
          cy: y
        };
        this._pourBottleIntoSlot(db.poolIdx);
        return true;
      }
      return true;
    }

    _spawnPotionMist(color, count = 6) {
      for (let i = 0; i < count; i++) {
        this.mistClouds.push({
          x: this.cauldronZone.x + (Math.random() - 0.5) * 44,
          y: this.cauldronZone.y - 12,
          vx: (Math.random() - 0.5) * 34,
          vy: -36 - Math.random() * 44,
          r: 12 + Math.random() * 14,
          color,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.45
        });
      }
    }

    _findFirstCorrectBottleIndex() {
      const pz = this.puzzles[this.idx];
      if (!pz || !Array.isArray(pz.tokens)) return -1;
      for (let i = 0; i < pz.tokens.length; i++) {
        if (!this.slots[i] || this.slots[i].char !== pz.tokens[i]) {
          const wanted = pz.tokens[i];
          const b = this.pool.find((p) => !p.used && p.char === wanted);
          return b ? b.index : -1;
        }
      }
      return -1;
    }

    update(dt) {
      this.mage.update(dt, this.app.vfx);
      this.owl.update(dt);
      if (this.owlBubbleTimer > 0) this.owlBubbleTimer = Math.max(0, this.owlBubbleTimer - dt);
      if (this.eventBannerTimer > 0) this.eventBannerTimer = Math.max(0, this.eventBannerTimer - dt);
      if (this.mistVeilTimer > 0) this.mistVeilTimer = Math.max(0, this.mistVeilTimer - dt);
      if (this.alchemyBoomTimer > 0) this.alchemyBoomTimer = Math.max(0, this.alchemyBoomTimer - dt);

      for (let i = this.mistClouds.length - 1; i >= 0; i--) {
        const mc = this.mistClouds[i];
        mc.life += dt;
        mc.x += mc.vx * dt;
        mc.y += mc.vy * dt;
        mc.r += 16 * dt;
        if (mc.life >= mc.maxLife) this.mistClouds.splice(i, 1);
      }

      // 卡住检测：超过分龄阈值后猫头鹰伸翅膀指向第一个正确瓶子（低龄更早更醒目，高龄更克制）
      if (this.status === 'playing' && !this.app.modals.activeModal) {
        this.idleTimer += dt;
        const limit = trialFeedbackCfg.getStuckThreshold(this.ageTier);
        if (this.idleTimer >= limit && this.guidePoolIdx === -1) {
          const idx = this._findFirstCorrectBottleIndex();
          if (idx >= 0) {
            this.guidePoolIdx = idx;
            this.owl.setMood('pointing', 12);
            const txt = trialFeedbackCfg.ALCHEMY_FEEDBACK.owlGuideText[this.ageTier] || '试试第一个发光的瓶子';
            this.owlBubble = txt;
            this.owlBubbleTimer = 3.2;
            if (this.ageTier === 'junior' && !this.guideVoiceSpoken && this.app.audio && this.app.audio.speakPraise) {
              this.guideVoiceSpoken = true;
              this.app.audio.speakPraise(txt);
            }
          }
        }
      }

      // 坩埚持续冒出彩色魔法气泡
      this.bubbleTimer -= dt;
      if (this.bubbleTimer <= 0) {
        this.bubbleTimer = 0.16;
        this.app.vfx.spawnCauldronBubble(this.cauldronZone.x, this.cauldronZone.y - 6, this.cauldronColor);
      }
    }

    render(ctx, hitZones) {
      const { runtime, camera, vfx } = this.app;
      const W = runtime.width;
      const H = runtime.height;
      const topY = runtime.safeTop;
      const stageH = Math.round(H * 0.42);

      // ====== 1. 上半屏树屋炼金工坊动态舞台 ======
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, stageH);
      ctx.clip();
      ctx.translate(camera.shakeOffsetX, camera.shakeOffsetY);

      const isEggy = ui.isEggyStyle && ui.isEggyStyle();
      const activeSubj0 = this.regionId || this.subject || 'all';
      if (isEggy && eggyArt && eggyArt.renderEggyStageArena) {
        eggyArt.renderEggyStageArena(ctx, W, stageH, activeSubj0, uiClockFallback(this));
      } else if (!ui.drawCoverImage(ctx, this.stageBgArt, -6, -6, W + 12, stageH + 12, 0.5, 0.52)) {
        ctx.fillStyle = '#20223C';
        ctx.fillRect(0, 0, W, stageH);
      }

      this.mage.x = 76;
      this.mage.y = stageH - 18;
      this.mage.render(ctx);
      if (this.shieldActive) {
        ui.drawSacredShieldBarrier(ctx, this.mage.x, this.mage.y - 50, 44);
      }
      hitZones.add('spell-mage-tap', this.mage.x - 36, this.mage.y - 102, 72, 102, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.mage.playWin();
        vfx.spawnBurst(this.mage.x, this.mage.y - 50, 'gold', 10);
      });

      this.owl.x = W - 62;
      this.owl.y = stageH - 72;
      this.owl.render(ctx);

      // 中央沸腾黄铜魔法坩埚
      const cx = W * 0.5 + 4;
      const cy = stageH - 54;
      this.cauldronZone = { x: cx, y: cy - 16, r: 64 };

      // 坩埚外发光
      const glow = ctx.createRadialGradient(cx, cy - 16, 6, cx, cy - 16, 62);
      glow.addColorStop(0, this.cauldronColor);
      glow.addColorStop(1, 'rgba(255, 220, 120, 0)');
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy - 16, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 中央沸腾魔法坩埚 / 蛋仔彩虹糖果甜品锅
      if (isEggy && eggyArt && eggyArt.renderEggyCandyPot) {
        eggyArt.renderEggyCandyPot(ctx, cx, cy, this.cauldronColor, this.owl.time || 0);
      } else {
        ctx.save();
        const caulGrad = ctx.createRadialGradient(cx - 12, cy - 8, 6, cx, cy + 8, 48);
        caulGrad.addColorStop(0, '#585284');
        caulGrad.addColorStop(0.65, '#2A2648');
        caulGrad.addColorStop(1, '#16142B');
        ctx.fillStyle = caulGrad;
        ctx.strokeStyle = 'rgba(255, 236, 182, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ui.roundRectPath(ctx, cx - 48, cy - 26, 96, 15, 7.5);
        const rimGrad = ctx.createLinearGradient(cx - 48, cy - 26, cx + 48, cy - 11);
        rimGrad.addColorStop(0, '#FFF5CC');
        rimGrad.addColorStop(0.5, '#E4B65E');
        rimGrad.addColorStop(1, '#9E6E24');
        ctx.fillStyle = rimGrad;
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = this.cauldronColor;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 18, 39, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 拼对 / 炼金小爆炸时从坩埚升起的彩色药雾
      for (const mc of this.mistClouds) {
        const a = Math.max(0, 1 - mc.life / mc.maxLife);
        ctx.save();
        ctx.globalAlpha = a * 0.62;
        const mg = ctx.createRadialGradient(mc.x, mc.y, 2, mc.x, mc.y, mc.r);
        mg.addColorStop(0, mc.color);
        mg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mc.x, mc.y, mc.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 拖拽悬停提示环
      if (this.dragBottle && this.dragBottle.moved) {
        ctx.save();
        ctx.strokeStyle = '#FFE885';
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy - 10, 56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();

      const activeSubj = this.regionId || this.subject || 'all';
      const th = ui.getSubjectTheme(activeSubj);

      // 顶部悬浮栏
      ui.drawWoodPlaque(ctx, 10, topY, 38, 38, 19, { subject: activeSubj, noPattern: true });
      ui.drawIcon(ctx, 'assets/ui/wood-back.png', 18, topY + 8, 22, 22);
      hitZones.add('spell-back', 8, topY - 2, 44, 44, () => {
        if (this.app.audio) this.app.audio.playTap();
        if (this.regionId) {
          if (this.app.tryRefundUntouchedStage) {
            this.app.tryRefundUntouchedStage(this.idx > 0 || this.correctCount > 0 || this.currentHadWrong);
          }
          this.app.openRegionMap(this.regionId, { focusStage: this.stageIndex || 1 });
        } else {
          this.app.switchScene('world');
        }
      });

      ui.drawWoodPlaque(ctx, 54, topY + 3, 156, 32, 16, { dark: true, subject: activeSubj, noPattern: true });
      ui.drawIcon(ctx, th.icon, 60, topY + 8, 22, 22);
      ctx.font = '700 11px "PingFang SC", sans-serif';
      ctx.fillStyle = '#FFF9F0';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ui.t(`配方 ${this.idx + 1}/${this.puzzles.length} · ${this.score}分`), 86, topY + 19);

      const hintTxt = this.hintsLeft > 0 ? `提示(${this.hintsLeft})` : '提示(12)';
      ui.drawGoldButton(ctx, W - 86, topY + 3, 76, 32, hintTxt, {
        fontSize: 10.8,
        themed: true,
        subject: activeSubj,
        pressed: hitZones.isPressed('spell-hint')
      });
      hitZones.add('spell-hint', W - 86, topY + 3, 76, 32, () => this._useHint());

      // 红心生命值（永久生命晶核额外红心带流金晶环）+ 高颜值魔法道具快捷栏
      for (let h = 0; h < (this.playerMaxHp || 3); h++) {
        const hx = 12 + h * 19;
        if (h >= 3 && h < (this.playerHp || 0)) {
          ctx.save();
          ctx.strokeStyle = '#FFE484';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(hx + 8.5, topY + 50.5, 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = h < (this.playerHp || 0) ? 1 : 0.25;
        ui.drawIcon(ctx, 'assets/ui/heart-ruby.png', hx, topY + 42, 17, 17);
        ctx.restore();
      }
      const sInv = (this.app.storage.loadProfile().inventory) || {};
      [
        { id: 'potion_hp', count: sInv.potion_hp || 0 },
        { id: 'shield_charm', count: sInv.shield_charm || 0, active: this.shieldActive }
      ].forEach((qi, k) => {
        const qx = W - 78 + k * 34;
        const qy = topY + 42;
        ui.roundRectPath(ctx, qx, qy, 30, 30, 8);
        ctx.fillStyle = qi.active
          ? 'rgba(28, 76, 108, 0.92)'
          : qi.count > 0
          ? 'rgba(42, 28, 48, 0.88)'
          : 'rgba(42, 28, 48, 0.4)';
        ctx.fill();
        ctx.lineWidth = qi.active ? 1.9 : 1.5;
        ctx.strokeStyle = qi.active ? '#8CF6FF' : qi.count > 0 ? '#E8C26A' : '#6A5644';
        ctx.stroke();
        ctx.save();
        ctx.globalAlpha = qi.count > 0 || qi.active ? 1 : 0.45;
        ui.drawMagicItemArt(ctx, qi.id, qx + 15, qy + 14.5, 23);
        ctx.restore();
        ctx.font = '900 9px "PingFang SC", sans-serif';
        ctx.fillStyle = qi.active ? '#9CF8FF' : '#FFF8E8';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(qi.active ? (isEggy ? '盾' : '御') : String(qi.count), qx + 28, qy + 29);
        hitZones.add(`spell-item-${qi.id}`, qx - 2, qy - 2, 34, 34, () => {
          const { storage, audio } = this.app;
          if (qi.id === 'potion_hp') {
            if (this.playerHp >= this.playerMaxHp) return this.app.showToast('生命已满');
            if (!storage.useInventoryItem('potion_hp').ok) return this.app.showToast('药水不足');
            this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 1);
            if (audio) audio.playPour();
            vfx.spawnFloatText(this.mage.x, this.mage.y - 80, '+1 生命!', '#9AF5B4', 14);
          } else if (qi.id === 'shield_charm') {
            if (this.shieldActive) return this.app.showToast('护盾已开启');
            if (!storage.useInventoryItem('shield_charm').ok) return this.app.showToast('护盾不足');
            this.shieldActive = true;
            if (audio) audio.playMatch();
            vfx.spawnFloatText(this.mage.x, this.mage.y - 80, '护盾开启!', '#9CF6FF', 14);
          }
        });
      });

      // ====== 2. 下半屏轻奢科目主题磨砂琉璃炼金台 / 蛋仔彩虹奶油甜品料理台 ======
      const benchY = stageH;
      const benchH = H - benchY;
      const bgGrad = ctx.createLinearGradient(0, benchY, 0, H);
      if (isEggy) {
        bgGrad.addColorStop(0, '#FFF2FA');
        bgGrad.addColorStop(0.5, '#FFF8EC');
        bgGrad.addColorStop(1, '#EAF7FF');
      } else {
        bgGrad.addColorStop(0, th.glassDarkTop.replace(/0\.\d+\)/, '0.96)'));
        bgGrad.addColorStop(1, th.glassDarkBot.replace(/0\.\d+\)/, '0.98)'));
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, benchY, W, benchH);
      ui.drawSubjectPattern(ctx, 0, benchY, W, benchH, activeSubj, isEggy ? 0.35 : 0.09);

      ctx.strokeStyle = isEggy ? '#FFFFFF' : ui.createGoldRimGradient(ctx, 0, benchY, W, 2, th);
      ctx.lineWidth = isEggy ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.moveTo(0, benchY);
      ctx.lineTo(W, benchY);
      ctx.stroke();

      const pz = this.puzzles[this.idx];
      if (!pz) return;

      ui.drawParchmentPanel(ctx, 14, benchY + 10, W - 28, 82, 15, { subject: activeSubj });
      ui.drawWrappedText(
        ctx,
        pz.hint ? `提示：${pz.hint}` : ui.t('点击或将魔药瓶拖入上方坩埚'),
        26,
        benchY + 16,
        W - 52,
        14,
        {
          font: '800 10.8px "Songti SC", "PingFang SC", serif',
          color: '#8A5B2E',
          maxLines: 1
        }
      );

      ui.drawWrappedText(ctx, pz.title || pz.prompt || '', 26, benchY + 34, W - 52, 19, {
        font: '900 14.5px "Songti SC", "PingFang SC", serif',
        color: '#321F13',
        maxLines: 2
      });

      // 黄铜合成符文槽位行（自适应长词块与单字母）
      const slotCount = this.slots.length;
      const slotGap = 6;
      const hasLongToken = this.pool.some((p) => String(p.char).length >= 3);
      const maxSlotW = hasLongToken ? 74 : 50;
      const slotW = Math.min(maxSlotW, Math.floor((W - 28 - slotGap * (slotCount - 1)) / Math.max(1, slotCount)));
      const slotH = 48;
      const totalSlotsW = slotCount * slotW + (slotCount - 1) * slotGap;
      const slotStartX = (W - totalSlotsW) * 0.5;
      const slotY = benchY + 102;

      this.slots.forEach((s, i) => {
        const sx = slotStartX + i * (slotW + slotGap);
        if (s) {
          if (isEggy) {
            ui.roundRectPath(ctx, sx, slotY + 3, slotW, slotH, 13);
            ctx.fillStyle = this.status === 'wrong' ? '#D6425C' : '#E09622';
            ctx.fill();
          }
          ui.roundRectPath(ctx, sx, slotY, slotW, slotH, isEggy ? 13 : 11);
          ctx.fillStyle =
            this.status === 'solved' ? '#DDF8E6' : this.status === 'wrong' ? '#FFE0E6' : (isEggy ? '#FFF9D6' : '#FFF6DC');
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = this.status === 'wrong' ? '#D63E56' : (isEggy ? '#FFFFFF' : '#3B2516');
          ctx.stroke();

          const sStr = String(s.char);
          const sLen = sStr.length;
          const isAscii = /^[A-Za-z0-9'._-]+$/.test(sStr);
          const slotFont = isAscii
            ? (sLen >= 9 ? 9.5 : sLen >= 6 ? 11.5 : 14)
            : (sLen >= 6 ? 9.8 : sLen >= 4 ? 12 : sLen >= 2 ? 14.5 : 18);
          ctx.font = isEggy ? `900 ${slotFont}px "PingFang SC", sans-serif` : `900 ${slotFont}px "Songti SC", "PingFang SC", serif`;
          ctx.fillStyle = isEggy ? '#3A1F0A' : '#2F1C0F';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sStr, sx + slotW * 0.5, slotY + slotH * 0.5 + 1, Math.max(18, slotW - 6));
        } else {
          ui.roundRectPath(ctx, sx, slotY, slotW, slotH, isEggy ? 13 : 11);
          ctx.fillStyle = isEggy ? 'rgba(255, 255, 255, 0.76)' : 'rgba(42, 24, 11, 0.38)';
          ctx.fill();
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 2;
          ctx.strokeStyle = isEggy ? '#FF82B8' : '#E7C274';
          ctx.stroke();
          ctx.restore();
        }

        hitZones.add(`slot-${i}`, sx, slotY, slotW, slotH, () => this._removeFromSlot(i));
      });

      // 木架魔药素材瓶阵列
      const shelfY = slotY + 64;
      const cols = this.pool.length > 8 ? 5 : Math.min(4, Math.max(3, Math.ceil(this.pool.length / 2)));
      const bGap = this.pool.length > 8 ? 8 : 10;
      const bW = Math.min(74, (W - 32 - bGap * (cols - 1)) / cols);
      const bH = 74;
      const rows = Math.ceil(this.pool.length / cols);

      this.bottleRects = [];
      for (let r = 0; r < rows; r++) {
        const rowItems = this.pool.slice(r * cols, (r + 1) * cols);
        const rowW = rowItems.length * bW + (rowItems.length - 1) * bGap;
        const startX = (W - rowW) * 0.5;
        const by = shelfY + r * (bH + 10);

        rowItems.forEach((item, cIdx) => {
          const bx = startX + cIdx * (bW + bGap);
          this.bottleRects[item.index] = {
            x: bx,
            y: by,
            w: bW,
            h: bH,
            cx: bx + bW * 0.5,
            cy: by + bH * 0.5
          };

          const isDraggingThis = this.dragBottle && this.dragBottle.poolIdx === item.index;
          if (item.used || isDraggingThis) {
            ctx.save();
            ctx.globalAlpha = 0.22;
            ui.roundRectPath(ctx, bx, by, bW, bH, 12);
            ctx.fillStyle = '#4E331D';
            ctx.fill();
            ctx.restore();
            return;
          }

          if (isEggy) {
            ui.roundRectPath(ctx, bx, by + 3.5, bW, bH, 15);
            ctx.fillStyle = th.plaqueLip || '#7EB8F6';
            ctx.fill();
          }
          ui.roundRectPath(ctx, bx, by, bW, bH, isEggy ? 15 : 14);
          ctx.fillStyle = isEggy ? '#FFFFFF' : 'rgba(250, 248, 255, 0.93)';
          ctx.shadowColor = isEggy ? 'rgba(42, 78, 148, 0.16)' : 'rgba(8, 10, 24, 0.25)';
          ctx.shadowBlur = 9;
          ctx.shadowOffsetY = 2;
          ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.lineWidth = isEggy ? 2.0 : 1.15;
          ctx.strokeStyle = isEggy ? '#FFFFFF' : th.rimMid;
          ctx.stroke();

          ui.drawIcon(ctx, item.theme.icon, bx + (bW - 34) * 0.5, by + 6, 34, 34);

          const bStr = String(item.char);
          const cLen = bStr.length;
          const isAsciiB = /^[A-Za-z0-9'._-]+$/.test(bStr);
          const bFont = isAsciiB
            ? (cLen >= 9 ? 10 : cLen >= 6 ? 12 : 15)
            : (cLen >= 6 ? 10 : cLen >= 4 ? 12.5 : 15.5);
          ctx.font = `700 ${bFont}px "PingFang SC", sans-serif`;
          ctx.fillStyle = '#221E38';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(bStr, bx + bW * 0.5, by + 45, Math.max(20, bW - 8));
        });
      }

      // 拼错停留在红槽状态时，底部给出清晰引导与一键【清空重摆】按钮，彻底消除“点击药瓶没反应”的卡死感
      if (this.status === 'wrong') {
        const barY = H - 66 - Math.max(8, runtime.safeBottom * 0.4);
        ui.drawWoodPlaque(ctx, 14, barY, W - 28, 58, 14, { dark: true });
        ui.drawWrappedText(
          ctx,
          ui.t('配方顺序失衡：点上方红槽可单格取出，或点右侧一键重摆'),
          24,
          barY + 12,
          W - 140,
          16,
          {
            font: '800 11.5px "Songti SC", "PingFang SC", serif',
            color: '#FFE3D6',
            maxLines: 2
          }
        );
        ui.drawGoldButton(ctx, W - 106, barY + 10, 82, 38, '清空重摆', { secondary: true, fontSize: 12 });
        hitZones.add('spell-clear-wrong', W - 106, barY + 10, 82, 38, () => {
          for (let i = 0; i < this.slots.length; i++) {
            const sl = this.slots[i];
            if (sl && !sl.locked) {
              if (this.pool[sl.poolIndex]) this.pool[sl.poolIndex].used = false;
              this.slots[i] = null;
            }
          }
          this.status = 'playing';
          if (this.app.audio) this.app.audio.playTap();
        });
      }

      // 炼成后底部出现解析与【下一配方】按钮
      if (this.status === 'solved') {
        const barY = H - 72 - Math.max(8, runtime.safeBottom * 0.4);
        const ansStr = pz.tokens.join(pz.displayJoiner || '');
        ui.drawWoodPlaque(ctx, 14, barY, W - 28, 66, 14, { dark: true });
        ui.drawWrappedText(
          ctx,
          `${isEggy ? '拼对啦' : '炼成'}【${ansStr}】：${pz.explain || pz.explanation || ''}`,
          24,
          barY + 10,
          W - 134,
          16,
          {
            font: '800 11.5px "Songti SC", "PingFang SC", serif',
            color: '#FFF6E3',
            maxLines: 3
          }
        );
        const nextLbl = this.idx + 1 >= this.puzzles.length ? '查看成果' : '下一配方';
        ui.drawGoldButton(ctx, W - 102, barY + 13, 78, 40, nextLbl, { fontSize: 12.5 });
        hitZones.add('spell-next', W - 102, barY + 13, 78, 40, () => this._nextOrFinish());
      }

      // 跨层液滴流与气泡粒子
      // 点击猫头鹰助教互动 + 点击搅拌沸腾坩埚
      hitZones.add('spell-owl-tap', W - 96, stageH - 132, 76, 86, () => {
        this.owl.cheer();
        if (this.app.audio) this.app.audio.playTap();
        const tips = isEggy
          ? ['啾啾！按住糖果瓶拖进彩虹锅试试~', '啾啾！点一下放错的格子可以拿出来哦', '啾啾！连续拼对有彩虹奖励哦！']
          : ['咕咕！按住药瓶拖进锅里试试~', '咕咕！点错槽位可点击取出哦', '咕咕！炼成配方有连击加成！'];
        this.owlBubble = tips[Math.floor(Math.random() * tips.length)];
        this.owlBubbleTimer = 2.4;
        vfx.spawnBurst(W - 58, stageH - 94, 'gold', 10);
      });
      hitZones.add('spell-cauldron-stir', this.cauldronZone.x - 52, this.cauldronZone.y - 44, 104, 88, () => {
        if (this.app.audio) this.app.audio.playPour();
        bridge.vibrate(true);
        vfx.spawnBurst(this.cauldronZone.x, this.cauldronZone.y - 12, 'emerald', 14);
        vfx.spawnFloatText(this.cauldronZone.x, this.cauldronZone.y - 44, '咕噜咕噜~', '#B5F7C8', 13);
      });

      if (this.owlBubbleTimer > 0 && this.owlBubble) {
        ctx.save();
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        const bw = Math.min(182, ctx.measureText(this.owlBubble).width + 18);
        const bx = Math.max(12, W - bw - 14);
        const by = Math.max(topY + 44, stageH - 154);
        ui.roundRectPath(ctx, bx, by, bw, 22, 10);
        ctx.fillStyle = 'rgba(255, 250, 236, 0.95)';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#4A311D';
        ctx.stroke();
        ctx.fillStyle = '#362010';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ui.t(this.owlBubble), bx + bw * 0.5, by + 11.5);
        ctx.restore();
      }

      vfx.render(ctx);

      // 卡住时：猫头鹰翅膀指向第一个正确药水瓶的星辉引导线 + 瓶身呼吸圈
      if (this.guidePoolIdx >= 0 && this.status === 'playing' && this.bottleRects[this.guidePoolIdx]) {
        const br = this.bottleRects[this.guidePoolIdx];
        const isJunior = this.ageTier === 'junior';
        const pulse = 1 + Math.sin(this.owl.time * 7) * 0.08;
        ctx.save();
        ctx.strokeStyle = isJunior ? 'rgba(255, 224, 102, 0.92)' : 'rgba(140, 232, 255, 0.55)';
        ctx.lineWidth = isJunior ? 3 : 1.6;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(this.owl.x - 28, this.owl.y + 8);
        ctx.quadraticCurveTo((this.owl.x + br.cx) * 0.5, br.cy - 54, br.cx, br.cy - 26);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.translate(br.cx, br.cy);
        ctx.scale(pulse, pulse);
        ctx.strokeStyle = isJunior ? '#FFE066' : 'rgba(140, 232, 255, 0.72)';
        ctx.lineWidth = isJunior ? 3.2 : 1.8;
        ui.roundRectPath(ctx, -br.w * 0.5 - 3, -br.h * 0.5 - 3, br.w + 6, br.h + 6, 14);
        ctx.stroke();
        if (isJunior) {
          ctx.font = '900 10px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = '#3B2310';
          ui.roundRectPath(ctx, -24, -br.h * 0.5 - 20, 48, 16, 8);
          ctx.fillStyle = '#FFE484';
          ctx.fill();
          ctx.fillStyle = '#3B2310';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('点这里', 0, -br.h * 0.5 - 12);
        }
        ctx.restore();
      }

      if (this.mistVeilTimer > 0) {
        const dur = (this.stageEvent && this.stageEvent.mistSeconds) || 1.0;
        const k = Math.min(1, this.mistVeilTimer / dur);
        ctx.save();
        ctx.globalAlpha = Math.min(0.95, 0.35 + k * 0.65);
        ui.roundRectPath(ctx, 10, stageH + 88, W - 20, Math.max(120, H - stageH - 96), 16);
        ctx.fillStyle = '#E4E9F0';
        ctx.fill();
        ctx.font = '900 13px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#4B5568';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ui.t('迷雾缓缓散开中...'), W * 0.5, stageH + 165);
        ctx.restore();
      }

      if (this.eventBannerTimer > 0 && this.eventPresentation) {
        const ep = this.eventPresentation;
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.eventBannerTimer * 2.2);
        if (ep.isJunior) {
          const bw = 112;
          const bx = (W - bw) * 0.5;
          const by = stageH - 44;
          ui.roundRectPath(ctx, bx, by, bw, 36, 18);
          ctx.fillStyle = 'rgba(255, 249, 232, 0.96)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#C8922E';
          ctx.stroke();
          ui.drawIcon(ctx, ep.icon, bx + 10, by + 5, 26, 26);
          ctx.font = '900 13px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = '#3B2310';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(ep.caption, bx + 42, by + 18.5);
        } else {
          ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
          const bw = Math.min(W - 28, ctx.measureText(ep.text).width + 24);
          const bx = (W - bw) * 0.5;
          const by = stageH - 32;
          ui.roundRectPath(ctx, bx, by, bw, 24, 12);
          ctx.fillStyle = 'rgba(38, 28, 46, 0.88)';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = '#FFE08A';
          ctx.stroke();
          ctx.fillStyle = '#FFF6E3';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ep.text, W * 0.5, by + 12.5);
        }
        ctx.restore();
      }

      // 正在跟手拖拽中的悬浮倾斜魔药瓶（最顶层）
      if (this.dragBottle) {
        const item = this.pool[this.dragBottle.poolIdx];
        if (item) {
          ctx.save();
          ctx.translate(this.dragBottle.x, this.dragBottle.y - 16);
          ctx.rotate(this.dragBottle.tilt);
          ctx.scale(1.16, 1.16);
          ui.roundRectPath(ctx, -32, -36, 64, 72, 13);
          ctx.fillStyle = '#FFF8E4';
          ctx.shadowColor = 'rgba(0,0,0,0.35)';
          ctx.shadowBlur = 12;
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = '#3B2516';
          ctx.stroke();
          ui.drawIcon(ctx, item.theme.icon, -18, -28, 36, 36);
          ctx.font = '900 16px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = '#2E1B0E';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(item.char, 0, 10);
          ctx.restore();
        }
      }
    }
  }

  function uiClockFallback(scene) {
    return (scene && scene.owl && scene.owl.time) || 0;
  }

  const exported = { AlchemyWorkshopScene };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.alchemyWorkshopScene = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
