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
  const { MagePuppetRig, BossActor } = mods.actors || require('../actors/magePuppet');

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
      this.stageBgArt = 'assets/art/bamboo-stage.jpg';
      this.manaCharge = 0;
      this.doubleScoreNext = false;
      this.spiritBoostUsed = false;
      this.spiritBounce = 0;
      this.bossBubble = '';
      this.bossBubbleTimer = 0;
      this.spiritBubble = '';
      this.spiritBubbleTimer = 0;
      this.displayBossHp = 6;
      this.optAnimTimer = 0;
      this.optRects = [];
      this.time = 0;
      bridge.loadImage('assets/art/bamboo-stage.jpg');
      bridge.loadImage('assets/art/workshop-stage.jpg');
      bridge.loadImage('assets/art/sky-stage.jpg');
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

      if (this.subject === 'english' || this.subject === 'life') {
        this.stageBgArt = 'assets/art/workshop-stage.jpg';
      } else if (this.subject === 'math' || this.subject === 'science') {
        this.stageBgArt = 'assets/art/sky-stage.jpg';
      } else {
        this.stageBgArt = 'assets/art/bamboo-stage.jpg';
      }

      const tierMeta = storage.getAgeTierMeta(this.ageTier);
      this.mage.setGender(profile.gender);
      this.mage.setFacing(1);
      this.boss.setTier(this.ageTier);
      if (this.stageConfig && this.stageConfig.bossName) {
        this.boss.name = this.stageConfig.bossName;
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
      this.bossMaxHp = this.questions.length;
      this.bossHp = this.bossMaxHp;
      this.displayBossHp = this.bossMaxHp;
      this.optAnimTimer = 0;
      this.optRects = [];
      this.maxTime = this.questionStyle === 'judge' ? Math.max(10, (tierMeta.quizSeconds || 16) - 4) : (tierMeta.quizSeconds || 16);
      this.freeHints = 1;
      this.manaCharge = 0;
      this.doubleScoreNext = false;
      this.bossBubble = '来破除我的迷雾秘卷吧！';
      this.bossBubbleTimer = 2.4;
      this.spiritBubble = '点我可获得时光庇护哦~';
      this.spiritBubbleTimer = 2.8;

      camera.reset();
      vfx.clear();
      if (audio) audio.playBgm('battle');
      this._loadQuestion(0);
    }

    _loadQuestion(i) {
      this.idx = i;
      this.answered = false;
      this.selectedIdx = -1;
      this.lastCorrect = false;
      this.hiddenMap = {};
      this.timeLeft = this.maxTime;
      this.spiritBoostUsed = false;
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
      if (audio) audio.playCast();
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

      if (this.freeHints <= 0) {
        const res = storage.spendCoins(15);
        if (!res.ok) {
          this.app.showToast('需 15 魔力水晶开启破障提示');
          return;
        }
      } else {
        this.freeHints--;
      }

      const wrongs = [0, 1, 2, 3].filter((k) => k < q.options.length && k !== q.answerIndex);
      gameEngine.shuffle(wrongs).slice(0, 2).forEach((k) => {
        this.hiddenMap[k] = true;
      });
      if (audio) audio.playTap();
      this.app.showToast('已驱散两道迷雾伪咒！');
    }

    _pickOption(optIdx) {
      if (this.answered || this.hiddenMap[optIdx]) return;
      const { storage, audio, camera, vfx } = this.app;
      const q = this.questions[this.idx];
      if (!q) return;

      const ok = optIdx === q.answerIndex;
      this.answered = true;
      this.selectedIdx = optIdx;
      this.lastCorrect = ok;
      this.optAnimTimer = 0.55;
      storage.recordAnswer({ question: q, isCorrect: ok, isReviewMode: this.reviewOnly });

      const tappedRect = this.optRects[optIdx] || { cx: this.app.runtime.width * 0.5, cy: this.app.runtime.height * 0.72 };

      if (ok) {
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.correctCount++;
        this.manaCharge = Math.min(3, this.manaCharge + 1);
        const timeBonus = Math.round(this.timeLeft * 3);
        const rawGain = 20 + this.combo * 5 + timeBonus;
        const gain = this.doubleScoreNext ? rawGain * 2 : rawGain;
        const wasDouble = this.doubleScoreNext;
        this.doubleScoreNext = false;
        this.score += gain;

        this.bossBubble =
          this.combo >= 3
            ? '连击太快了，招架不住！'
            : wasDouble
            ? '双倍星辉暴击，好痛！'
            : '哎呀！秘卷被你破解了！';
        this.bossBubbleTimer = 1.9;

        if (audio) audio.playCast();
        bridge.vibrate(true);

        // 答题互动特效 1：选项符石原地迸发星尘，并向小法师魔杖飞射一道充能光束
        vfx.spawnBurst(tappedRect.cx, tappedRect.cy, this.combo >= 3 ? 'cyan' : 'gold', 18);
        const muzzle0 = this.mage.getMuzzleWorldPos();
        vfx.spawnSpellProjectile({
          sx: tappedRect.cx,
          sy: tappedRect.cy,
          tx: muzzle0.x,
          ty: muzzle0.y,
          theme: this.combo >= 3 ? 'cyan' : 'emerald'
        });

        // 小法师蓄力挥杖 -> 在杖顶真实世界坐标发射追踪魔法飞弹
        this.mage.playCast((muzzleX, muzzleY) => {
          vfx.spawnSpellProjectile({
            sx: muzzleX,
            sy: muzzleY,
            tx: this.boss.x - 10,
            ty: this.boss.y - 6,
            theme: this.combo >= 3 ? 'cyan' : 'gold',
            onImpact: () => {
              this.bossHp = Math.max(0, this.bossHp - 1);
              this.boss.playHit();
              camera.hitStop(0.048);
              camera.shake(7.5, 0.24);
              if (audio) audio.playHit();
              bridge.vibrate(false);
              vfx.spawnFloatText(
                this.boss.x,
                this.boss.y - 44,
                wasDouble ? `双倍破障! +${gain}` : this.combo >= 2 ? `破障! 连击x${this.combo}` : `-${gain} 破障!`,
                '#FFE47A',
                17
              );
            }
          });
        });
      } else {
        this.combo = 0;
        this.bossBubble = '哼哼，中了我的迷雾咒！';
        this.bossBubbleTimer = 1.9;
        if (audio) audio.playWrong();
        bridge.vibrate(false);
        this.boss.playAttack();
        // 答题互动特效 2：答错时选项抖动爆出墨雾，且 Boss 发射迷雾反击弹击中小法师！
        vfx.spawnBurst(tappedRect.cx, tappedRect.cy, 'ink', 14);
        vfx.spawnSpellProjectile({
          sx: this.boss.x - 12,
          sy: this.boss.y - 6,
          tx: this.mage.x + 8,
          ty: this.mage.y - 54,
          theme: 'ink',
          onImpact: () => {
            this.mage.playHit();
            camera.shake(6, 0.22);
            vfx.spawnFloatText(this.mage.x, this.mage.y - 108, '吟唱受阻!', '#FF9E80', 16);
          }
        });
        this.mage.playHit();
        camera.shake(4, 0.16);
      }
    }

    _nextOrFinish() {
      const { storage, audio } = this.app;
      if (this.idx + 1 < this.questions.length) {
        if (audio) audio.playTap();
        this._loadQuestion(this.idx + 1);
        return;
      }

      const total = Math.max(1, this.questions.length);
      let stars = this.correctCount >= 2 ? 1 : 0;
      if (this.correctCount >= Math.ceil(total * 0.66)) stars = 2;
      if (this.correctCount >= total - 1 && this.correctCount > 0) stars = 3;

      const settlement = storage.settleGameSession({
        mode: 'quiz',
        ageTier: this.ageTier,
        score: this.score,
        stars,
        correctCount: this.correctCount,
        maxCombo: this.maxCombo,
        regionId: this.regionId,
        stageIndex: this.stageIndex
      });

      const stageTitle = this.reviewOnly
        ? '迷雾错题讨伐凯旋！'
        : this.stageConfig
        ? `${this.stageConfig.code} ${this.stageConfig.name} 通关！`
        : '水墨吟唱试炼通关！';

      if (audio) audio.playWin();
      this.app.modals.openSettlement({
        title: stageTitle,
        stars,
        score: this.score,
        correctCount: this.correctCount,
        maxCombo: this.maxCombo,
        settlement,
        regionId: this.regionId,
        stageIndex: this.stageIndex,
        onNextStage:
          this.regionId && this.stageIndex && this.stageIndex < 6
            ? () => this.app.startCampaignStage({ regionId: this.regionId, stageIndex: this.stageIndex + 1 })
            : null,
        onReplay: () =>
          this.enter({
            subject: this.subject,
            ageTier: this.ageTier,
            reviewOnly: this.reviewOnly,
            regionId: this.regionId,
            stageIndex: this.stageIndex,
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
      if (this.bossBubbleTimer > 0) this.bossBubbleTimer = Math.max(0, this.bossBubbleTimer - dt);
      if (this.spiritBubbleTimer > 0) this.spiritBubbleTimer = Math.max(0, this.spiritBubbleTimer - dt);
      if (this.optAnimTimer > 0) this.optAnimTimer = Math.max(0, this.optAnimTimer - dt);
      this.displayBossHp += (this.bossHp - this.displayBossHp) * Math.min(1, dt * 8);

      if (!this.answered && !this.app.modals.activeModal) {
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        if (this.timeLeft <= 0) {
          this._pickOption(-1);
        }
      }

      this.mage.update(dt, this.app.vfx);
      this.boss.update(dt);
    }

    render(ctx, hitZones) {
      const { runtime, camera, vfx } = this.app;
      const W = runtime.width;
      const H = runtime.height;
      const topY = runtime.safeTop;
      const stageH = Math.round(H * 0.43);

      // ====== 1. 上半屏动态水墨竹林战斗舞台 ======
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, stageH);
      ctx.clip();

      ctx.translate(camera.shakeOffsetX, camera.shakeOffsetY);

      if (!ui.drawCoverImage(ctx, this.stageBgArt, -8, -8, W + 16, stageH + 16, 0.5, 0.52)) {
        ctx.fillStyle = '#CFE4D2';
        ctx.fillRect(0, 0, W, stageH);
      }

      // 角色站位
      this.mage.x = 96;
      this.mage.y = stageH - 26;
      this.boss.x = W - 92;
      this.boss.y = stageH - 96;

      // 连击旋转金色魔导法阵
      vfx.drawComboAura(ctx, this.mage.x, this.mage.y - 2, this.combo);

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
        ctx.fillText(this.spiritBubble, bx + bw * 0.5, by + 11.5);
        ctx.restore();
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
        ctx.fillText(this.bossBubble, bx + bw * 0.5, by + 11.5);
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
        ctx.fillText('奥义', ultX + 10, ultY + 14.5);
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
      ctx.fillText(`${this.boss.name} ${this.bossHp}/${this.bossMaxHp}`, this.boss.x, hpY + 2.5);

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
        const cPulse = 1 + Math.sin(this.time * 9) * 0.05;
        ctx.save();
        ctx.translate(W * 0.5, topY + 56);
        ctx.scale(cPulse, cPulse);
        ui.roundRectPath(ctx, -64, -12, 128, 24, 12);
        ctx.fillStyle = 'rgba(229, 152, 38, 0.92)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFF5C4';
        ctx.stroke();
        ctx.font = '900 12px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#361E0A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`星辉连击 x${this.combo}！`, 0, 0.5);
        ctx.restore();
      }

      vfx.render(ctx);
      ctx.restore();

      // 舞台底沿墨线分割
      ctx.strokeStyle = '#3B2516';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, stageH);
      ctx.lineTo(W, stageH);
      ctx.stroke();

      // 顶部悬浮返回按钮与回合/沙漏倒计时牌
      ui.drawWoodPlaque(ctx, 10, topY, 38, 38, 19);
      ui.drawIcon(ctx, 'assets/ui/wood-back.png', 18, topY + 8, 22, 22);
      hitZones.add('battle-back', 8, topY - 2, 44, 44, () => {
        if (this.app.audio) this.app.audio.playTap();
        if (this.regionId) {
          this.app.openRegionMap(this.regionId, { focusStage: this.stageIndex || 1 });
        } else {
          this.app.switchScene('world');
        }
      });

      ui.drawWoodPlaque(ctx, 56, topY + 3, 134, 32, 16, { dark: true });
      ctx.font = '900 11.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFF7E5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`第 ${this.idx + 1}/${this.questions.length} 卷 · ${this.score}分`, 123, topY + 19);

      // 沙漏倒计时（最后 5 秒心跳脉冲提醒）+ 50/50 破障提示纽
      const urgent = !this.answered && this.timeLeft <= 5;
      ctx.save();
      if (urgent) {
        const up = 1 + Math.sin(this.time * 14) * 0.06;
        ctx.translate(W - 120, topY + 19);
        ctx.scale(up, up);
        ctx.translate(-(W - 120), -(topY + 19));
      }
      ui.drawWoodPlaque(ctx, W - 156, topY + 3, 72, 32, 16, { dark: true });
      ui.drawIcon(ctx, 'assets/ui/hourglass.png', W - 148, topY + 10, 17, 17);
      ctx.fillStyle = urgent ? '#FF9A80' : '#FFE89E';
      ctx.textAlign = 'left';
      ctx.fillText(`${Math.ceil(this.timeLeft)}s`, W - 127, topY + 19.5);
      ctx.restore();

      const hintTxt = this.freeHints > 0 ? '破障(免)' : '破障(15)';
      ui.drawGoldButton(ctx, W - 78, topY + 3, 68, 32, hintTxt, {
        fontSize: 11,
        pressed: hitZones.isPressed('quiz-hint')
      });
      hitZones.add('quiz-hint', W - 78, topY + 3, 68, 32, () => this._useFiftyFifty());

      // ====== 2. 下半屏羊皮古卷答题台与 4 枚鎏金符石选项 ======
      const lowerY = stageH;
      const lowerH = H - lowerY;
      const bgGrad = ctx.createLinearGradient(0, lowerY, 0, H);
      bgGrad.addColorStop(0, '#F5E7CA');
      bgGrad.addColorStop(1, '#E2CCA2');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, lowerY, W, lowerH);

      const q = this.questions[this.idx];
      if (!q) return;

      // 展开的竹简古卷题干面板
      const scrollX = 14;
      const scrollY = lowerY + 12;
      const scrollW = W - 28;
      const scrollH = 114;
      ui.drawParchmentPanel(ctx, scrollX, scrollY, scrollW, scrollH, 16);

      // 两侧竹简卷轴立柱装饰
      ui.drawWoodPlaque(ctx, 8, scrollY - 3, 12, scrollH + 6, 6);
      ui.drawWoodPlaque(ctx, W - 20, scrollY - 3, 12, scrollH + 6, 6);

      const subjMeta = this.app.storage.SUBJECT_META[q.subject] || this.app.storage.SUBJECT_META.all;
      const modeTag =
        q.qType === 'judge'
          ? '闪电真伪辨识'
          : q.qType === 'cloze'
          ? '情景秘卷填空'
          : '破障四选一';
      ctx.font = '900 11px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = q.qType === 'judge' ? '#9B3E2B' : q.qType === 'cloze' ? '#2F6F7A' : '#8A5B2E';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        `【${subjMeta.shortName} · ${modeTag}】${q.subPrompt ? ' ' + q.subPrompt : ''}${q.isReviewInsert ? ' · 错题重现' : ''}`,
        scrollX + 18,
        scrollY + 11
      );

      let displayStem = q.prompt || q.stem || '';
      if (q.qType === 'cloze' && this.answered && displayStem.indexOf('[ ___ ]') !== -1) {
        displayStem = displayStem.replace('[ ___ ]', `【${q.answerText}】`);
      }

      ui.drawWrappedText(ctx, displayStem, scrollX + 18, scrollY + 32, scrollW - 36, 21, {
        font: '900 15.5px "Songti SC", "PingFang SC", serif',
        color: '#2F1D10',
        maxLines: 3
      });

      // 选项区：真伪辨识渲染双枚大型判印，其余题型渲染 4 枚石刻鎏金选项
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
          let bgTop = isTrueSeal ? '#3E8A6E' : '#A94D3C';
          let bgBot = isTrueSeal ? '#28644E' : '#7C3224';
          let innerBorder = isTrueSeal ? '#B8F5D4' : '#FFB9A3';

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
          ui.roundRectPath(ctx, ox, cardY + 4, cardW, cardH, 16);
          ctx.fillStyle = '#2B1B10';
          ctx.fill();

          ui.roundRectPath(ctx, ox, drawY, cardW, cardH, 16);
          const og = ctx.createLinearGradient(ox, drawY, ox, drawY + cardH);
          og.addColorStop(0, bgTop);
          og.addColorStop(1, bgBot);
          ctx.fillStyle = og;
          ctx.fill();
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = '#2E1D11';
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
          ctx.font = '900 20px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = '#FFF9EC';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isTrueSeal ? '真' : '伪', ox + cardW * 0.5, drawY + 39);

          ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
          ctx.fillText(String(optText), ox + cardW * 0.5, drawY + cardH - 26);
          ctx.restore();

          hitZones.add(`opt-${i}`, ox, cardY, cardW, cardH, () => this._pickOption(i));
        });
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

          let bgTop = '#7B7065';
          let bgBot = '#5D534A';
          let borderCol = '#2E1D11';
          let innerBorder = '#E8C266';

          if (this.answered) {
            if (i === q.answerIndex) {
              bgTop = '#588B4E';
              bgBot = '#3F6B36';
              innerBorder = '#FFE885';
            } else if (i === this.selectedIdx && !this.lastCorrect) {
              bgTop = '#A84A39';
              bgBot = '#7F3224';
              innerBorder = '#FFAE96';
            }
          }

          const pressed = hitZones.isPressed(`opt-${i}`);
          const drawY = pressed ? oy + 2 : oy;

          ctx.save();
          if (popScale !== 1) {
            ctx.translate(ox + ow * 0.5, drawY + optH * 0.5);
            ctx.scale(popScale, popScale);
            ctx.translate(-(ox + ow * 0.5), -(drawY + optH * 0.5));
          }
          if (this.answered && i === q.answerIndex) {
            ctx.shadowColor = 'rgba(138, 245, 148, 0.72)';
            ctx.shadowBlur = 12;
          }
          ui.roundRectPath(ctx, ox, oy + 3, ow, optH, 13);
          ctx.fillStyle = '#2B1B10';
          ctx.fill();
          ctx.shadowBlur = 0;

          ui.roundRectPath(ctx, ox, drawY, ow, optH, 13);
          const og = ctx.createLinearGradient(ox, drawY, ox, drawY + optH);
          og.addColorStop(0, bgTop);
          og.addColorStop(1, bgBot);
          ctx.fillStyle = og;
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = borderCol;
          ctx.stroke();

          ui.roundRectPath(ctx, ox + 3, drawY + 3, ow - 6, optH - 6, 10);
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = innerBorder;
          ctx.stroke();

          // 左侧符石小图标
          ui.drawIcon(ctx, `assets/ui/rune-tile-${i % 4}.png`, ox + 10, drawY + (optH - 28) * 0.5, 28, 28);

          ctx.font = '900 14.5px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = '#FFF9EC';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(optText), ox + 46, drawY + optH * 0.5 + 0.5);
          ctx.restore();

          hitZones.add(`opt-${i}`, ox, oy, ow, optH, () => this._pickOption(i));
        });
      }

      // 作答后底部浮出真言解析与【下一卷】按钮
      if (this.answered) {
        const expH = 74;
        const expY = H - expH - Math.max(8, runtime.safeBottom * 0.4);
        ui.drawWoodPlaque(ctx, 14, expY, W - 28, expH, 14, { dark: true });

        const tipPrefix = this.lastCorrect ? '破障命中：' : `正解【${q.answerText}】：`;
        ui.drawWrappedText(ctx, `${tipPrefix}${q.explain || q.explanation || ''}`, 24, expY + 10, W - 134, 16, {
          font: '800 11.5px "Songti SC", "PingFang SC", serif',
          color: '#FFF6E3',
          maxLines: 3
        });

        const nextLbl = this.idx + 1 >= this.questions.length ? '查看战果' : '下一卷';
        ui.drawGoldButton(ctx, W - 98, expY + 17, 74, 40, nextLbl, {
          fontSize: 13,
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
