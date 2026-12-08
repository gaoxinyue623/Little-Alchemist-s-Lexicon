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
  const { MagePuppetRig, OwlActor } = mods.actors || require('../actors/magePuppet');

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

      bridge.loadImage('assets/art/workshop-stage.jpg');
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
      this.hintsLeft = tierMeta.spellHints || 2;
      this.dragBottle = null;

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
      this.cauldronColor = '#68D39A';
      this.dragBottle = null;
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
      const answerStr = pz.tokens.join(pz.displayJoiner || '');

      storage.recordAnswer({
        question: {
          id: pz.id,
          subject: pz.subject,
          ageTier: this.ageTier,
          stem: `${pz.title || ''}${pz.hint ? ' (' + pz.hint + ')' : ''}`,
          answerText: answerStr,
          explanation: pz.explain || pz.explanation || '',
          options: []
        },
        isCorrect: ok,
        isReviewMode: false
      });

      if (ok) {
        this.status = 'solved';
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.correctCount++;
        const gain = 30 + this.combo * 6;
        this.score += gain;
        this.cauldronColor = '#FFE47A';

        this.mage.playCast();
        this.owl.cheer();
        camera.shake(5, 0.2);
        vfx.spawnBurst(this.cauldronZone.x, this.cauldronZone.y - 10, 'gold', 28);
        vfx.spawnFloatText(this.cauldronZone.x, this.cauldronZone.y - 48, `炼成! +${gain}`, '#FFE57F', 18);
        if (audio) audio.playHit();
      } else {
        this.status = 'wrong';
        this.combo = 0;
        this.cauldronColor = '#D95846';
        this.mage.playHit();
        camera.shake(6, 0.22);
        vfx.spawnFloatText(this.cauldronZone.x, this.cauldronZone.y - 40, '配方失衡，点击槽位调整', '#FF9E80', 14);
        if (audio) audio.playWrong();
      }
    }

    _nextOrFinish() {
      const { storage, audio } = this.app;
      if (this.idx + 1 < this.puzzles.length) {
        if (audio) audio.playTap();
        this._loadPuzzle(this.idx + 1);
        return;
      }

      const total = Math.max(1, this.puzzles.length);
      let stars = this.correctCount >= 1 ? 1 : 0;
      if (this.correctCount >= Math.ceil(total * 0.65)) stars = 2;
      if (this.correctCount >= total) stars = 3;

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

      if (audio) audio.playWin();
      this.app.modals.openSettlement({
        title: this.stageConfig ? `${this.stageConfig.code} ${this.stageConfig.name} 通关！` : '树屋魔药炼金圆满！',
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
            regionId: this.regionId,
            stageIndex: this.stageIndex,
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
      if (Math.hypot(dx, dy) > 8) {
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
      if (y < this.cauldronZone.y + 185) {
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

    update(dt) {
      this.mage.update(dt, this.app.vfx);
      this.owl.update(dt);
      if (this.owlBubbleTimer > 0) this.owlBubbleTimer = Math.max(0, this.owlBubbleTimer - dt);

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

      if (!ui.drawCoverImage(ctx, 'assets/art/workshop-stage.jpg', -6, -6, W + 12, stageH + 12, 0.5, 0.58)) {
        ctx.fillStyle = '#5A3E2B';
        ctx.fillRect(0, 0, W, stageH);
      }

      this.mage.x = 76;
      this.mage.y = stageH - 18;
      this.mage.render(ctx);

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

      // 锅体与锅耳
      ctx.save();
      ctx.fillStyle = '#4B3A33';
      ctx.strokeStyle = '#261811';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 铜金锅沿
      ui.roundRectPath(ctx, cx - 48, cy - 26, 96, 16, 8);
      ctx.fillStyle = '#D59F48';
      ctx.fill();
      ctx.stroke();

      // 翻涌彩色药液表面
      ctx.fillStyle = this.cauldronColor;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 18, 39, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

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

      // 顶部悬浮栏
      ui.drawWoodPlaque(ctx, 10, topY, 38, 38, 19);
      ui.drawIcon(ctx, 'assets/ui/wood-back.png', 18, topY + 8, 22, 22);
      hitZones.add('spell-back', 8, topY - 2, 44, 44, () => {
        if (this.app.audio) this.app.audio.playTap();
        if (this.regionId) {
          this.app.openRegionMap(this.regionId, { focusStage: this.stageIndex || 1 });
        } else {
          this.app.switchScene('world');
        }
      });

      ui.drawWoodPlaque(ctx, 56, topY + 3, 152, 32, 16, { dark: true });
      ctx.font = '900 11.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFF7E5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`配方 ${this.idx + 1}/${this.puzzles.length} · ${this.score}分`, 132, topY + 19);

      const hintTxt = this.hintsLeft > 0 ? `提示(${this.hintsLeft})` : '提示(12)';
      ui.drawGoldButton(ctx, W - 86, topY + 3, 76, 32, hintTxt, {
        fontSize: 11,
        pressed: hitZones.isPressed('spell-hint')
      });
      hitZones.add('spell-hint', W - 86, topY + 3, 76, 32, () => this._useHint());

      // ====== 2. 下半屏原木炼金操作台 ======
      const benchY = stageH;
      const benchH = H - benchY;
      const bgGrad = ctx.createLinearGradient(0, benchY, 0, H);
      bgGrad.addColorStop(0, '#C7996B');
      bgGrad.addColorStop(1, '#9E6F44');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, benchY, W, benchH);

      ctx.strokeStyle = '#3B2516';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, benchY);
      ctx.lineTo(W, benchY);
      ctx.stroke();

      const pz = this.puzzles[this.idx];
      if (!pz) return;

      // 配方线索羊皮纸
      ui.drawParchmentPanel(ctx, 14, benchY + 12, W - 28, 78, 14);
      ctx.font = '800 11px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#8A5B2E';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(pz.hint ? `提示：${pz.hint}（可拖拽药水入锅）` : '点击或将魔药瓶拖入上方坩埚', 26, benchY + 18);

      ui.drawWrappedText(ctx, pz.title || pz.prompt || '', 26, benchY + 38, W - 52, 19, {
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
        ui.roundRectPath(ctx, sx, slotY, slotW, slotH, 11);
        if (s) {
          ctx.fillStyle =
            this.status === 'solved' ? '#DDF6D8' : this.status === 'wrong' ? '#FADAD2' : '#FFF6DC';
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = this.status === 'wrong' ? '#A43524' : '#3B2516';
          ctx.stroke();

          const sLen = String(s.char).length;
          const slotFont = sLen >= 6 ? 11 : sLen >= 4 ? 13 : sLen >= 2 ? 15 : 18;
          ctx.font = `900 ${slotFont}px "Songti SC", "PingFang SC", serif`;
          ctx.fillStyle = '#2F1C0F';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(s.char, sx + slotW * 0.5, slotY + slotH * 0.5 + 1);
        } else {
          ctx.fillStyle = 'rgba(42, 24, 11, 0.38)';
          ctx.fill();
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#E7C274';
          ctx.stroke();
          ctx.restore();
        }

        hitZones.add(`slot-${i}`, sx, slotY, slotW, slotH, () => this._removeFromSlot(i));
      });

      // 木架魔药素材瓶阵列
      const shelfY = slotY + 64;
      const cols = Math.min(4, Math.max(3, Math.ceil(this.pool.length / 2)));
      const bGap = 10;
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

          ui.roundRectPath(ctx, bx, by + 3, bW, bH, 12);
          ctx.fillStyle = '#4A2E19';
          ctx.fill();

          ui.roundRectPath(ctx, bx, by, bW, bH, 12);
          ctx.fillStyle = '#FAF0DA';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = '#3B2516';
          ctx.stroke();

          ui.drawIcon(ctx, item.theme.icon, bx + (bW - 34) * 0.5, by + 6, 34, 34);

          const cLen = String(item.char).length;
          const bFont = cLen >= 7 ? 11 : cLen >= 4 ? 13 : 16;
          ctx.font = `900 ${bFont}px "Songti SC", "PingFang SC", serif`;
          ctx.fillStyle = '#2E1B0E';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(item.char, bx + bW * 0.5, by + 46);
        });
      }

      // 炼成后底部出现解析与【下一配方】按钮
      if (this.status === 'solved') {
        const barY = H - 72 - Math.max(8, runtime.safeBottom * 0.4);
        const ansStr = pz.tokens.join(pz.displayJoiner || '');
        ui.drawWoodPlaque(ctx, 14, barY, W - 28, 66, 14, { dark: true });
        ui.drawWrappedText(
          ctx,
          `炼成【${ansStr}】：${pz.explain || pz.explanation || ''}`,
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
        const tips = ['咕咕！按住药瓶拖进锅里试试~', '咕咕！点错槽位可点击取出哦', '咕咕！炼成配方有连击加成！'];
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
        ctx.fillText(this.owlBubble, bx + bw * 0.5, by + 11.5);
        ctx.restore();
      }

      vfx.render(ctx);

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

  const exported = { AlchemyWorkshopScene };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.alchemyWorkshopScene = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
