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
  const { MagePuppetRig } = mods.actors || require('../actors/magePuppet');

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
      bridge.loadImage('assets/art/sky-stage.jpg');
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
      this.timeLeft = tierMeta.matchSeconds || 60;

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
      if (this.wrongTimer > 0) return;
      const card = this.cards[idx];
      if (!card || card.matched || idx === this.firstIdx) return;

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
        vfx.spawnResonanceArc(rA.cx, rA.cy, rB.cx, rB.cy, muzzle.x, muzzle.y, () => {
          camera.shake(4, 0.14);
          vfx.spawnFloatText(this.mage.x + 28, this.mage.y - 90, `+${gain} 共鸣!`, '#9CF6FF', 16);
        });

        if (this.matchedPairs >= this.totalPairs) {
          setTimeout(() => this._finish(true), 520);
        }
      } else {
        this.combo = 0;
        this.wrongPair = [idxA, idxB];
        this.wrongTimer = 0.46;
        this.mage.playHit();
        camera.shake(4.5, 0.18);
        if (audio) audio.playWrong();
        bridge.vibrate(false);
      }
    }

    _finish(cleared) {
      if (this.app.modals.activeModal === 'settlement') return;
      const { storage, audio } = this.app;
      const timeBonus = cleared ? Math.round(this.timeLeft * 2) : 0;
      const finalScore = this.score + timeBonus;
      let stars = this.matchedPairs >= 2 ? 1 : 0;
      if (this.matchedPairs >= Math.ceil(this.totalPairs * 0.75)) stars = 2;
      if (cleared && this.timeLeft >= 10) stars = 3;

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

      if (audio) audio.playWin();
      this.app.modals.openSettlement({
        title: cleared
          ? (this.stageConfig ? `${this.stageConfig.code} ${this.stageConfig.name} 通关！` : '星盘棱晶全部共鸣！')
          : '星盘试炼时间到',
        stars,
        score: finalScore,
        correctCount: this.matchedPairs,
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
            regionId: this.regionId,
            stageIndex: this.stageIndex,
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
      if (this.matchedPairs < this.totalPairs && !this.app.modals.activeModal) {
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        if (this.timeLeft <= 0) {
          this._finish(false);
        }
      }
      this.mage.update(dt, this.app.vfx);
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

      if (!ui.drawCoverImage(ctx, 'assets/art/sky-stage.jpg', 0, 0, W, bannerH, 0.5, 0.36)) {
        ctx.fillStyle = '#CBE7F2';
        ctx.fillRect(0, 0, W, bannerH);
      }

      // 天空持续自转的双层星环与棱晶核
      const astX = W - 88;
      const astY = bannerH * 0.48;
      const ringTex = bridge.getTexture('assets/ui/prism-ring.png');
      const coreTex = bridge.getTexture('assets/ui/prism-core.png');
      if (ringTex && ringTex.loaded) {
        ctx.save();
        ctx.translate(astX, astY);
        ctx.rotate(this.time * (0.55 + this.astrolabeSpinBoost * 0.4));
        ctx.drawImage(ringTex.img, -54, -54, 108, 108);
        ctx.restore();
      }
      hitZones.add('match-astrolabe-tap', astX - 48, astY - 48, 96, 96, () => {
        this.astrolabeSpinBoost = 6.0;
        if (this.app.audio) this.app.audio.playTap();
        vfx.spawnBurst(astX, astY, 'cyan', 16);
        this.mage.playWin();
      });
      if (coreTex && coreTex.loaded) {
        ctx.save();
        ctx.translate(astX, astY + Math.sin(this.time * 2.5) * 4);
        ctx.drawImage(coreTex.img, -34, -34, 68, 68);
        ctx.restore();
      }

      // 浮岛崖边引导法术的小法师
      this.mage.x = 104;
      this.mage.y = bannerH - 14;
      this.mage.render(ctx);

      // 小法师魔杖向天空星环发射柔和持续充能光束
      const mz = this.mage.getMuzzleWorldPos();
      ctx.save();
      ctx.strokeStyle = 'rgba(130, 240, 255, 0.52)';
      ctx.lineWidth = 3 + Math.sin(this.time * 8) * 1;
      ctx.beginPath();
      ctx.moveTo(mz.x, mz.y);
      ctx.quadraticCurveTo((mz.x + astX) * 0.5, Math.min(mz.y, astY) - 24, astX, astY);
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      // 顶部悬浮控制栏
      ui.drawWoodPlaque(ctx, 10, topY, 38, 38, 19);
      ui.drawIcon(ctx, 'assets/ui/wood-back.png', 18, topY + 8, 22, 22);
      hitZones.add('match-back', 8, topY - 2, 44, 44, () => {
        if (this.app.audio) this.app.audio.playTap();
        if (this.regionId) {
          this.app.openRegionMap(this.regionId, { focusStage: this.stageIndex || 1 });
        } else {
          this.app.switchScene('world');
        }
      });

      ui.drawWoodPlaque(ctx, 56, topY + 3, 146, 32, 16, { dark: true });
      ctx.font = '900 11.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFF7E5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`共鸣 ${this.matchedPairs}/${this.totalPairs} · ${this.score}分`, 129, topY + 19);

      ui.drawWoodPlaque(ctx, W - 154, topY + 3, 68, 32, 16, { dark: true });
      ui.drawIcon(ctx, 'assets/ui/hourglass.png', W - 146, topY + 10, 16, 16);
      ctx.fillStyle = '#FFE89E';
      ctx.textAlign = 'left';
      ctx.fillText(`${Math.ceil(this.timeLeft)}s`, W - 126, topY + 19.5);

      ui.drawGoldButton(ctx, W - 80, topY + 3, 70, 32, '星轨(10)', {
        fontSize: 11,
        pressed: hitZones.isPressed('match-hint')
      });
      hitZones.add('match-hint', W - 80, topY + 3, 70, 32, () => this._triggerHint());

      // ====== 2. 下半屏石刻星盘阵列 ======
      const boardY = bannerH;
      const boardH = H - boardY;
      const bgGrad = ctx.createLinearGradient(0, boardY, 0, H);
      bgGrad.addColorStop(0, '#EFE6D4');
      bgGrad.addColorStop(1, '#DCD0B6');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, boardY, W, boardH);

      ctx.strokeStyle = '#3B2516';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, boardY);
      ctx.lineTo(W, boardY);
      ctx.stroke();

      // 石盘底层金色几何星轨装饰环
      ctx.save();
      ctx.strokeStyle = 'rgba(212, 168, 86, 0.35)';
      ctx.lineWidth = 1.6;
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
          ctx.shadowColor = isHint ? 'rgba(92, 228, 250, 0.95)' : 'rgba(255, 210, 76, 0.95)';
          ctx.shadowBlur = 14;
        }

        ui.roundRectPath(ctx, cx, cy + 3, cardW, cardH, 13);
        ctx.fillStyle = '#75634B';
        ctx.fill();

        const drawY = isSel ? cy - 2 : cy;
        ui.roundRectPath(ctx, cx, drawY, cardW, cardH, 13);
        ctx.fillStyle = isWrong ? '#FBE0D8' : isSel ? '#FFF7D6' : isHint ? '#E5FBFF' : '#FAF3E4';
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = isWrong ? '#A13422' : '#4A3120';
        ctx.stroke();

        // 顶部小棱晶徽记
        const gemColor = card.side === 'left' ? '#4CB8D4' : '#E59F3C';
        ctx.fillStyle = gemColor;
        ctx.beginPath();
        ctx.moveTo(cx + cardW * 0.5, drawY + 8);
        ctx.lineTo(cx + cardW * 0.5 + 6, drawY + 16);
        ctx.lineTo(cx + cardW * 0.5, drawY + 24);
        ctx.lineTo(cx + cardW * 0.5 - 6, drawY + 16);
        ctx.closePath();
        ctx.fill();

        ui.drawWrappedText(ctx, card.text, cx + cardW * 0.5, drawY + 32, cardW - 14, 17, {
          font: `900 ${cols === 3 ? 13 : 14.5}px "Songti SC", "PingFang SC", serif`,
          color: '#321F13',
          align: 'center',
          maxLines: 3
        });
        ctx.restore();

        hitZones.add(`card-${idx}`, cx, cy, cardW, cardH, () => this._tapCard(idx));
      });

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
