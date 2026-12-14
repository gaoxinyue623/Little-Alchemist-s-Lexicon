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

      // 巧算星盘 (凑10/24点) 专属状态
      this.tfRoundIdx = 0;
      this.tfCards = [];
      this.tfSelIdx = -1;
      this.tfOp = null;

      // 星象翻牌配对专属状态
      this.flipPhase = 'peek'; // 'peek' | 'play'
      this.flipTimer = 0;
      this.flipOpen = [];
      this.flipMatched = new Set();
      this.flipMissesLeft = 4;

      // 星轨迷宫寻钥专属状态
      this.mazePos = { r: 0, c: 0 };
      this.mazeKeysGot = new Set();
      this.mazeSteps = 0;
      this.mazeHintCell = null;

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
        this._sayOwl(this.ageTier === 'junior' ? '按 1 到 9 顺序点亮星星！' : '按数字从小到大依次点亮！', 3.4, 'mind_schulte');
      } else if (this.puzzleKind === 'memory_matrix') {
        this.puzzle = mindPuzzles.generateMemoryMatrix(this.ageTier);
        this.memRoundIdx = 0;
        this._startMemoryRound(0);
      } else if (this.puzzleKind === 'magic_square') {
        this.puzzle = mindPuzzles.generateMagicSquare(this.ageTier);
        this.selCell = this._findFirstEmptyCell();
        this._sayOwl(`让每行每列相加都等于 ${this.puzzle.targetSum} 吧！`, 3.6, 'mind_magic');
      } else if (this.puzzleKind === 'pattern_cipher') {
        this.puzzle = mindPuzzles.generatePatternCipher(this.ageTier);
        this.cipherRoundIdx = 0;
        this.cipherWrongSet = new Set();
        this._sayOwl(this.puzzle.rounds[0].clue, 3.8, 'mind_cipher');
      } else if (this.puzzleKind === 'twenty_four') {
        this.puzzle = mindPuzzles.generateTwentyFour(this.ageTier);
        this.tfRoundIdx = 0;
        this._loadTwentyFourRound(0);
      } else if (this.puzzleKind === 'memory_flip') {
        this.puzzle = mindPuzzles.generateMemoryFlip(this.ageTier);
        this.flipPhase = 'peek';
        this.flipTimer = this.puzzle.peekSec || 2.5;
        this.flipOpen = [];
        this.flipMatched = new Set();
        this.flipMissesLeft = this.puzzle.freeMisses || 4;
        this._sayOwl('快记住牌面的配对知识，马上要翻面咯！', 2.6);
      } else if (this.puzzleKind === 'star_maze') {
        this.puzzle = mindPuzzles.generateStarMaze(this.ageTier);
        this.mazePos = { r: this.puzzle.start.r, c: this.puzzle.start.c };
        this.mazeKeysGot = new Set();
        this.mazeSteps = 0;
        this.mazeHintCell = null;
        this._sayOwl(`先集齐 ${this.puzzle.keyCount} 把星钥，再前往右下角传送门！`, 3.6);
      } else {
        this.puzzleKind = 'sudoku';
        this.puzzle = mindPuzzles.generateSudoku(this.ageTier);
        this.selCell = this._findFirstEmptyCell();
        this._sayOwl(
          this.ageTier === 'junior' ? '每行每列和每个小宫格不重复哦！' : '每行、每列、每宫数字不重复，点空格填入！',
          3.8,
          'mind_sudoku'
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

    _sayOwl(text, sec = 2.6, forceVoiceHint = '') {
      this.owlLine = text;
      this.owlTimer = sec;
      if ((this.ageTier === 'junior' || forceVoiceHint) && this.app.audio && this.app.audio.speakPraise) {
        this.app.audio.speakPraise(text, forceVoiceHint);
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
      this._sayOwl(`第 ${roundIdx + 1}/${this.puzzle.rounds.length} 轮：记住 ${rd.count} 颗星石位置！`, 2.4, roundIdx === 0 ? 'mind_memory' : '');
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
      } else if (this.puzzleKind === 'twenty_four') {
        const res = storage.spendCoins(10);
        if (!res.ok) {
          this.app.showToast('需 10 魔力水晶获取巧算提示');
          return;
        }
        const rd = this.puzzle.rounds[this.tfRoundIdx];
        if (audio) audio.playTap();
        this._sayOwl(`巧算锦囊：${rd.hint}`, 3.4);
      } else if (this.puzzleKind === 'memory_flip' && this.flipPhase === 'play') {
        const res = storage.spendCoins(10);
        if (!res.ok) {
          this.app.showToast('需 10 魔力水晶启动透视星光');
          return;
        }
        this.flipOpen = [];
        this.flipPhase = 'peek';
        this.flipTimer = 1.4;
        if (audio) audio.playTap();
        this._sayOwl('星光透视开启，抓紧看清配对位置！', 1.5);
      } else if (this.puzzleKind === 'star_maze') {
        const res = storage.spendCoins(10);
        if (!res.ok) {
          this.app.showToast('需 10 魔力水晶点亮寻路罗盘');
          return;
        }
        const nextStep = this._computeMazeBestNextStep();
        if (nextStep) {
          this.mazeHintCell = nextStep;
          this._moveMazeTo(nextStep.r, nextStep.c);
          if (audio) audio.playTap();
        }
      }
    }

    _loadTwentyFourRound(rIdx) {
      this.tfRoundIdx = rIdx;
      const rd = this.puzzle.rounds[rIdx];
      this.tfCards = rd.cards.map((v, idx) => ({ id: idx, val: v, expr: String(v) }));
      this.tfSelIdx = -1;
      this.tfOp = null;
      this._sayOwl(`第 ${rIdx + 1}/${this.puzzle.rounds.length} 局：用全部星牌凑出目标数 ${rd.target}！`, 3.2);
    }

    _tapTwentyFourCard(cIdx, fxX, fxY) {
      if (this.finished || this.puzzleKind !== 'twenty_four') return;
      const { audio } = this.app;
      if (this.tfSelIdx === -1 || !this.tfOp) {
        this.tfSelIdx = this.tfSelIdx === cIdx ? -1 : cIdx;
        if (audio) audio.playTap();
        return;
      }
      if (this.tfSelIdx === cIdx) {
        this.tfSelIdx = -1;
        this.tfOp = null;
        if (audio) audio.playTap();
        return;
      }
      const cA = this.tfCards[this.tfSelIdx];
      const cB = this.tfCards[cIdx];
      if (!cA || !cB) return;

      let resVal = 0;
      if (this.tfOp === '+') resVal = cA.val + cB.val;
      else if (this.tfOp === '-') {
        if (cA.val < cB.val && this.ageTier === 'junior') {
          this.app.showToast('一二年级先用大数减小数哦，换个顺序点吧~');
          this.tfSelIdx = -1;
          this.tfOp = null;
          return;
        }
        resVal = cA.val - cB.val;
      } else if (this.tfOp === '×') resVal = cA.val * cB.val;
      else if (this.tfOp === '÷') {
        if (cB.val === 0 || cA.val % cB.val !== 0) {
          this.app.showToast('这里除不尽哦，换一步试试看~');
          this.tfSelIdx = -1;
          this.tfOp = null;
          return;
        }
        resVal = cA.val / cB.val;
      }

      const merged = {
        id: Date.now() + Math.random(),
        val: resVal,
        expr: `(${cA.val}${this.tfOp}${cB.val})`
      };
      const nextCards = [];
      this.tfCards.forEach((item, idx) => {
        if (idx === this.tfSelIdx) nextCards.push(merged);
        else if (idx !== cIdx) nextCards.push(item);
      });
      this.tfCards = nextCards;
      this.tfSelIdx = -1;
      this.tfOp = null;

      if (this.tfCards.length === 1) {
        const rd = this.puzzle.rounds[this.tfRoundIdx];
        if (this.tfCards[0].val === rd.target) {
          this._applyCorrect(fxX, fxY, 36);
          if (this.tfRoundIdx + 1 < this.puzzle.rounds.length) {
            this.owl.cheer();
            this._loadTwentyFourRound(this.tfRoundIdx + 1);
          } else {
            this.owl.cheer();
            this._finish(true);
          }
        } else {
          this._sayOwl(`当前算出 ${this.tfCards[0].val}，目标是 ${rd.target}，已为你重置本局星牌！`, 2.6);
          if (audio) audio.playWrong();
          this.tfCards = rd.cards.map((v, idx) => ({ id: idx, val: v, expr: String(v) }));
          this.tfSelIdx = -1;
          this.tfOp = null;
        }
      } else if (audio) {
        audio.playTap();
      }
    }

    _tapTwentyFourOp(op) {
      if (this.finished || this.puzzleKind !== 'twenty_four') return;
      if (this.tfSelIdx === -1) {
        this.app.showToast('请先点选第一张数字星牌哦~');
        return;
      }
      this.tfOp = this.tfOp === op ? null : op;
      if (this.app.audio) this.app.audio.playTap();
    }

    _resetTwentyFourRound() {
      if (this.finished || this.puzzleKind !== 'twenty_four') return;
      const rd = this.puzzle.rounds[this.tfRoundIdx];
      this.tfCards = rd.cards.map((v, idx) => ({ id: idx, val: v, expr: String(v) }));
      this.tfSelIdx = -1;
      this.tfOp = null;
      if (this.app.audio) this.app.audio.playTap();
    }

    _tapFlipCard(cIdx, fxX, fxY) {
      if (this.finished || this.puzzleKind !== 'memory_flip' || this.flipPhase !== 'play') return;
      if (this.flipTimer > 0) return;
      if (this.flipMatched.has(cIdx) || this.flipOpen.indexOf(cIdx) !== -1) return;
      const { audio } = this.app;
      this.flipOpen.push(cIdx);
      if (audio) audio.playTap();

      if (this.flipOpen.length === 2) {
        const c1 = this.puzzle.cards[this.flipOpen[0]];
        const c2 = this.puzzle.cards[this.flipOpen[1]];
        if (c1 && c2 && c1.pairId === c2.pairId) {
          this.flipMatched.add(this.flipOpen[0]);
          this.flipMatched.add(this.flipOpen[1]);
          this.flipOpen = [];
          this._applyCorrect(fxX, fxY, 24);
          if (this.flipMatched.size >= this.puzzle.cards.length) {
            this.owl.cheer();
            this._finish(true);
          }
        } else {
          this.flipTimer = 0.65;
          if (this.flipMissesLeft > 0) {
            this.flipMissesLeft -= 1;
            if (audio) audio.playWrong();
            this._sayOwl(`记住这两张的位置！还剩 ${this.flipMissesLeft} 次免伤探索`, 1.8);
          } else {
            this._applyMistake('翻错次数过多啦，凝神回想刚才翻过的牌面！', []);
          }
        }
      }
    }

    _computeMazeBestNextStep() {
      const pz = this.puzzle;
      if (!pz || pz.kind !== 'star_maze') return null;
      const remKeys = pz.keys.filter((k) => !this.mazeKeysGot.has(k.id));
      let target = pz.exit;
      if (remKeys.length > 0) {
        remKeys.sort(
          (a, b) =>
            Math.abs(a.r - this.mazePos.r) +
            Math.abs(a.c - this.mazePos.c) -
            (Math.abs(b.r - this.mazePos.r) + Math.abs(b.c - this.mazePos.c))
        );
        target = remKeys[0];
      }
      return mindPuzzles.findMazeNextStep(pz.grid, this.mazePos, target);
    }

    _stepMazeDir(dr, dc) {
      if (this.finished || this.puzzleKind !== 'star_maze') return;
      const nr = this.mazePos.r + dr;
      const nc = this.mazePos.c + dc;
      this._moveMazeTo(nr, nc);
    }

    _moveMazeTo(tr, tc, fxX, fxY) {
      if (this.finished || this.puzzleKind !== 'star_maze') return;
      const pz = this.puzzle;
      if (tr < 0 || tr >= pz.size || tc < 0 || tc >= pz.size) return;
      if (pz.grid[tr][tc] === 1) {
        if (this.app.audio) this.app.audio.playWrong();
        this._sayOwl('那边是石墙障碍，换个方向绕过去吧！', 1.6);
        return;
      }

      // 支持相邻单步，也支持同行/同列无墙直达走廊点击！
      const pr = this.mazePos.r;
      const pc = this.mazePos.c;
      if (tr === pr && tc === pc) return;
      const path = [];
      if (Math.abs(tr - pr) + Math.abs(tc - pc) === 1) {
        path.push({ r: tr, c: tc });
      } else if (tr === pr) {
        const step = tc > pc ? 1 : -1;
        for (let c = pc + step; ; c += step) {
          if (pz.grid[pr][c] === 1) return;
          path.push({ r: pr, c });
          if (c === tc) break;
        }
      } else if (tc === pc) {
        const step = tr > pr ? 1 : -1;
        for (let r = pr + step; ; r += step) {
          if (pz.grid[r][pc] === 1) return;
          path.push({ r, c: pc });
          if (r === tr) break;
        }
      } else {
        return;
      }

      const { audio } = this.app;
      this.mazeHintCell = null;
      for (const node of path) {
        this.mazePos = { r: node.r, c: node.c };
        this.mazeSteps += 1;
        for (const k of pz.keys) {
          if (k.r === node.r && k.c === node.c && !this.mazeKeysGot.has(k.id)) {
            this.mazeKeysGot.add(k.id);
            this._applyCorrect(fxX, fxY, 28);
            this._sayOwl(
              this.mazeKeysGot.size >= pz.keyCount
                ? '星钥全部集齐！传送门已开启，快冲向终点！'
                : `拾获星钥 (${this.mazeKeysGot.size}/${pz.keyCount})！`,
              2.2
            );
          }
        }
        if (node.r === pz.exit.r && node.c === pz.exit.c) {
          if (this.mazeKeysGot.size >= pz.keyCount) {
            this._applyCorrect(fxX, fxY, 35);
            this.owl.cheer();
            this._finish(true);
            return;
          } else {
            this._sayOwl(`还差 ${pz.keyCount - this.mazeKeysGot.size} 把星钥才能解锁传送门哦！`, 2.2);
          }
        }
      }
      if (audio) audio.playTap();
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
      } else if (this.puzzleKind === 'memory_flip') {
        if (this.flipPhase === 'peek') {
          this.flipTimer -= dt;
          if (this.flipTimer <= 0) {
            this.flipTimer = 0;
            this.flipPhase = 'play';
            this._sayOwl('翻开两张配对的知识星牌吧！', 2.0);
          }
        } else if (this.flipTimer > 0) {
          this.flipTimer -= dt;
          if (this.flipTimer <= 0) {
            this.flipTimer = 0;
            this.flipOpen = [];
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
      } else if (this.puzzleKind === 'twenty_four') {
        const rd = pz.rounds[this.tfRoundIdx];
        ctx.font = '900 15.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#7C3214';
        ctx.fillText(`巧算目标：合成 ${rd.target} 点（第 ${this.tfRoundIdx + 1}/${pz.rounds.length} 局）`, W * 0.5, stageBandY + 26);
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#5A3E24';
        ctx.fillText(`点星牌 → 点运算符号 → 点另一张牌合并`, W * 0.5, stageBandY + 50);
      } else if (this.puzzleKind === 'memory_flip') {
        const matchedPairs = Math.floor(this.flipMatched.size / 2);
        ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = this.flipPhase === 'peek' ? '#1E5B88' : '#5A2E6A';
        ctx.fillText(
          this.flipPhase === 'peek'
            ? `铭记牌面 (${this.flipTimer.toFixed(1)}s)`
            : `已配对 ${matchedPairs}/${pz.pairCount} 组`,
          W * 0.5,
          stageBandY + 26
        );
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#5A3E24';
        ctx.fillText(`免伤探索剩余 ${this.flipMissesLeft} 次 · 连击 ${this.combo}`, W * 0.5, stageBandY + 50);
      } else if (this.puzzleKind === 'star_maze') {
        ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#1E5E52';
        ctx.fillText(`星钥收集：${this.mazeKeysGot.size}/${pz.keyCount} 把`, W * 0.5, stageBandY + 26);
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#5A3E24';
        ctx.fillText(
          this.mazeKeysGot.size >= pz.keyCount ? '传送门已开启！快前往右下角【终】' : '点相邻路格或底部方向键寻路集钥',
          W * 0.5,
          stageBandY + 50
        );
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
      const hasBottomPad =
        this.puzzleKind === 'sudoku' ||
        this.puzzleKind === 'magic_square' ||
        this.puzzleKind === 'pattern_cipher' ||
        this.puzzleKind === 'twenty_four' ||
        this.puzzleKind === 'star_maze';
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
      } else if (this.puzzleKind === 'twenty_four') {
        this._renderTwentyFourBoard(ctx, hitZones, boardX, boardY, boardSize, W, H);
      } else if (this.puzzleKind === 'memory_flip') {
        this._renderMemoryFlipBoard(ctx, hitZones, boardX, boardY, boardSize);
      } else if (this.puzzleKind === 'star_maze') {
        this._renderStarMazeBoard(ctx, hitZones, boardX, boardY, boardSize, W, H);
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

    _renderTwentyFourBoard(ctx, hitZones, bx, by, sizePx, W, H) {
      const pz = this.puzzle;
      const rd = pz.rounds[this.tfRoundIdx];

      // 顶部星盘目标徽章 + 重置按钮
      ui.roundRectPath(ctx, bx + 8, by + 8, sizePx - 92, 34, 10);
      ctx.fillStyle = '#4B2D18';
      ctx.fill();
      ctx.font = '900 13px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFE89E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`目标星数：${rd.target}`, bx + 8 + (sizePx - 92) * 0.5, by + 25);

      ui.drawGoldButton(ctx, bx + sizePx - 76, by + 8, 68, 34, '重置', {
        fontSize: 12,
        r: 10,
        pressed: hitZones.isPressed('tf-reset')
      });
      hitZones.add('tf-reset', bx + sizePx - 76, by + 8, 68, 34, () => this._resetTwentyFourRound());

      // 数字星牌网格（2x2 或居中排列）
      const n = this.tfCards.length;
      const cols = n <= 2 ? n : 2;
      const rows = Math.ceil(n / Math.max(1, cols));
      const gap = 12;
      const cardW = Math.min(132, (sizePx - 28 - gap * (cols - 1)) / Math.max(1, cols));
      const cardH = Math.min(96, (sizePx - 68 - gap * (rows - 1)) / Math.max(1, rows));
      const gridW = cols * cardW + (cols - 1) * gap;
      const gridH = rows * cardH + (rows - 1) * gap;
      const startX = bx + (sizePx - gridW) * 0.5;
      const startY = by + 50 + Math.max(0, (sizePx - 58 - gridH) * 0.5);

      this.tfCards.forEach((card, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const cx = startX + c * (cardW + gap);
        const cy = startY + r * (cardH + gap);
        const isSel = this.tfSelIdx === idx;

        ui.roundRectPath(ctx, cx, cy + 3, cardW, cardH, 14);
        ctx.fillStyle = '#382111';
        ctx.fill();

        ui.roundRectPath(ctx, cx, cy, cardW, cardH, 14);
        ctx.fillStyle = isSel ? '#FFE694' : '#FFFDF5';
        ctx.fill();
        ctx.lineWidth = isSel ? 3 : 2;
        ctx.strokeStyle = isSel ? '#C86D11' : '#5C3B20';
        ctx.stroke();

        ctx.font = '900 28px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#2E1A0C';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(card.val), cx + cardW * 0.5, cy + cardH * 0.44);

        if (card.expr && card.expr !== String(card.val)) {
          ctx.font = '800 10px "PingFang SC", sans-serif';
          ctx.fillStyle = '#7A5636';
          ctx.fillText(card.expr, cx + cardW * 0.5, cy + cardH - 14);
        } else if (isSel && this.tfOp) {
          ctx.font = '900 11px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = '#B85414';
          ctx.fillText(`已选 ${this.tfOp}，点下一张牌`, cx + cardW * 0.5, cy + cardH - 14);
        }

        hitZones.add(`tf-card-${idx}`, cx, cy, cardW, cardH, () => {
          this._tapTwentyFourCard(idx, cx + cardW * 0.5, cy + cardH * 0.5);
        });
      });

      // 底部运算符按钮栏（按年级严控可用运算符）
      const ops = pz.allowedOps || ['+', '-'];
      const opGap = 10;
      const opW = Math.min(76, (W - 36 - opGap * (ops.length - 1)) / ops.length);
      const totalOpW = ops.length * opW + (ops.length - 1) * opGap;
      const opStartX = (W - totalOpW) * 0.5;
      const opY = Math.min(H - 64 - this.app.runtime.safeBottom * 0.35, by + sizePx + 18);

      ops.forEach((op, idx) => {
        const ox = opStartX + idx * (opW + opGap);
        const active = this.tfOp === op;
        ui.roundRectPath(ctx, ox, opY, opW, 48, 13);
        ctx.fillStyle = active ? '#D97B1E' : '#593A22';
        ctx.fill();
        ctx.lineWidth = active ? 2.6 : 1.8;
        ctx.strokeStyle = active ? '#FFF1A8' : '#2C1A0E';
        ctx.stroke();

        ctx.font = '900 22px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#FFF8E6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(op, ox + opW * 0.5, opY + 24);
        hitZones.add(`tf-op-${idx}`, ox, opY, opW, 48, () => this._tapTwentyFourOp(op));
      });
    }

    _renderMemoryFlipBoard(ctx, hitZones, bx, by, sizePx) {
      const pz = this.puzzle;
      const gap = 8;
      const cardW = (sizePx - gap * (pz.cols - 1)) / pz.cols;
      const cardH = (sizePx - gap * (pz.rows - 1)) / pz.rows;

      pz.cards.forEach((card, idx) => {
        const r = Math.floor(idx / pz.cols);
        const c = idx % pz.cols;
        const cx = bx + c * (cardW + gap);
        const cy = by + r * (cardH + gap);
        const isMatched = this.flipMatched.has(idx);
        const isOpen = this.flipPhase === 'peek' || isMatched || this.flipOpen.indexOf(idx) !== -1;

        ui.roundRectPath(ctx, cx, cy + 2, cardW, cardH, 11);
        ctx.fillStyle = '#2E1C10';
        ctx.fill();

        ui.roundRectPath(ctx, cx, cy, cardW, cardH, 11);
        if (isMatched) {
          ctx.fillStyle = '#DFF5D8';
          ctx.strokeStyle = '#3D7E3A';
        } else if (isOpen) {
          ctx.fillStyle = '#FFF9E8';
          ctx.strokeStyle = '#C67D20';
        } else {
          ctx.fillStyle = '#4B3A6E';
          ctx.strokeStyle = '#E5C67B';
        }
        ctx.lineWidth = isMatched ? 2.4 : 1.8;
        ctx.fill();
        ctx.stroke();

        if (isOpen) {
          const txt = String(card.text);
          const fSize = txt.length >= 5 ? 11.5 : txt.length >= 3 ? 13.5 : 16;
          ctx.font = `900 ${fSize}px "Songti SC", "PingFang SC", serif`;
          ctx.fillStyle = isMatched ? '#235721' : '#321E10';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(txt, cx + cardW * 0.5, cy + cardH * 0.5);
        } else {
          this._drawRuneEmblem(ctx, 'star', '#F3C969', cx + cardW * 0.5, cy + cardH * 0.5, Math.min(13, cardW * 0.2));
        }

        hitZones.add(`flip-card-${idx}`, cx, cy, cardW, cardH, () => {
          this._tapFlipCard(idx, cx + cardW * 0.5, cy + cardH * 0.5);
        });
      });
    }

    _renderStarMazeBoard(ctx, hitZones, bx, by, sizePx, W, H) {
      const pz = this.puzzle;
      const n = pz.size;
      const cellPx = sizePx / n;
      const allKeys = this.mazeKeysGot.size >= pz.keyCount;

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cx = bx + c * cellPx;
          const cy = by + r * cellPx;
          const isWall = pz.grid[r][c] === 1;
          const isExit = r === pz.exit.r && c === pz.exit.c;
          const isPlayer = r === this.mazePos.r && c === this.mazePos.c;
          const isHint = this.mazeHintCell && this.mazeHintCell.r === r && this.mazeHintCell.c === c;
          const keyObj = pz.keys.find((k) => k.r === r && k.c === c && !this.mazeKeysGot.has(k.id));

          ui.roundRectPath(ctx, cx + 1.5, cy + 1.5, cellPx - 3, cellPx - 3, 7);
          if (isWall) {
            ctx.fillStyle = '#4B3A2C';
            ctx.fill();
            ctx.lineWidth = 1.2;
            ctx.strokeStyle = '#2E2218';
            ctx.stroke();
          } else {
            ctx.fillStyle = isExit ? (allKeys ? '#C8F7DC' : '#EFE2C6') : isHint ? '#FFF1AD' : '#FFFDF6';
            ctx.fill();
            ctx.lineWidth = isExit ? 2 : 1;
            ctx.strokeStyle = isExit ? (allKeys ? '#2E8B57' : '#9B7A4A') : '#DECBA8';
            ctx.stroke();
          }

          const midX = cx + cellPx * 0.5;
          const midY = cy + cellPx * 0.5;
          if (keyObj) {
            this._drawRuneEmblem(ctx, 'gem', '#F5A623', midX, midY - 3, cellPx * 0.24);
            ctx.font = '900 10px "Songti SC", "PingFang SC", serif';
            ctx.fillStyle = '#7A4308';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText('钥', midX, cy + cellPx - 3);
          } else if (isExit && !isPlayer) {
            ctx.font = '900 13px "Songti SC", "PingFang SC", serif';
            ctx.fillStyle = allKeys ? '#1E7A46' : '#8A6B43';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(allKeys ? '门开' : '门锁', midX, midY);
          }

          if (isPlayer) {
            ctx.beginPath();
            ctx.arc(midX, midY, cellPx * 0.32, 0, Math.PI * 2);
            ctx.fillStyle = '#38B6FF';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#164A7A';
            ctx.stroke();
            ctx.font = '900 11px "Songti SC", "PingFang SC", serif';
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('灵', midX, midY + 0.5);
          }

          if (!isWall) {
            hitZones.add(`maze-cell-${r}-${c}`, cx, cy, cellPx, cellPx, () => {
              this._moveMazeTo(r, c, midX, midY);
            });
          }
        }
      }

      // 底部四向寻路方向键
      const dirs = [
        { id: 'left', label: '左移', dr: 0, dc: -1 },
        { id: 'up', label: '上移', dr: -1, dc: 0 },
        { id: 'down', label: '下移', dr: 1, dc: 0 },
        { id: 'right', label: '右移', dr: 0, dc: 1 }
      ];
      const btnGap = 10;
      const btnW = (W - 36 - btnGap * 3) / 4;
      const btnY = Math.min(H - 64 - this.app.runtime.safeBottom * 0.35, by + sizePx + 18);
      dirs.forEach((d, idx) => {
        const dx = 18 + idx * (btnW + btnGap);
        ui.drawGoldButton(ctx, dx, btnY, btnW, 44, d.label, {
          fontSize: 13,
          r: 12,
          pressed: hitZones.isPressed(`maze-dir-${d.id}`)
        });
        hitZones.add(`maze-dir-${d.id}`, dx, btnY, btnW, 44, () => this._stepMazeDir(d.dr, d.dc));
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
