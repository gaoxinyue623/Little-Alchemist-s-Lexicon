/**
 * 试炼关卡 4：思维试炼殿 (MindTrialScene)
 * - 统一承载三大经典儿童/青少年思维训练玩法：
 *   1. 魔法数独 (sudoku)：4x4 / 6x6 逻辑推演，行/列/宫不重复
 *   2. 星辰舒尔特方格 (schulte)：3x3 / 4x4 / 5x5 专注力与视觉广度训练
 *   3. 星轨记忆阵 (memory_matrix)：3x3 / 4x4 空间工作记忆矩阵
 * - 完整融入分龄难度、星辉祝福/迷雾天气事件、小法师骨骼演出、猫头鹰暖心提示与 5 秒结算小剧场
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const bridge = mods.bridge || require('../platform/bridge');
  const ui = mods.storybookUi || require('../ui/storybookUi');
  const mindPuzzles = mods.mindPuzzles || require('../../utils/mindPuzzles');
  const { MagePuppetRig, OwlActor } = mods.actors || require('../actors/magePuppet');
  const stageEventCfg = mods.stageEventConfig || require('../../data/stageEventConfig');

  class MindTrialScene {
    constructor(app) {
      this.app = app;
      this.mage = new MagePuppetRig('girl');
      this.mage.scale = 0.34;
      this.owl = new OwlActor();
      this.time = 0;

      this.puzzleKind = 'sudoku';
      this.puzzle = null;
      this.subject = 'math';
      this.ageTier = 'junior';
      this.regionId = null;
      this.stageIndex = null;
      this.stageConfig = null;

      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.correctCount = 0;
      this.mistakeCount = 0;
      this.playerMaxHp = 3;
      this.playerHp = 3;
      this.timeLeft = 90;
      this.elapsedSec = 0;
      this.finished = false;
      this.owlLine = '';
      this.owlTimer = 0;
      this.flashError = null; // { cells: [{r,c}], timer }
      this.blessingReady = false;
      this.mistVeilTimer = 0;
      this.eventBannerTimer = 0;
      this.eventPresentation = null;
      this.lastTickSec = 11;

      // 数独专属状态
      this.selCell = null; // { r, c }

      // 舒尔特方格专属状态
      this.schulteRoundIdx = 0;
      this.schulteNextNum = 1;
      this.schulteGrace = 0;

      // 记忆矩阵专属状态
      this.memRoundIdx = 0;
      this.memPhase = 'preview'; // 'preview' | 'recall' | 'clear_pause'
      this.memPhaseTimer = 0;
      this.memFound = new Set();
      this.memWrong = new Set();

      // 符文密码阵专属状态
      this.cipherRoundIdx = 0;
      this.cipherWrongSet = new Set();

      bridge.loadImage('assets/art/sky-stage.jpg');
    }

    enter(params = {}) {
      const { storage, audio, camera, vfx } = this.app;
      const profile = storage.loadProfile();
      this.subject = params.subject || profile.selectedSubject || 'math';
      this.ageTier = params.ageTier || profile.ageTier || 'junior';
      this.regionId = params.regionId || null;
      this.stageIndex = params.stageIndex || null;
      this.stageConfig = params.stageConfig || null;
      this.puzzleKind = params.questionStyle || (this.stageConfig && this.stageConfig.questionStyle) || 'sudoku';

      this.mage.setGender(profile.gender);
      this.mage.setFacing(1);
      this.owl.cheerTimer = 0;

      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.correctCount = 0;
      this.mistakeCount = 0;
      this.playerMaxHp = profile.playerMaxHp || 3;
      this.playerHp = this.playerMaxHp;
      this.elapsedSec = 0;
      this.finished = false;
      this.flashError = null;
      this.lastTickSec = 11;

      if (this.puzzleKind === 'schulte') {
        this.puzzle = mindPuzzles.generateSchulte(this.ageTier);
        this.schulteRoundIdx = 0;
        this.schulteNextNum = 1;
        this.schulteGrace = this.ageTier === 'junior' ? 2 : 0;
        this._sayOwl(this.ageTier === 'junior' ? '按 1 到 9 顺序点亮星星！' : '按数字从小到大依次点亮！', 3.4);
      } else if (this.puzzleKind === 'memory_matrix') {
        this.puzzle = mindPuzzles.generateMemoryMatrix(this.ageTier);
        this.memRoundIdx = 0;
        this._startMemoryRound(0);
      } else if (this.puzzleKind === 'magic_square') {
        this.puzzle = mindPuzzles.generateMagicSquare(this.ageTier);
        this.selCell = this._findFirstEmptyCell();
        this._sayOwl(`让每行每列相加都等于 ${this.puzzle.targetSum} 吧！`, 3.6);
      } else if (this.puzzleKind === 'pattern_cipher') {
        this.puzzle = mindPuzzles.generatePatternCipher(this.ageTier);
        this.cipherRoundIdx = 0;
        this.cipherWrongSet = new Set();
        this._sayOwl(this.puzzle.rounds[0].clue, 3.8);
      } else {
        this.puzzleKind = 'sudoku';
        this.puzzle = mindPuzzles.generateSudoku(this.ageTier);
        this.selCell = this._findFirstEmptyCell();
        this._sayOwl(
          this.ageTier === 'junior' ? '每行每列和每个小宫格不重复哦！' : '每行、每列、每宫数字不重复，点空格填入！',
          3.8
        );
      }

      this.timeLeft = this.puzzle.timeLimit || 90;

      // 60 关轻量随机变化（迷雾天气 / 星辉祝福）
      this.stageEvent = params.stageEvent || null;
      this.eventPresentation =
        this.stageEvent && this.stageEvent.id !== 'lost_lantern'
          ? stageEventCfg.getEventPresentation(this.stageEvent, this.ageTier)
          : null;
      this.eventBannerTimer = this.eventPresentation ? 2.8 : 0;
      this.mistVeilTimer =
        this.stageEvent && this.stageEvent.id === 'mist_weather' ? this.stageEvent.mistSeconds || 1.0 : 0;
      this.blessingReady = Boolean(this.stageEvent && this.stageEvent.id === 'star_blessing');

      if (this.eventPresentation && this.eventPresentation.isJunior && this.eventPresentation.voice && audio && audio.speakPraise) {
        audio.speakPraise(this.eventPresentation.voice);
      }

      camera.reset();
      vfx.clear();
      if (audio) audio.playBgm('workshop');
    }

    _sayOwl(text, sec = 2.6) {
      this.owlLine = text;
      this.owlTimer = sec;
      if (this.ageTier === 'junior' && this.app.audio && this.app.audio.speakPraise) {
        this.app.audio.speakPraise(text);
      }
    }

    _findFirstEmptyCell() {
      if (!this.puzzle || (this.puzzle.kind !== 'sudoku' && this.puzzle.kind !== 'magic_square')) return null;
      for (let r = 0; r < this.puzzle.size; r++) {
        for (let c = 0; c < this.puzzle.size; c++) {
          if (!this.puzzle.fixed[r][c] && this.puzzle.grid[r][c] === 0) {
            return { r, c };
          }
        }
      }
      return null;
    }

    _countSudokuEmpty() {
      if (!this.puzzle || (this.puzzle.kind !== 'sudoku' && this.puzzle.kind !== 'magic_square')) return 0;
      let n = 0;
      for (let r = 0; r < this.puzzle.size; r++) {
        for (let c = 0; c < this.puzzle.size; c++) {
          if (this.puzzle.grid[r][c] === 0) n++;
        }
      }
      return n;
    }

    _startMemoryRound(roundIdx) {
      this.memRoundIdx = roundIdx;
      this.memPhase = 'preview';
      this.memPhaseTimer = this.puzzle.previewSec || 2.3;
      this.memFound = new Set();
      this.memWrong = new Set();
      const rd = this.puzzle.rounds[roundIdx];
      this._sayOwl(`第 ${roundIdx + 1}/${this.puzzle.rounds.length} 轮：记住 ${rd.count} 颗星石位置！`, 2.4);
    }

    _applyMistake(msg, cells) {
      const { audio } = this.app;
      this.combo = 0;
      this.mistakeCount += 1;
      if (cells && cells.length) {
        this.flashError = { cells, timer: 0.75 };
      }
      this.mage.playHit();
      if (audio) audio.playWrong();
      if (this.blessingReady) {
        this.blessingReady = false;
        this._sayOwl('星辉祝福护住了你，这次不扣心哦！', 2.4);
        return;
      }
      this.playerHp = Math.max(0, this.playerHp - 1);
      this._sayOwl(msg, 2.4);
      if (this.playerHp <= 0) {
        this._finish(false);
      }
    }

    _applyCorrect(fxX, fxY, pts) {
      const { audio, vfx } = this.app;
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.correctCount += 1;
      this.score += pts + Math.min(20, this.combo * 3);
      this.mage.playCast();
      if (this.combo >= 5 && this.combo % 5 === 0) {
        this.owl.cheer();
        this._sayOwl(`连续 ${this.combo} 步精准推演，太厉害了！`, 2.0);
      }
      if (vfx && fxX != null) {
        vfx.spawnBurst(fxX, fxY, 'gold', 10);
      }
      if (audio) audio.playMatch();
    }

    _inputSudokuDigit(val, boardCx, boardCy) {
      if (this.finished || this.puzzleKind !== 'sudoku' || !this.selCell) return;
      const { r, c } = this.selCell;
      const pz = this.puzzle;
      if (pz.fixed[r][c]) return;

      if (val === 0) {
        pz.grid[r][c] = 0;
        if (this.app.audio) this.app.audio.playTap();
        return;
      }

      const expected = pz.solution[r][c];
      if (val === expected) {
        pz.grid[r][c] = val;
        this._applyCorrect(boardCx, boardCy, 25);
        const nextEmpty = this._findFirstEmptyCell();
        this.selCell = nextEmpty;
        if (!nextEmpty) {
          this.owl.cheer();
          this._finish(true);
        }
      } else {
        const conflicts = mindPuzzles.findSudokuConflicts(pz.grid, pz.size, pz.boxR, pz.boxC, r, c, val);
        const cells = [{ r, c }].concat(conflicts);
        const msg =
          conflicts.length > 0
            ? '这一行、这一列或这一宫已经有这个数字啦'
            : '再仔细推演一下，换个数字试试看';
        this._applyMistake(msg, cells);
      }
    }

    _tapSchulteCell(idx, cellCx, cellCy) {
      if (this.finished || this.puzzleKind !== 'schulte') return;
      const pz = this.puzzle;
      const board = pz.boards[this.schulteRoundIdx];
      const val = board[idx];
      if (val < this.schulteNextNum) return;

      if (val === this.schulteNextNum) {
        this.schulteNextNum += 1;
        this._applyCorrect(cellCx, cellCy, 18);
        if (this.schulteNextNum > pz.totalPerRound) {
          if (this.schulteRoundIdx + 1 < pz.rounds) {
            this.schulteRoundIdx += 1;
            this.schulteNextNum = 1;
            this.owl.cheer();
            this._sayOwl(`第 ${this.schulteRoundIdx + 1} 轮开始！继续从 1 点起！`, 2.4);
          } else {
            this.owl.cheer();
            this._finish(true);
          }
        }
      } else {
        const r = Math.floor(idx / pz.size);
        const c = idx % pz.size;
        if (this.schulteGrace > 0) {
          this.schulteGrace -= 1;
          this.flashError = { cells: [{ r, c }], timer: 0.55 };
          if (this.app.audio) this.app.audio.playWrong();
          this._sayOwl(`先找数字 ${this.schulteNextNum} 哦！`, 1.8);
        } else {
          this._applyMistake(`下一个要找的是 ${this.schulteNextNum} 哦`, [{ r, c }]);
        }
      }
    }

    _tapMemoryCell(idx, cellCx, cellCy) {
      if (this.finished || this.puzzleKind !== 'memory_matrix' || this.memPhase !== 'recall') return;
      if (this.memFound.has(idx) || this.memWrong.has(idx)) return;
      const pz = this.puzzle;
      const rd = pz.rounds[this.memRoundIdx];
      const isTarget = rd.targets.indexOf(idx) !== -1;

      if (isTarget) {
        this.memFound.add(idx);
        this._applyCorrect(cellCx, cellCy, 24);
        if (this.memFound.size >= rd.count) {
          if (this.memRoundIdx + 1 < pz.rounds.length) {
            this.memPhase = 'clear_pause';
            this.memPhaseTimer = 0.85;
            this.owl.cheer();
            this._sayOwl('记忆精准！准备下一轮星阵！', 1.2);
          } else {
            this.owl.cheer();
            this._finish(true);
          }
        }
      } else {
        this.memWrong.add(idx);
        const r = Math.floor(idx / pz.size);
        const c = idx % pz.size;
        this._applyMistake('这颗星石刚才没有亮起哦，再想想', [{ r, c }]);
      }
    }

    _tapMagicSquareKey(val, fxX, fxY) {
      if (this.finished || this.puzzleKind !== 'magic_square' || !this.selCell) return;
      const { r, c } = this.selCell;
      const pz = this.puzzle;
      if (pz.fixed[r][c]) return;
      if (val === pz.solution[r][c]) {
        pz.grid[r][c] = val;
        this._applyCorrect(fxX, fxY, 26);
        const nextEmpty = this._findFirstEmptyCell();
        this.selCell = nextEmpty;
        if (!nextEmpty) {
          this.owl.cheer();
          this._finish(true);
        }
      } else {
        this._applyMistake(`想让这一行和这一列凑齐 ${pz.targetSum}，换颗星石试试`, [{ r, c }]);
      }
    }

    _tapCipherOption(optIdx, fxX, fxY) {
      if (this.finished || this.puzzleKind !== 'pattern_cipher') return;
      if (this.cipherWrongSet.has(optIdx)) return;
      const pz = this.puzzle;
      const rd = pz.rounds[this.cipherRoundIdx];
      const picked = rd.options[optIdx];
      const ans = rd.answer;
      if (picked && picked.shape === ans.shape && picked.num === ans.num) {
        this._applyCorrect(fxX, fxY, 30);
        if (this.cipherRoundIdx + 1 < pz.rounds.length) {
          this.cipherRoundIdx += 1;
          this.cipherWrongSet = new Set();
          this.owl.cheer();
          this._sayOwl(pz.rounds[this.cipherRoundIdx].clue, 3.6);
        } else {
          this.owl.cheer();
          this._finish(true);
        }
      } else {
        this.cipherWrongSet.add(optIdx);
        this._applyMistake('同时核对徽章形状周期与数字差值规律哦', []);
      }
    }

    _triggerHint() {
      if (this.finished) return;
      const { storage, audio } = this.app;
      if (this.puzzleKind === 'sudoku' || this.puzzleKind === 'magic_square') {
        const cell = this.selCell || this._findFirstEmptyCell();
        if (!cell) return;
        const res = storage.spendCoins(10);
        if (!res.ok) {
          this.app.showToast('需 10 魔力水晶启动星轨推演提示');
          return;
        }
        const pz = this.puzzle;
        pz.grid[cell.r][cell.c] = pz.solution[cell.r][cell.c];
        this.correctCount += 1;
        this.selCell = this._findFirstEmptyCell();
        if (audio) audio.playMatch();
        this._sayOwl(`星轨帮你填出了 ${pz.solution[cell.r][cell.c]}！`, 2.0);
        if (!this.selCell) this._finish(true);
      } else if (this.puzzleKind === 'pattern_cipher') {
        const res = storage.spendCoins(10);
        if (!res.ok) {
          this.app.showToast('需 10 魔力水晶启动密码提示');
          return;
        }
        const rd = this.puzzle.rounds[this.cipherRoundIdx];
        if (audio) audio.playTap();
        this._sayOwl(`阵眼提示：徽章是【${rd.answer.shapeName}】！`, 2.6);
      } else if (this.puzzleKind === 'memory_matrix' && this.memPhase === 'recall') {
        const res = storage.spendCoins(10);
        if (!res.ok) {
          this.app.showToast('需 10 魔力水晶重现星轨记忆');
          return;
        }
        this.memPhase = 'preview';
        this.memPhaseTimer = 1.4;
        if (audio) audio.playTap();
        this._sayOwl('星轨再次亮起，快记住位置！', 1.6);
      } else if (this.puzzleKind === 'schulte') {
        this.app.showToast(`当前请寻找数字 ${this.schulteNextNum}`, 1.4);
      }
    }

    _finish(cleared) {
      if (this.finished || this.app.modals.activeModal === 'settlement') return;
      this.finished = true;
      const { storage, audio } = this.app;
      const timeBonus = cleared ? Math.round(this.timeLeft * 2) : 0;
      const finalScore = this.score + timeBonus;

      let stars = cleared && this.playerHp > 0 ? 1 : 0;
      if (cleared && this.playerHp >= 2) stars = 2;
      if (cleared && this.playerHp >= this.playerMaxHp && this.timeLeft >= 12) stars = 3;
      else if (cleared && this.mistakeCount <= 1 && this.timeLeft >= 15) stars = 3;

      const settlement = storage.settleGameSession({
        mode: 'mind',
        ageTier: this.ageTier,
        score: finalScore,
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
        if (cleared) audio.playVictory();
        else audio.playWrong();
      }

      const modeTitle =
        this.puzzleKind === 'schulte'
          ? `舒尔特专注阵完成（用时 ${this.elapsedSec.toFixed(1)} 秒）`
          : this.puzzleKind === 'memory_matrix'
          ? '星轨记忆矩阵全数复原！'
          : this.puzzleKind === 'magic_square'
          ? '洛书星盘等和阵圆满贯通！'
          : this.puzzleKind === 'pattern_cipher'
          ? '秘卷符文密码阵全数破译！'
          : '魔法数独逻辑破阵成功！';

      this.app.modals.openSettlement({
        title: cleared
          ? this.stageConfig
            ? `${this.stageConfig.code} ${this.stageConfig.name} 通关！`
            : modeTitle
          : '思维试炼暂告一段落',
        stars,
        mode: 'mind',
        bossKind: (this.stageConfig && this.stageConfig.bossType) || 'crystal_drake',
        bossName: (this.stageConfig && this.stageConfig.bossName) || '思维守卫',
        nearMiss:
          stars === 0
            ? {
                prompt:
                  this.puzzleKind === 'schulte'
                    ? `本次已按顺序点亮到数字 ${Math.max(1, this.schulteNextNum - 1)}`
                    : this.puzzleKind === 'memory_matrix'
                    ? `已完成第 ${this.memRoundIdx + 1} 轮中的 ${this.memFound.size} 颗星石`
                    : `仅剩 ${this._countSudokuEmpty()} 个空格就破阵啦`,
                answer: '放慢呼吸再试一次',
                explain: '专注观察规律，逻辑与记忆会越练越敏锐！',
                detail: `本次连击 ${this.maxCombo} · 用时 ${this.elapsedSec.toFixed(1)} 秒`
              }
            : null,
        score: finalScore,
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
            : this.app.startTrial('mind', {
                subject: this.subject,
                ageTier: this.ageTier,
                questionStyle: this.puzzleKind
              }),
        onReturnMap: () => {
          if (this.regionId) {
            this.app.openRegionMap(this.regionId, {
              focusStage: stars >= 1 && this.stageIndex ? this.stageIndex + 1 : this.stageIndex,
              walkFromStage: this.stageIndex
            });
          } else {
            this.app.switchScene('world');
          }
        }
      });
    }

    update(dt) {
      this.time += dt;
      this.mage.update(dt, this.app.vfx);
      this.owl.update(dt);

      if (this.owlTimer > 0) this.owlTimer = Math.max(0, this.owlTimer - dt);
      if (this.eventBannerTimer > 0) this.eventBannerTimer = Math.max(0, this.eventBannerTimer - dt);
      if (this.mistVeilTimer > 0) this.mistVeilTimer = Math.max(0, this.mistVeilTimer - dt);
      if (this.flashError) {
        this.flashError.timer -= dt;
        if (this.flashError.timer <= 0) this.flashError = null;
      }

      if (this.finished || this.app.modals.activeModal) return;

      this.elapsedSec += dt;
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      const secCeil = Math.ceil(this.timeLeft);
      if (secCeil <= 10 && secCeil > 0 && secCeil < this.lastTickSec) {
        this.lastTickSec = secCeil;
        if (this.app.audio && this.app.audio.playTick) this.app.audio.playTick(secCeil <= 4);
      }
      if (this.timeLeft <= 0) {
        this._finish(false);
        return;
      }

      if (this.puzzleKind === 'memory_matrix') {
        if (this.memPhase === 'preview') {
          this.memPhaseTimer -= dt;
          if (this.memPhaseTimer <= 0) {
            this.memPhase = 'recall';
            this._sayOwl('星光隐去了，快点亮刚才的星石吧！', 2.2);
          }
        } else if (this.memPhase === 'clear_pause') {
          this.memPhaseTimer -= dt;
          if (this.memPhaseTimer <= 0) {
            this._startMemoryRound(this.memRoundIdx + 1);
          }
        }
      }
    }

    render(ctx, hitZones) {
      const { runtime, vfx } = this.app;
      const W = runtime.width;
      const H = runtime.height;
      const topY = runtime.safeTop;
      const pz = this.puzzle;

      // ====== 1. 背景与顶部氛围 ======
      if (!ui.drawCoverImage(ctx, 'assets/art/sky-stage.jpg', 0, 0, W, H, 0.5, 0.3)) {
        ctx.fillStyle = '#2B3A52';
        ctx.fillRect(0, 0, W, H);
      }
      const shade = ctx.createLinearGradient(0, 0, 0, H);
      shade.addColorStop(0, 'rgba(26, 30, 52, 0.34)');
      shade.addColorStop(0.45, 'rgba(30, 26, 44, 0.42)');
      shade.addColorStop(1, 'rgba(28, 20, 14, 0.72)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, W, H);

      // ====== 2. 顶部 HUD ======
      ui.drawWoodPlaque(ctx, 10, topY, 38, 38, 19);
      ui.drawIcon(ctx, 'assets/ui/wood-back.png', 18, topY + 8, 22, 22);
      hitZones.add('mind-back', 8, topY - 2, 44, 44, () => {
        if (this.app.audio) this.app.audio.playTap();
        if (this.regionId) this.app.openRegionMap(this.regionId, { focusStage: this.stageIndex });
        else this.app.switchScene('world');
      });

      const titleTxt = this.stageConfig
        ? `${this.stageConfig.code} ${this.stageConfig.name}`
        : (pz && pz.label) || '思维试炼';
      ui.drawWoodPlaque(ctx, 54, topY + 1, W - 150, 36, 16, { dark: true });
      ctx.font = '900 13px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFF6E0';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(titleTxt, 66, topY + 19.5);

      const urgent = this.timeLeft <= 10;
      ui.drawWoodPlaque(ctx, W - 90, topY + 1, 80, 36, 16, { dark: true });
      ui.drawIcon(ctx, 'assets/ui/hourglass.png', W - 82, topY + 10, 18, 18);
      ctx.font = '900 13px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = urgent ? '#FF9C8A' : '#FFE89B';
      ctx.textAlign = 'left';
      ctx.fillText(`${Math.ceil(this.timeLeft)}s`, W - 60, topY + 19.5);

      // 第二行：护心值 + 玩法副标题 + 星轨提示按钮
      const row2Y = topY + 44;
      ui.roundRectPath(ctx, 14, row2Y, 108, 26, 13);
      ctx.fillStyle = 'rgba(42, 28, 18, 0.78)';
      ctx.fill();
      ctx.font = '900 11px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFD99E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`护心 ${this.playerHp}/${this.playerMaxHp}${this.blessingReady ? ' · 祝福' : ''}`, 68, row2Y + 13.5);

      const subLabel = (pz && pz.label) || '思维试炼';
      ctx.font = '900 11.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFF3D1';
      ctx.textAlign = 'center';
      ctx.fillText(subLabel, W * 0.5, row2Y + 13.5);

      const hintLabel = this.puzzleKind === 'schulte' ? `找数字 ${this.schulteNextNum}` : '提示 10晶';
      ui.drawGoldButton(ctx, W - 92, row2Y, 80, 26, hintLabel, { fontSize: 10.5, r: 12 });
      hitZones.add('mind-hint', W - 92, row2Y, 80, 26, () => this._triggerHint());

      // ====== 3. 小法师 + 猫头鹰演出与状态条 ======
      const stageBandY = row2Y + 34;
      this.mage.x = 58;
      this.mage.y = stageBandY + 64;
      this.mage.render(ctx);

      this.owl.x = W - 52;
      this.owl.y = stageBandY + 38;
      this.owl.render(ctx);

      // 中央目标状态牌
      const statusW = W - 156;
      const statusX = (W - statusW) * 0.5;
      ui.drawParchmentPanel(ctx, statusX, stageBandY + 4, statusW, 64, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (this.puzzleKind === 'schulte') {
        ctx.font = '900 17px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#8A3B12';
        ctx.fillText(`寻找数字：${this.schulteNextNum}`, W * 0.5, stageBandY + 26);
        ctx.font = '800 11px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#5A3E24';
        ctx.fillText(
          `第 ${this.schulteRoundIdx + 1}/${pz.rounds} 轮 · 用时 ${this.elapsedSec.toFixed(1)}s`,
          W * 0.5,
          stageBandY + 50
        );
      } else if (this.puzzleKind === 'memory_matrix') {
        const rd = pz.rounds[this.memRoundIdx];
        const head =
          this.memPhase === 'preview'
            ? `铭记星石 (${this.memPhaseTimer.toFixed(1)}s)`
            : `还原星石 ${this.memFound.size}/${rd.count}`;
        ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = this.memPhase === 'preview' ? '#245E8C' : '#6A3812';
        ctx.fillText(head, W * 0.5, stageBandY + 26);
        ctx.font = '800 11px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#5A3E24';
        ctx.fillText(`第 ${this.memRoundIdx + 1}/${pz.rounds.length} 轮 · 连击 ${this.combo}`, W * 0.5, stageBandY + 50);
      } else if (this.puzzleKind === 'magic_square') {
        const rem = this._countSudokuEmpty();
        ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#4B2A12';
        ctx.fillText(`洛书等和目标：每行/每列 = ${pz.targetSum}`, W * 0.5, stageBandY + 26);
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#6A4A2E';
        ctx.fillText(`剩余阵眼 ${rem} 格 · 填满后珠灯亮起即达标`, W * 0.5, stageBandY + 50);
      } else if (this.puzzleKind === 'pattern_cipher') {
        ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#5C2C6E';
        ctx.fillText(`符文破译 第 ${this.cipherRoundIdx + 1}/${pz.rounds.length} 卷`, W * 0.5, stageBandY + 26);
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#6A4A2E';
        ctx.fillText(`观察徽章图案与数字规律，选出第 6 枚阵眼`, W * 0.5, stageBandY + 50);
      } else {
        const rem = this._countSudokuEmpty();
        ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#4B2A12';
        ctx.fillText(`剩余空格：${rem} 格`, W * 0.5, stageBandY + 26);
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#6A4A2E';
        ctx.fillText(`每行 / 每列 / 每宫 1~${pz.size} 不重复`, W * 0.5, stageBandY + 50);
      }

      // 猫头鹰暖心短句条
      const tipY = stageBandY + 76;
      if (this.owlLine) {
        ui.roundRectPath(ctx, 18, tipY, W - 36, 26, 13);
        ctx.fillStyle = 'rgba(46, 32, 20, 0.84)';
        ctx.fill();
        ctx.font = '800 11px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#FFF2C8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`猫头鹰：${this.owlLine}`, W * 0.5, tipY + 13.5);
      }

      // ====== 4. 棋盘主区域 ======
      const boardTop = tipY + 34;
      const hasBottomPad = this.puzzleKind === 'sudoku' || this.puzzleKind === 'magic_square' || this.puzzleKind === 'pattern_cipher';
      const keypadReserve = hasBottomPad ? 96 + runtime.safeBottom * 0.4 : 36 + runtime.safeBottom * 0.4;
      const availH = Math.max(220, H - boardTop - keypadReserve);
      const boardSize = Math.min(W - 36, availH, 336);
      const boardX = (W - boardSize) * 0.5;
      const boardY = boardTop + Math.max(0, (availH - boardSize) * 0.35);

      ui.drawParchmentPanel(ctx, boardX - 10, boardY - 10, boardSize + 20, boardSize + 20, 18);

      if (this.puzzleKind === 'sudoku') {
        this._renderSudokuBoard(ctx, hitZones, boardX, boardY, boardSize, W, H);
      } else if (this.puzzleKind === 'schulte') {
        this._renderSchulteBoard(ctx, hitZones, boardX, boardY, boardSize);
      } else if (this.puzzleKind === 'magic_square') {
        this._renderMagicSquareBoard(ctx, hitZones, boardX, boardY, boardSize, W, H);
      } else if (this.puzzleKind === 'pattern_cipher') {
        this._renderPatternCipherBoard(ctx, hitZones, boardX, boardY, boardSize, W, H);
      } else {
        this._renderMemoryBoard(ctx, hitZones, boardX, boardY, boardSize);
      }

      // 迷雾天气轻遮罩（前 1 秒淡散）
      if (this.mistVeilTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.78, this.mistVeilTimer * 0.8);
        ui.roundRectPath(ctx, boardX - 10, boardY - 10, boardSize + 20, boardSize + 20, 18);
        ctx.fillStyle = '#DCE4EC';
        ctx.fill();
        ctx.fillStyle = '#435366';
        ctx.font = '900 14px "Songti SC", "PingFang SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('迷雾正在散开...', W * 0.5, boardY + boardSize * 0.5);
        ctx.restore();
      }

      vfx.render(ctx);
    }

    _isFlashingCell(r, c) {
      if (!this.flashError) return false;
      return this.flashError.cells.some((p) => p.r === r && p.c === c);
    }

    _renderSudokuBoard(ctx, hitZones, bx, by, sizePx, W, H) {
      const pz = this.puzzle;
      const n = pz.size;
      const cellPx = sizePx / n;
      const sel = this.selCell;

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cx = bx + c * cellPx;
          const cy = by + r * cellPx;
          const isFixed = pz.fixed[r][c];
          const isSel = sel && sel.r === r && sel.c === c;
          const sameLineOrBox =
            sel &&
            (sel.r === r ||
              sel.c === c ||
              (Math.floor(sel.r / pz.boxR) === Math.floor(r / pz.boxR) &&
                Math.floor(sel.c / pz.boxC) === Math.floor(c / pz.boxC)));
          const isErr = this._isFlashingCell(r, c);

          ctx.fillStyle = isErr
            ? 'rgba(232, 118, 96, 0.58)'
            : isSel
            ? '#FFF0B8'
            : isFixed
            ? '#EBDCBD'
            : sameLineOrBox
            ? '#FAF0D6'
            : '#FFFDF6';
          ctx.fillRect(cx + 1, cy + 1, cellPx - 2, cellPx - 2);

          if (isSel) {
            ctx.strokeStyle = '#D6891F';
            ctx.lineWidth = 3;
            ctx.strokeRect(cx + 2, cy + 2, cellPx - 4, cellPx - 4);
          }

          const val = pz.grid[r][c];
          if (val > 0) {
            ctx.font = `900 ${Math.round(cellPx * 0.48)}px "Songti SC", "PingFang SC", serif`;
            ctx.fillStyle = isFixed ? '#3A2414' : '#256B8A';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(val), cx + cellPx * 0.5, cy + cellPx * 0.52);
          }

          if (!isFixed) {
            hitZones.add(`sudoku-cell-${r}-${c}`, cx, cy, cellPx, cellPx, () => {
              if (this.app.audio) this.app.audio.playTap();
              this.selCell = { r, c };
            });
          }
        }
      }

      // 细网格线 + 粗宫格线
      ctx.save();
      for (let i = 0; i <= n; i++) {
        const thickH = i % pz.boxR === 0;
        ctx.strokeStyle = thickH ? '#3D2514' : 'rgba(90, 62, 36, 0.36)';
        ctx.lineWidth = thickH ? 2.8 : 1;
        ctx.beginPath();
        ctx.moveTo(bx, by + i * cellPx);
        ctx.lineTo(bx + sizePx, by + i * cellPx);
        ctx.stroke();

        const thickV = i % pz.boxC === 0;
        ctx.strokeStyle = thickV ? '#3D2514' : 'rgba(90, 62, 36, 0.36)';
        ctx.lineWidth = thickV ? 2.8 : 1;
        ctx.beginPath();
        ctx.moveTo(bx + i * cellPx, by);
        ctx.lineTo(bx + i * cellPx, by + sizePx);
        ctx.stroke();
      }
      ctx.restore();

      // 底部数字魔石键盘
      const keys = Array.from({ length: n }, (_, i) => i + 1);
      const gap = 8;
      const padX = 16;
      const keyW = Math.min(54, (W - padX * 2 - gap * (keys.length - 1)) / keys.length);
      const totalW = keyW * keys.length + gap * (keys.length - 1);
      const startX = (W - totalW) * 0.5;
      const keyY = Math.min(H - 68 - this.app.runtime.safeBottom * 0.35, by + sizePx + 24);
      const keyH = 48;

      keys.forEach((num, idx) => {
        const kx = startX + idx * (keyW + gap);
        ui.drawGoldButton(ctx, kx, keyY, keyW, keyH, String(num), {
          fontSize: 18,
          r: 12,
          pressed: hitZones.isPressed(`sudoku-key-${num}`)
        });
        hitZones.add(`sudoku-key-${num}`, kx, keyY, keyW, keyH, () => {
          const targetX = this.selCell ? bx + (this.selCell.c + 0.5) * cellPx : bx + sizePx * 0.5;
          const targetY = this.selCell ? by + (this.selCell.r + 0.5) * cellPx : by + sizePx * 0.5;
          this._inputSudokuDigit(num, targetX, targetY);
        });
      });
    }

    _renderSchulteBoard(ctx, hitZones, bx, by, sizePx) {
      const pz = this.puzzle;
      const n = pz.size;
      const gap = n >= 5 ? 5 : 8;
      const cellPx = (sizePx - gap * (n - 1)) / n;
      const board = pz.boards[this.schulteRoundIdx];

      for (let i = 0; i < board.length; i++) {
        const r = Math.floor(i / n);
        const c = i % n;
        const cx = bx + c * (cellPx + gap);
        const cy = by + r * (cellPx + gap);
        const val = board[i];
        const done = val < this.schulteNextNum;
        const isErr = this._isFlashingCell(r, c);

        ui.roundRectPath(ctx, cx, cy, cellPx, cellPx, 12);
        ctx.fillStyle = isErr ? '#E87E6A' : done ? 'rgba(232, 200, 126, 0.55)' : '#FFF9EA';
        ctx.fill();
        ctx.lineWidth = done ? 1.5 : 2.2;
        ctx.strokeStyle = done ? '#B5893D' : '#4B311C';
        ctx.stroke();

        ctx.font = `900 ${Math.round(cellPx * 0.44)}px "Songti SC", "PingFang SC", serif`;
        ctx.fillStyle = done ? 'rgba(92, 64, 34, 0.42)' : '#2F1B0E';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(val), cx + cellPx * 0.5, cy + cellPx * 0.52);

        if (!done) {
          hitZones.add(`schulte-cell-${i}`, cx, cy, cellPx, cellPx, () => {
            this._tapSchulteCell(i, cx + cellPx * 0.5, cy + cellPx * 0.5);
          });
        }
      }
    }

    _renderMemoryBoard(ctx, hitZones, bx, by, sizePx) {
      const pz = this.puzzle;
      const n = pz.size;
      const gap = 8;
      const cellPx = (sizePx - gap * (n - 1)) / n;
      const rd = pz.rounds[this.memRoundIdx];

      for (let i = 0; i < n * n; i++) {
        const r = Math.floor(i / n);
        const c = i % n;
        const cx = bx + c * (cellPx + gap);
        const cy = by + r * (cellPx + gap);
        const isTarget = rd.targets.indexOf(i) !== -1;
        const litPreview = this.memPhase === 'preview' && isTarget;
        const found = this.memFound.has(i);
        const wrong = this.memWrong.has(i);

        ui.roundRectPath(ctx, cx, cy, cellPx, cellPx, 14);
        ctx.fillStyle = litPreview
          ? '#64C7D9'
          : found
          ? '#F6CB65'
          : wrong
          ? '#DF8676'
          : '#E7D8BA';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = litPreview ? '#1F5C73' : found ? '#8A5416' : '#4E3520';
        ctx.stroke();

        if (litPreview || found) {
          const ic = Math.round(cellPx * 0.48);
          ui.drawIcon(ctx, 'assets/ui/star-gem.png', cx + (cellPx - ic) * 0.5, cy + (cellPx - ic) * 0.5, ic, ic);
        }

        if (this.memPhase === 'recall' && !found && !wrong) {
          hitZones.add(`mem-cell-${i}`, cx, cy, cellPx, cellPx, () => {
            this._tapMemoryCell(i, cx + cellPx * 0.5, cy + cellPx * 0.5);
          });
        }
      }
    }

    _renderMagicSquareBoard(ctx, hitZones, bx, by, sizePx, W, H) {
      const pz = this.puzzle;
      const n = 3;
      const orbSpace = 44;
      const gridSpan = sizePx - orbSpace;
      const gap = 7;
      const cellPx = (gridSpan - gap * 2) / n;
      const sel = this.selCell;

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cx = bx + c * (cellPx + gap);
          const cy = by + r * (cellPx + gap);
          const isFixed = pz.fixed[r][c];
          const isSel = sel && sel.r === r && sel.c === c;
          const isErr = this._isFlashingCell(r, c);
          const val = pz.grid[r][c];

          ui.roundRectPath(ctx, cx, cy, cellPx, cellPx, 12);
          ctx.fillStyle = isErr ? '#EA8572' : isSel ? '#FFF0B5' : isFixed ? '#EADAC0' : '#FFFDF6';
          ctx.fill();
          ctx.lineWidth = isSel ? 3 : 2;
          ctx.strokeStyle = isSel ? '#D6891F' : '#4E331D';
          ctx.stroke();

          if (val > 0) {
            ctx.font = `900 ${Math.round(cellPx * 0.44)}px "Songti SC", "PingFang SC", serif`;
            ctx.fillStyle = isFixed ? '#3A2312' : '#1E6E8C';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(val), cx + cellPx * 0.5, cy + cellPx * 0.52);
          } else {
            ctx.font = '800 16px "Songti SC", "PingFang SC", serif';
            ctx.fillStyle = 'rgba(138, 102, 62, 0.45)';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', cx + cellPx * 0.5, cy + cellPx * 0.52);
          }

          if (!isFixed) {
            hitZones.add(`magic-cell-${r}-${c}`, cx, cy, cellPx, cellPx, () => {
              if (this.app.audio) this.app.audio.playTap();
              this.selCell = { r, c };
            });
          }
        }
      }

      // 右侧行和能量珠 + 底部列和能量珠
      const drawSumOrb = (ox, oy, sum, full) => {
        const ok = full && sum === pz.targetSum;
        ctx.save();
        ctx.beginPath();
        ctx.arc(ox, oy, 16, 0, Math.PI * 2);
        ctx.fillStyle = ok ? '#54B876' : 'rgba(92, 64, 38, 0.85)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = ok ? '#FFE88A' : '#3A2312';
        ctx.stroke();
        ctx.font = '900 10.5px "PingFang SC", sans-serif';
        ctx.fillStyle = '#FFF9EA';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ok ? `=${sum}` : `${sum}/${pz.targetSum}`, ox, oy + 0.5);
        ctx.restore();
      };

      for (let i = 0; i < n; i++) {
        let rSum = 0;
        let rFull = true;
        let cSum = 0;
        let cFull = true;
        for (let k = 0; k < n; k++) {
          if (pz.grid[i][k] === 0) rFull = false;
          rSum += pz.grid[i][k];
          if (pz.grid[k][i] === 0) cFull = false;
          cSum += pz.grid[k][i];
        }
        drawSumOrb(bx + gridSpan + 22, by + i * (cellPx + gap) + cellPx * 0.5, rSum, rFull);
        drawSumOrb(bx + i * (cellPx + gap) + cellPx * 0.5, by + gridSpan + 22, cSum, cFull);
      }

      // 底部候选星石按键（仅展示尚未填入棋盘的候选数字）
      const usedExtra = [];
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!pz.fixed[r][c] && pz.grid[r][c] > 0) usedExtra.push(pz.grid[r][c]);
        }
      }
      const remainPool = pz.candidates.slice();
      for (const u of usedExtra) {
        const p = remainPool.indexOf(u);
        if (p !== -1) remainPool.splice(p, 1);
      }
      const keys = remainPool.length > 0 ? remainPool : pz.candidates;
      const kGap = 8;
      const keyW = Math.min(54, (W - 36 - kGap * Math.max(0, keys.length - 1)) / Math.max(1, keys.length));
      const totalW = keyW * keys.length + kGap * Math.max(0, keys.length - 1);
      const startX = (W - totalW) * 0.5;
      const keyY = Math.min(H - 66 - this.app.runtime.safeBottom * 0.35, by + sizePx + 20);

      keys.forEach((num, idx) => {
        const kx = startX + idx * (keyW + kGap);
        ui.drawGoldButton(ctx, kx, keyY, keyW, 46, String(num), {
          fontSize: 17,
          r: 12,
          pressed: hitZones.isPressed(`magic-key-${idx}`)
        });
        hitZones.add(`magic-key-${idx}`, kx, keyY, keyW, 46, () => {
          const tx = sel ? bx + sel.c * (cellPx + gap) + cellPx * 0.5 : bx + sizePx * 0.5;
          const ty = sel ? by + sel.r * (cellPx + gap) + cellPx * 0.5 : by + sizePx * 0.5;
          this._tapMagicSquareKey(num, tx, ty);
        });
      });
    }

    _drawRuneEmblem(ctx, shape, color, cx, cy, r) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = color || '#E89A2E';
      ctx.strokeStyle = '#3B2312';
      ctx.lineWidth = 1.8;
      if (shape === 'sun') {
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76);
          ctx.lineTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
          ctx.stroke();
        }
      } else if (shape === 'moon') {
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.85, 0.35, Math.PI * 2 - 0.35);
        ctx.quadraticCurveTo(-r * 0.25, 0, Math.cos(0.35) * r * 0.85, Math.sin(0.35) * r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (shape === 'gem') {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.95);
        ctx.lineTo(r * 0.75, 0);
        ctx.lineTo(0, r * 0.95);
        ctx.lineTo(-r * 0.75, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (shape === 'gear') {
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          const rad = i % 2 === 0 ? r * 0.92 : r * 0.66;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF6';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // star
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5 - Math.PI * 0.5;
          const rad = i % 2 === 0 ? r * 0.95 : r * 0.44;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    _renderPatternCipherBoard(ctx, hitZones, bx, by, sizePx, W, H) {
      const pz = this.puzzle;
      const rd = pz.rounds[this.cipherRoundIdx];

      // 顶部规律卷轴线索
      ui.roundRectPath(ctx, bx + 6, by + 6, sizePx - 12, 34, 10);
      ctx.fillStyle = 'rgba(72, 46, 26, 0.88)';
      ctx.fill();
      ctx.font = '800 11px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFE9AC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rd.clue, bx + sizePx * 0.5, by + 23.5);

      // 2行 x 3列展示 6 枚序列阵眼（第 6 枚为待破译 [ ? ]）
      const cols = 3;
      const gap = 10;
      const cardW = (sizePx - 16 - gap * (cols - 1)) / cols;
      const cardH = Math.min(108, (sizePx - 64 - gap) * 0.5);
      const startY = by + 50;

      for (let i = 0; i < 6; i++) {
        const row = Math.floor(i / 3);
        const col = i % 3;
        const cx = bx + 8 + col * (cardW + gap);
        const cy = startY + row * (cardH + gap + 6);
        const isBlank = i === 5;
        const item = rd.sequence[i];

        ui.roundRectPath(ctx, cx, cy, cardW, cardH, 13);
        ctx.fillStyle = isBlank ? '#FFF1C2' : '#FFFDF6';
        ctx.fill();
        ctx.lineWidth = isBlank ? 2.6 : 1.8;
        ctx.strokeStyle = isBlank ? '#D6891F' : '#5A3A20';
        if (isBlank) ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // 序号小角标
        ctx.font = '800 9.5px "PingFang SC", sans-serif';
        ctx.fillStyle = '#8C6A46';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`#${i + 1}`, cx + 7, cy + 5);

        if (!isBlank && item) {
          this._drawRuneEmblem(ctx, item.shape, item.color, cx + cardW * 0.5, cy + cardH * 0.4, Math.min(20, cardH * 0.22));
          ctx.font = '900 14px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = '#2F1B0E';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(`${item.shapeName} · ${item.num}`, cx + cardW * 0.5, cy + cardH - 8);
        } else {
          ctx.font = '900 24px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = '#C97A16';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('?', cx + cardW * 0.5, cy + cardH * 0.45);
          ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
          ctx.fillText('待破译阵眼', cx + cardW * 0.5, cy + cardH - 13);
        }
      }

      // 底部 4 枚候选符文水晶卡
      const optGap = 8;
      const optW = (W - 32 - optGap * 3) / 4;
      const optH = 58;
      const optY = Math.min(H - 68 - this.app.runtime.safeBottom * 0.35, by + sizePx + 16);

      rd.options.forEach((opt, idx) => {
        const ox = 16 + idx * (optW + optGap);
        const disabled = this.cipherWrongSet.has(idx);
        ui.roundRectPath(ctx, ox, optY, optW, optH, 12);
        ctx.fillStyle = disabled ? 'rgba(180, 160, 145, 0.55)' : '#FFF6DC';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = disabled ? '#8A7A6B' : '#4A2F19';
        ctx.stroke();

        ctx.save();
        if (disabled) ctx.globalAlpha = 0.4;
        this._drawRuneEmblem(ctx, opt.shape, opt.color, ox + optW * 0.5, optY + 21, 13);
        ctx.font = '900 11.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#321D0E';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${opt.shapeName}${opt.num}`, ox + optW * 0.5, optY + optH - 6);
        ctx.restore();

        if (!disabled) {
          hitZones.add(`cipher-opt-${idx}`, ox, optY, optW, optH, () => {
            this._tapCipherOption(idx, ox + optW * 0.5, optY + optH * 0.5);
          });
        }
      });
    }
  }

  const exported = { MindTrialScene };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.mindTrialScene = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
