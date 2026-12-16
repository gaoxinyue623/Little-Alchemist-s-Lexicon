/**
 * 试炼关卡 1：水墨吟唱 Boss 战 (InkBattleScene)
 * - 上半屏：动态竹林舞台 + 9 部件骨骼小法师（连击脚下旋转金色法阵 + 伴飞云朵精灵）vs 动态呼吸/扑击/受击挤压 Boss
 * - 打击感闭环：点击符石选项答对 -> 小法师蓄力挥杖 -> 从杖顶真实坐标射出贝塞尔追踪魔法弹 -> 命中停顿 (Hit-stop) + 震屏 + 粒子爆裂 + 暴击飘字
 * - 下半屏：展开的竹简宣纸古卷题干 + 4 枚鎏金符石选项 + 破障解析条
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const bridge = mods.bridge || require('../platform/bridge');
  const ui = mods.storybookUi || require('../ui/storybookUi');
  const eggyArt = mods.eggyWorldArt || require('../ui/eggyWorldArt');
  const { MagePuppetRig, BossActor, OwlActor } = mods.actors || require('../actors/magePuppet');
  const fbCfg = mods.battleFeedbackConfig || require('../../data/battleFeedbackConfig');
  const { BATTLE_FEEDBACK, pickLine, formatLine, getTierFeedback } = fbCfg;
  const { textSimilarity } = mods.settlementConfig || require('../../data/settlementConfig');
  const exploreCfg = mods.worldExploreConfig || require('../../data/worldExploreConfig');
  const purifyCfg = mods.purifyConfig || require('../../data/purifyConfig');
  const bossPhaseCfg = mods.bossPhaseConfig || require('../../data/bossPhaseConfig');
  const stageEventCfg = mods.stageEventConfig || require('../../data/stageEventConfig');
  const stageStoryCfg = mods.stageStoryConfig || require('../../data/stageStoryConfig');

  class InkBattleScene {
    constructor(app) {
      this.app = app;
      this.mage = new MagePuppetRig('girl');
      this.mage.scale = 0.43;
      this.boss = new BossActor('junior');
      this.questions = [];
      this.idx = 0;
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.correctCount = 0;
      this.bossMaxHp = 6;
      this.bossHp = 6;
      this.maxTime = 16;
      this.timeLeft = 16;
      this.answered = false;
      this.selectedIdx = -1;
      this.lastCorrect = false;
      this.hiddenMap = {};
      this.freeHints = 1;
      this.reviewOnly = false;
      this.subject = 'all';
      this.ageTier = 'junior';
      this.regionId = null;
      this.stageIndex = null;
      this.stageConfig = null;
      this.questionStyle = 'choice';
      this.stageBgArt = 'assets/art/stage-all.jpg';
      this.manaCharge = 0;
      this.doubleScoreNext = false;
      this.spiritBoostUsed = false;
      this.spiritBounce = 0;
      this.bossBubble = '';
      this.bossBubbleTimer = 0;
      this.spiritBubble = '';
      this.spiritBubbleTimer = 0;
      this.displayBossHp = 6;
      this.playerMaxHp = 3;
      this.playerHp = 3;
      this.shieldActive = false;
      this.timedOut = false;
      this.autoNextTimer = 0;
      this.stageFailed = false;
      this.treasureMode = false;
      this.chestBounce = 0;
      this.optAnimTimer = 0;
      this.optRects = [];
      this.time = 0;
      // 答题反馈表现状态（纯视觉/听觉，不影响判定与数值）
      this.fb = getTierFeedback('junior');
      this.gender = 'girl';
      this.nickname = '';
      this.owlHelper = new OwlActor();
      this._resetFeedbackFx();
      bridge.loadImage('assets/art/stage-all.jpg');
      bridge.loadImage('assets/ui/cloud-spirit.png');
    }

    enter(params = {}) {
      const { storage, gameEngine, audio, camera, vfx } = this.app;
      const profile = storage.loadProfile();
      this.subject = params.subject || profile.selectedSubject || 'all';
      this.ageTier = params.ageTier || profile.ageTier || 'junior';
      this.reviewOnly = Boolean(params.reviewOnly);
      this.regionId = params.regionId || null;
      this.stageIndex = params.stageIndex || null;
      this.stageConfig = params.stageConfig || null;
      this.questionStyle = params.questionStyle || 'choice';

      const th = ui.setActiveSubject ? ui.setActiveSubject(this.regionId || this.subject) : ui.getSubjectTheme(this.subject);
      this.stageBgArt = th.stageArt || 'assets/art/stage-all.jpg';
      bridge.loadImage(this.stageBgArt);

      const tierMeta = storage.getAgeTierMeta(this.ageTier);
      this.fb = getTierFeedback(this.ageTier);
      // 大世界「今日高光」为 comboEasy 时：2 连击即点亮法阵第二环与号令台词（纯视觉，不改判定与数值）
      this.ringThreshold = BATTLE_FEEDBACK.combo.ringThreshold;
      if (exploreCfg && storage.getTodayKey && !this.reviewOnly) {
        const hl = exploreCfg.getDailyPlan(storage.getTodayKey()).highlights[this.regionId || this.subject];
        if (hl && hl.fx === 'comboEasy') this.ringThreshold = Math.min(this.ringThreshold, 2);
      }
      this.gender = profile.gender === 'boy' ? 'boy' : 'girl';
      this.nickname = profile.nickname || '';
      this._resetFeedbackFx();
      this.mage.setGender(profile.gender);
      this.mage.setFacing(1);
      this.boss.setTier(this.ageTier);
      if (this.stageConfig) {
        this.boss.setAppearance(this.stageConfig.bossType || 'lantern', this.stageConfig.bossName);
      }
      // 净化小远征：怪兽换成按学科染色的迷雾小精灵
      this.expedition = Boolean(params.expedition) && this.reviewOnly;
      this.purifiedThisRun = 0;
      this.shardsThisRun = 0;
      this.storyThisRun = null;
      this.sealStampTimer = 0;
      if (this.expedition) {
        this.boss.setAppearance('mist_wisp', purifyCfg.PURIFY.subjectColors.default.name);
      }

      const reqCount = params.count || (this.stageConfig && this.stageConfig.count) || 6;
      this.questions = gameEngine.getQuizRound({
        subject: this.subject,
        ageTier: this.ageTier,
        count: reqCount,
        reviewOnly: this.reviewOnly,
        questionStyle: this.questionStyle
      });
      if (!this.questions || this.questions.length === 0) {
        this.questions = gameEngine.getQuizRound({
          subject: 'all',
          ageTier: this.ageTier,
          count: 6,
          reviewOnly: false,
          questionStyle: 'choice'
        });
      }

      this.idx = 0;
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.correctCount = 0;
      this.choiceStreak = 0;
      this.answerLog = [];
      this.bestiaryNewThisRun = false;
      // 怪兽血量设为总题数的 ~70%（最少 3 点），让认真答题的玩家真能将怪兽彻底击败！
      this.bossMaxHp = Math.max(3, Math.ceil(this.questions.length * 0.7));
      this.bossHp = this.bossMaxHp;
      this.displayBossHp = this.bossMaxHp;
      this.playerMaxHp = profile.playerMaxHp || 3;
      this.playerHp = this.playerMaxHp;
      this.shieldActive = false;
      this.timedOut = false;
      this.autoNextTimer = 0;
      this.stageFailed = false;
      this.treasureMode = false;
      this.chestBounce = 0;
      this.optAnimTimer = 0;
      this.optRects = [];
      this.baseQuizSeconds = tierMeta.quizSeconds || 16;
      this.maxTime = this.questionStyle === 'judge' ? Math.max(10, this.baseQuizSeconds - 4) : this.baseQuizSeconds;
      this.multiPicked = {};
      this.sortPicked = [];
      this.classifyPicked = {};
      this.classifyLocked = {};
      this.activeClassifyBucket = 0;
      this.riddleCluesShown = 1;
      this.riddleClueTimer = 0;
      this.freeHints = 1;
      this.manaCharge = 0;
      this.doubleScoreNext = false;
      this.bossBubble = !this.reviewOnly && this.stageIndex
        ? stageStoryCfg.getStageOpenLine(this.regionId || this.subject, this.stageIndex)
        : '来破除我的迷雾秘卷吧！';
      this.bossBubbleTimer = 2.8;
      this.spiritBubble = '点我可获得时光庇护哦~';
      this.spiritBubbleTimer = 2.8;
      this.stageTint = !this.reviewOnly ? stageStoryCfg.getRegionStory(this.regionId || this.subject).stageTint : null;
      this.microSurprise = !this.reviewOnly && this.stageIndex
        ? stageStoryCfg.getMicroSurprise(this.regionId || this.subject, this.stageIndex)
        : null;
      this.microSurpriseFired = false;

      // 守关 Boss 三阶段战斗状态（第 5 关中章 Boss / 第 10 关终极 Boss）
      this.isThreePhaseBoss = !this.expedition && (this.questionStyle === 'boss_gauntlet' || Boolean(this.stageConfig && this.stageConfig.isBoss));
      this.bossPhase = 0;
      this.phaseBannerTimer = 0;
      this.phaseBannerText = '';
      this.phaseShieldHits = 0;
      this.phaseSealHits = 0;
      this.phaseLinesShown = {};
      this.phaseShieldMax = Math.max(1, this.questions.filter((q) => q.bossPhase === 1).length);
      this.phaseSealMax = Math.max(1, this.questions.filter((q) => q.bossPhase === 2).length);

      // 60 关轻量随机变化（迷雾天气 / 星辉祝福 / 怪兽弱点）
      this.stageEvent = !this.reviewOnly ? params.stageEvent || null : null;
      this.eventPresentation = this.stageEvent && this.stageEvent.id !== 'lost_lantern'
        ? stageEventCfg.getEventPresentation(this.stageEvent, this.ageTier)
        : null;
      this.eventBannerTimer = this.eventPresentation ? 2.8 : 0;
      this.mistVeilTimer = 0;
      this.blessingReady = Boolean(this.stageEvent && this.stageEvent.id === 'star_blessing');
      this.weaknessBroken = false;
      if (this.eventPresentation && this.eventPresentation.isJunior && this.eventPresentation.voice && audio && audio.speakPraise) {
        audio.speakPraise(this.eventPresentation.voice);
      }

      camera.reset();
      vfx.clear();
      if (audio) audio.playBgm('battle');
      this._loadQuestion(0);
    }

    _enterBossPhase(phaseNum) {
      const { audio, camera, vfx } = this.app;
      const prev = this.bossPhase;
      this.bossPhase = phaseNum;
      const meta = bossPhaseCfg.getPhaseMeta(phaseNum);
      this.phaseBannerText = this.ageTier === 'junior' ? meta.juniorLabel : meta.title;
      this.phaseBannerTimer = 1.9;
      const phNar = stageStoryCfg.getBossPhaseNarrative(this.regionId || this.subject, this.stageIndex, phaseNum, this.ageTier);
      const line = (phNar && phNar.line) || bossPhaseCfg.pickBossPhaseLine(this.boss.kind, phaseNum, this.stageIndex);
      this.bossBubble = line;
      this.bossBubbleTimer = 2.8;
      this.phaseLinesShown[phaseNum] = line;
      if (this.ageTier === 'junior' && line && audio && audio.speakPraise) {
        audio.speakPraise(line);
      }

      // 阶段对应小法师/猫头鹰情感反馈
      if (phNar && phNar.helperLine) {
        if (phNar.helperRole === 'mage') {
          this.mageBubble = phNar.helperLine;
          this.mageBubbleTimer = 2.3;
          this.auraFlash = 1;
        } else if (phNar.helperRole === 'owl_spark') {
          this._showOwlHint(phNar.helperLine);
          vfx.spawnBurst(this.mage.x + 68, this.mage.y - 96, 'gold', 20);
        } else {
          this._showOwlHint(phNar.helperLine);
        }
      }

      if (prev === 1 && phaseNum === 2) {
        // 破盾成功 -> 护盾碎裂特效
        vfx.spawnBurst(this.boss.x, this.boss.y, 'cyan', 26);
        camera.shake(5.5, 0.22);
        if (audio) audio.playMatch();
      } else if (phaseNum === 3) {
        // 第三阶段「合击」：小法师自动蓄满星辉奥义大招
        this.manaCharge = 3;
        vfx.spawnBurst(this.mage.x, this.mage.y - 46, 'gold', 24);
        vfx.spawnFloatText(this.mage.x + 12, this.mage.y - 104, '大招蓄力完成!', '#FFE87A', 15);
        if (audio) audio.playCast();
      }
    }

    _loadQuestion(i, fromAutoAdvance = false) {
      this.idx = i;
      this.answered = false;
      this.timedOut = false;
      this.autoNextTimer = 0;
      this.inputGraceTimer = fromAutoAdvance ? 0.45 : 0;
      this.selectedIdx = -1;
      this.lastCorrect = false;
      this.hiddenMap = {};
      this.multiPicked = {};
      this.sortPicked = [];
      this.classifyPicked = {};
      this.classifyLocked = {};
      this.activeClassifyBucket = 0;
      this.riddleCluesShown = 1;
      this.riddleClueTimer = 0;
      const curQ = this.questions[i];
      const baseSec = this.baseQuizSeconds || 16;
      const qt = (curQ && curQ.qType) || this.questionStyle;
      const typeTime =
        qt === 'judge'
          ? Math.max(10, baseSec - 4)
          : qt === 'classify'
          ? baseSec + 6
          : qt === 'multi' || qt === 'sort'
          ? baseSec + 5
          : qt === 'riddle'
          ? baseSec + 4
          : qt === 'odd_one'
          ? baseSec + 3
          : baseSec;
      const promptLen = curQ && curQ.prompt ? String(curQ.prompt).length : 0;
      const optLen =
        curQ && Array.isArray(curQ.options)
          ? curQ.options.reduce((s, o) => s + String(o || '').length, 0)
          : 0;
      const clueLen =
        curQ && Array.isArray(curQ.clues)
          ? curQ.clues.reduce((s, c) => s + String(c || '').length, 0)
          : 0;
      const totalChars = promptLen + optLen + clueLen;
      const charsPerBonusSec =
        this.ageTier === 'junior' ? 5 : this.ageTier === 'middle' ? 6 : this.ageTier === 'upper' ? 7 : 8;
      const readBonus = totalChars > 52 ? Math.min(14, Math.ceil((totalChars - 52) / charsPerBonusSec)) : 0;
      const mathCalcBonus = curQ && curQ.subject === 'math' && promptLen >= 24 && qt !== 'judge' ? 4 : 0;
      this.maxTime = typeTime + readBonus + mathCalcBonus;
      this.timeLeft = this.maxTime;
      this.spiritBoostUsed = false;
      this.mistVeilTimer = this.stageEvent && this.stageEvent.id === 'mist_weather'
        ? (this.stageEvent.mistSeconds || 1.0)
        : 0;
      if (this.expedition && this.questions[i]) {
        const c = purifyCfg.subjectColor(this.questions[i].subject);
        this.boss.setMistTint(c);
        this.boss.name = c.name;
      }
      if (this.isThreePhaseBoss && this.questions[i]) {
        const nextPhase = this.questions[i].bossPhase || 1;
        if (nextPhase !== this.bossPhase) {
          this._enterBossPhase(nextPhase);
        }
      }
    }

    _resetFeedbackFx() {
      this.mageBubble = '';
      this.mageBubbleTimer = 0;
      this.auraFlash = 0;
      this.comboPop = 0;
      this.owlHint = '';
      this.owlHintTimer = 0;
      this.mistWrapTimer = 0;
      this.mistRecoverTimer = 0;
      this.fogTimer = 0;
      this.bossShieldFlash = 0;
      this.starOwl = null;
      this.starOwlTrailTimer = 0;
    }

    _auraLevel(combo) {
      const c = BATTLE_FEEDBACK.combo;
      if (combo >= c.owlThreshold) return 3;
      if (combo >= (this.ringThreshold || c.ringThreshold)) return 2;
      return combo >= 2 ? 1 : 0;
    }

    _lineVars() {
      return { name: this.nickname, combo: this.combo, level: this._auraLevel(this.combo) };
    }

    /** 猫头鹰助教温和提示（从小法师身旁探头） */
    _showOwlHint(text) {
      if (!text) return;
      this.owlHint = formatLine(text, this._lineVars());
      this.owlHintTimer = 2.6;
      this.spiritBubbleTimer = 0;
      this.owlHelper.cheer();
    }

    /** 3 连击：法阵点亮一环 + 小法师号令台词 */
    _triggerComboCall() {
      const lines = BATTLE_FEEDBACK.lines.comboCall[this.gender] || BATTLE_FEEDBACK.lines.comboCall.girl;
      this.mageBubble = formatLine(pickLine(lines), this._lineVars());
      this.mageBubbleTimer = 1.9;
      this.spiritBubbleTimer = 0;
      return this.mageBubble;
    }

    /** 5 连击：召唤星灵小猫头鹰绕场一周（纯视觉奖励，不加数值） */
    _summonStarOwl() {
      const { vfx } = this.app;
      this.starOwl = { t: 0, dur: 2.6, x: this.mage.x, y: this.mage.y - 60, dir: 1 };
      this.starOwlTrailTimer = 0;
      const line = formatLine(pickLine(BATTLE_FEEDBACK.lines.owlComboCheer), this._lineVars());
      const W = this.app.runtime.width;
      const stageH = Math.round(this.app.runtime.height * 0.43);
      vfx.spawnBurst(this.mage.x, this.mage.y - 60, 'cyan', 26);
      vfx.spawnFloatText(W * 0.5, stageH * 0.42, line, '#BFF6FF', 16);
      return line;
    }

    /** 命中飘字：按年级段突出不同信息 */
    _spawnHitFloat(gain, wasDouble, isCrit) {
      const { vfx } = this.app;
      const fb = this.fb;
      const bx = this.boss.x;
      const by = this.boss.y - 44;
      if (this.ageTier === 'senior') {
        if (isCrit) {
          vfx.spawnFloatText(bx, by - 6, `${wasDouble ? '双倍暴击' : '暴击'} ${gain}`, '#FF9A5C', fb.floatSize + 5);
        } else {
          vfx.spawnFloatText(bx, by, `${gain}`, '#FFE47A', fb.floatSize);
        }
      } else if (this.ageTier === 'upper') {
        if (isCrit) {
          vfx.spawnFloatText(bx, by - 5, `${wasDouble ? '双倍速破' : '速破暴击'} +${gain}`, '#FFAE6B', fb.floatSize + 4);
        } else {
          const text = wasDouble ? `双倍破障 +${gain}` : this.combo >= 2 ? `连击 x${this.combo}` : `破障 +${gain}`;
          vfx.spawnFloatText(bx, by, text, this.combo >= BATTLE_FEEDBACK.combo.ringThreshold ? '#8CF4FF' : '#FFE47A', fb.floatSize + (this.combo >= 3 ? 3 : 0));
        }
      } else if (this.ageTier === 'middle') {
        const text = wasDouble ? `双倍破障 +${gain}` : this.combo >= 2 ? `连击 x${this.combo}` : `破障 +${gain}`;
        vfx.spawnFloatText(bx, by, text, this.combo >= BATTLE_FEEDBACK.combo.ringThreshold ? '#8CF4FF' : '#FFE47A', fb.floatSize + (this.combo >= 3 ? 4 : 0));
      } else {
        vfx.spawnFloatText(bx, by, pickLine(fb.praiseFloat) || '棒!', '#FFE47A', fb.floatSize);
      }
    }

    _useMagicItem(itemId) {
      const { storage, audio, vfx } = this.app;
      if (this.stageFailed || this.app.modals.activeModal) return;
      if (itemId === 'potion_hp') {
        if (this.playerHp >= this.playerMaxHp) {
          this.app.showToast('当前生命值已满，无需使用药水');
          return;
        }
        const res = storage.useInventoryItem('potion_hp');
        if (!res.ok) {
          this.app.showToast('生命药水不足，可去道具坊兑换');
          return;
        }
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 1);
        if (audio) audio.playPour();
        vfx.spawnBurst(this.mage.x, this.mage.y - 44, 'emerald', 16);
        vfx.spawnFloatText(this.mage.x, this.mage.y - 98, '+1 生命恢复!', '#9AF5B4', 15);
      } else if (itemId === 'shield_charm') {
        if (this.shieldActive) {
          this.app.showToast('圣光护盾已生效中！');
          return;
        }
        const res = storage.useInventoryItem('shield_charm');
        if (!res.ok) {
          this.app.showToast('圣光护盾不足，可去道具坊兑换');
          return;
        }
        this.shieldActive = true;
        if (audio) audio.playMatch();
        vfx.spawnBurst(this.mage.x, this.mage.y - 46, 'cyan', 18);
        vfx.spawnFloatText(this.mage.x, this.mage.y - 98, '圣光护盾开启!', '#9CF6FF', 15);
      } else if (itemId === 'time_sand') {
        if (this.answered) return;
        const res = storage.useInventoryItem('time_sand');
        if (!res.ok) {
          this.app.showToast('时光沙漏不足，可去道具坊兑换');
          return;
        }
        this.timeLeft = Math.min(this.maxTime + 12, this.timeLeft + 10);
        if (audio) audio.playTap();
        vfx.spawnFloatText(this.app.runtime.width - 120, this.app.runtime.safeTop + 42, '+10s 时光续命!', '#FFE88A', 15);
      }
    }

    _tapCloudSpirit() {
      const { audio, vfx } = this.app;
      this.spiritBounce = 1.0;
      if (audio) audio.playTap();
      bridge.vibrate(true);
      const spX = this.mage.x - 42;
      const spY = this.mage.y - 104;
      vfx.spawnBurst(spX, spY, 'cyan', 14);
      if (!this.answered && !this.spiritBoostUsed) {
        this.spiritBoostUsed = true;
        this.timeLeft = Math.min(this.maxTime + 4, this.timeLeft + 3);
        this.spiritBubble = '时光庇护 +3秒！加油！';
        this.spiritBubbleTimer = 2.0;
        vfx.spawnFloatText(spX + 20, spY - 12, '+3s 时光庇护!', '#9CF6FF', 14);
      } else {
        const cheers = ['小法师最棒！', '连击冲呀！', '蓄满3格可放奥义！', '仔细看题干线索哦~'];
        this.spiritBubble = cheers[Math.floor(Math.random() * cheers.length)];
        this.spiritBubbleTimer = 1.8;
      }
    }

    _triggerUltimateSkill() {
      if (this.manaCharge < 3) return;
      const { audio, camera, vfx } = this.app;
      this.manaCharge = 0;
      this.doubleScoreNext = true;
      this.score += 50;
      if (audio) {
        audio.playCast();
        if (audio.speakPraise) audio.speakPraise('嘿呀！双倍星辉，破除迷雾！', 'ultimate_cast');
      }
      bridge.vibrate(false);
      this.bossBubble = '呜哇！星辉奥义太耀眼了！';
      this.bossBubbleTimer = 2.2;
      this.spiritBubble = '下题得分翻倍！';
      this.spiritBubbleTimer = 2.2;

      const themes = ['gold', 'cyan', 'emerald'];
      this.mage.playCast((muzzleX, muzzleY) => {
        themes.forEach((th, idx) => {
          vfx.spawnSpellProjectile({
            sx: muzzleX,
            sy: muzzleY - idx * 6,
            tx: this.boss.x - 6 + idx * 6,
            ty: this.boss.y - 12 + idx * 8,
            theme: th,
            onImpact: () => {
              if (idx === 0) {
                this.boss.playHit();
                camera.hitStop(0.055);
                camera.shake(10, 0.32);
                if (audio) audio.playHit();
                vfx.spawnBurst(this.boss.x, this.boss.y, 'gold', 24);
                vfx.spawnFloatText(this.boss.x, this.boss.y - 52, '星辉奥义! +50', '#FFE87A', 18);
              }
            }
          });
        });
      });
    }

    _useFiftyFifty() {
      const { storage, gameEngine, audio } = this.app;
      if (this.answered || Object.keys(this.hiddenMap).length > 0) return;
      const q = this.questions[this.idx];
      if (!q) return;
      if (q.qType === 'judge' || q.options.length <= 2) {
        this.app.showToast('真伪辨识仅两印对决，无需驱散伪咒！');
        return;
      }
      if (q.qType === 'sort' && this.sortPicked.length >= 2) {
        this.app.showToast('星轨已点亮过半，顺势连完最后一程吧！');
        return;
      }

      if (this.freeHints <= 0) {
        const res = storage.spendCoins(15);
        if (!res.ok) {
          this.app.showToast('需 15 魔力水晶开启破障提示');
          return;
        }
      } else {
        this.freeHints--;
      }

      if (q.qType === 'sort' && Array.isArray(q.correctOrderIndices)) {
        this.hiddenMap._sortHintUsed = true;
        this.sortPicked = q.correctOrderIndices.slice(0, 2);
        if (audio) audio.playTap();
        this.app.showToast('星轨指引：已自动锁定前 2 步正确符牌！');
        return;
      }

      if (q.qType === 'classify' && Array.isArray(q.answerBuckets)) {
        this.hiddenMap._classifyHintUsed = true;
        for (let k = 0; k < Math.min(2, q.answerBuckets.length); k++) {
          this.classifyPicked[k] = q.answerBuckets[k];
          this.classifyLocked[k] = true;
        }
        if (audio) audio.playTap();
        this.app.showToast('星匣指引：已自动锁定 2 张卡片的正确归属！');
        return;
      }

      if (q.qType === 'multi' && Array.isArray(q.answerIndices)) {
        const wrongs = [0, 1, 2, 3].filter((k) => k < q.options.length && q.answerIndices.indexOf(k) === -1);
        if (wrongs.length > 0) {
          const hideIdx = gameEngine.shuffle(wrongs)[0];
          this.hiddenMap[hideIdx] = true;
          delete this.multiPicked[hideIdx];
        }
        if (audio) audio.playTap();
        this.app.showToast('已驱散 1 枚干扰伪印！');
        return;
      }

      if (q.qType === 'riddle' && Array.isArray(q.clues)) {
        this.riddleCluesShown = q.clues.length;
      }

      const wrongs = [0, 1, 2, 3].filter((k) => k < q.options.length && k !== q.answerIndex);
      gameEngine.shuffle(wrongs).slice(0, 2).forEach((k) => {
        this.hiddenMap[k] = true;
      });
      if (audio) audio.playTap();
      this.app.showToast('已驱散两道迷雾伪咒！');
    }

    _toggleMultiOption(optIdx) {
      if (this.answered || this.mistVeilTimer > 0 || this.inputGraceTimer > 0 || this.hiddenMap[optIdx]) return;
      const { audio, vfx } = this.app;
      if (this.multiPicked[optIdx]) {
        delete this.multiPicked[optIdx];
      } else {
        this.multiPicked[optIdx] = true;
        const r = this.optRects[optIdx];
        if (r && vfx) vfx.spawnBurst(r.cx, r.cy, 'gold', 6);
      }
      if (audio) audio.playTap();
    }

    _submitMultiAnswer(fromTimeout = false) {
      if (this.answered || (!fromTimeout && (this.mistVeilTimer > 0 || this.inputGraceTimer > 0))) return;
      const q = this.questions[this.idx];
      if (!q || q.qType !== 'multi') return;
      const pickedIndices = Object.keys(this.multiPicked)
        .filter((k) => this.multiPicked[k])
        .map(Number)
        .sort((a, b) => a - b);
      const target = (q.answerIndices || []).slice().sort((a, b) => a - b);
      if (!fromTimeout && pickedIndices.length === 0) {
        this.app.showToast('请先点选正确星印再凝印施法哦~');
        return;
      }
      if (!fromTimeout && target.length > 1 && pickedIndices.length < target.length) {
        this.app.showToast(`本题需选齐 ${target.length} 枚星印（已选 ${pickedIndices.length}/${target.length}）哦~`);
        return;
      }
      const ok =
        pickedIndices.length === target.length &&
        pickedIndices.every((val, idx) => val === target[idx]);
      const pickedText = pickedIndices.map((idx) => q.options[idx]).join('、');
      const firstRect = pickedIndices.length > 0 ? this.optRects[pickedIndices[0]] : null;
      this._resolveQuestionOutcome({
        ok,
        isTimeout: Boolean(fromTimeout && !ok && pickedIndices.length === 0),
        selectedIdx: pickedIndices.length > 0 ? pickedIndices[0] : -1,
        pickedText,
        tappedRect: firstRect
      });
    }

    _tapSortOption(optIdx) {
      if (this.answered || this.mistVeilTimer > 0 || this.inputGraceTimer > 0 || this.hiddenMap[optIdx]) return;
      const { audio, vfx } = this.app;
      const q = this.questions[this.idx];
      if (!q || q.qType !== 'sort') return;

      const existPos = this.sortPicked.indexOf(optIdx);
      if (existPos !== -1) {
        this.sortPicked.splice(existPos, 1);
        if (audio) audio.playTap();
        return;
      }

      if (this.sortPicked.length >= q.options.length) return;
      this.sortPicked.push(optIdx);
      const r = this.optRects[optIdx];
      if (r && vfx) vfx.spawnBurst(r.cx, r.cy, 'cyan', 6);
      if (audio) audio.playTap();
    }

    _submitSortAnswer(fromTimeout = false) {
      if (this.answered || (!fromTimeout && (this.mistVeilTimer > 0 || this.inputGraceTimer > 0))) return;
      const q = this.questions[this.idx];
      if (!q || q.qType !== 'sort') return;
      if (!fromTimeout && this.sortPicked.length < q.options.length) {
        this.app.showToast(`请将全部 ${q.options.length} 枚符牌连入星轨再施法哦~`);
        return;
      }
      const ordered = q.orderedItems || [];
      const ok =
        this.sortPicked.length === q.options.length &&
        this.sortPicked.every((idx, step) => q.options[idx] === ordered[step]);
      const pickedText = this.sortPicked.map((idx) => q.options[idx]).join(' → ');
      const lastIdx = this.sortPicked.length > 0 ? this.sortPicked[this.sortPicked.length - 1] : -1;
      const r = lastIdx >= 0 ? this.optRects[lastIdx] : null;
      this._resolveQuestionOutcome({
        ok,
        isTimeout: Boolean(fromTimeout && this.sortPicked.length < q.options.length),
        selectedIdx: lastIdx,
        pickedText,
        tappedRect: r
      });
    }

    _undoSortStep() {
      if (this.answered || this.sortPicked.length === 0) return;
      this.sortPicked.pop();
      if (this.app.audio) this.app.audio.playTap();
    }

    _selectClassifyBucket(bIdx) {
      if (this.answered || this.mistVeilTimer > 0) return;
      this.activeClassifyBucket = bIdx === 1 ? 1 : 0;
      if (this.app.audio) this.app.audio.playTap();
    }

    _tapClassifyCard(optIdx) {
      if (this.answered || this.mistVeilTimer > 0 || this.inputGraceTimer > 0) return;
      if (this.classifyLocked[optIdx]) {
        this.app.showToast('该卡片已由星匣指引锁定！');
        return;
      }
      const { audio, vfx } = this.app;
      const curBucket = this.classifyPicked[optIdx];
      if (curBucket === undefined || curBucket !== this.activeClassifyBucket) {
        this.classifyPicked[optIdx] = this.activeClassifyBucket;
      } else {
        delete this.classifyPicked[optIdx];
      }
      const r = this.optRects[optIdx];
      if (r && vfx && this.classifyPicked[optIdx] !== undefined) {
        vfx.spawnBurst(r.cx, r.cy, this.classifyPicked[optIdx] === 0 ? 'gold' : 'cyan', 6);
      }
      if (audio) audio.playTap();
    }

    _submitClassifyAnswer(fromTimeout = false) {
      if (this.answered || (!fromTimeout && (this.mistVeilTimer > 0 || this.inputGraceTimer > 0))) return;
      const q = this.questions[this.idx];
      if (!q || q.qType !== 'classify') return;
      const total = q.options.length;
      const placed = Object.keys(this.classifyPicked).filter((k) => this.classifyPicked[k] !== undefined).length;
      if (!fromTimeout && placed < total) {
        this.app.showToast(`还有 ${total - placed} 张知识卡尚未归匣哦~`);
        return;
      }
      const ansBuckets = q.answerBuckets || [];
      const ok = q.options.every((_, idx) => Number(this.classifyPicked[idx]) === Number(ansBuckets[idx]));
      const bNames = q.buckets || ['甲匣', '乙匣'];
      const g0 = q.options.filter((_, idx) => this.classifyPicked[idx] === 0);
      const g1 = q.options.filter((_, idx) => this.classifyPicked[idx] === 1);
      const pickedText = `${bNames[0]}：${g0.join('、') || '无'} ｜ ${bNames[1]}：${g1.join('、') || '无'}`;
      this._resolveQuestionOutcome({
        ok,
        isTimeout: false,
        selectedIdx: 0,
        pickedText,
        tappedRect: this.optRects[0]
      });
    }

    _revealNextRiddleClue() {
      if (this.answered) return;
      const q = this.questions[this.idx];
      if (!q || !Array.isArray(q.clues)) return;
      if (this.riddleCluesShown < q.clues.length) {
        this.riddleCluesShown += 1;
        this.riddleClueTimer = 0;
        if (this.app.audio) this.app.audio.playTap();
      }
    }

    _pickOption(optIdx, isTimeout = false) {
      if (this.answered || (!isTimeout && (this.mistVeilTimer > 0 || this.inputGraceTimer > 0)) || (optIdx >= 0 && this.hiddenMap[optIdx])) return;
      const q = this.questions[this.idx];
      if (!q) return;
      const ok = !isTimeout && optIdx === q.answerIndex;
      const pickedText = !isTimeout && optIdx >= 0 ? q.options[optIdx] : null;
      const tappedRect = this.optRects[optIdx];
      let bonusScore = 0;
      let bonusLabel = '';
      if (ok && q.qType === 'riddle' && Array.isArray(q.clues) && this.riddleCluesShown < q.clues.length) {
        bonusScore = (q.clues.length - this.riddleCluesShown) * 10;
        bonusLabel = `慧眼速破 +${bonusScore}!`;
      }
      this._resolveQuestionOutcome({
        ok,
        isTimeout,
        selectedIdx: optIdx,
        pickedText,
        tappedRect,
        bonusScore,
        bonusLabel
      });
    }

    _resolveQuestionOutcome({
      ok,
      isTimeout = false,
      selectedIdx = -1,
      pickedText = null,
      tappedRect = null,
      bonusScore = 0,
      bonusLabel = ''
    }) {
      if (this.answered) return;
      const { storage, audio, camera, vfx } = this.app;
      const q = this.questions[this.idx];
      if (!q) return;

      this.answered = true;
      this.timedOut = Boolean(isTimeout);
      this.selectedIdx = selectedIdx;
      this.lastCorrect = ok;
      this.optAnimTimer = 0.55;
      storage.recordAnswer({ question: q, isCorrect: ok, isReviewMode: this.reviewOnly });
      this.answerLog.push({
        q,
        ok,
        timeout: Boolean(isTimeout),
        picked: pickedText,
        narrowed: Object.keys(this.hiddenMap).length > 0
      });

      tappedRect = tappedRect || { cx: this.app.runtime.width * 0.5, cy: this.app.runtime.height * 0.72 };

      if (ok) {
        const prevCharge = this.manaCharge;
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.correctCount++;
        this.manaCharge = Math.min(3, this.manaCharge + 1);
        const justChargedUlt = prevCharge < 3 && this.manaCharge === 3;
        const timeBonus = Math.round(this.timeLeft * 3);
        const rawGain = 20 + this.combo * 5 + timeBonus + bonusScore;
        const gain = this.doubleScoreNext ? rawGain * 2 : rawGain;
        const wasDouble = this.doubleScoreNext;
        this.doubleScoreNext = false;
        this.score += gain;
        if (bonusLabel) {
          vfx.spawnFloatText(tappedRect.cx, tappedRect.cy - 26, bonusLabel, '#FFE87A', 14);
        }

        // 推进轻量每日星辉委托（四选一连对 / 任意答对），完成时轻量庆祝不弹窗
        if (q.qType === 'choice') {
          this.choiceStreak = (this.choiceStreak || 0) + 1;
          const doneChoice = storage.recordCommissionProgress({
            type: 'choice_streak',
            value: this.choiceStreak,
            setMax: true
          });
          if (doneChoice.length && this.app.celebrateCommissions) this.app.celebrateCommissions(doneChoice);
        }
        const doneAns = storage.recordCommissionProgress({ type: 'answer_correct', value: 1 });
        if (doneAns.length && this.app.celebrateCommissions) this.app.celebrateCommissions(doneAns);

        if (this.isThreePhaseBoss) {
          if (this.bossPhase === 1) {
            this.phaseShieldHits += 1;
            this.bossShieldFlash = 1;
          } else if (this.bossPhase === 2) {
            this.phaseSealHits += 1;
          }
        }
        // 高重复普通关固定微意外（复用现有雾/波纹/护盾闪光/印章，确保“四个一”覆盖）
        if (this.microSurprise && !this.microSurpriseFired && this.correctCount >= this.microSurprise.triggerAt) {
          this.microSurpriseFired = true;
          const ms = this.microSurprise;
          if (ms.type === 'mist_gust') {
            this.fogTimer = 1.4;
          } else if (ms.type === 'shield_flash') {
            this.bossShieldFlash = 1;
            vfx.spawnBurst(this.boss.x, this.boss.y, 'cyan', 18);
          } else if (ms.type === 'wax_stamp') {
            this.sealStampTimer = 1.1;
            vfx.spawnBurst(this.boss.x, this.boss.y, 'gold', 16);
          } else {
            vfx.spawnBurst(this.boss.x, this.boss.y, 'gold', 20);
          }
          vfx.spawnFloatText(this.app.runtime.width * 0.5, this.boss.y - 30, ms.text, '#FFE699', 14);
        }

        // 轻量随机变化：怪兽弱点（连续答对 3 题后 Boss 护盾破裂）
        if (this.stageEvent && this.stageEvent.id === 'boss_weakness' && !this.weaknessBroken && this.combo >= (this.stageEvent.comboTarget || 3)) {
          this.weaknessBroken = true;
          this.bossShieldFlash = 1;
          vfx.spawnBurst(this.boss.x, this.boss.y, 'cyan', 26);
          vfx.spawnBurst(this.boss.x, this.boss.y, 'gold', 14);
          vfx.spawnFloatText(this.boss.x, this.boss.y - 68, '怪兽弱点！护盾破裂！', '#8CF4FF', 16);
          camera.shake(7, 0.26);
          if (audio) audio.playMatch();
        }

        // 净化小远征：答对即火漆封印净化，小精灵化为真言碎片
        if (this.expedition) {
          const pr = storage.recordPurification(q.subject);
          this.purifiedThisRun += 1;
          this.shardsThisRun += pr.gained;
          if (pr.newStoryPage) this.storyThisRun = pr.newStoryPage;
          this.sealStampTimer = 1.4;
          this.sealCapped = pr.capped;
          if (pr.newlyCompletedCommissions && pr.newlyCompletedCommissions.length && this.app.celebrateCommissions) {
            this.app.celebrateCommissions(pr.newlyCompletedCommissions);
          }
          vfx.spawnFloatText(
            this.boss.x,
            this.boss.y - 70,
            pr.capped ? purifyCfg.PURIFY.texts.cappedFloat : purifyCfg.PURIFY.texts.purifiedFloat,
            '#FFE07A',
            15
          );
        }
        this.bossBubble =
          this.combo >= 3
            ? '连击太快了，招架不住！'
            : wasDouble
            ? '双倍星辉暴击，好痛！'
            : '哎呀！秘卷被你破解了！';
        this.bossBubbleTimer = 1.9;

        if (audio) audio.playCast();
        bridge.vibrate(true);

        // ===== 分层答对反馈（纯表现层） =====
        const fb = this.fb;
        const comboCfg = BATTLE_FEEDBACK.combo;
        const isRingCombo = this.combo === this.ringThreshold;
        const isOwlCombo = this.combo >= comboCfg.owlThreshold && this.combo % comboCfg.owlThreshold === 0;
        const isCrit = Boolean(fb.showCritNumber) &&
          (wasDouble || this.combo >= this.ringThreshold || this.timeLeft >= this.maxTime * (fb.critTimeRatio || 0.6));
        this.comboPop = 1;
        let voiceLine = pickLine(fb.praiseVoice);
        let voiceHint = fb.voicePraise ? 'praise' : '';
        if (isRingCombo || isOwlCombo) {
          this.auraFlash = 1;
          if (fb.auraUpgradeText) {
            vfx.spawnFloatText(this.mage.x, this.mage.y - 18, formatLine(fb.auraUpgradeText, this._lineVars()), '#8CF4FF', 14);
          }
        }
        if (isRingCombo) {
          voiceLine = this._triggerComboCall();
          voiceHint = 'combo_ring';
        }
        if (isOwlCombo) {
          const owlLine = this._summonStarOwl();
          voiceLine = owlLine;
          voiceHint = 'combo_owl';
        } else if (!isRingCombo && justChargedUlt) {
          voiceLine = '星辉攒满啦，快释放奥义大招吧！';
          voiceHint = 'ultimate_ready';
        }
        if ((fb.voicePraise || voiceHint) && voiceLine && audio && audio.speakPraise) {
          audio.speakPraise(voiceLine, voiceHint);
        }

        vfx.spawnBurst(tappedRect.cx, tappedRect.cy, this.combo >= 3 ? 'cyan' : 'gold', Math.round(18 * fb.burstScale));
        const muzzle0 = this.mage.getMuzzleWorldPos();
        vfx.spawnSpellProjectile({
          sx: tappedRect.cx,
          sy: tappedRect.cy,
          tx: muzzle0.x,
          ty: muzzle0.y,
          theme: this.combo >= 3 ? 'cyan' : 'emerald'
        });

        // 答对自动 1.35 秒后丝滑切下一题（也可点击按钮立刻跳过），大幅提升爽感
        if (this.idx + 1 < this.questions.length) {
          this.autoNextTimer = 1.35;
        }

        if (this.treasureMode) {
          this.chestBounce = 1.0;
          this.score += 30;
          vfx.spawnBurst(this.boss.x, this.boss.y, 'gold', 26);
          vfx.spawnFloatText(this.boss.x, this.boss.y - 46, '宝箱加分 +30!', '#FFE87A', 18);
          this.mage.playWin();
          if (audio) audio.playMatch();
        } else {
          const eqCos = storage.getEquippedCosmetics ? storage.getEquippedCosmetics() : null;
          const eqTrail = (eqCos && eqCos.trail) || 'gold';
          const spellTheme =
            eqTrail === 'cyan' || eqTrail === 'sakura' || eqTrail === 'violet'
              ? eqTrail
              : this.combo >= 3
              ? 'cyan'
              : 'gold';
          this.mage.playCast((muzzleX, muzzleY) => {
            vfx.spawnSpellProjectile({
              sx: muzzleX,
              sy: muzzleY,
              tx: this.boss.x - 10,
              ty: this.boss.y - 6,
              theme: spellTheme,
              onImpact: () => {
                this.bossHp = Math.max(0, this.bossHp - 1);
                if (this.bossHp <= 0 && this.boss.state !== 'defeated') {
                  this.boss.playDefeated();
                  this.treasureMode = true;
                  this.chestBounce = 1.0;
                  // 净化小远征中的迷雾小精灵不收录怪兽图鉴
                  const unlockedNew = this.expedition ? false : storage.recordMonsterDefeated(this.boss.kind);
                  if (unlockedNew) {
                    this.bestiaryNewThisRun = true;
                    this.app.showToast(`怪兽图鉴已收录：【${this.boss.name}】！`, 2.4);
                  }
                  this.bossBubble = '呜哇…掉落星辉宝箱逃走啦！';
                  this.bossBubbleTimer = 2.4;
                  vfx.spawnBurst(this.boss.x, this.boss.y, 'gold', 34);
                  vfx.spawnFloatText(this.boss.x, this.boss.y - 48, '怪兽击败！宝箱掉落！', '#FFE87A', 19);
                  if (fb.showBossShield) {
                    vfx.spawnBurst(this.boss.x - 40, this.boss.y - 4, 'cyan', 30);
                    vfx.spawnFloatText(this.boss.x, this.boss.y - 70, '护盾破碎', '#8CF4FF', 16);
                  }
                } else {
                  this.boss.playHit();
                  this._spawnHitFloat(gain, wasDouble, isCrit);
                  if (fb.showBossShield) {
                    this.bossShieldFlash = 1;
                    vfx.spawnBurst(this.boss.x - 46, this.boss.y - 6, 'cyan', isCrit ? 18 : 8);
                  }
                }
                if (fb.burstScale > 1.3) {
                  vfx.spawnBurst(this.boss.x, this.boss.y - 10, 'gold', Math.round(14 * fb.burstScale));
                }
                if (fb.cheerJumpOnHit) this.mage.playWin();
                const strong = isCrit || this.combo >= this.ringThreshold;
                camera.hitStop(strong ? 0.07 : 0.048);
                camera.shake(strong ? fb.shakeCombo : fb.shakeNormal, strong ? 0.28 : 0.2);
                if (audio) audio.playHit();
                bridge.vibrate(false);
              }
            });
          });
        }
      } else {
        // 答错或超时：宝箱加分阶段不扣血；常规阶段禁止重答刷分，扣分并扣生命
        this.combo = 0;
        this.choiceStreak = 0;
        const penalty = this.treasureMode ? 0 : isTimeout ? 15 : 10;
        this.score = Math.max(0, this.score - penalty);
        if (!this.treasureMode) {
          if (this.blessingReady) {
            // 轻量随机变化：星辉祝福（本关首次答错不扣血）
            this.blessingReady = false;
            this._showOwlHint('星辉祝福护佑，本次不扣生命！');
            if (audio && audio.speakPraise) audio.speakPraise('星辉保护你，第一次答错不会扣心心哦！', 'ev_blessing');
            vfx.spawnBurst(this.mage.x, this.mage.y - 52, 'gold', 22);
            vfx.spawnFloatText(this.mage.x, this.mage.y - 118, '星辉祝福 · 免扣血!', '#FFE88A', 14);
          } else if (this.shieldActive) {
            this.shieldActive = false;
            this._showOwlHint(BATTLE_FEEDBACK.lines.owlShieldSaved);
            if (audio && audio.speakPraise) audio.speakPraise(BATTLE_FEEDBACK.lines.owlShieldSaved, 'shield_saved');
            vfx.spawnBurst(this.mage.x, this.mage.y - 52, 'cyan', 18);
          } else {
            this.playerHp = Math.max(0, this.playerHp - 1);
            if (this.fb.wrongFloat) {
              vfx.spawnFloatText(this.mage.x, this.mage.y - 122, this.fb.wrongFloat, '#FFB4A2', 14);
            }
            if (this.ageTier === 'junior' && audio && audio.speakPraise) {
              audio.speakPraise('', isTimeout ? 'gentle_timeout' : 'wrong');
            }
          }
        }

        const lines = BATTLE_FEEDBACK.lines;
        if (isTimeout) {
          // 超时：低龄/中龄怪兽做俏皮鬼脸，12-15岁高龄保持克制仅起迷雾；留足 4.2 秒读解析时间
          this.autoNextTimer = 4.2;
          this.bossBubble = formatLine(pickLine(lines.bossTimeout), this._lineVars());
          if (this.ageTier !== 'senior') this.boss.playGrimace();
          this.fogTimer = 1.8;
          if (!this.owlHintTimer) this._showOwlHint(pickLine(lines.owlTimeoutHints));
        } else {
          this.bossBubble = formatLine(pickLine(lines.bossWrong), this._lineVars());
          this.boss.playAttack();
          if (!this.owlHintTimer) this._showOwlHint(pickLine(lines.owlWrongHints));
        }
        this.bossBubbleTimer = 2.0;

        if (audio) audio.playWrong();
        bridge.vibrate(false);
        vfx.spawnBurst(tappedRect.cx, tappedRect.cy, 'ink', 14);
        // 迷雾缠住魔杖：小法师受挫后仰，0.5 秒后抖落迷雾站起
        this.mistWrapTimer = 1.25;
        this.mistRecoverTimer = 0.5;
        this.mage.playHit();
        camera.shake(3, 0.16);

        if (this.playerHp <= 0) {
          this.stageFailed = true;
          this.autoNextTimer = 3.2;
        }
      }
    }

    /**
     * 失败结算用：挑出"最接近正确的一题"
     * 优先主动作答（非超时）的错题，其次选项与正解文本最相似、缩小过范围（破障提示）的题
     */
    _computeNearMiss() {
      const wrong = (this.answerLog || []).filter((a) => !a.ok);
      if (!wrong.length) return null;
      let best = null;
      let bestScore = -1;
      wrong.forEach((a, i) => {
        const s = (a.timeout ? 0 : 1) + (a.narrowed ? 0.3 : 0) + textSimilarity(a.picked, a.q.answerText) + i * 0.001;
        if (s > bestScore) {
          bestScore = s;
          best = a;
        }
      });
      const q = best.q;
      return {
        prompt: q.prompt || q.stem || '',
        answer: q.answerText,
        explain: q.explain || q.explanation || '',
        detail: best.timeout ? '这题只是时间不够，并不是不会' : best.picked ? `你选了「${best.picked}」` : ''
      };
    }

    _nextOrFinish(fromAutoAdvance = false) {
      const { storage, audio } = this.app;
      if (!this.stageFailed && this.idx + 1 < this.questions.length) {
        if (audio && !fromAutoAdvance) audio.playTap();
        this._loadQuestion(this.idx + 1, Boolean(fromAutoAdvance));
        return;
      }

      const total = Math.max(1, this.questions.length);
      const bossDefeated = this.bossHp <= 0;
      let stars = 0;
      if (!this.stageFailed && this.playerHp > 0 && (bossDefeated || this.correctCount >= Math.ceil(total * 0.6))) {
        stars = 1;
        if (this.correctCount >= Math.ceil(total * 0.72) && this.playerHp >= 2) stars = 2;
        if (bossDefeated && this.correctCount >= total - 1 && this.playerHp >= this.playerMaxHp - 1) stars = 3;
      }

      const settlement = this.expedition
        ? storage.finishPurifyExpedition({ purified: this.purifiedThisRun, roundSize: this.questions.length })
        : storage.settleGameSession({
            mode: 'quiz',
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

      const stageTitle = this.stageFailed || stars === 0
        ? '生命耗尽或未击败守卫 · 试炼失败'
        : this.expedition
        ? purifyCfg.PURIFY.texts.expeditionTitle
        : this.reviewOnly
        ? '迷雾错题讨伐凯旋！'
        : this.stageConfig
        ? `${this.stageConfig.code} ${this.stageConfig.name} 通关！`
        : '水墨吟唱试炼通关！';

      if (audio) {
        if (stars > 0) audio.playWin();
        else audio.playWrong();
      }
      this.app.modals.openSettlement({
        title: stageTitle,
        stars,
        mode: 'quiz',
        bossKind: this.boss.kind,
        bossName: this.boss.name,
        bestiaryNew: this.bestiaryNewThisRun,
        nearMiss: stars === 0 ? this._computeNearMiss() : null,
        expedition: this.expedition
          ? {
              purified: this.purifiedThisRun,
              shards: this.shardsThisRun,
              ticket: Boolean(settlement.purify && settlement.purify.ticket),
              storyPage: this.storyThisRun,
              owl: settlement.purify ? settlement.purify.owl : null
            }
          : null,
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
          this.expedition
            ? this.app.startPurifyExpedition(this.subject)
            : this.regionId && this.stageIndex
            ? this.app.startCampaignStage({ regionId: this.regionId, stageIndex: this.stageIndex })
            : this.app.startTrial('quiz', {
                subject: this.subject,
                ageTier: this.ageTier,
                reviewOnly: this.reviewOnly,
                stageConfig: this.stageConfig,
                questionStyle: this.questionStyle
              })
      });
    }

    onPointerDown() {}
    onPointerMove() {}
    onPointerUp() {
      return false;
    }

    update(dt) {
      if (this.app.camera.hitStopTimer > 0) return;
      this.time += dt;
      if (this.spiritBounce > 0) this.spiritBounce = Math.max(0, this.spiritBounce - dt * 3.5);
      if (this.chestBounce > 0) this.chestBounce = Math.max(0, this.chestBounce - dt * 3.2);
      if (this.bossBubbleTimer > 0) this.bossBubbleTimer = Math.max(0, this.bossBubbleTimer - dt);
      if (this.spiritBubbleTimer > 0) this.spiritBubbleTimer = Math.max(0, this.spiritBubbleTimer - dt);
      if (this.optAnimTimer > 0) this.optAnimTimer = Math.max(0, this.optAnimTimer - dt);
      if (this.inputGraceTimer > 0) this.inputGraceTimer = Math.max(0, this.inputGraceTimer - dt);
      this.displayBossHp += (this.bossHp - this.displayBossHp) * Math.min(1, dt * 8);
      this._updateFeedbackFx(dt);

      if (!this.answered && !this.app.modals.activeModal) {
        const curQ = this.questions[this.idx];
        if (this.mistVeilTimer <= 0) {
          if (
            curQ &&
            curQ.qType === 'riddle' &&
            Array.isArray(curQ.clues) &&
            this.riddleCluesShown < curQ.clues.length
          ) {
            this.riddleClueTimer += dt;
            if (this.riddleClueTimer >= 1.8) {
              this.riddleClueTimer = 0;
              this.riddleCluesShown += 1;
            }
          }
          this.timeLeft = Math.max(0, this.timeLeft - dt);
        }
        if (this.timeLeft <= 0) {
          const qt = curQ && curQ.qType;
          const multiCnt = Object.keys(this.multiPicked).filter((k) => this.multiPicked[k]).length;
          const clsCnt = Object.keys(this.classifyPicked).filter((k) => this.classifyPicked[k] !== undefined).length;
          if (qt === 'multi' && multiCnt > 0) {
            this._submitMultiAnswer(true);
          } else if (qt === 'classify' && curQ && clsCnt >= curQ.options.length) {
            this._submitClassifyAnswer(true);
          } else if (qt === 'sort' && curQ && this.sortPicked.length >= curQ.options.length) {
            this._submitSortAnswer(true);
          } else {
            this._pickOption(-1, true);
          }
        }
      } else if (this.autoNextTimer > 0 && !this.app.modals.activeModal) {
        this.autoNextTimer = Math.max(0, this.autoNextTimer - dt);
        if (this.autoNextTimer <= 0) {
          this._nextOrFinish(true);
        }
      }

      this.mage.update(dt, this.app.vfx);
      this.boss.update(dt);
    }

    _updateFeedbackFx(dt) {
      const { vfx } = this.app;
      if (this.mageBubbleTimer > 0) this.mageBubbleTimer = Math.max(0, this.mageBubbleTimer - dt);
      if (this.owlHintTimer > 0) this.owlHintTimer = Math.max(0, this.owlHintTimer - dt);
      if (this.auraFlash > 0) this.auraFlash = Math.max(0, this.auraFlash - dt * 2.2);
      if (this.comboPop > 0) this.comboPop = Math.max(0, this.comboPop - dt * 3.5);
      if (this.fogTimer > 0) this.fogTimer = Math.max(0, this.fogTimer - dt);
      if (this.bossShieldFlash > 0) this.bossShieldFlash = Math.max(0, this.bossShieldFlash - dt * 3);
      if (this.sealStampTimer > 0) this.sealStampTimer = Math.max(0, this.sealStampTimer - dt);
      if (this.phaseBannerTimer > 0) this.phaseBannerTimer = Math.max(0, this.phaseBannerTimer - dt);
      if (this.eventBannerTimer > 0) this.eventBannerTimer = Math.max(0, this.eventBannerTimer - dt);
      if (this.mistVeilTimer > 0) this.mistVeilTimer = Math.max(0, this.mistVeilTimer - dt);
      if (this.mistWrapTimer > 0) {
        this.mistWrapTimer = Math.max(0, this.mistWrapTimer - dt);
        if (this.mistRecoverTimer > 0) {
          this.mistRecoverTimer -= dt;
          if (this.mistRecoverTimer <= 0) {
            // 0.5 秒受挫结束：抖落迷雾重新站稳
            this.mistRecoverTimer = 0;
            const m = this.mage.getMuzzleWorldPos();
            vfx.spawnDust(this.mage.x, this.mage.y - 2, 4);
            vfx.spawnBurst(m.x, m.y, 'cyan', 10);
          }
        }
      }
      this.owlHelper.update(dt);

      if (this.starOwl) {
        const so = this.starOwl;
        so.t += dt;
        const W = this._stageW || this.app.runtime.width;
        const stageH = this._stageH || Math.round(this.app.runtime.height * 0.43);
        const a = Math.PI + (Math.min(so.t, so.dur) / so.dur) * Math.PI * 2;
        so.x = W * 0.5 + Math.cos(a) * W * 0.4;
        so.y = stageH * 0.48 + Math.sin(a) * stageH * 0.26;
        so.dir = -Math.sin(a) >= 0 ? 1 : -1;
        this.starOwlTrailTimer -= dt;
        if (this.starOwlTrailTimer <= 0) {
          this.starOwlTrailTimer = 0.05;
          vfx.spawnBurst(so.x - so.dir * 14, so.y + 6, 'gold', 3);
        }
        if (so.t >= so.dur) {
          vfx.spawnBurst(so.x, so.y, 'cyan', 18);
          this.starOwl = null;
        }
      }
    }

    _drawStar(ctx, x, y, r) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? r : r * 0.45;
        const a = -Math.PI / 2 + (Math.PI * i) / 5;
        if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath();
    }

    _drawBubble(ctx, text, cx, by, opts = {}) {
      ctx.save();
      ctx.font = opts.font || '800 10.5px "Songti SC", "PingFang SC", serif';
      const W = this.app.runtime.width;
      const bw = Math.min(opts.maxW || 176, ctx.measureText(text).width + 20);
      const bh = opts.h || 22;
      const bx = opts.noClamp ? cx - bw * 0.5 : Math.max(10, Math.min(W - bw - 10, cx - bw * 0.5));
      ui.roundRectPath(ctx, bx, by, bw, bh, 10);
      ctx.fillStyle = opts.bg || 'rgba(255, 250, 236, 0.95)';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = opts.border || '#4B321C';
      ctx.stroke();
      ctx.fillStyle = opts.color || '#382210';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + bw * 0.5, by + bh * 0.5 + 0.5);
      ctx.restore();
    }

    /** 分龄 / 反馈层：Boss 护盾、迷雾缠杖、超时浓雾、猫头鹰助教与星灵猫头鹰 */
    _renderFeedbackLayer(ctx, W, stageH) {
      // 净化小远征：火漆封印盖在小精灵身上 -> 化为真言碎片升起
      if (this.expedition && this.sealStampTimer > 0) {
        const k = 1.4 - this.sealStampTimer;
        const stampIn = Math.min(1, k / 0.22);
        const shardP = Math.max(0, (k - 0.55) / 0.85);
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.sealStampTimer / 0.3) * (1 - shardP * 0.6);
        const s = 2 - stampIn;
        ui.drawIcon(ctx, 'assets/ui/wax-medal.png', this.boss.x - 22 * s, this.boss.y - 22 * s, 44 * s, 44 * s);
        ctx.restore();
        if (shardP > 0 && !this.sealCapped) {
          purifyCfg.drawTruthShard(ctx, this.boss.x, this.boss.y - 20 - shardP * 60, 9 + shardP * 3, '#FFE07A');
        }
      }

      // 守关 Boss 三阶段舞台特效（破盾护盾 / 封印符环 / 合击蓄力光环）
      if (this.isThreePhaseBoss && !this.treasureMode && this.boss.state !== 'defeated') {
        if (this.bossPhase === 1) {
          const segs = Math.max(2, this.phaseShieldMax);
          const broken = Math.min(segs, this.phaseShieldHits);
          const fl = this.bossShieldFlash;
          ctx.save();
          ctx.translate(this.boss.x, this.boss.y);
          ctx.rotate(this.time * 0.5);
          ctx.strokeStyle = `rgba(126, 232, 250, ${0.62 + fl * 0.38})`;
          ctx.lineWidth = 3.2 + fl * 2.5;
          for (let s = broken; s < segs; s++) {
            const a0 = (Math.PI * 2 * s) / segs + 0.14;
            const a1 = (Math.PI * 2 * (s + 1)) / segs - 0.14;
            ctx.beginPath();
            ctx.arc(0, 0, 62 + fl * 4, a0, a1);
            ctx.stroke();
          }
          ctx.restore();
        } else if (this.bossPhase === 2) {
          const nodes = Math.max(2, this.phaseSealMax);
          ctx.save();
          ctx.translate(this.boss.x, this.boss.y);
          ctx.rotate(-this.time * 0.65);
          ctx.strokeStyle = 'rgba(255, 224, 122, 0.72)';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, 58, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          for (let k = 0; k < nodes; k++) {
            const a = (Math.PI * 2 * k) / nodes;
            const lit = k < this.phaseSealHits;
            ctx.fillStyle = lit ? '#FFE07A' : 'rgba(255, 240, 200, 0.28)';
            ctx.beginPath();
            ctx.arc(Math.cos(a) * 58, Math.sin(a) * 58, lit ? 5.5 : 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if (this.bossPhase === 3) {
          // 第三阶段「合击」：小法师蓄力大招光环
          const pulse = 1 + Math.sin(this.time * 7) * 0.1;
          ctx.save();
          const mg = ctx.createRadialGradient(this.mage.x, this.mage.y - 44, 6, this.mage.x, this.mage.y - 44, 52 * pulse);
          mg.addColorStop(0, 'rgba(255, 236, 150, 0.52)');
          mg.addColorStop(0.6, 'rgba(255, 174, 107, 0.24)');
          mg.addColorStop(1, 'rgba(255, 174, 107, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(this.mage.x, this.mage.y - 44, 52 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      // 12-15 岁：Boss 护盾分段碎裂（破盾感）
      if (this.fb.showBossShield && !this.treasureMode && this.boss.state !== 'defeated') {
        const dmg = 1 - this.bossHp / Math.max(1, this.bossMaxHp);
        const segs = 6;
        const broken = Math.min(segs - 1, Math.floor(dmg * segs));
        const fl = this.bossShieldFlash;
        ctx.save();
        ctx.translate(this.boss.x, this.boss.y);
        ctx.rotate(this.time * 0.35);
        ctx.strokeStyle = `rgba(140, 244, 255, ${0.3 + fl * 0.6})`;
        ctx.lineWidth = 2.2 + fl * 2.6;
        for (let s = broken; s < segs; s++) {
          const a0 = (Math.PI * 2 * s) / segs + 0.09;
          const a1 = (Math.PI * 2 * (s + 1)) / segs - 0.09;
          ctx.beginPath();
          ctx.arc(0, 0, 66 + fl * 4, a0, a1);
          ctx.stroke();
        }
        // 断口处闪电状裂纹
        if (broken > 0) {
          const ca = (Math.PI * 2 * broken) / segs;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const rr = 54 + k * 6;
            const jitter = k % 2 === 0 ? 0.06 : -0.06;
            const px = Math.cos(ca + jitter) * rr;
            const py = Math.sin(ca + jitter) * rr;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // 答错：迷雾缠住魔杖（受挫阶段紧缠，站起后向外散开消失）
      if (this.mistWrapTimer > 0) {
        const m = this.mage.getMuzzleWorldPos();
        const life = this.mistWrapTimer / 1.25;
        const wrapping = this.mistRecoverTimer > 0;
        const spread = wrapping ? 12 + Math.sin(this.time * 18) * 2 : 12 + (1 - life) * 46;
        ctx.save();
        ctx.globalAlpha = Math.min(1, life * 1.8) * 0.8;
        for (let i = 0; i < 6; i++) {
          const ang = this.time * (wrapping ? 7 : 3) + (Math.PI * 2 * i) / 6;
          const px = m.x + Math.cos(ang) * spread;
          const py = m.y + 8 + i * 4 + Math.sin(ang) * spread * 0.45;
          const g = ctx.createRadialGradient(px, py, 1, px, py, 11);
          g.addColorStop(0, 'rgba(132, 118, 168, 0.85)');
          g.addColorStop(1, 'rgba(132, 118, 168, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, 11, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(86, 74, 120, 0.75)';
        ctx.lineWidth = 2.6;
        for (let r = 0; r < 2; r++) {
          ctx.beginPath();
          ctx.ellipse(m.x, m.y + 10 + r * 12, spread, spread * 0.38, Math.sin(this.time * 4 + r) * 0.4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 超时：舞台迷雾变浓
      if (this.fogTimer > 0) {
        const k = Math.sin(Math.min(1, this.fogTimer / 1.8) * Math.PI);
        ctx.save();
        ctx.fillStyle = `rgba(226, 230, 236, ${0.32 * k})`;
        ctx.fillRect(-8, -8, W + 16, stageH + 16);
        for (let i = 0; i < 5; i++) {
          const fx = ((i * 0.23 + this.time * 0.06) % 1) * W;
          const fy = stageH * (0.3 + (i % 3) * 0.2);
          const g = ctx.createRadialGradient(fx, fy, 6, fx, fy, 90);
          g.addColorStop(0, `rgba(244, 246, 250, ${0.5 * k})`);
          g.addColorStop(1, 'rgba(244, 246, 250, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(fx, fy, 90, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 猫头鹰助教：答错 / 超时时从小法师身旁探头
      if (this.owlHintTimer > 0) {
        const appear = Math.min(1, (2.6 - this.owlHintTimer) / 0.25);
        const leave = Math.min(1, this.owlHintTimer / 0.3);
        const ox = this.mage.x + 74 - (1 - appear) * 36;
        const oy = stageH - 104;
        ctx.save();
        ctx.globalAlpha = Math.min(appear, leave);
        ctx.translate(ox, oy);
        ctx.scale(0.6, 0.6);
        this.owlHelper.x = 0;
        this.owlHelper.y = 0;
        this.owlHelper.render(ctx);
        ctx.restore();
      }

      // 5 连击：星灵小猫头鹰绕场一周
      if (this.starOwl) {
        const so = this.starOwl;
        const fade = Math.min(1, so.t / 0.2, (so.dur - so.t) / 0.25);
        ctx.save();
        ctx.globalAlpha = Math.max(0, fade);
        const g = ctx.createRadialGradient(so.x, so.y, 2, so.x, so.y, 36);
        g.addColorStop(0, 'rgba(255, 246, 190, 0.85)');
        g.addColorStop(1, 'rgba(140, 244, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(so.x, so.y, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.translate(so.x, so.y + Math.sin(this.time * 14) * 3);
        ctx.scale(0.5 * so.dir, 0.5);
        this.owlHelper.x = 0;
        this.owlHelper.y = 0;
        this.owlHelper.render(ctx);
        ctx.restore();
      }
    }

    _drawPhaseIcon(ctx, iconType, x, y, r, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 1.6;
      if (iconType === 'shield') {
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.85, -r * 0.45);
        ctx.lineTo(r * 0.65, r * 0.45);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.65, r * 0.45);
        ctx.lineTo(-r * 0.85, -r * 0.45);
        ctx.closePath();
        ctx.stroke();
      } else if (iconType === 'scroll') {
        ui.roundRectPath(ctx, -r * 0.8, -r * 0.65, r * 1.6, r * 1.3, 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-r * 0.4, -r * 0.18);
        ctx.lineTo(r * 0.4, -r * 0.18);
        ctx.moveTo(-r * 0.4, r * 0.22);
        ctx.lineTo(r * 0.4, r * 0.22);
        ctx.stroke();
      } else {
        this._drawStar(ctx, 0, 0, r);
        ctx.fill();
      }
      ctx.restore();
    }

    /** 守关 Boss 三阶段 HUD（分龄适配：低龄图形化徽章，中高龄保留阶段与策略提示） */
    _renderBossPhaseHud(ctx, W, topY, stageH) {
      const phases = bossPhaseCfg.BOSS_PHASES;
      const cur = this.bossPhase || 1;
      const tip = bossPhaseCfg.getPhaseTipForTier(cur, this.ageTier);
      const barY = topY + (this.combo >= 2 ? 72 : 44);

      ctx.save();
      if (this.ageTier === 'junior') {
        // 6-8 岁：3 枚大图形徽章 + 极短标签（少文字）
        const bw = 56;
        const gap = 8;
        const totalW = bw * 3 + gap * 2;
        const sx = (W - totalW) * 0.5;
        phases.forEach((ph, i) => {
          const x = sx + i * (bw + gap);
          const active = ph.phase === cur;
          const done = ph.phase < cur;
          ui.roundRectPath(ctx, x, barY, bw, 26, 13);
          ctx.fillStyle = active ? 'rgba(62, 38, 18, 0.94)' : done ? 'rgba(54, 96, 62, 0.86)' : 'rgba(42, 32, 24, 0.58)';
          ctx.fill();
          ctx.lineWidth = active ? 2 : 1.2;
          ctx.strokeStyle = active ? ph.accent : done ? '#A8F5B8' : 'rgba(255,255,255,0.28)';
          ctx.stroke();
          this._drawPhaseIcon(ctx, ph.iconType, x + 13, barY + 13, 6, active ? ph.accent : done ? '#A8F5B8' : '#C8B8A2');
          ctx.font = '900 10px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = active ? '#FFF9E6' : done ? '#D8FFE0' : '#CFC2B0';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(ui.t(ph.juniorLabel), x + 22, barY + 13.5);
        });
      } else {
        // 9-11 岁 / 12-15 岁：三段进度胶囊 + 策略提示
        const pillW = Math.min(W - 96, 246);
        const px = (W - pillW) * 0.5;
        ui.roundRectPath(ctx, px, barY, pillW, 38, 11);
        ctx.fillStyle = this.ageTier === 'senior' ? 'rgba(22, 24, 38, 0.86)' : 'rgba(54, 34, 18, 0.86)';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = bossPhaseCfg.getPhaseMeta(cur).accent;
        ctx.stroke();

        const segW = (pillW - 20) / 3;
        phases.forEach((ph, i) => {
          const sx = px + 10 + i * segW;
          const active = ph.phase === cur;
          const done = ph.phase < cur;
          this._drawPhaseIcon(ctx, ph.iconType, sx + 10, barY + 10, 4.8, active ? ph.accent : done ? '#A8F5B8' : '#8E8898');
          ctx.font = '900 9.5px "PingFang SC", sans-serif';
          ctx.fillStyle = active ? ph.accent : done ? '#A8F5B8' : '#ABA6B4';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(ui.t(`${ph.phase}.${ph.name}`), sx + 18, barY + 10.5);
        });

        ctx.font = '800 9.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#FFF6E3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ui.t(tip).slice(0, 26), W * 0.5, barY + 27);
      }

      // 阶段切换瞬间中央横幅
      if (this.phaseBannerTimer > 0 && this.phaseBannerText) {
        const alpha = Math.min(1, this.phaseBannerTimer * 2.2);
        const meta = bossPhaseCfg.getPhaseMeta(cur);
        ctx.globalAlpha = alpha;
        const bw = this.ageTier === 'junior' ? 132 : 188;
        const bx = (W - bw) * 0.5;
        const by = stageH * 0.5 - 16;
        ui.roundRectPath(ctx, bx, by, bw, 32, 16);
        ctx.fillStyle = 'rgba(42, 24, 14, 0.92)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = meta.accent;
        ctx.stroke();
        ctx.font = '900 14px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = meta.accent;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ui.t(this.phaseBannerText), W * 0.5, by + 16.5);
      }
      ctx.restore();
    }

    render(ctx, hitZones) {
      const { runtime, camera, vfx } = this.app;
      const W = runtime.width;
      const H = runtime.height;
      const topY = runtime.safeTop;
      const stageH = Math.round(H * 0.43);
      this._stageW = W;
      this._stageH = stageH;

      // ====== 1. 上半屏动态水墨竹林战斗舞台 ======
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, stageH);
      ctx.clip();

      ctx.translate(camera.shakeOffsetX, camera.shakeOffsetY);

      const isEggy = ui.isEggyStyle && ui.isEggyStyle();
      const stageSubj = this.regionId || this.subject || 'all';
      if (isEggy && eggyArt && eggyArt.renderEggyStageArena) {
        eggyArt.renderEggyStageArena(ctx, W, stageH, stageSubj, this.time);
      } else {
        if (!ui.drawCoverImage(ctx, this.stageBgArt, -8, -8, W + 16, stageH + 16, 0.5, 0.52)) {
          ctx.fillStyle = '#CFE4D2';
          ctx.fillRect(0, 0, W, stageH);
        }
        if (this.stageTint) {
          ctx.fillStyle = this.stageTint;
          ctx.fillRect(-8, -8, W + 16, stageH + 16);
        }
      }

      // 角色站位
      this.mage.x = 96;
      this.mage.y = stageH - 26;
      this.boss.x = W - 92;
      this.boss.y = stageH - 96;

      // 连击旋转金色魔导法阵
      vfx.drawComboAura(ctx, this.mage.x, this.mage.y - 2, this.combo, {
        level: this._auraLevel(this.combo),
        flash: this.auraFlash
      });

      // 伴飞云朵小精灵（可点击互动触发时光庇护 + 鼓励气泡）
      const spX = this.mage.x - 46 + Math.cos(this.time * 2.2) * 5;
      const spY = this.mage.y - 102 + Math.sin(this.time * 3.0) * 6 - this.spiritBounce * 14;
      ui.drawIcon(ctx, 'assets/ui/cloud-spirit.png', spX - 18, spY - 18, 36, 36);
      hitZones.add('battle-cloud-spirit', spX - 24, spY - 24, 48, 48, () => this._tapCloudSpirit());

      // 点击小法师互动欢呼
      hitZones.add('battle-mage-tap', this.mage.x - 36, this.mage.y - 108, 72, 108, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.mage.playWin();
        vfx.spawnBurst(this.mage.x, this.mage.y - 54, 'gold', 10);
        this.spiritBubble = '魔杖已充能完毕！';
        this.spiritBubbleTimer = 1.6;
      });

      this.mage.render(ctx);
      this.boss.render(ctx);
      this._renderFeedbackLayer(ctx, W, stageH);

      // 怪兽被击败后原地掉落发光的【秘境星辉宝箱】，进入乘胜追击加分环节！
      if (this.treasureMode) {
        const cx = this.boss.x;
        const cy = this.boss.y + 12 - this.chestBounce * 16 + Math.sin(this.time * 4) * 3;
        ctx.save();
        ctx.translate(cx, cy);
        const cg = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
        cg.addColorStop(0, 'rgba(255, 238, 138, 0.78)');
        cg.addColorStop(1, 'rgba(255, 214, 92, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.fill();

        ui.roundRectPath(ctx, -26, -16, 52, 34, 8);
        ctx.fillStyle = '#B87234';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = '#3B2210';
        ctx.stroke();
        ctx.fillStyle = '#FFE07A';
        ctx.fillRect(-26, -4, 52, 6);
        ui.roundRectPath(ctx, -7, -8, 14, 14, 4);
        ctx.fillStyle = '#FFF2B2';
        ctx.fill();
        ctx.stroke();

        ctx.font = '900 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#FFF6D4';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(ui.t('星辉宝箱加分中'), 0, 22);
        ctx.restore();
      }

      // 小法师红心生命值栏（购买永久生命晶核的额外红心带流金晶环）+ 六芒圣光护盾结界
      const hpStartX = 12;
      const hpStartY = topY + 42;
      for (let h = 0; h < this.playerMaxHp; h++) {
        const hx = hpStartX + h * 20;
        if (h >= 3 && h < this.playerHp) {
          ctx.save();
          ctx.strokeStyle = '#FFE484';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(hx + 9, hpStartY + 9, 10.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = h < this.playerHp ? 1 : 0.25;
        ui.drawIcon(ctx, 'assets/ui/heart-ruby.png', hx, hpStartY, 18, 18);
        ctx.restore();
      }
      if (this.shieldActive) {
        ui.drawSacredShieldBarrier(ctx, this.mage.x, this.mage.y - 52, 46);
      }

      // 右侧竖排魔法道具快捷栏（高颜值动态琉璃图标：生命药水 / 护盾 / 沙漏）
      const profInv = (this.app.storage.loadProfile().inventory) || {};
      const quickItems = [
        { id: 'potion_hp', count: profInv.potion_hp || 0 },
        { id: 'shield_charm', count: profInv.shield_charm || 0, active: this.shieldActive },
        { id: 'time_sand', count: profInv.time_sand || 0 }
      ];
      quickItems.forEach((qi, k) => {
        const qx = W - 42;
        const qy = topY + 44 + k * 35;
        ui.roundRectPath(ctx, qx, qy, 32, 32, 9);
        ctx.fillStyle = qi.active
          ? 'rgba(28, 76, 108, 0.92)'
          : qi.count > 0
          ? 'rgba(42, 28, 48, 0.88)'
          : 'rgba(42, 28, 48, 0.42)';
        ctx.fill();
        ctx.lineWidth = qi.active ? 2.0 : 1.5;
        ctx.strokeStyle = qi.active ? '#8CF6FF' : qi.count > 0 ? '#E8C26A' : '#6A5644';
        ctx.stroke();
        ctx.save();
        ctx.globalAlpha = qi.count > 0 || qi.active ? 1 : 0.45;
        ui.drawMagicItemArt(ctx, qi.id, qx + 16, qy + 15, 25);
        ctx.restore();
        ctx.font = '900 9.5px "PingFang SC", sans-serif';
        ctx.fillStyle = qi.active ? '#9CF8FF' : '#FFF8E8';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(qi.active ? (isEggy ? '盾' : '御') : String(qi.count), qx + 30, qy + 31);
        hitZones.add(`battle-item-${qi.id}`, qx - 2, qy - 2, 36, 36, () => this._useMagicItem(qi.id));
      });

      // 伴飞小精灵鼓励气泡
      if (this.spiritBubbleTimer > 0 && this.spiritBubble) {
        ctx.save();
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        const bw = Math.min(156, ctx.measureText(this.spiritBubble).width + 18);
        const bx = Math.max(10, spX - 10);
        const by = Math.max(topY + 42, spY - 40);
        ui.roundRectPath(ctx, bx, by, bw, 22, 10);
        ctx.fillStyle = 'rgba(255, 250, 236, 0.94)';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#4B321C';
        ctx.stroke();
        ctx.fillStyle = '#382210';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ui.t(this.spiritBubble), bx + bw * 0.5, by + 11.5);
        ctx.restore();
      }

      // 3 连击小法师号令气泡
      if (this.mageBubbleTimer > 0 && this.mageBubble) {
        const pop = 1 + Math.max(0, this.mageBubbleTimer - 1.6) * 1.2;
        const mbx = Math.max(90, Math.min(W - 90, this.mage.x + 18));
        ctx.save();
        ctx.translate(mbx, this.mage.y - 150);
        ctx.scale(pop, pop);
        this._drawBubble(ctx, this.mageBubble, 0, -12, {
          noClamp: true,
          font: '900 12px "Songti SC", "PingFang SC", serif',
          h: 26,
          bg: 'rgba(255, 236, 160, 0.96)',
          border: '#7A4A12'
        });
        ctx.restore();
      }

      // 猫头鹰助教温和提示气泡
      if (this.owlHintTimer > 0 && this.owlHint) {
        this._drawBubble(ctx, this.owlHint, this.mage.x + 84, stageH - 158, {
          bg: 'rgba(236, 248, 255, 0.96)',
          border: '#2E5A78',
          color: '#1E3A52'
        });
      }

      // Boss 动态反应台词气泡
      if (this.bossBubbleTimer > 0 && this.bossBubble) {
        ctx.save();
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        const bw = Math.min(168, ctx.measureText(this.bossBubble).width + 18);
        const bx = Math.min(W - bw - 10, this.boss.x - bw * 0.5);
        const by = Math.max(topY + 42, this.boss.y - 106);
        ui.roundRectPath(ctx, bx, by, bw, 22, 10);
        ctx.fillStyle = 'rgba(58, 34, 24, 0.9)';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#E8BE6A';
        ctx.stroke();
        ctx.fillStyle = '#FFF5DF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ui.t(this.bossBubble), bx + bw * 0.5, by + 11.5);
        ctx.restore();
      }

      // 舞台中下方：法力蓄能三颗晶石 / 满格触发【星辉奥义】必杀技按钮
      const ultW = 108;
      const ultX = (W - ultW) * 0.5;
      const ultY = stageH - 36;
      if (this.manaCharge >= 3) {
        const pulse = 1 + Math.sin(this.time * 8) * 0.04;
        ctx.save();
        ctx.translate(ultX + ultW * 0.5, ultY + 15);
        ctx.scale(pulse, pulse);
        ui.drawGoldButton(ctx, -ultW * 0.5, -15, ultW, 30, '释放·星辉奥义', {
          fontSize: 12,
          pressed: hitZones.isPressed('battle-ultimate')
        });
        ctx.restore();
        hitZones.add('battle-ultimate', ultX, ultY, ultW, 30, () => this._triggerUltimateSkill());
      } else {
        ui.drawWoodPlaque(ctx, ultX, ultY + 2, ultW, 24, 12, { dark: true });
        ctx.font = '800 10px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#F3DFB8';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(ui.t('奥义'), ultX + 10, ultY + 14.5);
        for (let c = 0; c < 3; c++) {
          ctx.beginPath();
          ctx.arc(ultX + 46 + c * 18, ultY + 14, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = c < this.manaCharge ? '#7DF2FF' : 'rgba(255,255,255,0.2)';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = '#382314';
          ctx.stroke();
        }
      }

      // Boss 头顶木框血条
      const hpBarW = 108;
      const hpX = this.boss.x - hpBarW * 0.5;
      const hpY = this.boss.y - 76;
      ui.drawWoodPlaque(ctx, hpX, hpY, hpBarW, 24, 8, { dark: true });
      ctx.font = '900 10px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFF6E3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${ui.t(this.boss.name)} ${this.bossHp}/${this.bossMaxHp}`, this.boss.x, hpY + 2.5);

      ui.roundRectPath(ctx, hpX + 7, hpY + 15, hpBarW - 14, 5.5, 3);
      ctx.fillStyle = '#3D2414';
      ctx.fill();
      const dispRatio = this.displayBossHp / Math.max(1, this.bossMaxHp);
      if (dispRatio > 0) {
        ui.roundRectPath(ctx, hpX + 7, hpY + 15, Math.max(5, (hpBarW - 14) * dispRatio), 5.5, 3);
        ctx.fillStyle = '#FFE4A8';
        ctx.fill();
      }
      const hpRatio = this.bossHp / Math.max(1, this.bossMaxHp);
      if (hpRatio > 0) {
        ui.roundRectPath(ctx, hpX + 7, hpY + 15, Math.max(5, (hpBarW - 14) * hpRatio), 5.5, 3);
        ctx.fillStyle = '#E66349';
        ctx.fill();
      }

      // 连击 2+ 舞台悬浮金色连击横幅
      if (this.combo >= 2) {
        const popAmt = this.ageTier === 'middle' ? 0.5 : this.ageTier === 'upper' ? 0.36 : this.ageTier === 'junior' ? 0.35 : 0.18;
        const cPulse = (1 + Math.sin(this.time * 9) * 0.05) * (1 + this.comboPop * popAmt);
        ctx.save();
        ctx.translate(W * 0.5, topY + 56);
        ctx.scale(cPulse, cPulse);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (this.ageTier === 'junior') {
          // 一二年级：用星星数量表示连击，少文字
          const n = Math.min(this.combo, 8);
          const bw = 20 + n * 18;
          ui.roundRectPath(ctx, -bw * 0.5, -13, bw, 26, 13);
          ctx.fillStyle = 'rgba(229, 152, 38, 0.92)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#FFF5C4';
          ctx.stroke();
          for (let s = 0; s < n; s++) {
            this._drawStar(ctx, -bw * 0.5 + 19 + s * 18, 0, 7.5);
            ctx.fillStyle = s >= 4 ? '#BFF6FF' : '#FFF3A8';
            ctx.fill();
            ctx.lineWidth = 1.2;
            ctx.strokeStyle = '#5A3410';
            ctx.stroke();
          }
        } else if (this.ageTier === 'middle' || this.ageTier === 'upper') {
          // 三四年级 / 五六年级：突出连击数字 + 法阵等级
          ui.roundRectPath(ctx, -74, -15, 148, 30, 14);
          ctx.fillStyle =
            this.combo >= 3
              ? this.ageTier === 'upper'
                ? 'rgba(62, 52, 128, 0.94)'
                : 'rgba(46, 125, 148, 0.94)'
              : 'rgba(229, 152, 38, 0.92)';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = '#FFF5C4';
          ctx.stroke();
          ctx.font = '900 16px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = '#FFFDF0';
          ctx.fillText(`连击 x${this.combo}`, -12, 0.5);
          ctx.font = '900 10px "PingFang SC", sans-serif';
          ctx.fillStyle = '#FFE47A';
          ctx.fillText(`法阵Lv${this._auraLevel(this.combo)}`, 46, 1);
        } else {
          // 初中：克制成熟的墨色牌
          ui.roundRectPath(ctx, -56, -12, 112, 24, 6);
          ctx.fillStyle = 'rgba(28, 26, 42, 0.88)';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = '#8CF4FF';
          ctx.stroke();
          ctx.font = '900 13px "PingFang SC", sans-serif';
          ctx.fillStyle = '#E9FBFF';
          ctx.fillText(`连击 ${this.combo}`, 0, 0.5);
        }
        ctx.restore();
      }

      if (this.isThreePhaseBoss) {
        this._renderBossPhaseHud(ctx, W, topY, stageH);
      }

      // 60 关轻量随机变化入场提示（低龄段：图片+极短词+语音；高龄段：短文字）
      if (this.eventBannerTimer > 0 && this.eventPresentation) {
        const ep = this.eventPresentation;
        const alpha = Math.min(1, this.eventBannerTimer * 2.2);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (ep.isJunior) {
          const bw = 112;
          const bh = 38;
          const bx = (W - bw) * 0.5;
          const by = stageH - 78;
          ui.roundRectPath(ctx, bx, by, bw, bh, 19);
          ctx.fillStyle = 'rgba(255, 249, 232, 0.96)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#C8922E';
          ctx.stroke();
          ui.drawIcon(ctx, ep.icon, bx + 10, by + 6, 26, 26);
          ctx.font = '900 13px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = '#3B2310';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(ep.caption, bx + 42, by + 19.5);
        } else {
          ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
          const bw = Math.min(W - 28, ctx.measureText(ep.text).width + 24);
          const bx = (W - bw) * 0.5;
          const by = stageH - 68;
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

      vfx.render(ctx);
      ctx.restore();

      const activeSubj = this.regionId || this.subject || 'all';
      const th = ui.getSubjectTheme(activeSubj);

      // 舞台底沿 1.15px 香槟鎏金细线分割
      ctx.strokeStyle = ui.createGoldRimGradient(ctx, 0, stageH, W, 2, th);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, stageH);
      ctx.lineTo(W, stageH);
      ctx.stroke();

      // 顶部悬浮轻奢磨砂返回钮、科目专属徽章进度栏与沙漏
      ui.drawWoodPlaque(ctx, 10, topY, 38, 38, 19, { subject: activeSubj, noPattern: true });
      ui.drawIcon(ctx, 'assets/ui/wood-back.png', 18, topY + 8, 22, 22);
      hitZones.add('battle-back', 8, topY - 2, 44, 44, () => {
        if (this.app.audio) this.app.audio.playTap();
        if (this.regionId) {
          if (this.app.tryRefundUntouchedStage) {
            this.app.tryRefundUntouchedStage(this.idx > 0 || this.answered || this.answerLog.length > 0);
          }
          this.app.openRegionMap(this.regionId, { focusStage: this.stageIndex || 1 });
        } else {
          this.app.switchScene('world');
        }
      });

      ui.drawWoodPlaque(ctx, 54, topY + 3, 142, 32, 16, { dark: true, subject: activeSubj, noPattern: true });
      ui.drawIcon(ctx, th.icon, 60, topY + 8, 22, 22);
      ctx.font = '700 11px "PingFang SC", "Hiragino Sans GB", sans-serif';
      ctx.fillStyle = '#FFF9F0';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ui.t(`第${this.idx + 1}/${this.questions.length}卷 · ${this.score}分`), 86, topY + 19);

      const urgent = !this.answered && this.timeLeft <= 5;
      ctx.save();
      if (urgent) {
        const up = 1 + Math.sin(this.time * 14) * 0.06;
        ctx.translate(W - 120, topY + 19);
        ctx.scale(up, up);
        ctx.translate(-(W - 120), -(topY + 19));
      }
      ui.drawWoodPlaque(ctx, W - 154, topY + 3, 70, 32, 16, { dark: true, subject: activeSubj, noPattern: true });
      ui.drawIcon(ctx, 'assets/ui/hourglass.png', W - 146, topY + 10, 17, 17);
      ctx.fillStyle = urgent ? '#FF9A9A' : th.accentBright;
      ctx.textAlign = 'left';
      ctx.fillText(`${Math.ceil(this.timeLeft)}s`, W - 125, topY + 19);
      ctx.restore();

      const hintTxt = this.freeHints > 0 ? '破障(免)' : '破障(15)';
      ui.drawGoldButton(ctx, W - 78, topY + 3, 68, 32, hintTxt, {
        fontSize: 10.8,
        themed: true,
        subject: activeSubj,
        pressed: hitZones.isPressed('quiz-hint')
      });
      hitZones.add('quiz-hint', W - 78, topY + 3, 68, 32, () => this._useFiftyFifty());

      // ====== 2. 下半屏科目主题轻奢磨砂琉璃控制台 / 蛋仔糖果派对软垫答题台 ======
      const lowerY = stageH;
      const lowerH = H - lowerY;
      const bgGrad = ctx.createLinearGradient(0, lowerY, 0, H);
      if (isEggy) {
        bgGrad.addColorStop(0, '#FFF2FA');
        bgGrad.addColorStop(0.45, '#EAF7FF');
        bgGrad.addColorStop(1, '#F5EEFF');
      } else {
        bgGrad.addColorStop(0, th.glassDarkTop.replace(/0\.\d+\)/, '0.96)'));
        bgGrad.addColorStop(1, th.glassDarkBot.replace(/0\.\d+\)/, '0.98)'));
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, lowerY, W, lowerH);
      ui.drawSubjectPattern(ctx, 0, lowerY, W, lowerH, activeSubj, isEggy ? 0.35 : 0.09);

      const q = this.questions[this.idx];
      if (!q) return;

      // 悬浮柔光珍珠毛玻璃题干面板（取消两侧笨重木柱）
      const scrollX = 14;
      const scrollY = lowerY + 12;
      const scrollW = W - 28;
      const scrollH = 114;
      ui.drawParchmentPanel(ctx, scrollX, scrollY, scrollW, scrollH, 16, { subject: activeSubj });

      const subjMeta = this.app.storage.getSubjectMeta
        ? this.app.storage.getSubjectMeta(q.subject)
        : (this.app.storage.SUBJECT_META[q.subject] || this.app.storage.SUBJECT_META.all);
      const modeTagMap = isEggy
        ? {
            judge: '判断对还是错',
            cloze: '选词填进空格',
            multi: '选出所有对的',
            sort: '按顺序排排队',
            odd_one: '找出不一样',
            riddle: '看提示猜一猜',
            classify: '分分类装进盒',
            choice: '选出正确答案'
          }
        : {
            judge: '闪电真伪辨识',
            cloze: '情景秘卷填空',
            multi: '多选星印共鸣',
            sort: '星轨连珠排序',
            odd_one: '火眼破妄找茬',
            riddle: '三阶线索寻踪',
            classify: '双匣知识归类',
            choice: '破障四选一'
          };
      const modeColorMap = {
        judge: '#9B3E2B',
        cloze: '#2F6F7A',
        multi: '#62389A',
        sort: '#1D7466',
        odd_one: '#A44422',
        riddle: '#3F3A8E',
        classify: '#8D4E1D',
        choice: '#8A5B2E'
      };
      // 英语题及一二年级（junior）全科低龄读题【朗读】小喇叭按钮 & 三阶寻踪翻线索按钮
      let rightBtnEdge = scrollX + scrollW - 12;
      if (q.subject === 'english' || this.ageTier === 'junior') {
        const spkX = rightBtnEdge - 52;
        const spkY = scrollY + 7;
        ui.drawGoldButton(ctx, spkX, spkY, 52, 22, '朗读', { fontSize: 10.5, r: 10 });
        hitZones.add('quiz-speak-en', spkX - 4, spkY - 4, 60, 30, () => {
          if (this.app.audio) {
            if (this.app.audio.speakQuestion) {
              this.app.audio.speakQuestion(q, { isAnswered: this.answered, cluesShown: this.riddleCluesShown });
            } else if (this.app.audio.speakEnglish) {
              this.app.audio.speakEnglish(q, { isAnswered: this.answered });
            }
          }
        });
        rightBtnEdge = spkX - 6;
      }

      if (q.qType === 'riddle' && Array.isArray(q.clues) && !this.answered && this.riddleCluesShown < q.clues.length) {
        const cbW = 62;
        const cbX = rightBtnEdge - cbW;
        const cbY = scrollY + 7;
        ui.drawGoldButton(ctx, cbX, cbY, cbW, 22, `线索${this.riddleCluesShown}/${q.clues.length}`, {
          secondary: true,
          fontSize: 10,
          r: 10
        });
        hitZones.add('quiz-next-clue', cbX - 4, cbY - 4, cbW + 8, 30, () => this._revealNextRiddleClue());
        rightBtnEdge = cbX - 6;
      }

      const modeTag = modeTagMap[q.qType] || '破障四选一';
      ctx.font = '900 11px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = modeColorMap[q.qType] || '#8A5B2E';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const multiCountNote =
        q.qType === 'multi' && Array.isArray(q.answerIndices) ? `（选齐 ${q.answerIndices.length} 项）` : '';
      const headerTagMaxW = Math.max(110, rightBtnEdge - (scrollX + 18));
      ui.drawWrappedText(
        ctx,
        `【${subjMeta.shortName} · ${this.treasureMode ? '宝箱加分题' : modeTag}】${multiCountNote}${q.subPrompt ? ' ' + q.subPrompt : ''}${q.isReviewInsert ? ' · 错题重现' : ''}`,
        scrollX + 18,
        scrollY + 10,
        headerTagMaxW,
        14,
        {
          font: '900 11px "Songti SC", "PingFang SC", serif',
          color: modeColorMap[q.qType] || '#8A5B2E',
          maxLines: 1
        }
      );

      if (q.qType === 'riddle' && Array.isArray(q.clues) && q.clues.length >= 2) {
        const visibleCount = this.answered ? q.clues.length : Math.max(1, this.riddleCluesShown);
        const clueLabels = ['线索一', '线索二', '线索三'];
        for (let ci = 0; ci < Math.min(3, q.clues.length); ci++) {
          const cy = scrollY + 33 + ci * 25;
          const unlocked = ci < visibleCount;
          ctx.save();
          ui.roundRectPath(ctx, scrollX + 16, cy, scrollW - 32, 22, 7);
          ctx.fillStyle = unlocked ? 'rgba(116, 86, 52, 0.11)' : 'rgba(92, 76, 118, 0.08)';
          ctx.fill();
          ctx.font = unlocked
            ? '900 12.2px "Songti SC", "PingFang SC", serif'
            : '700 11.2px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = unlocked ? '#2E1C10' : '#7E6A58';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          const lineStr = unlocked
            ? `${clueLabels[ci]}：${q.clues[ci]}`
            : ui.t(`${clueLabels[ci]}：迷雾封印中（早破有加分，点右上可揭晓）`);
          const maxClueW = scrollW - 46;
          let drawClue = lineStr;
          if (ctx.measureText(drawClue).width > maxClueW) {
            ctx.font = '800 10.6px "Songti SC", "PingFang SC", serif';
          }
          ctx.fillText(drawClue, scrollX + 23, cy + 11.5);
          ctx.restore();
        }
      } else {
        let displayStem = q.prompt || q.stem || '';
        if (q.qType === 'cloze' && this.answered && displayStem.indexOf('[ ___ ]') !== -1) {
          displayStem = displayStem.replace('[ ___ ]', `【${q.answerText}】`);
        }

        ui.drawWrappedText(ctx, displayStem, scrollX + 18, scrollY + 32, scrollW - 36, 21, {
          font: '900 15.5px "Songti SC", "PingFang SC", serif',
          color: '#2F1D10',
          maxLines: 3
        });
      }

      // 选项区：按 7 大题型差异化呈现（真伪双印 / 多选2x2星印+施法钮 / 星轨连珠槽+2x2牌 / 破妄寻踪2x2魔镜 / 经典4横石刻）
      const optStartY = scrollY + scrollH + 12;
      const reserveBottom = this.answered ? 86 : 16;
      const availH = Math.max(168, H - optStartY - reserveBottom - runtime.safeBottom * 0.4);
      this.optRects = [];

      if (q.qType === 'judge' && q.options.length === 2) {
        const cardGap = 14;
        const cardW = (W - 32 - cardGap) * 0.5;
        const cardH = Math.min(132, Math.max(96, availH - 20));
        const cardY = optStartY + Math.max(4, (availH - cardH) * 0.25);

        q.options.forEach((optText, i) => {
          let ox = 16 + i * (cardW + cardGap);
          this.optRects[i] = { cx: ox + cardW * 0.5, cy: cardY + cardH * 0.5 };
          if (this.answered && i === this.selectedIdx && !this.lastCorrect && this.optAnimTimer > 0) {
            ox += Math.sin(this.optAnimTimer * 52) * 6 * (this.optAnimTimer / 0.55);
          }
          const isTrueSeal = i === 0;
          let bgTop = isEggy ? (isTrueSeal ? '#32D28A' : '#FF6482') : (isTrueSeal ? '#3E8A6E' : '#A94D3C');
          let bgBot = isEggy ? (isTrueSeal ? '#1EA868' : '#E03E5E') : (isTrueSeal ? '#28644E' : '#7C3224');
          let innerBorder = isEggy ? '#FFFFFF' : (isTrueSeal ? '#B8F5D4' : '#FFB9A3');

          if (this.answered) {
            if (i === q.answerIndex) {
              bgTop = '#4E9946';
              bgBot = '#35702F';
              innerBorder = '#FFF099';
            } else if (i === this.selectedIdx && !this.lastCorrect) {
              bgTop = '#8F3226';
              bgBot = '#611D15';
              innerBorder = '#FF8A75';
            } else {
              bgTop = '#6C645D';
              bgBot = '#514A44';
              innerBorder = '#B4A796';
            }
          }

          const pressed = hitZones.isPressed(`opt-${i}`);
          const drawY = pressed ? cardY + 3 : cardY;

          ctx.save();
          ctx.shadowColor = 'rgba(8, 10, 24, 0.28)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 3;
          ui.roundRectPath(ctx, ox, drawY, cardW, cardH, 16);
          const og = ctx.createLinearGradient(ox, drawY, ox, drawY + cardH);
          og.addColorStop(0, bgTop);
          og.addColorStop(1, bgBot);
          ctx.fillStyle = og;
          ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = innerBorder;
          ctx.stroke();

          ui.roundRectPath(ctx, ox + 4, drawY + 4, cardW - 8, cardH - 8, 12);
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = innerBorder;
          ctx.stroke();

          // 顶部真伪纹章圆印
          ctx.beginPath();
          ctx.arc(ox + cardW * 0.5, drawY + 38, 18, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 250, 236, 0.18)';
          ctx.fill();
          ctx.font = isEggy ? '900 22px "PingFang SC", sans-serif' : '900 20px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = '#FFF9EC';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isEggy ? (isTrueSeal ? '对' : '错') : (isTrueSeal ? '真' : '伪'), ox + cardW * 0.5, drawY + 39);

          ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
          ctx.fillText(String(optText), ox + cardW * 0.5, drawY + cardH - 26);
          ctx.restore();

          hitZones.add(`opt-${i}`, ox, cardY, cardW, cardH, () => this._pickOption(i));
        });
      } else if (q.qType === 'multi' && q.options.length >= 3) {
        // 多选星印：2x2 晶印卡阵 + 底部【凝印施法】金钮
        const submitReserve = this.answered ? 0 : 48;
        const gridH = Math.max(116, availH - submitReserve - 6);
        const colGap = 10;
        const rowGap = 9;
        const cardW = (W - 32 - colGap) * 0.5;
        const cardH = Math.min(82, Math.floor((gridH - rowGap) * 0.5));
        const targetSet = new Set(q.answerIndices || []);
        const pickedCount = Object.keys(this.multiPicked).filter((k) => this.multiPicked[k]).length;

        q.options.forEach((optText, i) => {
          if (this.hiddenMap[i]) return;
          const col = i % 2;
          const row = Math.floor(i / 2);
          const ox = 16 + col * (cardW + colGap);
          const oy = optStartY + row * (cardH + rowGap);
          this.optRects[i] = { cx: ox + cardW * 0.5, cy: oy + cardH * 0.5, y: oy };
          const picked = Boolean(this.multiPicked[i]);
          const isRightOpt = targetSet.has(i);

          let bgTop = isEggy
            ? (picked ? '#FFE678' : '#FFFFFF')
            : (picked ? 'rgba(92, 62, 168, 0.92)' : 'rgba(42, 46, 76, 0.88)');
          let bgBot = isEggy
            ? (picked ? '#FFC83A' : '#FFF4FB')
            : (picked ? 'rgba(56, 36, 114, 0.96)' : 'rgba(26, 28, 52, 0.94)');
          let innerBorder = isEggy ? (picked ? '#FFFFFF' : th.accent) : (picked ? '#FFE68A' : th.rimMid);
          let tagText = picked ? '已点亮' : '点选';
          let tagBg = isEggy
            ? (picked ? 'rgba(255, 98, 152, 0.22)' : 'rgba(72, 198, 255, 0.18)')
            : (picked ? 'rgba(255, 228, 122, 0.25)' : 'rgba(255, 255, 255, 0.12)');
          let cardTxtCol = isEggy ? '#26204A' : '#FFF9EC';

          if (this.answered) {
            cardTxtCol = '#FFFFFF';
            if (isRightOpt && picked) {
              bgTop = isEggy ? '#3BE092' : '#4E9448';
              bgBot = isEggy ? '#1FB56D' : '#366D31';
              innerBorder = '#FFF099';
              tagText = '正解命中';
            } else if (isRightOpt && !picked) {
              bgTop = isEggy ? '#FFB938' : '#8C7230';
              bgBot = isEggy ? '#E68A18' : '#66501D';
              innerBorder = '#FFE47A';
              tagText = '漏选正解';
            } else if (!isRightOpt && picked) {
              bgTop = isEggy ? '#FF6682' : '#9E3C2E';
              bgBot = isEggy ? '#DF3C5A' : '#73261B';
              innerBorder = '#FFA38F';
              tagText = '误选伪印';
            } else {
              bgTop = isEggy ? '#BAC4D8' : '#5E5751';
              bgBot = isEggy ? '#94A2BC' : '#47413C';
              innerBorder = '#E2E8F4';
              tagText = '干扰项';
            }
          }

          const pressed = hitZones.isPressed(`opt-${i}`);
          const drawY = pressed ? oy + 2 : oy;

          ctx.save();
          ui.roundRectPath(ctx, ox, oy + 3.5, cardW, cardH, 13);
          ctx.fillStyle = isEggy ? (picked ? '#DF8B16' : (th.plaqueLip || '#82B8F8')) : '#2B1B10';
          ctx.fill();

          ui.roundRectPath(ctx, ox, drawY, cardW, cardH, 13);
          const og = ctx.createLinearGradient(ox, drawY, ox, drawY + cardH);
          og.addColorStop(0, bgTop);
          og.addColorStop(1, bgBot);
          ctx.fillStyle = og;
          ctx.fill();
          ctx.lineWidth = isEggy ? 2.2 : (picked || (this.answered && isRightOpt) ? 2.5 : 2);
          ctx.strokeStyle = isEggy ? '#FFFFFF' : '#2A1A10';
          ctx.stroke();

          ui.roundRectPath(ctx, ox + 3, drawY + 3, cardW - 6, cardH - 6, 10);
          ctx.lineWidth = picked ? 1.8 : 1.2;
          ctx.strokeStyle = innerBorder;
          ctx.stroke();

          ui.roundRectPath(ctx, ox + 8, drawY + 7, 56, 16, 8);
          ctx.fillStyle = tagBg;
          ctx.fill();
          ctx.font = '800 9.5px "PingFang SC", sans-serif';
          ctx.fillStyle = isEggy
            ? (this.answered ? '#FFFFFF' : (picked ? '#B83268' : '#2468A8'))
            : (picked || (this.answered && isRightOpt) ? '#FFE999' : '#E5D6BE');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ui.t(tagText), ox + 36, drawY + 15);

          ui.drawWrappedText(ctx, String(optText), ox + 10, drawY + 28, cardW - 20, 15, {
            font: isEggy ? '800 13px "PingFang SC", sans-serif' : '900 13px "Songti SC", "PingFang SC", serif',
            color: cardTxtCol,
            maxLines: 2
          });
          ctx.restore();

          hitZones.add(`opt-${i}`, ox, oy, cardW, cardH, () => this._toggleMultiOption(i));
        });

        if (!this.answered) {
          const btnY = optStartY + cardH * 2 + rowGap + 8;
          const needN = (q.answerIndices || []).length;
          const btnText = `凝印施法（已选 ${pickedCount}/${needN} 项）`;
          ui.drawGoldButton(ctx, 28, btnY, W - 56, 40, btnText, {
            fontSize: 13.5,
            secondary: pickedCount < needN,
            pressed: hitZones.isPressed('quiz-multi-submit')
          });
          hitZones.add('quiz-multi-submit', 28, btnY, W - 56, 40, () => this._submitMultiAnswer());
        }
      } else if (q.qType === 'sort' && q.options.length >= 3) {
        // 星轨连珠：顶部 4 阶星轨连线槽 + 下方 2x2 顺序符牌
        const trackY = optStartY;
        const trackH = 34;
        const hasUndo = !this.answered && this.sortPicked.length > 0;
        const trackW = hasUndo ? W - 86 : W - 32;
        ui.roundRectPath(ctx, 16, trackY, trackW, trackH, 11);
        ctx.fillStyle = 'rgba(44, 30, 20, 0.88)';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#E5C67A';
        ctx.stroke();

        const slotCnt = q.options.length;
        const slotGap = 4;
        const slotW = (trackW - 12 - slotGap * (slotCnt - 1)) / slotCnt;
        for (let s = 0; s < slotCnt; s++) {
          const sx = 22 + s * (slotW + slotGap);
          const sy = trackY + 5;
          const pickedOptIdx = this.sortPicked[s];
          const filled = pickedOptIdx !== undefined;
          ui.roundRectPath(ctx, sx, sy, slotW, trackH - 10, 7);
          ctx.fillStyle = filled ? '#2B7A6B' : 'rgba(255, 246, 224, 0.12)';
          ctx.fill();
          ctx.font = '800 10px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = filled ? '#FFF9EC' : '#CBB89D';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const rawTxt = filled ? String(q.options[pickedOptIdx]) : `第${s + 1}步`;
          ctx.fillText(rawTxt.slice(0, 5), sx + slotW * 0.5, sy + (trackH - 10) * 0.5 + 0.5);
        }

        if (hasUndo) {
          ui.drawGoldButton(ctx, W - 64, trackY + 2, 48, 30, '撤回', { secondary: true, fontSize: 11, r: 9 });
          hitZones.add('quiz-sort-undo', W - 66, trackY, 52, 34, () => this._undoSortStep());
        }

        const gridTop = trackY + trackH + 8;
        const submitReserve = this.answered ? 0 : 46;
        const gridAvail = Math.max(96, availH - trackH - 10 - submitReserve);
        const colGap = 10;
        const rowGap = 8;
        const cardW = (W - 32 - colGap) * 0.5;
        const cardH = Math.min(72, Math.floor((gridAvail - rowGap) * 0.5));

        q.options.forEach((optText, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const ox = 16 + col * (cardW + colGap);
          const oy = gridTop + row * (cardH + rowGap);
          this.optRects[i] = { cx: ox + cardW * 0.5, cy: oy + cardH * 0.5, y: oy };
          const stepPos = this.sortPicked.indexOf(i);
          const picked = stepPos !== -1;
          const trueStep = Array.isArray(q.orderedItems) ? q.orderedItems.indexOf(optText) : i;

          let bgTop = picked ? 'rgba(38, 126, 114, 0.92)' : 'rgba(42, 46, 76, 0.88)';
          let bgBot = picked ? 'rgba(22, 84, 76, 0.96)' : 'rgba(26, 28, 52, 0.94)';
          let innerBorder = picked ? '#9CF6E6' : th.rimMid;

          if (this.answered) {
            const stepRight = stepPos === trueStep;
            bgTop = stepRight ? '#4E9448' : '#9E3C2E';
            bgBot = stepRight ? '#356B30' : '#72261B';
            innerBorder = stepRight ? '#FFF099' : '#FFA38F';
          }

          const pressed = hitZones.isPressed(`opt-${i}`);
          const drawY = pressed ? oy + 2 : oy;

          ctx.save();
          ui.roundRectPath(ctx, ox, oy + 3, cardW, cardH, 13);
          ctx.fillStyle = '#2B1B10';
          ctx.fill();

          ui.roundRectPath(ctx, ox, drawY, cardW, cardH, 13);
          const og = ctx.createLinearGradient(ox, drawY, ox, drawY + cardH);
          og.addColorStop(0, bgTop);
          og.addColorStop(1, bgBot);
          ctx.fillStyle = og;
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = '#2A1A10';
          ctx.stroke();

          ui.roundRectPath(ctx, ox + 3, drawY + 3, cardW - 6, cardH - 6, 10);
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = innerBorder;
          ctx.stroke();

          const badgeLabel = this.answered
            ? `正解#${trueStep + 1}`
            : picked
            ? `第 ${stepPos + 1} 步`
            : '点亮入轨';
          ui.roundRectPath(ctx, ox + 8, drawY + 6, 56, 15, 7);
          ctx.fillStyle = picked || this.answered ? 'rgba(255, 244, 180, 0.24)' : 'rgba(255, 255, 255, 0.12)';
          ctx.fill();
          ctx.font = '800 9.5px "PingFang SC", sans-serif';
          ctx.fillStyle = picked || this.answered ? '#FFF2A6' : '#E6D8C3';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ui.t(badgeLabel), ox + 36, drawY + 13.5);

          ui.drawWrappedText(ctx, String(optText), ox + 10, drawY + 26, cardW - 20, 15, {
            font: '900 12.8px "Songti SC", "PingFang SC", serif',
            color: '#FFF9EC',
            maxLines: 2
          });
          ctx.restore();

          hitZones.add(`opt-${i}`, ox, oy, cardW, cardH, () => this._tapSortOption(i));
        });

        if (!this.answered) {
          const btnY = gridTop + cardH * 2 + rowGap + 6;
          const needS = q.options.length;
          const doneS = this.sortPicked.length;
          const btnText = `凝轨施法（已连 ${doneS}/${needS} 步）`;
          ui.drawGoldButton(ctx, 28, btnY, W - 56, 38, btnText, {
            fontSize: 13.5,
            secondary: doneS < needS,
            pressed: hitZones.isPressed('quiz-sort-submit')
          });
          hitZones.add('quiz-sort-submit', 28, btnY, W - 56, 38, () => this._submitSortAnswer());
        }
      } else if ((q.qType === 'odd_one' || q.qType === 'riddle') && q.options.length === 4) {
        // 火眼破妄 & 三阶寻踪：2x2 魔镜/探案牌宫格布局（视觉与常规 4 横条鲜明区分）
        const colGap = 11;
        const rowGap = 10;
        const cardW = (W - 32 - colGap) * 0.5;
        const cardH = Math.min(96, Math.floor((availH - rowGap - 6) * 0.5));
        const isOddMode = q.qType === 'odd_one';
        const mirrorNames = isOddMode
          ? ['甲镜 · 辨妄', '乙镜 · 辨妄', '丙镜 · 辨妄', '丁镜 · 辨妄'].map((s) => ui.t(s))
          : ['谜印 · 壹', '谜印 · 贰', '谜印 · 叁', '谜印 · 肆'].map((s) => ui.t(s));

        q.options.forEach((optText, i) => {
          if (this.hiddenMap[i]) return;
          const col = i % 2;
          const row = Math.floor(i / 2);
          let ox = 16 + col * (cardW + colGap);
          const oy = optStartY + row * (cardH + rowGap);
          this.optRects[i] = { cx: ox + cardW * 0.5, cy: oy + cardH * 0.5, y: oy };
          if (this.answered && i === this.selectedIdx && !this.lastCorrect && this.optAnimTimer > 0) {
            ox += Math.sin(this.optAnimTimer * 52) * 5 * (this.optAnimTimer / 0.55);
          }

          let bgTop = isOddMode ? 'rgba(116, 60, 74, 0.90)' : 'rgba(54, 60, 112, 0.90)';
          let bgBot = isOddMode ? 'rgba(72, 34, 48, 0.95)' : 'rgba(32, 36, 76, 0.95)';
          let innerBorder = isOddMode ? '#F8CB82' : '#B9DBFF';

          if (this.answered) {
            if (i === q.answerIndex) {
              bgTop = '#548C4A';
              bgBot = '#3B6833';
              innerBorder = '#FFE885';
            } else if (i === this.selectedIdx && !this.lastCorrect) {
              bgTop = '#A44232';
              bgBot = '#782B1E';
              innerBorder = '#FFAE96';
            }
          }

          const pressed = hitZones.isPressed(`opt-${i}`);
          const drawY = pressed ? oy + 2 : oy;

          ctx.save();
          ui.roundRectPath(ctx, ox, oy + 3, cardW, cardH, 14);
          ctx.fillStyle = '#2B1B10';
          ctx.fill();

          ui.roundRectPath(ctx, ox, drawY, cardW, cardH, 14);
          const og = ctx.createLinearGradient(ox, drawY, ox, drawY + cardH);
          og.addColorStop(0, bgTop);
          og.addColorStop(1, bgBot);
          ctx.fillStyle = og;
          ctx.fill();
          ctx.lineWidth = 2.3;
          ctx.strokeStyle = '#2B1B10';
          ctx.stroke();

          ui.roundRectPath(ctx, ox + 3.5, drawY + 3.5, cardW - 7, cardH - 7, 10.5);
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = innerBorder;
          ctx.stroke();

          ctx.font = '800 9.5px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = isOddMode ? '#FFE3AD' : '#D9E8FF';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(mirrorNames[i], ox + cardW * 0.5, drawY + 8);

          ui.drawWrappedText(ctx, String(optText), ox + cardW * 0.5, drawY + 27, cardW - 18, 15.5, {
            font: String(optText).length > 14 ? '800 11.5px "Songti SC", "PingFang SC", serif' : '900 13.5px "Songti SC", "PingFang SC", serif',
            color: '#FFF9EC',
            align: 'center',
            maxLines: 3
          });
          ctx.restore();

          hitZones.add(`opt-${i}`, ox, oy, cardW, cardH, () => this._pickOption(i));
        });
      } else if (q.qType === 'classify' && q.options.length === 4) {
        // 双匣知识归类：顶部双魔法匣选择器 + 2x2 知识卡片（轻点归匣/切换）+ 底部【归匣施法】按钮
        const bNames = Array.isArray(q.buckets) && q.buckets.length >= 2 ? q.buckets : ['甲匣', '乙匣'];
        const chestH = 30;
        const chestGap = 10;
        const chestW = (W - 32 - chestGap) * 0.5;
        const count0 = q.options.filter((_, idx) => this.classifyPicked[idx] === 0).length;
        const count1 = q.options.filter((_, idx) => this.classifyPicked[idx] === 1).length;

        for (let b = 0; b < 2; b++) {
          const cx = 16 + b * (chestW + chestGap);
          const isAct = this.activeClassifyBucket === b;
          ui.roundRectPath(ctx, cx, optStartY, chestW, chestH, 10);
          ctx.fillStyle = b === 0 ? (isAct ? '#9C5819' : '#6A3F1B') : (isAct ? '#1C6480' : '#204558');
          ctx.fill();
          ctx.lineWidth = isAct ? 2.4 : 1.5;
          ctx.strokeStyle = isAct ? '#FFE999' : '#2C1B10';
          ctx.stroke();

          ctx.font = '900 11px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = b === 0 ? '#FFE8AE' : '#CAF3FF';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const cnt = b === 0 ? count0 : count1;
          ctx.fillText(ui.t(`${b === 0 ? '甲匣' : '乙匣'}：${bNames[b]} (${cnt})`), cx + chestW * 0.5, optStartY + chestH * 0.5 + 0.5);
          hitZones.add(`classify-bucket-${b}`, cx, optStartY, chestW, chestH, () => this._selectClassifyBucket(b));
        }

        const gridTop = optStartY + chestH + 8;
        const submitH = 36;
        const colGap = 10;
        const rowGap = 8;
        const cardW = (W - 32 - colGap) * 0.5;
        const gridAvailH = Math.max(108, availH - chestH - submitH - 18);
        const cardH = Math.min(74, Math.floor((gridAvailH - rowGap) * 0.5));

        q.options.forEach((optText, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const ox = 16 + col * (cardW + colGap);
          const oy = gridTop + row * (cardH + rowGap);
          this.optRects[i] = { cx: ox + cardW * 0.5, cy: oy + cardH * 0.5, y: oy };
          const pickedB = this.classifyPicked[i];
          const trueB = Array.isArray(q.answerBuckets) ? q.answerBuckets[i] : 0;

          let bgTop = '#6A6056';
          let bgBot = '#4E463E';
          let innerBorder = '#D7C19C';
          let tagText = '未归匣 · 点此放入';
          let tagCol = '#EADAC0';

          if (this.answered) {
            if (pickedB === trueB) {
              bgTop = '#4E8746';
              bgBot = '#366530';
              innerBorder = '#FFE885';
              tagText = `正确 · ${trueB === 0 ? '甲匣' : '乙匣'}(${bNames[trueB]})`;
              tagCol = '#FFF5B8';
            } else {
              bgTop = '#A24030';
              bgBot = '#77291D';
              innerBorder = '#FFAE96';
              tagText = `应入${trueB === 0 ? '甲匣' : '乙匣'} · ${bNames[trueB]}`;
              tagCol = '#FFD8CC';
            }
          } else if (pickedB === 0) {
            bgTop = '#9A591D';
            bgBot = '#733F12';
            innerBorder = '#FFD87D';
            tagText = `甲匣 · ${bNames[0]}${this.classifyLocked[i] ? ' [锁]' : ''}`;
            tagCol = '#FFF0B8';
          } else if (pickedB === 1) {
            bgTop = '#226885';
            bgBot = '#174B63';
            innerBorder = '#93E8FF';
            tagText = `乙匣 · ${bNames[1]}${this.classifyLocked[i] ? ' [锁]' : ''}`;
            tagCol = '#D4F7FF';
          }

          const pressed = hitZones.isPressed(`opt-${i}`);
          const drawY = pressed ? oy + 2 : oy;

          ctx.save();
          ui.roundRectPath(ctx, ox, oy + 3, cardW, cardH, 12);
          ctx.fillStyle = '#2B1B10';
          ctx.fill();

          ui.roundRectPath(ctx, ox, drawY, cardW, cardH, 12);
          const og = ctx.createLinearGradient(ox, drawY, ox, drawY + cardH);
          og.addColorStop(0, bgTop);
          og.addColorStop(1, bgBot);
          ctx.fillStyle = og;
          ctx.fill();
          ctx.lineWidth = 2.1;
          ctx.strokeStyle = '#2B1B10';
          ctx.stroke();

          ui.roundRectPath(ctx, ox + 3, drawY + 3, cardW - 6, cardH - 6, 9);
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = innerBorder;
          ctx.stroke();

          ctx.font = '800 9.5px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = tagCol;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(ui.t(tagText), ox + cardW * 0.5, drawY + 6);

          ui.drawWrappedText(ctx, String(optText), ox + cardW * 0.5, drawY + 23, cardW - 14, 14, {
            font: String(optText).length > 10 ? '800 11.5px "Songti SC", "PingFang SC", serif' : '900 13px "Songti SC", "PingFang SC", serif',
            color: '#FFF9EC',
            align: 'center',
            maxLines: 2
          });
          ctx.restore();

          hitZones.add(`opt-${i}`, ox, oy, cardW, cardH, () => this._tapClassifyCard(i));
        });

        if (!this.answered) {
          const placedCount = count0 + count1;
          const btnY = gridTop + 2 * cardH + rowGap + 7;
          const btnW = W - 64;
          const btnX = 32;
          ui.drawGoldButton(
            ctx,
            btnX,
            btnY,
            btnW,
            submitH,
            placedCount >= 4 ? '归匣完毕 · 凝印施法' : `归匣施法（已归类 ${placedCount}/4）`,
            { fontSize: 13.5, r: 16, pressed: hitZones.isPressed('quiz-classify-submit') }
          );
          hitZones.add('quiz-classify-submit', btnX, btnY, btnW, submitH, () => this._submitClassifyAnswer());
        }
      } else {
        const gap = 8;
        const optH = Math.min(52, Math.floor((availH - gap * 3) / 4));

        q.options.forEach((optText, i) => {
          if (this.hiddenMap[i]) return;
          const oy = optStartY + i * (optH + gap);
          let ox = 16;
          const ow = W - 32;
          this.optRects[i] = { cx: ox + ow * 0.5, cy: oy + optH * 0.5 };
          if (this.answered && i === this.selectedIdx && !this.lastCorrect && this.optAnimTimer > 0) {
            ox += Math.sin(this.optAnimTimer * 52) * 6 * (this.optAnimTimer / 0.55);
          }
          const popScale =
            this.answered && i === q.answerIndex && this.optAnimTimer > 0
              ? 1 + Math.sin((this.optAnimTimer / 0.55) * Math.PI) * 0.035
              : 1;

          let bgTop = isEggy ? '#FFFFFF' : 'rgba(44, 48, 78, 0.88)';
          let bgBot = isEggy ? '#FFF6FC' : 'rgba(26, 28, 52, 0.94)';
          let borderCol = isEggy ? th.accent : th.rimMid;
          let innerBorder = isEggy ? 'rgba(255, 224, 98, 0.45)' : 'rgba(255, 244, 210, 0.22)';
          let optTextColor = isEggy ? '#26204A' : '#FFF9EC';

          if (this.answered) {
            if (i === q.answerIndex) {
              bgTop = isEggy ? '#3BE092' : 'rgba(42, 134, 92, 0.94)';
              bgBot = isEggy ? '#1FB56D' : 'rgba(24, 88, 60, 0.96)';
              borderCol = '#FFFFFF';
              innerBorder = 'rgba(255, 248, 196, 0.62)';
              optTextColor = '#FFFFFF';
            } else if (i === this.selectedIdx && !this.lastCorrect) {
              bgTop = isEggy ? '#FF6682' : 'rgba(168, 58, 70, 0.94)';
              bgBot = isEggy ? '#DF3C5A' : 'rgba(112, 32, 44, 0.96)';
              borderCol = '#FFB2BE';
              innerBorder = 'rgba(255, 196, 206, 0.52)';
              optTextColor = '#FFFFFF';
            }
          }

          const pressed = hitZones.isPressed(`opt-${i}`);
          const drawY = pressed ? oy + 1.6 : oy;

          ctx.save();
          if (popScale !== 1) {
            ctx.translate(ox + ow * 0.5, drawY + optH * 0.5);
            ctx.scale(popScale, popScale);
            ctx.translate(-(ox + ow * 0.5), -(drawY + optH * 0.5));
          }
          if (this.answered && i === q.answerIndex) {
            ctx.shadowColor = 'rgba(104, 242, 168, 0.65)';
            ctx.shadowBlur = 14;
          } else {
            ctx.shadowColor = isEggy ? 'rgba(42, 78, 148, 0.16)' : 'rgba(6, 8, 20, 0.30)';
            ctx.shadowBlur = 9;
            ctx.shadowOffsetY = 2;
          }

          if (isEggy) {
            // 3D 糖果按键厚底唇 + 纯白贴纸包边
            ui.roundRectPath(ctx, ox, oy + 3.5, ow, optH, 15);
            ctx.fillStyle = this.answered
              ? (i === q.answerIndex ? '#158A50' : i === this.selectedIdx && !this.lastCorrect ? '#B82844' : '#B8C6DF')
              : (th.plaqueLip || '#7FB8F6');
            ctx.fill();
          }

          ui.roundRectPath(ctx, ox, drawY, ow, optH, isEggy ? 15 : 14);
          const og = ctx.createLinearGradient(ox, drawY, ox, drawY + optH);
          og.addColorStop(0, bgTop);
          og.addColorStop(1, bgBot);
          ctx.fillStyle = og;
          ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.lineWidth = isEggy ? 2.2 : 1.2;
          ctx.strokeStyle = isEggy ? '#FFFFFF' : borderCol;
          ctx.stroke();

          ui.roundRectPath(ctx, ox + 2.5, drawY + 2.5, ow - 5, optH - 5, 12);
          ctx.lineWidth = isEggy ? 1.2 : 0.8;
          ctx.strokeStyle = isEggy ? borderCol : innerBorder;
          ctx.stroke();

          // 左侧符石小图标（蛋仔模式绘制 3D 果冻糖豆 A/B/C/D 圆章） + 自动换行/缩放防超出按钮框
          if (isEggy) {
            const badgeCols = ['#FF6FA8', '#38C2FF', '#FFC426', '#3CDA8E'];
            const letters = ['A', 'B', 'C', 'D'];
            const bcx = ox + 24;
            const bcy = drawY + optH * 0.5;
            ctx.fillStyle = badgeCols[i % 4];
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(bcx, bcy, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.beginPath();
            ctx.ellipse(bcx - 4, bcy - 5, 3.5, 1.8, -0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '900 13px "PingFang SC", sans-serif';
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(letters[i % 4], bcx, bcy + 0.5);
          } else {
            ui.drawIcon(ctx, `assets/ui/rune-tile-${i % 4}.png`, ox + 10, drawY + (optH - 28) * 0.5, 28, 28);
          }

          ctx.save();
          ui.roundRectPath(ctx, ox + 42, drawY + 3, ow - 50, optH - 6, 8);
          ctx.clip();
          const strOpt = String(optText);
          const maxTextW = ow - 54;
          ctx.font = isEggy ? '800 14.5px "PingFang SC", sans-serif' : '900 14px "Songti SC", "PingFang SC", serif';
          if (ctx.measureText(strOpt).width <= maxTextW) {
            ctx.fillStyle = optTextColor;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(strOpt, ox + 44, drawY + optH * 0.5 + 0.5);
          } else {
            const smallFont = strOpt.length > 22 ? '800 11px "PingFang SC", sans-serif' : '800 12px "PingFang SC", sans-serif';
            ui.drawWrappedText(ctx, strOpt, ox + 44, drawY + Math.max(5, (optH - 30) * 0.5), maxTextW, 14.5, {
              font: smallFont,
              color: optTextColor,
              maxLines: 2
            });
          }
          ctx.restore();
          ctx.restore();

          hitZones.add(`opt-${i}`, ox, oy, ow, optH, () => this._pickOption(i));
        });
      }

      // 迷雾天气：选项被薄雾遮住 1 秒后显现
      if (this.mistVeilTimer > 0 && !this.answered && this.optRects.length > 0) {
        const dur = (this.stageEvent && this.stageEvent.mistSeconds) || 1.0;
        const k = Math.min(1, this.mistVeilTimer / dur);
        const topMist = optStartY - 4;
        const mistH = Math.max(120, H - topMist - 8);
        ctx.save();
        ctx.globalAlpha = Math.min(0.95, 0.35 + k * 0.65);
        ui.roundRectPath(ctx, 10, topMist, W - 20, mistH, 16);
        ctx.fillStyle = '#E4E9F0';
        ctx.fill();
        ctx.font = '900 13px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#4B5568';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ui.t('迷雾缓缓散开中...（轻触可拨开）'), W * 0.5, topMist + mistH * 0.45);
        ctx.restore();
        hitZones.add('quiz-mist-veil', 10, topMist, W - 20, mistH, () => {
          this.mistVeilTimer = 0;
          if (this.app.audio) this.app.audio.playTap();
        });
      }

      // 作答后底部浮出真言解析与【下一卷 / 超时自动跳转倒计时】按钮
      if (this.answered) {
        const expH = 74;
        const expY = H - expH - Math.max(8, runtime.safeBottom * 0.4);
        ui.drawWoodPlaque(ctx, 14, expY, W - 28, expH, 14, { dark: true });

        const fbLines = BATTLE_FEEDBACK.lines;
        const tipPrefix = ui.t(
          formatLine(
            this.timedOut
              ? fbLines.explainTimeoutPrefix
              : this.lastCorrect
              ? fbLines.explainCorrectPrefix
              : fbLines.explainWrongPrefix,
            { answer: q.answerText }
          )
        );
        ui.drawWrappedText(ctx, `${tipPrefix}${q.explain || q.explanation || ''}`, 24, expY + 10, W - 134, 16, {
          font: '800 11.5px "Songti SC", "PingFang SC", serif',
          color: '#FFF6E3',
          maxLines: 3
        });

        const nextLbl = this.stageFailed
          ? '查看战果'
          : this.autoNextTimer > 0
          ? `${Math.ceil(this.autoNextTimer)}s后继续`
          : this.idx + 1 >= this.questions.length
          ? '查看战果'
          : '下一卷';
        ui.drawGoldButton(ctx, W - 98, expY + 17, 74, 40, nextLbl, {
          fontSize: 12.5,
          pressed: hitZones.isPressed('quiz-next')
        });
        hitZones.add('quiz-next', W - 98, expY + 17, 74, 40, () => this._nextOrFinish());
      }

      // 跨层答题粒子与能量飞弹（确保下半屏选项飞向魔杖的星尘光束完整可见）
      vfx.render(ctx);
    }
  }

  const exported = { InkBattleScene };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.inkBattleScene = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
