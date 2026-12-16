/**
 * 试炼关卡 2：星盘共鸣阵 (AstrolabeMatchScene)
 * - 上半屏：浮空几何石岛 + 自转黄铜星环仪 + 9 部件骨骼小法师持续引导星辉
 * - 下半屏：刻有星座金线的石刻星盘 + 棱晶石座阵列
 * - 动态反馈：两座配对成功时，实时迸发金色跳跃闪电光弧连线，并化作追踪魔力光球飞入小法师魔杖！
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const bridge = mods.bridge || require('../platform/bridge');
  const ui = mods.storybookUi || require('../ui/storybookUi');
  const eggyArt = mods.eggyWorldArt || require('../ui/eggyWorldArt');
  const { MagePuppetRig } = mods.actors || require('../actors/magePuppet');
  const stageEventCfg = mods.stageEventConfig || require('../../data/stageEventConfig');
  const trialFeedbackCfg = mods.trialFeedbackConfig || require('../../data/trialFeedbackConfig');
  const stageStoryCfg = mods.stageStoryConfig || require('../../data/stageStoryConfig');

  class AstrolabeMatchScene {
    constructor(app) {
      this.app = app;
      this.mage = new MagePuppetRig('girl');
      this.mage.scale = 0.36;
      this.cards = [];
      this.firstIdx = -1;
      this.wrongPair = null;
      this.wrongTimer = 0;
      this.hintPair = null;
      this.hintTimer = 0;
      this.matchedPairs = 0;
      this.totalPairs = 4;
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.timeLeft = 60;
      this.subject = 'all';
      this.ageTier = 'junior';
      this.regionId = null;
      this.stageIndex = null;
      this.stageConfig = null;
      this.astrolabeSpinBoost = 0;
      this.time = 0;
      this.cardRects = [];
      this.stageBgArt = 'assets/art/stage-all.jpg';
      bridge.loadImage('assets/art/stage-all.jpg');
      bridge.loadImage('assets/ui/prism-ring.png');
      bridge.loadImage('assets/ui/prism-core.png');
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

      const deck = gameEngine.getMatchBoard({
        subject: this.subject,
        ageTier: this.ageTier
      });
      this.cards = deck.cards.map((c) => ({ ...c, matched: false }));
      this.totalPairs = deck.pairCount;
      this.matchedPairs = 0;
      this.firstIdx = -1;
      this.wrongPair = null;
      this.hintPair = null;
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.playerMaxHp = profile.playerMaxHp || 3;
      this.playerHp = this.playerMaxHp;
      this.shieldActive = false;
      this.timeLeft = tierMeta.matchSeconds || 60;
      this.wrongAttempts = [];
      this.constellation = trialFeedbackCfg.getConstellation(this.subject);
      const stage7Story = this.stageIndex >= 6
        ? stageStoryCfg.getStage7ConstellationStory(this.regionId || this.subject, this.ageTier)
        : '';
      this.constellationStory = stage7Story || trialFeedbackCfg.getConstellationStory(this.subject, this.ageTier);
      this.chapterHintLine = this.stageIndex
        ? stageStoryCfg.getStageOpenLine(this.regionId || this.subject, this.stageIndex)
        : '';
      this.halfHintShown = false;
      this.constellationLinesLit = 0;
      this.storyOverlay = null;
      this.lastTickSec = 11;
      this.stardustScatter = [];

      // 60 关轻量随机变化（迷雾天气 / 星辉祝福）
      this.stageEvent = params.stageEvent || null;
      this.eventPresentation = this.stageEvent && this.stageEvent.id !== 'lost_lantern'
        ? stageEventCfg.getEventPresentation(this.stageEvent, this.ageTier)
        : null;
      this.eventBannerTimer = this.eventPresentation ? 2.8 : 0;
      this.mistVeilTimer = this.stageEvent && this.stageEvent.id === 'mist_weather'
        ? (this.stageEvent.mistSeconds || 1.0)
        : 0;
      this.blessingReady = Boolean(this.stageEvent && this.stageEvent.id === 'star_blessing');
      if (this.eventPresentation && this.eventPresentation.isJunior && this.eventPresentation.voice && audio && audio.speakPraise) {
        audio.speakPraise(this.eventPresentation.voice);
      }

      camera.reset();
      vfx.clear();
      if (audio) audio.playBgm('workshop');
    }

    _triggerHint() {
      const { storage, audio } = this.app;
      const unmatched = [];
      this.cards.forEach((c, idx) => {
        if (!c.matched) unmatched.push({ c, idx });
      });
      if (unmatched.length < 2) return;

      const res = storage.spendCoins(10);
      if (!res.ok) {
        this.app.showToast('需 10 魔力水晶点亮星轨指引');
        return;
      }

      const first = unmatched[0];
      const partner = unmatched.find((u) => u.idx !== first.idx && u.c.pairId === first.c.pairId);
      if (partner) {
        this.hintPair = [first.idx, partner.idx];
        this.hintTimer = 1.6;
        if (audio) audio.playTap();
        this.app.showToast('星轨已点亮共鸣棱晶！');
      }
    }

    _tapCard(idx) {
      if (this.wrongTimer > 0 || this.mistVeilTimer > 0) return;
      const card = this.cards[idx];
      if (!card || card.matched) return;
      if (idx === this.firstIdx) {
        this.firstIdx = -1;
        if (this.app.audio) this.app.audio.playTap();
        return;
      }

      const { audio, vfx, camera } = this.app;
      if (audio) audio.playTap();

      if (this.firstIdx === -1) {
        this.firstIdx = idx;
        return;
      }

      const firstCard = this.cards[this.firstIdx];
      const idxA = this.firstIdx;
      const idxB = idx;
      this.firstIdx = -1;

      if (firstCard.pairId === card.pairId) {
        firstCard.matched = true;
        card.matched = true;
        this.matchedPairs++;
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        const gain = 25 + this.combo * 6;
        this.score += gain;
        if (this.combo >= 2) {
          this.timeLeft = Math.min(90, this.timeLeft + 3);
          this.astrolabeSpinBoost = 4.5;
          vfx.spawnFloatText(this.mage.x + 84, this.mage.y - 110, '+3s 星辉连击加速!', '#FFE87A', 14);
        }

        if (audio) audio.playMatch();
        bridge.vibrate(true);

        const rA = this.cardRects[idxA] || { cx: 120, cy: 360 };
        const rB = this.cardRects[idxB] || { cx: 260, cy: 360 };
        const muzzle = this.mage.getMuzzleWorldPos();

        this.mage.playCast();
        const starTotal = Math.max(1, (this.constellation.stars || []).length - 1);
        this.constellationLinesLit = Math.min(
          starTotal,
          Math.ceil((this.matchedPairs / Math.max(1, this.totalPairs)) * starTotal)
        );
        vfx.spawnResonanceArc(rA.cx, rA.cy, rB.cx, rB.cy, muzzle.x, muzzle.y, () => {
          camera.shake(4, 0.14);
          vfx.spawnFloatText(this.mage.x + 28, this.mage.y - 90, `+${gain} 共鸣!`, '#9CF6FF', 16);
        });

        if (!this.halfHintShown && this.chapterHintLine && this.matchedPairs >= Math.ceil(this.totalPairs * 0.5)) {
          this.halfHintShown = true;
          vfx.spawnFloatText(this.app.runtime.width * 0.5, 110, this.chapterHintLine.slice(0, 18), '#FFE88A', 13);
        }

        if (this.matchedPairs >= this.totalPairs) {
          this.constellationLinesLit = starTotal;
          this.storyOverlay = {
            name: this.constellation.name,
            story: this.constellationStory
          };
          if (audio) {
            audio.playWin();
            if (this.ageTier === 'junior' && audio.speakPraise) {
              audio.speakPraise(this.constellationStory);
            }
          }
        }
      } else {
        this.combo = 0;
        if (this.blessingReady) {
          this.blessingReady = false;
          vfx.spawnBurst(this.mage.x, this.mage.y - 44, 'gold', 20);
          vfx.spawnFloatText(this.mage.x + 24, this.mage.y - 96, '星辉祝福 · 免扣血!', '#FFE88A', 14);
        } else if (this.shieldActive) {
          this.shieldActive = false;
          vfx.spawnBurst(this.mage.x, this.mage.y - 44, 'cyan', 16);
          vfx.spawnFloatText(this.mage.x + 24, this.mage.y - 96, '护盾抵挡扣血!', '#9CF6FF', 14);
        } else {
          this.playerHp = Math.max(0, this.playerHp - 1);
          const dustTip = this.ageTier === 'junior' ? '星尘散开啦，再找找' : '星尘散开';
          vfx.spawnFloatText(this.mage.x + 20, this.mage.y - 96, dustTip, '#CFE9FF', 13.5);
        }
        // 配对错误：温柔的「星尘散开」动效，不做过重惩罚感
        const rA = this.cardRects[idxA] || { cx: 120, cy: 360 };
        const rB = this.cardRects[idxB] || { cx: 260, cy: 360 };
        this._spawnStardustScatter(rA.cx, rA.cy);
        this._spawnStardustScatter(rB.cx, rB.cy);
        this.wrongAttempts.push({ a: firstCard, b: card });
        this.wrongPair = [idxA, idxB];
        this.wrongTimer = 0.42;
        this.mage.playHit();
        camera.shake(1.8, 0.12);
        if (audio) audio.playTap();
        bridge.vibrate(false);
        if (this.playerHp <= 0) {
          this._finish(false);
        }
      }
    }

    /** 失败结算用：最近一次误连的棱晶及其真正的共鸣伙伴；若无误连则取尚未共鸣的一对 */
    _computeNearMiss() {
      const attempts = (this.wrongAttempts || []).filter((w) => !w.a.matched);
      let src = null;
      let detail = '';
      if (attempts.length) {
        const last = attempts[attempts.length - 1];
        src = last.a;
        detail = `你把它连到了「${last.b.text}」`;
      } else {
        src = this.cards.find((c) => !c.matched) || null;
        detail = '时间到之前，只差这一对';
      }
      if (!src) return null;
      const partner = this.cards.find((c) => c.pairId === src.pairId && c !== src);
      if (!partner) return null;
      return {
        prompt: `「${src.text}」该和谁共鸣？`,
        answer: partner.text,
        explain: src.note || '',
        detail: `${detail}（已共鸣 ${this.matchedPairs}/${this.totalPairs} 对）`
      };
    }

    _spawnStardustScatter(x, y) {
      const cols = ['#FFF8D6', '#BCEEFF', '#E2D4FF', '#FFFFFF'];
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
        const spd = 28 + Math.random() * 48;
        this.stardustScatter.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 10,
          r: 2 + Math.random() * 2.5,
          color: cols[i % cols.length],
          life: 0,
          maxLife: 0.55 + Math.random() * 0.25
        });
      }
    }

    _finish(cleared) {
      if (this.app.modals.activeModal === 'settlement') return;
      const { storage, audio } = this.app;
      const timeBonus = cleared ? Math.round(this.timeLeft * 2) : 0;
      const finalScore = this.score + timeBonus;
      let stars = cleared && this.playerHp > 0 ? 1 : 0;
      if (cleared && this.playerHp >= 2 && this.matchedPairs >= Math.ceil(this.totalPairs * 0.75)) stars = 2;
      if (cleared && this.playerHp >= this.playerMaxHp - 1 && this.timeLeft >= 10) stars = 3;

      const settlement = storage.settleGameSession({
        mode: 'match',
        ageTier: this.ageTier,
        score: finalScore,
        stars,
        correctCount: this.matchedPairs,
        maxCombo: this.maxCombo,
        regionId: this.regionId,
        stageIndex: this.stageIndex
      });

      if (settlement && settlement.newlyCompletedCommissions && settlement.newlyCompletedCommissions.length && this.app.celebrateCommissions) {
        this.app.celebrateCommissions(settlement.newlyCompletedCommissions);
      }
      if (audio) audio.playWin();
      this.app.modals.openSettlement({
        title: cleared
          ? (this.stageConfig ? `${this.stageConfig.code} ${this.stageConfig.name} 通关！` : '星盘棱晶全部共鸣！')
          : '星盘试炼时间到',
        stars,
        mode: 'match',
        bossKind: (this.stageConfig && this.stageConfig.bossType) || 'crystal_drake',
        bossName: (this.stageConfig && this.stageConfig.bossName) || '星盘守卫',
        nearMiss: stars === 0 ? this._computeNearMiss() : null,
        score: finalScore,
        correctCount: this.matchedPairs,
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
            : this.app.startTrial('match', {
                subject: this.subject,
                ageTier: this.ageTier,
                stageConfig: this.stageConfig
              })
      });
    }

    onPointerDown() {}
    onPointerMove() {}
    onPointerUp() {
      return false;
    }

    update(dt) {
      this.time += dt;
      if (this.astrolabeSpinBoost > 0) {
        this.astrolabeSpinBoost = Math.max(0, this.astrolabeSpinBoost - dt * 2.8);
      }
      if (this.wrongTimer > 0) {
        this.wrongTimer = Math.max(0, this.wrongTimer - dt);
        if (this.wrongTimer <= 0) this.wrongPair = null;
      }
      if (this.hintTimer > 0) {
        this.hintTimer = Math.max(0, this.hintTimer - dt);
        if (this.hintTimer <= 0) this.hintPair = null;
      }
      if (this.eventBannerTimer > 0) this.eventBannerTimer = Math.max(0, this.eventBannerTimer - dt);
      if (this.mistVeilTimer > 0) this.mistVeilTimer = Math.max(0, this.mistVeilTimer - dt);
      if (this.matchedPairs < this.totalPairs && !this.storyOverlay && !this.app.modals.activeModal && this.mistVeilTimer <= 0) {
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        // 限时最后 10 秒：星环加速旋转 + 加速滴答音效
        if (this.timeLeft <= 10 && this.timeLeft > 0) {
          this.astrolabeSpinBoost = Math.max(this.astrolabeSpinBoost, 4.0 + (10 - this.timeLeft) * 0.5);
          const sec = Math.ceil(this.timeLeft);
          if (sec < this.lastTickSec) {
            this.lastTickSec = sec;
            if (this.app.audio && this.app.audio.playTickFast) {
              this.app.audio.playTickFast(sec);
            }
          }
        }
        if (this.timeLeft <= 0) {
          this._finish(false);
        }
      }
      for (let i = this.stardustScatter.length - 1; i >= 0; i--) {
        const sd = this.stardustScatter[i];
        sd.life += dt;
        sd.x += sd.vx * dt;
        sd.y += sd.vy * dt;
        sd.vx *= 0.96;
        sd.vy *= 0.96;
        if (sd.life >= sd.maxLife) this.stardustScatter.splice(i, 1);
      }
      this.mage.update(dt, this.app.vfx);
    }

    _renderConstellation(ctx, x, y, w, h, fullLit = false) {
      const c = this.constellation;
      if (!c || !Array.isArray(c.stars)) return;
      const pts = c.stars.map((s) => ({ x: x + s.rx * w, y: y + s.ry * h }));
      const litLines = fullLit ? pts.length - 1 : this.constellationLinesLit || 0;

      ctx.save();
      for (let i = 0; i < pts.length - 1; i++) {
        const lit = i < litLines;
        ctx.strokeStyle = lit ? c.color : 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = lit ? 2.4 : 1.1;
        if (!lit) ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      pts.forEach((pt, idx) => {
        const lit = fullLit || idx <= litLines && litLines > 0;
        ctx.fillStyle = lit ? '#FFFDF0' : 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, lit ? 4.2 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    render(ctx, hitZones) {
      const { runtime, camera, vfx } = this.app;
      const W = runtime.width;
      const H = runtime.height;
      const topY = runtime.safeTop;
      const bannerH = Math.round(H * 0.31);

      // ====== 1. 上半屏浮空岛与旋转星环天穹 ======
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, bannerH);
      ctx.clip();
      ctx.translate(camera.shakeOffsetX, camera.shakeOffsetY);

      const isEggy = ui.isEggyStyle && ui.isEggyStyle();
      const activeSubj0 = this.regionId || this.subject || 'all';
      if (isEggy && eggyArt && eggyArt.renderEggyStageArena) {
        eggyArt.renderEggyStageArena(ctx, W, bannerH, activeSubj0, this.time);
      } else if (!ui.drawCoverImage(ctx, this.stageBgArt, 0, 0, W, bannerH, 0.5, 0.42)) {
        ctx.fillStyle = '#1E2A48';
        ctx.fillRect(0, 0, W, bannerH);
      }

      const astX = W - 56;
      const astY = Math.min(bannerH - 42, topY + 120);
      if (isEggy && eggyArt && eggyArt.renderEggyGachaWheel) {
        eggyArt.renderEggyGachaWheel(ctx, astX, astY, this.time * (0.65 + this.astrolabeSpinBoost * 0.4));
      } else {
        const ringTex = bridge.getTexture('assets/ui/prism-ring.png');
        const coreTex = bridge.getTexture('assets/ui/prism-core.png');
        if (ringTex && ringTex.loaded) {
          ctx.save();
          ctx.translate(astX, astY);
          ctx.rotate(this.time * (0.55 + this.astrolabeSpinBoost * 0.4));
          ctx.drawImage(ringTex.img, -42, -42, 84, 84);
          ctx.restore();
        }
        if (coreTex && coreTex.loaded) {
          ctx.save();
          ctx.translate(astX, astY + Math.sin(this.time * 2.5) * 4);
          ctx.drawImage(coreTex.img, -27, -27, 54, 54);
          ctx.restore();
        }
      }
      hitZones.add('match-astrolabe-tap', astX - 40, astY - 40, 80, 80, () => {
        this.astrolabeSpinBoost = 6.0;
        if (this.app.audio) this.app.audio.playTap();
        vfx.spawnBurst(astX, astY, 'cyan', 16);
        this.mage.playWin();
      });

      // 浮岛崖边引导法术的小法师 + 点击互动 + 圣光护盾结界 + 红心生命值
      this.mage.x = 104;
      this.mage.y = bannerH - 14;
      this.mage.render(ctx);
      if (this.shieldActive) {
        ui.drawSacredShieldBarrier(ctx, this.mage.x, this.mage.y - 46, 40);
      }
      hitZones.add('match-mage-tap', this.mage.x - 34, this.mage.y - 96, 68, 96, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.mage.playWin();
        vfx.spawnBurst(this.mage.x, this.mage.y - 46, 'gold', 10);
      });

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

      // 魔法道具快捷栏（高颜值动态琉璃图标：生命药水 / 护盾 / 沙漏）
      const mProf = this.app.storage.loadProfile();
      const mInv = mProf.inventory || {};
      [
        { id: 'potion_hp', count: mInv.potion_hp || 0 },
        { id: 'shield_charm', count: mInv.shield_charm || 0, active: this.shieldActive },
        { id: 'time_sand', count: mInv.time_sand || 0 }
      ].forEach((qi, k) => {
        const qx = W - 112 + k * 34;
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
        hitZones.add(`match-item-${qi.id}`, qx - 2, qy - 2, 34, 34, () => {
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
          } else if (qi.id === 'time_sand') {
            if (!storage.useInventoryItem('time_sand').ok) return this.app.showToast('沙漏不足');
            this.timeLeft = Math.min(99, this.timeLeft + 10);
            if (audio) audio.playTap();
            vfx.spawnFloatText(W - 120, topY + 46, '+10s 续命!', '#FFE88A', 14);
          }
        });
      });

      // 小法师魔杖向天空星环发射柔和持续充能光束（随已装备光尾染色）
      const mz = this.mage.getMuzzleWorldPos();
      const beamCol =
        mProf.equippedTrail === 'sakura'
          ? 'rgba(255, 160, 206, 0.62)'
          : mProf.equippedTrail === 'violet'
          ? 'rgba(204, 152, 255, 0.62)'
          : mProf.equippedTrail === 'cyan'
          ? 'rgba(130, 240, 255, 0.65)'
          : 'rgba(255, 224, 136, 0.56)';
      ctx.save();
      ctx.strokeStyle = beamCol;
      ctx.lineWidth = 3 + Math.sin(this.time * 8) * 1;
      ctx.beginPath();
      ctx.moveTo(mz.x, mz.y);
      ctx.quadraticCurveTo((mz.x + astX) * 0.5, Math.min(mz.y, astY) - 24, astX, astY);
      ctx.stroke();
      ctx.restore();

      // 天穹星座连线：每配对成功点亮一段星座光弧
      this._renderConstellation(ctx, 118, topY + 38, W - 216, bannerH - topY - 46);

      ctx.restore();

      const activeSubj = this.regionId || this.subject || 'all';
      const th = ui.getSubjectTheme(activeSubj);

      // 顶部悬浮控制栏
      ui.drawWoodPlaque(ctx, 10, topY, 38, 38, 19, { subject: activeSubj, noPattern: true });
      ui.drawIcon(ctx, 'assets/ui/wood-back.png', 18, topY + 8, 22, 22);
      hitZones.add('match-back', 8, topY - 2, 44, 44, () => {
        if (this.app.audio) this.app.audio.playTap();
        if (this.regionId) {
          if (this.app.tryRefundUntouchedStage) {
            this.app.tryRefundUntouchedStage(this.matchedPairs > 0 || (this.wrongAttempts && this.wrongAttempts.length > 0));
          }
          this.app.openRegionMap(this.regionId, { focusStage: this.stageIndex || 1 });
        } else {
          this.app.switchScene('world');
        }
      });

      ui.drawWoodPlaque(ctx, 54, topY + 3, 150, 32, 16, { dark: true, subject: activeSubj, noPattern: true });
      ui.drawIcon(ctx, th.icon, 60, topY + 8, 22, 22);
      ctx.font = '700 11px "PingFang SC", sans-serif';
      ctx.fillStyle = '#FFF9F0';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ui.t(`共鸣 ${this.matchedPairs}/${this.totalPairs} · ${this.score}分`), 86, topY + 19);

      ui.drawWoodPlaque(ctx, W - 154, topY + 3, 68, 32, 16, { dark: true, subject: activeSubj, noPattern: true });
      ui.drawIcon(ctx, 'assets/ui/hourglass.png', W - 146, topY + 10, 16, 16);
      ctx.fillStyle = th.accentBright;
      ctx.textAlign = 'left';
      ctx.fillText(`${Math.ceil(this.timeLeft)}s`, W - 126, topY + 19);

      ui.drawGoldButton(ctx, W - 80, topY + 3, 70, 32, '星轨(10)', {
        fontSize: 10.8,
        themed: true,
        subject: activeSubj,
        pressed: hitZones.isPressed('match-hint')
      });
      hitZones.add('match-hint', W - 80, topY + 3, 70, 32, () => this._triggerHint());

      // ====== 2. 下半屏轻奢科目主题磨砂星盘阵列 / 蛋仔潮玩盲盒翻翻卡桌 ======
      const boardY = bannerH;
      const boardH = H - boardY;
      const bgGrad = ctx.createLinearGradient(0, boardY, 0, H);
      if (isEggy) {
        bgGrad.addColorStop(0, '#FFF2FA');
        bgGrad.addColorStop(0.5, '#E9F7FF');
        bgGrad.addColorStop(1, '#F5EEFF');
      } else {
        bgGrad.addColorStop(0, th.glassDarkTop.replace(/0\.\d+\)/, '0.95)'));
        bgGrad.addColorStop(1, th.glassDarkBot.replace(/0\.\d+\)/, '0.98)'));
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, boardY, W, boardH);
      ui.drawSubjectPattern(ctx, 0, boardY, W, boardH, activeSubj, isEggy ? 0.35 : 0.08);

      ctx.strokeStyle = isEggy ? '#FFFFFF' : ui.createGoldRimGradient(ctx, 0, boardY, W, 2, th);
      ctx.lineWidth = isEggy ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.moveTo(0, boardY);
      ctx.lineTo(W, boardY);
      ctx.stroke();

      // 底层几何星轨装饰环 / 蛋仔派对糖果虚线呼啦圈
      ctx.save();
      ctx.strokeStyle = isEggy ? 'rgba(255, 146, 202, 0.35)' : 'rgba(212, 168, 86, 0.35)';
      ctx.lineWidth = isEggy ? 2.6 : 1.6;
      if (isEggy) ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(W * 0.5, boardY + boardH * 0.48, 138, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W * 0.5, boardY + boardH * 0.48, 92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const cols = this.cards.length > 8 ? 3 : 2;
      const rows = Math.ceil(this.cards.length / cols);
      const padX = 16;
      const padY = 16;
      const gap = 10;
      const availW = W - padX * 2;
      const availH = boardH - padY * 2 - runtime.safeBottom * 0.4;
      const cardW = (availW - gap * (cols - 1)) / cols;
      const cardH = Math.min(112, (availH - gap * (rows - 1)) / rows);

      this.cardRects = [];

      this.cards.forEach((card, idx) => {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        let cx = padX + c * (cardW + gap);
        const cy = boardY + padY + r * (cardH + gap);

        const isWrong = this.wrongPair && (this.wrongPair[0] === idx || this.wrongPair[1] === idx);
        const isHint = this.hintPair && (this.hintPair[0] === idx || this.hintPair[1] === idx);
        const isSel = this.firstIdx === idx;

        if (isWrong) {
          cx += Math.sin(this.time * 55) * 5;
        }

        this.cardRects[idx] = { cx: cx + cardW * 0.5, cy: cy + cardH * 0.5 };

        if (card.matched) {
          ctx.save();
          ctx.globalAlpha = 0.28;
          ui.roundRectPath(ctx, cx, cy, cardW, cardH, 13);
          ctx.fillStyle = '#D6E4CF';
          ctx.fill();
          ctx.strokeStyle = '#6B7D65';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();
          return;
        }

        ctx.save();
        if (isSel || isHint) {
          ctx.shadowColor = isHint ? 'rgba(92, 228, 250, 0.85)' : th.glow;
          ctx.shadowBlur = 16;
        } else {
          ctx.shadowColor = 'rgba(8, 10, 26, 0.26)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 3;
        }

        const drawY = isSel ? cy - 2.5 : cy;
        if (isEggy) {
          // 蛋仔盲盒配对卡 3D 糖果厚底唇
          ui.roundRectPath(ctx, cx, cy + 3.5, cardW, cardH, 15);
          ctx.fillStyle = isWrong
            ? '#D83E5A'
            : isSel
            ? '#E69616'
            : card.side === 'left'
            ? '#329EE6'
            : (th.plaqueLip || '#E868A2');
          ctx.fill();
        }
        ui.roundRectPath(ctx, cx, drawY, cardW, cardH, isEggy ? 15 : 14);
        ctx.fillStyle = isWrong
          ? 'rgba(255, 224, 228, 0.98)'
          : isSel
          ? (isEggy ? '#FFF6C8' : 'rgba(255, 249, 226, 0.98)')
          : isHint
          ? 'rgba(230, 252, 255, 0.98)'
          : (isEggy ? '#FFFFFF' : 'rgba(250, 248, 255, 0.93)');
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.lineWidth = isEggy ? 2.2 : (isSel ? 1.8 : 1.15);
        ctx.strokeStyle = isWrong ? '#E05268' : isSel ? (isEggy ? '#FFB628' : th.accent) : (isEggy ? '#FFFFFF' : th.rimMid);
        ctx.stroke();

        const gemColor = card.side === 'left' ? '#36C2E8' : th.accent;
        ctx.fillStyle = gemColor;
        if (isEggy && ui.drawRoundedFiveStar) {
          ui.drawRoundedFiveStar(ctx, cx + cardW * 0.5, drawY + 15, 7.2, 3.8);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(cx + cardW * 0.5, drawY + 8);
          ctx.lineTo(cx + cardW * 0.5 + 5.5, drawY + 15);
          ctx.lineTo(cx + cardW * 0.5, drawY + 22);
          ctx.lineTo(cx + cardW * 0.5 - 5.5, drawY + 15);
          ctx.closePath();
          ctx.fill();
        }

        ui.drawWrappedText(ctx, card.text, cx + cardW * 0.5, drawY + 30, cardW - 14, 17, {
          font: `700 ${cols === 3 ? 13 : 14.5}px "PingFang SC", sans-serif`,
          color: '#221E38',
          align: 'center',
          maxLines: 3
        });
        ctx.restore();

        hitZones.add(`card-${idx}`, cx, cy, cardW, cardH, () => this._tapCard(idx));
      });

      // 迷雾天气：开局 1 秒薄雾遮罩卡牌区后显现
      if (this.mistVeilTimer > 0) {
        const dur = (this.stageEvent && this.stageEvent.mistSeconds) || 1.0;
        const k = Math.min(1, this.mistVeilTimer / dur);
        const mistTop = boardY + padY;
        ctx.save();
        ctx.globalAlpha = Math.min(0.95, 0.35 + k * 0.65);
        ui.roundRectPath(ctx, 10, mistTop - 4, W - 20, Math.max(160, H - mistTop - 8), 16);
        ctx.fillStyle = '#E4E9F0';
        ctx.fill();
        ctx.font = '900 13px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#4B5568';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ui.t('迷雾缓缓散开中...（轻触可拨开）'), W * 0.5, mistTop + 80);
        ctx.restore();
        hitZones.add('match-mist-veil', 10, mistTop - 4, W - 20, Math.max(160, H - mistTop - 8), () => {
          this.mistVeilTimer = 0;
          if (this.app.audio) this.app.audio.playTap();
        });
      }

      // 柔和星尘散开粒子
      for (const sd of this.stardustScatter) {
        const a = Math.max(0, 1 - sd.life / sd.maxLife);
        ctx.save();
        ctx.globalAlpha = a * 0.9;
        ctx.fillStyle = sd.color;
        ctx.beginPath();
        ctx.arc(sd.x, sd.y, sd.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 全部配对完成：展示「星座小故事」卡片
      if (this.storyOverlay && !this.app.modals.activeModal) {
        ctx.save();
        ctx.fillStyle = 'rgba(18, 24, 46, 0.68)';
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
        hitZones.add('match-story-blocker', 0, 0, W, H, () => {});

        const pw = W - 40;
        const ph = 310;
        const px = 20;
        const py = (H - ph) * 0.5;
        ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);

        ctx.font = '900 18px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#321F13';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(ui.t(`星座点亮 · ${this.storyOverlay.name}`), W * 0.5, py + 16);

        ui.roundRectPath(ctx, px + 18, py + 48, pw - 36, 110, 14);
        ctx.fillStyle = '#1E2B4A';
        ctx.fill();
        this._renderConstellation(ctx, px + 26, py + 56, pw - 52, 94, true);

        ui.drawWrappedText(ctx, ui.t(this.storyOverlay.story), px + 22, py + 170, pw - 44, 19, {
          font: '800 12.5px "Songti SC", "PingFang SC", serif',
          color: '#3B2516',
          maxLines: 4
        });

        ui.drawGoldButton(ctx, W * 0.5 - 74, py + ph - 52, 148, 38, '收下星辉', { fontSize: 13.5 });
        hitZones.add('match-story-continue', W * 0.5 - 74, py + ph - 52, 148, 38, () => {
          this.storyOverlay = null;
          this._finish(true);
        });
      }

      if (this.eventBannerTimer > 0 && this.eventPresentation) {
        const ep = this.eventPresentation;
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.eventBannerTimer * 2.2);
        if (ep.isJunior) {
          const bw = 112;
          const bx = (W - bw) * 0.5;
          const by = bannerH - 44;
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
          const by = bannerH - 32;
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

      // 顶层跨区电弧与飞向小法师魔杖的魔力光球
      vfx.render(ctx);
    }
  }

  const exported = { AstrolabeMatchScene };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.astrolabeMatchScene = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
