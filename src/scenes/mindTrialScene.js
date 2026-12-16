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
  const themeCfg = mods.themeEditionConfig || require('../../data/themeEditionConfig');
  const mindPuzzles = mods.mindPuzzles || require('../../utils/mindPuzzles');
  const { MagePuppetRig, OwlActor } = mods.actors || require('../actors/magePuppet');
  const stageEventCfg = mods.stageEventConfig || require('../../data/stageEventConfig');

  class MindTrialScene {
    constructor(app) {
      this.app = app;
      this.mage = new MagePuppetRig('girl');
      this.mage.scale = 0.25;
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
      this.tfSecondIdx = -1;
      this.tfOp = null;
      this.tfHistory = [];
      this.tfLastWrongText = '';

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

      // 新增方格解谜状态（字母数独 / 纵横填字 / 字母寻词 / 古诗宫格 / 纵横算式）
      this.crossActiveWordIdx = 0;
      this.wsPicked = [];
      this.wsFoundWords = new Set();
      this.wsFoundCells = new Set();
      this.poemRoundIdx = 0;
      this.poemPickedIndices = [];

      this.stageBgArt = 'assets/art/map-math.jpg';
      bridge.loadImage('assets/art/map-math.jpg');
    }

    enter(params = {}) {
      const { storage, audio, camera, vfx } = this.app;
      const profile = storage.loadProfile();
      this.subject = params.subject || profile.selectedSubject || 'math';
      this.ageTier = params.ageTier || profile.ageTier || 'junior';
      this.regionId = params.regionId || null;
      this.stageIndex = params.stageIndex || null;
      this.stageConfig = params.stageConfig || null;
      const th = ui.setActiveSubject ? ui.setActiveSubject(this.regionId || this.subject) : ui.getSubjectTheme(this.subject);
      this.stageBgArt = th.mapArt || 'assets/art/map-math.jpg';
      bridge.loadImage(this.stageBgArt);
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
      this.shieldActive = false;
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
      } else if (this.puzzleKind === 'alpha_sudoku') {
        this.puzzle = mindPuzzles.generateAlphaSudoku(this.ageTier);
        this.selCell = this._findFirstEmptyCell();
        this._sayOwl(`每行每列每宫字母不重复，首行将拼出“${this.puzzle.magicMeaning}”(${this.puzzle.magicWord})！`, 4.0);
      } else if (this.puzzleKind === 'word_cross') {
        this.puzzle = mindPuzzles.generateWordCross(this.ageTier);
        this.crossActiveWordIdx = 0;
        this.selCell = this._findNextCrossEmptyCell();
        const w0 = this._getActiveCrossWord();
        this._sayOwl(w0 ? `点选小写字母拼写单词：${w0.num}${w0.dir === 'across' ? '横' : '竖'} · ${w0.clue}` : '按中文词义拼出横竖交错的小写英文单词！', 4.0);
      } else if (this.puzzleKind === 'poem_cross') {
        this.puzzle = mindPuzzles.generatePoemCross(this.ageTier);
        this.crossActiveWordIdx = 0;
        this.selCell = this._findNextCrossEmptyCell();
        const w0 = this._getActiveCrossWord();
        this._sayOwl(w0 ? `诗词十字填字：${w0.num}${w0.dir === 'across' ? '横' : '竖'} · ${w0.clue}` : '依诗篇线索补全横竖交错的传世名句！', 4.0);
      } else if (this.puzzleKind === 'word_search') {
        this.puzzle = mindPuzzles.generateWordSearch(this.ageTier);
        this.wsPicked = [];
        this.wsFoundWords = new Set();
        this.wsFoundCells = new Set();
        this._sayOwl(`按中文提示，在方格中顺次点出 ${this.puzzle.targets.length} 个隐藏英文词！`, 4.0);
      } else if (this.puzzleKind === 'poem_grid') {
        this.puzzle = mindPuzzles.generatePoemGrid(this.ageTier);
        this.poemRoundIdx = 0;
        this.poemPickedIndices = [];
        this._sayOwl('根据上方诗名线索，在宫格中顺次点出整句古诗！', 4.0);
      } else if (this.puzzleKind === 'idiom_cross') {
        this.puzzle = mindPuzzles.generateIdiomCross(this.ageTier, this.regionId || this.subject);
        this.crossActiveWordIdx = 0;
        this.selCell = this._findNextCrossEmptyCell();
        const w0 = this._getActiveCrossWord();
        this._sayOwl(w0 ? `纵横填字：${w0.num}${w0.dir === 'across' ? '横' : '竖'} · ${w0.clue}` : '看释义线索补全纵横交叉四字词！', 4.0);
      } else if (this.puzzleKind === 'calc_cross') {
        this.puzzle = mindPuzzles.generateCalcCross(this.ageTier);
        this.selCell = this._findFirstEmptyCell();
        this._sayOwl('填入数字，让横着三道等式与竖着三道等式同时成立！', 4.0);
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

    _isCrosswordKind() {
      return (
        this.puzzleKind === 'word_cross' ||
        this.puzzleKind === 'poem_cross' ||
        this.puzzleKind === 'idiom_cross'
      );
    }

    _isEditableGridKind() {
      return (
        this.puzzle &&
        (this.puzzle.kind === 'sudoku' ||
          this.puzzle.kind === 'alpha_sudoku' ||
          this.puzzle.kind === 'magic_square' ||
          this.puzzle.kind === 'word_cross' ||
          this.puzzle.kind === 'poem_cross' ||
          this.puzzle.kind === 'idiom_cross' ||
          this.puzzle.kind === 'calc_cross')
      );
    }

    _findFirstEmptyCell() {
      if (!this._isEditableGridKind()) return null;
      for (let r = 0; r < this.puzzle.size; r++) {
        for (let c = 0; c < this.puzzle.size; c++) {
          if (!this.puzzle.fixed[r][c] && (this.puzzle.grid[r][c] === 0 || this.puzzle.grid[r][c] === '')) {
            return { r, c };
          }
        }
      }
      return null;
    }

    _countSudokuEmpty() {
      if (!this._isEditableGridKind()) return 0;
      let n = 0;
      for (let r = 0; r < this.puzzle.size; r++) {
        for (let c = 0; c < this.puzzle.size; c++) {
          if (!this.puzzle.fixed[r][c] && (this.puzzle.grid[r][c] === 0 || this.puzzle.grid[r][c] === '')) n++;
        }
      }
      return n;
    }

    _getActiveCrossWord() {
      const pz = this.puzzle;
      if (!pz || !Array.isArray(pz.words) || pz.words.length === 0) return null;
      const cur = pz.words[this.crossActiveWordIdx] || pz.words[0];
      if (this.selCell) {
        if (cur && cur.cells.some((pt) => pt.r === this.selCell.r && pt.c === this.selCell.c)) {
          return cur;
        }
        const matchIdx = pz.words.findIndex((w) =>
          w.cells.some((pt) => pt.r === this.selCell.r && pt.c === this.selCell.c)
        );
        if (matchIdx !== -1) {
          this.crossActiveWordIdx = matchIdx;
          return pz.words[matchIdx];
        }
      }
      return cur;
    }

    _findNextCrossEmptyCell() {
      const pz = this.puzzle;
      if (!pz || !Array.isArray(pz.words)) return this._findFirstEmptyCell();
      const active = pz.words[this.crossActiveWordIdx];
      if (active) {
        const pt = active.cells.find((p) => !pz.fixed[p.r][p.c] && pz.grid[p.r][p.c] === '');
        if (pt) return { r: pt.r, c: pt.c };
      }
      for (let wi = 0; wi < pz.words.length; wi++) {
        const w = pz.words[wi];
        const pt = w.cells.find((p) => !pz.fixed[p.r][p.c] && pz.grid[p.r][p.c] === '');
        if (pt) {
          this.crossActiveWordIdx = wi;
          return { r: pt.r, c: pt.c };
        }
      }
      return this._findFirstEmptyCell();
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
      if (this.shieldActive) {
        this.shieldActive = false;
        if (this.app.vfx) {
          this.app.vfx.spawnBurst(this.mage.x, this.mage.y - 36, 'cyan', 16);
          this.app.vfx.spawnFloatText(this.mage.x + 24, this.mage.y - 68, '护盾抵挡扣心!', '#9CF6FF', 13.5);
        }
        this._sayOwl('圣光护盾帮你挡下了这次失误！', 2.4);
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
      if (this.finished || this.mistVeilTimer > 0 || (this.puzzleKind !== 'sudoku' && this.puzzleKind !== 'alpha_sudoku') || !this.selCell) return;
      const { r, c } = this.selCell;
      const pz = this.puzzle;
      if (pz.fixed[r][c] || pz.grid[r][c] === pz.solution[r][c]) return;
      const isAlpha = this.puzzleKind === 'alpha_sudoku';

      if (val === 0 || val === '') {
        pz.grid[r][c] = isAlpha ? '' : 0;
        if (this.app.audio) this.app.audio.playTap();
        return;
      }

      const expected = pz.solution[r][c];
      if (val === expected) {
        pz.grid[r][c] = val;
        this._applyCorrect(boardCx, boardCy, 25);
        if (isAlpha && r === 0 && pz.grid[0].every((ch) => ch !== '') && this.app.audio && this.app.audio.speakEnglish) {
          this.app.audio.speakEnglish(pz.magicWord);
        }
        const nextEmpty = this._findFirstEmptyCell();
        this.selCell = nextEmpty;
        if (!nextEmpty) {
          if (isAlpha && this.app.audio && this.app.audio.speakEnglish) {
            this.app.audio.speakEnglish(pz.magicWord);
          }
          this.owl.cheer();
          this._finish(true);
        }
      } else {
        const conflicts = mindPuzzles.findSudokuConflicts(pz.grid, pz.size, pz.boxR, pz.boxC, r, c, val);
        const cells = [{ r, c }].concat(conflicts);
        const unitLabel = isAlpha ? '字母' : '数字';
        const msg =
          conflicts.length > 0
            ? `这一行、这一列或这一宫已经有这个${unitLabel}啦`
            : `再仔细推演一下，换个${unitLabel}试试看`;
        this._applyMistake(msg, cells);
      }
    }

    _selectCrossWord(wordIdx) {
      if (this.finished || !this._isCrosswordKind()) return;
      const pz = this.puzzle;
      if (!pz || !Array.isArray(pz.words) || !pz.words[wordIdx]) return;
      this.crossActiveWordIdx = wordIdx;
      const w = pz.words[wordIdx];
      const emptyPt = w.cells.find((pt) => !pz.fixed[pt.r][pt.c] && pz.grid[pt.r][pt.c] === '');
      if (emptyPt) {
        this.selCell = { r: emptyPt.r, c: emptyPt.c };
      } else if (w.cells[0]) {
        this.selCell = { r: w.cells[0].r, c: w.cells[0].c };
      }
      if (this.app.audio) this.app.audio.playTap();
      this._sayOwl(`${w.num}${w.dir === 'across' ? '横' : '竖'}：${w.clue}`, 3.0);
    }

    _tapCrossCell(r, c) {
      if (this.finished || !this._isCrosswordKind()) return;
      const pz = this.puzzle;
      if (pz.solution[r][c] === null) return;
      if (this.app.audio) this.app.audio.playTap();

      const matchingIdxs = [];
      pz.words.forEach((w, idx) => {
        if (w.cells.some((pt) => pt.r === r && pt.c === c)) matchingIdxs.push(idx);
      });

      if (!pz.fixed[r][c] && pz.grid[r][c] === '') {
        if (this.selCell && this.selCell.r === r && this.selCell.c === c && matchingIdxs.length > 1) {
          const pos = matchingIdxs.indexOf(this.crossActiveWordIdx);
          this.crossActiveWordIdx = matchingIdxs[(pos + 1) % matchingIdxs.length];
        } else {
          this.selCell = { r, c };
          if (matchingIdxs.length > 0 && !matchingIdxs.includes(this.crossActiveWordIdx)) {
            this.crossActiveWordIdx = matchingIdxs[0];
          }
        }
      } else if (matchingIdxs.length > 0) {
        const pos = matchingIdxs.indexOf(this.crossActiveWordIdx);
        this.crossActiveWordIdx = matchingIdxs[(pos + 1) % matchingIdxs.length];
        const w = pz.words[this.crossActiveWordIdx];
        const emptyInWord = w.cells.find((pt) => !pz.fixed[pt.r][pt.c] && pz.grid[pt.r][pt.c] === '');
        if (emptyInWord) this.selCell = { r: emptyInWord.r, c: emptyInWord.c };
      }

      const activeW = this._getActiveCrossWord();
      if (activeW) {
        this._sayOwl(`${activeW.num}${activeW.dir === 'across' ? '横' : '竖'}：${activeW.clue}`, 3.0);
      }
    }

    _inputCrossKey(ch, fxX, fxY) {
      if (this.finished || !this._isCrosswordKind()) return;
      if (!this.selCell) this.selCell = this._findNextCrossEmptyCell();
      if (!this.selCell) return;
      const { r, c } = this.selCell;
      const pz = this.puzzle;
      if (pz.fixed[r][c] || pz.grid[r][c] !== '') return;

      const normCh = this.puzzleKind === 'word_cross' ? String(ch).toLowerCase() : String(ch);
      if (normCh === pz.solution[r][c]) {
        pz.grid[r][c] = normCh;
        this._applyCorrect(fxX, fxY, 26);

        // 检查是否有经过该格的单词/诗句/成语刚刚完整拼齐
        const doneWords = pz.words.filter(
          (w) =>
            w.cells.some((pt) => pt.r === r && pt.c === c) &&
            w.cells.every((pt) => pz.grid[pt.r][pt.c] === pz.solution[pt.r][pt.c])
        );
        if (doneWords.length > 0) {
          if (this.puzzleKind === 'word_cross' && this.app.audio && this.app.audio.speakEnglish) {
            this.app.audio.speakEnglish(doneWords[0].word);
          }
          this.owl.cheer();
          const doneLabel =
            this.puzzleKind === 'poem_cross'
              ? `名句「${doneWords[0].word}」吟成啦！`
              : this.puzzleKind === 'word_cross'
              ? `单词 "${doneWords[0].word}"（${doneWords[0].clue}）拼对啦！`
              : `「${doneWords[0].word}」贯通啦！`;
          this._sayOwl(doneLabel, 2.4);
        }

        const nextCell = this._findNextCrossEmptyCell();
        this.selCell = nextCell;
        if (!nextCell) {
          this.owl.cheer();
          this._finish(true);
        }
      } else {
        const msg =
          this.puzzleKind === 'word_cross'
            ? '对照横竖中文词义，换个小写字母试试'
            : this.puzzleKind === 'poem_cross'
            ? '回想原诗上下句与交错字，换个诗字试试'
            : '对照横竖成语释义，换个汉字试试看';
        this._applyMistake(msg, [{ r, c }]);
      }
    }

    _tapWordSearchCell(r, c, fxX, fxY) {
      if (this.finished || this.puzzleKind !== 'word_search') return;
      const pz = this.puzzle;
      const { audio } = this.app;

      const checkAndCommitCells = (cells) => {
        const str = cells.map((pt) => pz.board[pt.r][pt.c]).join('');
        const hit = pz.targets.find((t) => !this.wsFoundWords.has(t.word) && t.word === str);
        if (hit) {
          this.wsFoundWords.add(hit.word);
          cells.forEach((pt) => this.wsFoundCells.add(`${pt.r},${pt.c}`));
          this.wsPicked = [];
          this._applyCorrect(fxX, fxY, 30);
          if (audio && audio.speakEnglish) audio.speakEnglish(hit.word);
          this.owl.cheer();
          if (this.wsFoundWords.size >= pz.targets.length) {
            this._finish(true);
          } else {
            this._sayOwl(`找到 “${hit.word}” (${hit.cn})！还剩 ${pz.targets.length - this.wsFoundWords.size} 个词`, 2.4);
          }
          return true;
        }
        return false;
      };

      if (this.wsPicked.length === 0) {
        this.wsPicked = [{ r, c }];
        if (audio) audio.playTap();
        return;
      }

      const last = this.wsPicked[this.wsPicked.length - 1];
      if (last.r === r && last.c === c) {
        this.wsPicked.pop();
        if (audio) audio.playTap();
        return;
      }

      const first = this.wsPicked[0];
      // 支持首尾两点直连：当仅选了起点，再点同行右侧或同列下方的终点格时，若正好拼出目标词则一键点亮！
      if (this.wsPicked.length === 1 && ((r === first.r && c > first.c + 1) || (c === first.c && r > first.r + 1))) {
        const span = [];
        if (r === first.r) {
          for (let cc = first.c; cc <= c; cc++) span.push({ r, c: cc });
        } else {
          for (let rr = first.r; rr <= r; rr++) span.push({ r: rr, c });
        }
        if (checkAndCommitCells(span)) return;
      }

      // 常规顺次逐格点选（向右或向下连续相邻格）
      let canExtend = false;
      if (this.wsPicked.length === 1) {
        canExtend = (r === first.r && c === first.c + 1) || (c === first.c && r === first.r + 1);
      } else {
        const dirR = this.wsPicked[1].r - first.r;
        const dirC = this.wsPicked[1].c - first.c;
        canExtend = r === last.r + dirR && c === last.c + dirC;
      }

      if (canExtend) {
        const nextPicked = this.wsPicked.concat([{ r, c }]);
        if (checkAndCommitCells(nextPicked)) return;

        const prefixStr = nextPicked.map((pt) => pz.board[pt.r][pt.c]).join('');
        const isPrefix = pz.targets.some((t) => !this.wsFoundWords.has(t.word) && t.word.indexOf(prefixStr) === 0);
        if (isPrefix) {
          this.wsPicked = nextPicked;
          if (audio) audio.playTap();
          return;
        }
        // 已超出所有未找目标词前缀：温柔提示并清空重选
        this.flashError = { cells: nextPicked, timer: 0.45 };
        this.wsPicked = [];
        if (audio) audio.playWrong();
        this._sayOwl(`“${prefixStr}”不在目标词单里，已为你清空重选~`, 2.0);
        return;
      }

      // 点击了非连续方向的新格子：直接切换为新起点
      this.wsPicked = [{ r, c }];
      if (audio) audio.playTap();
    }

    _tapPoemTile(tileIdx, fxX, fxY) {
      if (this.finished || this.puzzleKind !== 'poem_grid') return;
      const pz = this.puzzle;
      const rd = pz.rounds[this.poemRoundIdx];
      if (!rd) return;

      const existPos = this.poemPickedIndices.indexOf(tileIdx);
      if (existPos !== -1) {
        if (existPos === this.poemPickedIndices.length - 1) {
          this.poemPickedIndices.pop();
          if (this.app.audio) this.app.audio.playTap();
        }
        return;
      }

      this.poemPickedIndices.push(tileIdx);
      if (this.app.audio) this.app.audio.playTap();

      if (this.poemPickedIndices.length >= rd.verseChars.length) {
        const attempt = this.poemPickedIndices.map((i) => rd.tiles[i]).join('');
        if (attempt === rd.verse) {
          this._applyCorrect(fxX, fxY, 34);
          if (this.poemRoundIdx + 1 < pz.rounds.length) {
            this.poemRoundIdx += 1;
            this.poemPickedIndices = [];
            this.owl.cheer();
            this._sayOwl(`好诗！下一阙：${pz.rounds[this.poemRoundIdx].clue}`, 3.8);
          } else {
            this.owl.cheer();
            this._finish(true);
          }
        } else {
          const errCells = [];
          this.poemPickedIndices.forEach((tIdx, pos) => {
            if (rd.tiles[tIdx] !== rd.verseChars[pos]) {
              errCells.push({ r: Math.floor(tIdx / rd.cols), c: tIdx % rd.cols });
            }
          });
          this.poemPickedIndices = [];
          this._applyMistake(`字序不对哦，再品读线索：${rd.clue}`, errCells);
        }
      }
    }

    _undoPoemChar() {
      if (this.finished || this.puzzleKind !== 'poem_grid') return;
      if (this.poemPickedIndices.length > 0) {
        this.poemPickedIndices.pop();
        if (this.app.audio) this.app.audio.playTap();
      }
    }

    _inputCalcCrossKey(val, fxX, fxY) {
      if (this.finished || this.mistVeilTimer > 0 || this.puzzleKind !== 'calc_cross') return;
      if (!this.selCell) this.selCell = this._findFirstEmptyCell();
      if (!this.selCell) return;
      const { r, c } = this.selCell;
      const pz = this.puzzle;
      if (pz.fixed[r][c] || (pz.grid[r][c] !== '' && Number(pz.grid[r][c]) === Number(pz.solution[r][c]))) return;

      if (Number(val) === Number(pz.solution[r][c])) {
        pz.grid[r][c] = val;
        this._applyCorrect(fxX, fxY, 28);
        const nextEmpty = this._findFirstEmptyCell();
        this.selCell = nextEmpty;
        if (!nextEmpty) {
          this.owl.cheer();
          this._finish(true);
        }
      } else {
        this._applyMistake('同时核对这一行的横等式与这一列的竖等式哦！', [{ r, c }]);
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
      if (this.finished || this.mistVeilTimer > 0 || this.puzzleKind !== 'magic_square' || !this.selCell) return;
      const { r, c } = this.selCell;
      const pz = this.puzzle;
      if (pz.fixed[r][c] || pz.grid[r][c] === pz.solution[r][c]) return;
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
      if (this._isEditableGridKind()) {
        const isCross = this._isCrosswordKind();
        const cell = this.selCell || (isCross ? this._findNextCrossEmptyCell() : this._findFirstEmptyCell());
        if (!cell) return;
        const res = storage.spendCoins(10);
        if (!res.ok) {
          this.app.showToast('需 10 魔力水晶启动星轨推演提示');
          return;
        }
        const pz = this.puzzle;
        const ans = pz.solution[cell.r][cell.c];
        pz.grid[cell.r][cell.c] = ans;
        this.correctCount += 1;
        this.selCell = isCross ? this._findNextCrossEmptyCell() : this._findFirstEmptyCell();
        if (audio) audio.playMatch();
        this._sayOwl(`星轨帮你填出了 “${ans}”！`, 2.2);
        if (!this.selCell) this._finish(true);
      } else if (this.puzzleKind === 'word_search') {
        const target = this.puzzle.targets.find((t) => !this.wsFoundWords.has(t.word));
        if (!target) return;
        const res = storage.spendCoins(10);
        if (!res.ok) {
          this.app.showToast('需 10 魔力水晶点亮寻词罗盘');
          return;
        }
        this.wsFoundWords.add(target.word);
        target.cells.forEach((pt) => this.wsFoundCells.add(`${pt.r},${pt.c}`));
        this.wsPicked = [];
        this.correctCount += 1;
        if (audio) {
          audio.playMatch();
          if (audio.speakEnglish) audio.speakEnglish(target.word);
        }
        this._sayOwl(`星轨为你点亮了 “${target.word}” (${target.cn})！`, 2.4);
        if (this.wsFoundWords.size >= this.puzzle.targets.length) this._finish(true);
      } else if (this.puzzleKind === 'poem_grid') {
        const rd = this.puzzle.rounds[this.poemRoundIdx];
        if (!rd) return;
        const res = storage.spendCoins(10);
        if (!res.ok) {
          this.app.showToast('需 10 魔力水晶点亮诗眼提示');
          return;
        }
        // 保留当前已点对的前缀，自动补入下一个正确诗字
        const validPrefix = [];
        for (let k = 0; k < this.poemPickedIndices.length; k++) {
          const tIdx = this.poemPickedIndices[k];
          if (rd.tiles[tIdx] === rd.verseChars[k]) validPrefix.push(tIdx);
          else break;
        }
        this.poemPickedIndices = validPrefix;
        const nextChar = rd.verseChars[this.poemPickedIndices.length];
        const nextTileIdx = rd.tiles.findIndex((ch, idx) => ch === nextChar && !this.poemPickedIndices.includes(idx));
        if (nextTileIdx !== -1) {
          this._sayOwl(`诗眼提示：第 ${this.poemPickedIndices.length + 1} 字是“${nextChar}”！`, 2.2);
          this._tapPoemTile(nextTileIdx, this.app.runtime.width * 0.5, this.app.runtime.height * 0.52);
        }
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
      this.tfSecondIdx = -1;
      this.tfOp = null;
      this.tfHistory = [];
      this.tfLastWrongText = '';
      this._sayOwl(
        `第 ${rIdx + 1}/${this.puzzle.rounds.length} 局：用完 ${rd.cards.length} 张牌凑出 ${rd.target} 点！`,
        3.6
      );
    }

    _executeTwentyFourMerge(idxA, op, idxB, fxX, fxY) {
      const { audio } = this.app;
      const cA = this.tfCards[idxA];
      const cB = this.tfCards[idxB];
      if (!cA || !cB || idxA === idxB) return;

      let lhs = cA;
      let rhs = cB;
      let resVal = 0;
      if (op === '+') {
        resVal = lhs.val + rhs.val;
      } else if (op === '-') {
        if (lhs.val < rhs.val && this.ageTier !== 'senior') {
          lhs = cB;
          rhs = cA;
        }
        resVal = lhs.val - rhs.val;
      } else if (op === '×') {
        resVal = lhs.val * rhs.val;
      } else if (op === '÷') {
        if (rhs.val !== 0 && lhs.val % rhs.val === 0) {
          resVal = lhs.val / rhs.val;
        } else if (lhs.val !== 0 && rhs.val % lhs.val === 0) {
          lhs = cB;
          rhs = cA;
          resVal = lhs.val / rhs.val;
        } else {
          this.app.showToast('这两张牌相除不是整数哦，换个符号或牌试试~');
          this.tfSecondIdx = -1;
          this.tfOp = null;
          return;
        }
      }

      const stepText = `${lhs.val} ${op} ${rhs.val} = ${resVal}`;
      const snapshot = this.tfCards.map((c) => ({ ...c }));
      this.tfHistory.push({ cards: snapshot, stepText });
      this.tfLastWrongText = '';

      const merged = {
        id: Date.now() + Math.random(),
        val: resVal,
        expr: `${lhs.expr}${op}${rhs.expr}`,
        fromStep: `${lhs.val}${op}${rhs.val}`
      };
      const nextCards = [];
      this.tfCards.forEach((item, idx) => {
        if (idx === idxA) nextCards.push(merged);
        else if (idx !== idxB) nextCards.push(item);
      });
      this.tfCards = nextCards;
      this.tfSelIdx = -1;
      this.tfSecondIdx = -1;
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
          const fullSteps = this.tfHistory.map((h) => h.stepText).join('，');
          this.tfLastWrongText = `上次：${fullSteps}（得 ${resVal}，目标是 ${rd.target}）`;
          this._sayOwl(`刚才算出 ${resVal}（目标 ${rd.target}），换个加减顺序再试一次吧！`, 3.4);
          if (audio) audio.playWrong();
          this.tfCards = rd.cards.map((v, idx) => ({ id: idx, val: v, expr: String(v) }));
          this.tfHistory = [];
        }
      } else {
        if (audio) audio.playTap();
        const rd = this.puzzle.rounds[this.tfRoundIdx];
        this._sayOwl(`第 ${this.tfHistory.length} 步算出 ${stepText}！继续把新牌 ${resVal} 和剩下的牌算出 ${rd.target}`, 3.0);
      }
    }

    _tapTwentyFourCard(cIdx, fxX, fxY) {
      if (this.finished || this.puzzleKind !== 'twenty_four') return;
      const { audio } = this.app;

      // 情况 1：尚未选第 1 张牌 -> 选中第 1 张牌（若已提前选了运算符，保留运算符）
      if (this.tfSelIdx === -1) {
        this.tfSelIdx = cIdx;
        this.tfSecondIdx = -1;
        if (audio) audio.playTap();
        return;
      }

      // 再次点击已选中的第 1 张牌 -> 取消选择
      if (this.tfSelIdx === cIdx) {
        if (this.tfSecondIdx !== -1) {
          this.tfSelIdx = this.tfSecondIdx;
          this.tfSecondIdx = -1;
        } else {
          this.tfSelIdx = -1;
          this.tfOp = null;
        }
        if (audio) audio.playTap();
        return;
      }

      // 情况 2：已选第 1 张牌且已选运算符 -> 立即合并计算！
      if (this.tfOp) {
        this._executeTwentyFourMerge(this.tfSelIdx, this.tfOp, cIdx, fxX, fxY);
        return;
      }

      // 情况 3：已选第 1 张牌但还没点运算符，玩家直接点了第 2 张牌 -> 记录第 2 张牌，等点运算符即刻合并！
      if (this.tfSecondIdx === cIdx) {
        this.tfSecondIdx = -1;
      } else {
        this.tfSecondIdx = cIdx;
      }
      if (audio) audio.playTap();
    }

    _tapTwentyFourOp(op) {
      if (this.finished || this.puzzleKind !== 'twenty_four') return;
      const { audio } = this.app;
      // 若玩家已经先点选了两张数字牌，再点运算符 -> 立即执行合并计算！
      if (this.tfSelIdx !== -1 && this.tfSecondIdx !== -1) {
        const w = this.app.runtime.width;
        const h = this.app.runtime.height;
        this._executeTwentyFourMerge(this.tfSelIdx, op, this.tfSecondIdx, w * 0.5, h * 0.5);
        return;
      }
      this.tfOp = this.tfOp === op ? null : op;
      if (audio) audio.playTap();
    }

    _undoTwentyFourStep() {
      if (this.finished || this.puzzleKind !== 'twenty_four') return;
      if (this.tfSelIdx !== -1 || this.tfOp || this.tfSecondIdx !== -1) {
        this.tfSelIdx = -1;
        this.tfSecondIdx = -1;
        this.tfOp = null;
        if (this.app.audio) this.app.audio.playTap();
        return;
      }
      if (this.tfHistory.length > 0) {
        const prev = this.tfHistory.pop();
        this.tfCards = prev.cards;
        this.tfSelIdx = -1;
        this.tfSecondIdx = -1;
        this.tfOp = null;
        if (this.app.audio) this.app.audio.playTap();
      }
    }

    _resetTwentyFourRound() {
      if (this.finished || this.puzzleKind !== 'twenty_four') return;
      const rd = this.puzzle.rounds[this.tfRoundIdx];
      this.tfCards = rd.cards.map((v, idx) => ({ id: idx, val: v, expr: String(v) }));
      this.tfSelIdx = -1;
      this.tfSecondIdx = -1;
      this.tfOp = null;
      this.tfHistory = [];
      this.tfLastWrongText = '';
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
          : this.puzzleKind === 'twenty_four'
          ? '巧算星盘神机妙算通关！'
          : this.puzzleKind === 'memory_flip'
          ? '星象知识翻牌全部配对！'
          : this.puzzleKind === 'star_maze'
          ? '星轨迷宫集钥破阵成功！'
          : this.puzzleKind === 'alpha_sudoku'
          ? `真言字母数独破阵（${this.puzzle.magicWord} · ${this.puzzle.magicMeaning}）！`
          : this.puzzleKind === 'word_cross'
          ? '英语十字单词拼写全数贯通！'
          : this.puzzleKind === 'poem_cross'
          ? '古诗名句十字填字圆满吟成！'
          : this.puzzleKind === 'word_search'
          ? '字母寻词方格全数点亮！'
          : this.puzzleKind === 'poem_grid'
          ? '诗词宫格名句全数吟成！'
          : this.puzzleKind === 'idiom_cross'
          ? '博学纵横字格圆满贯通！'
          : this.puzzleKind === 'calc_cross'
          ? '纵横双向算式方格破译成功！'
          : '魔法数独逻辑破阵成功！';

      const buildMindNearMiss = () => {
        const pz = this.puzzle || {};
        if (this.puzzleKind === 'poem_grid' && Array.isArray(pz.rounds)) {
          const rd = pz.rounds[this.poemRoundIdx] || pz.rounds[0];
          return {
            prompt: rd ? rd.clue : '古诗宫格试炼',
            answer: rd && Array.isArray(rd.verseChars) ? rd.verseChars.join('') : '按诗意顺次连字',
            explain: '先在字阵中找到首字与韵脚，再顺着句意依次点亮',
            detail: `已完成 ${this.poemRoundIdx}/${pz.rounds.length} 阙 · 用时 ${this.elapsedSec.toFixed(1)} 秒`
          };
        }
        if (this.puzzleKind === 'twenty_four' && Array.isArray(pz.rounds)) {
          const rd = pz.rounds[this.tfRoundIdx] || pz.rounds[0];
          return {
            prompt: rd ? `牌组 [${rd.cards.join(', ')}] 凑 ${rd.target} 点` : '巧算星盘',
            answer: (rd && rd.hint) || '先观察加减乘除凑整关系',
            explain: '灵活尝试相邻两张牌的和差或倍数关系',
            detail: `已完成 ${this.tfRoundIdx}/${pz.rounds.length} 局`
          };
        }
        if (this.puzzleKind === 'memory_flip') {
          const donePairs = Math.floor((this.flipMatched ? this.flipMatched.size : 0) / 2);
          return {
            prompt: `已配对 ${donePairs}/${pz.pairCount || 0} 组知识星牌`,
            answer: '翻牌时默念关键词位置配对更快',
            explain: '利用开局铭记时间先锁定四角星牌',
            detail: `最高连击 ${this.maxCombo}`
          };
        }
        if (this.puzzleKind === 'star_maze') {
          return {
            prompt: `已收集 ${(this.mazeKeysGot && this.mazeKeysGot.size) || 0}/${pz.keyCount || 1} 把星钥`,
            answer: '先绕开石墙集齐全部星钥再奔向终点门',
            explain: '支持手指滑屏、点相邻路格或按底部方向键移动',
            detail: `已探索 ${this.mazeSteps || 0} 步`
          };
        }
        if (this.puzzleKind === 'word_search' && Array.isArray(pz.targets)) {
          const unfound = pz.targets.find((t) => !this.wsFoundWords.has(t.word)) || pz.targets[0];
          return {
            prompt: `已点亮 ${this.wsFoundWords.size}/${pz.targets.length} 个隐藏单词`,
            answer: unfound ? `${unfound.word}（${unfound.cn}）` : '先找首字母定位方向',
            explain: '在方格中定位单词首字母后沿横或竖顺次点亮',
            detail: `本次连击 ${this.maxCombo}`
          };
        }
        if (this.puzzleKind === 'pattern_cipher' && Array.isArray(pz.rounds)) {
          const rd = pz.rounds[this.cipherRoundIdx] || pz.rounds[0];
          return {
            prompt: `符文破译第 ${this.cipherRoundIdx + 1}/${pz.rounds.length} 卷`,
            answer: rd ? `${rd.clue}` : '分别观察图形周期与数字差值',
            explain: '把图形形状规律与数字增减拆开看就一目了然啦',
            detail: `本次连击 ${this.maxCombo}`
          };
        }
        if (this._isCrosswordKind() && Array.isArray(pz.words)) {
          const aw = this._getActiveCrossWord() || pz.words[0];
          return {
            prompt: aw ? `${aw.num}${aw.dir === 'across' ? '横' : '竖'}：${aw.clue}` : '纵横字格试炼',
            answer: aw ? aw.word : '利用交叉格已知字突破',
            explain: '先填出最有把握的一词，交叉字会帮你锁定另一词',
            detail: `全盘仅剩 ${this._countSudokuEmpty()} 格未填`
          };
        }
        if (this.puzzleKind === 'schulte') {
          return {
            prompt: `本次已按顺序点亮到数字 ${Math.max(1, this.schulteNextNum - 1)}`,
            answer: `下一枚目标数字是 ${this.schulteNextNum}`,
            explain: '视线轻落棋盘中心，用余光扫视四周更快定位',
            detail: `用时 ${this.elapsedSec.toFixed(1)} 秒`
          };
        }
        if (this.puzzleKind === 'memory_matrix') {
          return {
            prompt: `第 ${this.memRoundIdx + 1} 轮已还原 ${this.memFound.size} 颗星石`,
            answer: '把亮起的星石连成几何形状更好记',
            explain: '将分散坐标联想成L形或三角形即可轻松记住',
            detail: `最高连击 ${this.maxCombo}`
          };
        }
        return {
          prompt: `全盘仅剩 ${this._countSudokuEmpty()} 个空格就破阵啦`,
          answer: this.puzzleKind === 'alpha_sudoku' && pz.magicWord ? `首行真言：${pz.magicWord}（${pz.magicMeaning}）` : '先从已知数字最多的一行或一宫填起',
          explain: '优先寻找只缺 1 个格子的行、列或宫即可稳稳突破',
          detail: `本次连击 ${this.maxCombo} · 用时 ${this.elapsedSec.toFixed(1)} 秒`
        };
      };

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
        nearMiss: stars === 0 ? buildMindNearMiss() : null,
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
                regionId: this.regionId,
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

    onPointerDown(x, y) {
      if (this.puzzleKind === 'star_maze' && !this.finished && this.mistVeilTimer <= 0) {
        this._mazeSwipeStart = { x, y };
      } else {
        this._mazeSwipeStart = null;
      }
    }

    onPointerUp(x, y) {
      if (!this._mazeSwipeStart) return false;
      const st = this._mazeSwipeStart;
      this._mazeSwipeStart = null;
      if (this.puzzleKind !== 'star_maze' || this.finished || this.mistVeilTimer > 0 || !this.mazePos) return false;
      const dx = x - st.x;
      const dy = y - st.y;
      if (Math.hypot(dx, dy) < 22) return false;
      const dr = Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 1 : -1) : 0;
      const dc = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : -1) : 0;
      this._moveMazeTo(this.mazePos.r + dr, this.mazePos.c + dc, this.app.runtime.width * 0.5, this.app.runtime.height * 0.55);
      return true;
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

      const timerPaused =
        this.mistVeilTimer > 0 ||
        (this.puzzleKind === 'memory_matrix' && this.memPhase !== 'recall') ||
        (this.puzzleKind === 'memory_flip' && this.flipPhase === 'peek');

      if (!timerPaused) {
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

      const activeSubj = this.regionId || this.subject || 'math';
      const th = ui.getSubjectTheme(activeSubj);
      const isEggy = ui.isEggyStyle && ui.isEggyStyle();

      // ====== 1. 科目专属竖版画境背景（蛋仔模式切换为明快晴空糖果波点背景） ======
      if (isEggy) {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#58C8FF');
        sky.addColorStop(0.5, '#A6E8FF');
        sky.addColorStop(1, '#FFEBF6');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);
        ui.drawSubjectPattern(ctx, 0, 0, W, H, activeSubj, 0.12);
      } else {
        if (!ui.drawCoverImage(ctx, this.stageBgArt, 0, 0, W, H, 0.5, 0.35)) {
          ctx.fillStyle = '#1E2440';
          ctx.fillRect(0, 0, W, H);
        }
        const shade = ctx.createLinearGradient(0, 0, 0, H);
        shade.addColorStop(0, th.glassDarkTop.replace(/0\.\d+\)/, '0.46)'));
        shade.addColorStop(0.5, th.glassDarkTop.replace(/0\.\d+\)/, '0.68)'));
        shade.addColorStop(1, th.glassDarkBot.replace(/0\.\d+\)/, '0.88)'));
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, W, H);
      }

      // ====== 2. 顶部轻奢磨砂 HUD ======
      ui.drawWoodPlaque(ctx, 10, topY, 38, 38, 19, { subject: activeSubj, noPattern: true });
      ui.drawIcon(ctx, 'assets/ui/wood-back.png', 18, topY + 8, 22, 22);
      hitZones.add('mind-back', 8, topY - 2, 44, 44, () => {
        if (this.app.audio) this.app.audio.playTap();
        if (this.regionId) {
          if (this.app.tryRefundUntouchedStage) {
            this.app.tryRefundUntouchedStage(this.correctCount > 0 || this.playerHp < this.playerMaxHp);
          }
          this.app.openRegionMap(this.regionId, { focusStage: this.stageIndex });
        } else {
          this.app.switchScene('world');
        }
      });

      const rawTitle = this.stageConfig
        ? `${this.stageConfig.code} ${ui.t(this.stageConfig.name)}`
        : isEggy && themeCfg
        ? themeCfg.getQuestionTypeLabel(this.puzzleKind, (pz && pz.label) || '趣味方格', 'eggy')
        : (pz && pz.label) || '思维试炼';
      const titleTxt = ui.t(rawTitle);
      ui.drawWoodPlaque(ctx, 54, topY + 1, W - 150, 36, 18, { dark: true, subject: activeSubj });
      ui.drawIcon(ctx, th.icon, 60, topY + 7, 24, 24);
      ctx.font = '700 12.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
      ctx.fillStyle = '#FFF9F0';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(titleTxt, 89, topY + 19);

      const urgent = this.timeLeft <= 10;
      ui.drawWoodPlaque(ctx, W - 90, topY + 1, 80, 36, 18, { dark: true, subject: activeSubj, noPattern: true });
      ui.drawIcon(ctx, 'assets/ui/hourglass.png', W - 82, topY + 10, 18, 18);
      ctx.font = '700 12.5px "PingFang SC", sans-serif';
      ctx.fillStyle = urgent ? '#FF9C9C' : th.accentBright;
      ctx.textAlign = 'left';
      ctx.fillText(`${Math.ceil(this.timeLeft)}s`, W - 60, topY + 19);

      // 第二行：护心值 + 魔法秘宝快捷栏（药水/护盾/沙漏）+ 玩法副标题 + 星轨提示按钮
      const row2Y = topY + 44;
      ui.roundRectPath(ctx, 12, row2Y, 82, 26, 13);
      ctx.fillStyle = 'rgba(42, 28, 18, 0.82)';
      ctx.fill();
      if (this.playerMaxHp > 3) {
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = '#FFE285';
        ctx.stroke();
      }
      ctx.font = '800 10.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#FFD99E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${isEggy ? '红心' : '护心'} ${this.playerHp}/${this.playerMaxHp}`, 53, row2Y + 13.5);

      const mindInv = (this.app.storage.loadProfile().inventory) || {};
      [
        { id: 'potion_hp', count: mindInv.potion_hp || 0 },
        { id: 'shield_charm', count: mindInv.shield_charm || 0, active: this.shieldActive },
        { id: 'time_sand', count: mindInv.time_sand || 0 }
      ].forEach((qi, k) => {
        const qx = 98 + k * 29;
        ui.roundRectPath(ctx, qx, row2Y, 26, 26, 8);
        ctx.fillStyle = qi.active
          ? 'rgba(28, 76, 108, 0.92)'
          : qi.count > 0
          ? 'rgba(42, 28, 48, 0.86)'
          : 'rgba(42, 28, 48, 0.4)';
        ctx.fill();
        ctx.lineWidth = qi.active ? 1.7 : 1.2;
        ctx.strokeStyle = qi.active ? '#8CF6FF' : qi.count > 0 ? '#E8C26A' : '#6A5644';
        ctx.stroke();
        ctx.save();
        ctx.globalAlpha = qi.count > 0 || qi.active ? 1 : 0.45;
        ui.drawMagicItemArt(ctx, qi.id, qx + 13, row2Y + 12.5, 20);
        ctx.restore();
        ctx.font = '800 8.5px "PingFang SC", sans-serif';
        ctx.fillStyle = qi.active ? '#9CF8FF' : '#FFF8E8';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(qi.active ? (isEggy ? '盾' : '御') : String(qi.count), qx + 24.5, row2Y + 25);
        hitZones.add(`mind-item-${qi.id}`, qx - 1, row2Y - 2, 28, 30, () => {
          if (this.finished) return;
          const { storage, audio, vfx } = this.app;
          if (qi.id === 'potion_hp') {
            if (this.playerHp >= this.playerMaxHp) return this.app.showToast('护心已满');
            if (!storage.useInventoryItem('potion_hp').ok) return this.app.showToast('药水不足');
            this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 1);
            if (audio) audio.playPour();
            if (vfx) vfx.spawnFloatText(this.mage.x + 16, this.mage.y - 60, '+1 护心!', '#9AF5B4', 13.5);
          } else if (qi.id === 'shield_charm') {
            if (this.shieldActive) return this.app.showToast('护盾守护中');
            if (!storage.useInventoryItem('shield_charm').ok) return this.app.showToast('护盾不足');
            this.shieldActive = true;
            if (audio) audio.playMatch();
            if (vfx) vfx.spawnFloatText(this.mage.x + 18, this.mage.y - 60, '圣光护盾!', '#9CF6FF', 13.5);
          } else if (qi.id === 'time_sand') {
            if (!storage.useInventoryItem('time_sand').ok) return this.app.showToast('沙漏不足');
            this.timeLeft = Math.min(180, this.timeLeft + 10);
            if (audio) audio.playTap();
            if (vfx) vfx.spawnFloatText(W - 72, topY + 42, '+10s!', '#FFE88A', 13.5);
          }
        });
      });

      const subLabel = isEggy && themeCfg
        ? themeCfg.getQuestionTypeLabel(this.puzzleKind, (pz && pz.label) || '趣味方格', 'eggy')
        : (pz && pz.label) || '思维试炼';
      ctx.font = '800 10.8px "PingFang SC", sans-serif';
      ctx.fillStyle = isEggy ? '#22305E' : '#FFF3D1';
      ctx.textAlign = 'center';
      ctx.fillText(subLabel, 185 + (W - 94 - 185) * 0.5, row2Y + 13.5, Math.max(60, W - 284));

      const hintLabel = this.puzzleKind === 'schulte' ? `找数字 ${this.schulteNextNum}` : '提示 10晶';
      ui.drawGoldButton(ctx, W - 92, row2Y, 80, 26, hintLabel, { fontSize: 10.5, r: 12 });
      hitZones.add('mind-hint', W - 92, row2Y, 80, 26, () => this._triggerHint());

      // ====== 3. 小法师 + 猫头鹰演出与状态条（精准避让顶栏护心胶囊与中央题牌） ======
      const stageBandY = row2Y + 34;
      this.mage.scale = 0.28;
      this.mage.x = 34;
      this.mage.y = stageBandY + 68;
      this.mage.render(ctx);
      if (this.shieldActive) {
        ui.drawSacredShieldBarrier(ctx, this.mage.x, this.mage.y - 38, 32);
      }
      hitZones.add('mind-mage-tap', 4, stageBandY, 62, 74, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.mage.playWin();
        if (this.app.vfx) this.app.vfx.spawnBurst(this.mage.x, this.mage.y - 38, 'gold', 8);
      });

      this.owl.x = W - 34;
      this.owl.y = stageBandY + 42;
      this.owl.render(ctx);

      // 中央目标状态牌
      const statusW = W - 134;
      const statusX = (W - statusW) * 0.5;
      ui.drawParchmentPanel(ctx, statusX, stageBandY + 4, statusW, 64, 14, { subject: activeSubj });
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
        const head = ui.t(
          this.memPhase === 'preview'
            ? `铭记星石 (${this.memPhaseTimer.toFixed(1)}s)`
            : `还原星石 ${this.memFound.size}/${rd.count}`
        );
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
        ctx.fillText(ui.t(`洛书等和目标：每行/每列 = ${pz.targetSum}`), W * 0.5, stageBandY + 26);
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#6A4A2E';
        ctx.fillText(ui.t(`剩余阵眼 ${rem} 格 · 填满后珠灯亮起即达标`), W * 0.5, stageBandY + 50);
      } else if (this.puzzleKind === 'pattern_cipher') {
        ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#5C2C6E';
        ctx.fillText(ui.t(`符文破译 第 ${this.cipherRoundIdx + 1}/${pz.rounds.length} 卷`), W * 0.5, stageBandY + 26);
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#6A4A2E';
        ctx.fillText(ui.t(`观察徽章图案与数字规律，选出第 6 枚阵眼`), W * 0.5, stageBandY + 50);
      } else if (this.puzzleKind === 'twenty_four') {
        const rd = pz.rounds[this.tfRoundIdx];
        ctx.font = '700 13.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
        ctx.fillStyle = '#243862';
        ctx.fillText(
          `用完 ${rd.cards.length} 张牌算出 ${rd.target}（第 ${this.tfRoundIdx + 1}/${pz.rounds.length} 局）`,
          W * 0.5,
          stageBandY + 24
        );
        ctx.font = '600 10.2px "PingFang SC", sans-serif';
        ctx.fillStyle = '#525A78';
        ctx.fillText(`每次选 2 张牌做运算合并，分 ${rd.cards.length - 1} 步合成 ${rd.target}`, W * 0.5, stageBandY + 49);
      } else if (this.puzzleKind === 'memory_flip') {
        const matchedPairs = Math.floor(this.flipMatched.size / 2);
        ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = this.flipPhase === 'peek' ? '#1E5B88' : '#5A2E6A';
        ctx.fillText(
          ui.t(
            this.flipPhase === 'peek'
              ? `铭记牌面 (${this.flipTimer.toFixed(1)}s)`
              : `已配对 ${matchedPairs}/${pz.pairCount} 组`
          ),
          W * 0.5,
          stageBandY + 26
        );
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#5A3E24';
        ctx.fillText(ui.t(`免伤探索剩余 ${this.flipMissesLeft} 次 · 连击 ${this.combo}`), W * 0.5, stageBandY + 50);
      } else if (this.puzzleKind === 'star_maze') {
        ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#1E5E52';
        ctx.fillText(ui.t(`星钥收集：${this.mazeKeysGot.size}/${pz.keyCount} 把`), W * 0.5, stageBandY + 26);
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#5A3E24';
        ctx.fillText(
          ui.t(this.mazeKeysGot.size >= pz.keyCount ? '传送门已开启！快前往右下角【终】' : '点相邻路格或底部方向键寻路集钥'),
          W * 0.5,
          stageBandY + 50
        );
      } else if (this.puzzleKind === 'alpha_sudoku') {
        const rem = this._countSudokuEmpty();
        ctx.font = '700 13.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
        ctx.fillStyle = '#2B2244';
        ctx.fillText(ui.t(`首行真言：${pz.magicWord} (${pz.magicMeaning}) · 剩${rem}格`), W * 0.5, stageBandY + 25);
        ctx.font = '600 10.5px "PingFang SC", sans-serif';
        ctx.fillStyle = '#5C5078';
        ctx.fillText(`行列宫字母 ${pz.letters.join(' · ')} 均不重复`, W * 0.5, stageBandY + 49);
      } else if (this._isCrosswordKind()) {
        const rem = this._countSudokuEmpty();
        const aw = this._getActiveCrossWord();
        const wordRem = aw
          ? aw.cells.reduce((acc, pt) => acc + (pz.grid[pt.r][pt.c] === '' ? 1 : 0), 0)
          : rem;
        const dirTag = aw
          ? `${aw.num}${aw.dir === 'across' ? '横' : '竖'}(${aw.cells.length}${this.puzzleKind === 'word_cross' ? '字母' : '字'})`
          : '十字填字';
        ctx.font = '700 13px "PingFang SC", "Hiragino Sans GB", sans-serif';
        ctx.fillStyle = '#26203E';
        ctx.fillText(`${dirTag} · 本词剩 ${wordRem} 格（全盘 ${rem}）`, W * 0.5, stageBandY + 24);
        ctx.font = '600 10.5px "PingFang SC", sans-serif';
        ctx.fillStyle = '#554A72';
        let clueTxt = aw ? `线索：${aw.clue}` : '点选下方词号或交叉方格切换横竖线索';
        while (clueTxt.length > 4 && ctx.measureText(clueTxt).width > statusW - 18) {
          clueTxt = clueTxt.slice(0, -2) + '…';
        }
        ctx.fillText(clueTxt, W * 0.5, stageBandY + 49);
      } else if (this.puzzleKind === 'word_search') {
        ctx.font = '700 14px "PingFang SC", "Hiragino Sans GB", sans-serif';
        ctx.fillStyle = '#1E4C5C';
        ctx.fillText(`字母寻词：已点亮 ${this.wsFoundWords.size}/${pz.targets.length} 词`, W * 0.5, stageBandY + 24);
        ctx.font = '600 10.2px "PingFang SC", sans-serif';
        ctx.fillStyle = '#4E5872';
        let tLine = pz.targets.map((t) => `${t.cn}(${t.word.length})`).join(' · ');
        while (tLine.length > 4 && ctx.measureText(tLine).width > statusW - 16) {
          tLine = tLine.slice(0, -2) + '…';
        }
        ctx.fillText(tLine, W * 0.5, stageBandY + 49);
      } else if (this.puzzleKind === 'poem_grid') {
        const rd = pz.rounds[this.poemRoundIdx];
        ctx.font = '700 14px "PingFang SC", "Songti SC", serif';
        ctx.fillStyle = '#1E4E42';
        ctx.fillText(
          ui.t(`第 ${this.poemRoundIdx + 1}/${pz.rounds.length} 阙 · ${rd.verseChars.length === 5 ? '五言九宫' : '七言十二宫'}`).replace('阙', isEggy ? '题' : '阙'),
          W * 0.5,
          stageBandY + 24
        );
        ctx.font = '600 10.2px "PingFang SC", sans-serif';
        ctx.fillStyle = '#485A56';
        let pClue = rd.clue;
        while (pClue.length > 4 && ctx.measureText(pClue).width > statusW - 16) {
          pClue = pClue.slice(0, -2) + '…';
        }
        ctx.fillText(pClue, W * 0.5, stageBandY + 49);
      } else if (this.puzzleKind === 'calc_cross') {
        const rem = this._countSudokuEmpty();
        ctx.font = '700 14px "PingFang SC", "Hiragino Sans GB", sans-serif';
        ctx.fillStyle = '#243C68';
        ctx.fillText(`纵横双向算式 · 剩余 ${rem} 格`, W * 0.5, stageBandY + 24);
        ctx.font = '600 10.5px "PingFang SC", sans-serif';
        ctx.fillStyle = '#4E5A78';
        ctx.fillText('填入数字让横三道与竖三道等式同时成立', W * 0.5, stageBandY + 49);
      } else {
        const rem = this._countSudokuEmpty();
        ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#4B2A12';
        ctx.fillText(`剩余空格：${rem} 格`, W * 0.5, stageBandY + 26);
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#6A4A2E';
        ctx.fillText(`每行 / 每列 / 每宫 1~${pz.size} 不重复`, W * 0.5, stageBandY + 50);
      }

      // 猫头鹰暖心短句条（自动裁剪防溢出）
      const tipY = stageBandY + 76;
      if (this.owlLine) {
        ui.roundRectPath(ctx, 18, tipY, W - 36, 26, 13);
        ctx.fillStyle = isEggy ? 'rgba(54, 62, 138, 0.90)' : 'rgba(46, 32, 20, 0.84)';
        ctx.fill();
        ui.drawWrappedText(ctx, ui.t(`猫头鹰：${this.owlLine}`), W * 0.5, tipY + 6.5, W - 56, 14, {
          font: '800 11px "Songti SC", "PingFang SC", serif',
          color: '#FFF2C8',
          align: 'center',
          maxLines: 1
        });
      }

      // ====== 4. 棋盘主区域 ======
      const boardTop = tipY + 34;
      const hasTwoRowPad =
        this._isCrosswordKind() ||
        this.puzzleKind === 'calc_cross';
      const hasBottomPad =
        hasTwoRowPad ||
        this.puzzleKind === 'sudoku' ||
        this.puzzleKind === 'alpha_sudoku' ||
        this.puzzleKind === 'magic_square' ||
        this.puzzleKind === 'pattern_cipher' ||
        this.puzzleKind === 'star_maze' ||
        this.puzzleKind === 'word_search' ||
        this.puzzleKind === 'poem_grid';
      const keypadReserve = hasTwoRowPad
        ? 114 + runtime.safeBottom * 0.4
        : hasBottomPad
        ? 96 + runtime.safeBottom * 0.4
        : 36 + runtime.safeBottom * 0.4;
      const availH = Math.max(220, H - boardTop - keypadReserve);
      const boardSize = Math.min(W - 36, availH, 336);
      const boardX = (W - boardSize) * 0.5;
      const boardY = boardTop + Math.max(0, (availH - boardSize) * 0.3);

      ui.drawParchmentPanel(ctx, boardX - 10, boardY - 10, boardSize + 20, boardSize + 20, 18, { subject: activeSubj });

      if (this.puzzleKind === 'sudoku' || this.puzzleKind === 'alpha_sudoku') {
        this._renderSudokuBoard(ctx, hitZones, boardX, boardY, boardSize, W, H);
      } else if (this._isCrosswordKind()) {
        this._renderCrosswordBoard(ctx, hitZones, boardX, boardY, boardSize, W, H);
      } else if (this.puzzleKind === 'word_search') {
        this._renderWordSearchBoard(ctx, hitZones, boardX, boardY, boardSize, W, H);
      } else if (this.puzzleKind === 'poem_grid') {
        this._renderPoemGridBoard(ctx, hitZones, boardX, boardY, boardSize, W, H);
      } else if (this.puzzleKind === 'calc_cross') {
        this._renderCalcCrossBoard(ctx, hitZones, boardX, boardY, boardSize, W, H);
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

      // 迷雾天气轻遮罩（前 1 秒淡散，期间拦截盲点避免误扣生命）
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
        ctx.fillText(ui.t('迷雾正在散开...（轻触可拨开）'), W * 0.5, boardY + boardSize * 0.5);
        ctx.restore();
        hitZones.add('mind-mist-shield', 0, boardY - 12, W, Math.max(200, H - boardY + 12), () => {
          this.mistVeilTimer = 0;
          if (this.app.audio) this.app.audio.playTap();
        });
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
      const isAlpha = this.puzzleKind === 'alpha_sudoku';
      const activeSubj = this.regionId || this.subject || 'math';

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
          const isMagicRow = isAlpha && r === 0;

          ctx.fillStyle = isErr
            ? 'rgba(232, 118, 96, 0.62)'
            : isSel
            ? '#FFF0B8'
            : isMagicRow
            ? isFixed
              ? '#F3E3BD'
              : '#FFF7DF'
            : isFixed
            ? '#ECE0C6'
            : sameLineOrBox
            ? '#FAF2DC'
            : '#FFFDF8';
          ctx.fillRect(cx + 1, cy + 1, cellPx - 2, cellPx - 2);

          if (isMagicRow && c === 0) {
            ctx.font = '700 8.5px "PingFang SC", sans-serif';
            ctx.fillStyle = '#B87A1E';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText('真言', cx + 3.5, cy + 2.5);
          }

          if (isSel) {
            ctx.strokeStyle = '#D6891F';
            ctx.lineWidth = 2.6;
            ctx.strokeRect(cx + 2, cy + 2, cellPx - 4, cellPx - 4);
          }

          const val = pz.grid[r][c];
          if (val !== 0 && val !== '') {
            ctx.font = isAlpha
              ? `700 ${Math.round(cellPx * 0.48)}px "PingFang SC", "Helvetica Neue", sans-serif`
              : `800 ${Math.round(cellPx * 0.48)}px "PingFang SC", "Songti SC", serif`;
            ctx.fillStyle = isFixed ? '#2A1E38' : '#1A6D8C';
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

      // 细香槟金网格线 + 深胡桃宫格分界线
      ctx.save();
      for (let i = 0; i <= n; i++) {
        const thickH = i % pz.boxR === 0;
        ctx.strokeStyle = thickH ? '#362648' : 'rgba(138, 108, 68, 0.34)';
        ctx.lineWidth = thickH ? 2.4 : 1;
        ctx.beginPath();
        ctx.moveTo(bx, by + i * cellPx);
        ctx.lineTo(bx + sizePx, by + i * cellPx);
        ctx.stroke();

        const thickV = i % pz.boxC === 0;
        ctx.strokeStyle = thickV ? '#362648' : 'rgba(138, 108, 68, 0.34)';
        ctx.lineWidth = thickV ? 2.4 : 1;
        ctx.beginPath();
        ctx.moveTo(bx + i * cellPx, by);
        ctx.lineTo(bx + i * cellPx, by + sizePx);
        ctx.stroke();
      }
      ctx.restore();

      // 底部数字或小写字母宝石键盘
      const keys = isAlpha ? pz.letters : Array.from({ length: n }, (_, i) => i + 1);
      const gap = 8;
      const padX = 16;
      const keyW = Math.min(54, (W - padX * 2 - gap * (keys.length - 1)) / keys.length);
      const totalW = keyW * keys.length + gap * (keys.length - 1);
      const startX = (W - totalW) * 0.5;
      const keyY = Math.min(H - 68 - this.app.runtime.safeBottom * 0.35, by + sizePx + 22);
      const keyH = 48;

      keys.forEach((sym) => {
        const idx = keys.indexOf(sym);
        const kx = startX + idx * (keyW + gap);
        ui.drawGoldButton(ctx, kx, keyY, keyW, keyH, String(sym), {
          fontSize: 18,
          r: 12,
          themed: true,
          subject: activeSubj,
          pressed: hitZones.isPressed(`sudoku-key-${sym}`)
        });
        hitZones.add(`sudoku-key-${sym}`, kx, keyY, keyW, keyH, () => {
          const targetX = this.selCell ? bx + (this.selCell.c + 0.5) * cellPx : bx + sizePx * 0.5;
          const targetY = this.selCell ? by + (this.selCell.r + 0.5) * cellPx : by + sizePx * 0.5;
          this._inputSudokuDigit(sym, targetX, targetY);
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

    _renderTwentyFourBoard(ctx, hitZones, bx, by, sizePx) {
      const pz = this.puzzle;
      const rd = pz.rounds[this.tfRoundIdx];
      const activeSubj = this.regionId || this.subject || 'math';
      const totalSteps = rd.cards.length - 1;
      const curStep = Math.min(totalSteps, this.tfHistory.length + 1);
      const pulse = 0.5 + Math.sin(this.time * 5.2) * 0.5;

      // 1. 顶部目标说明条 + 【撤回】+【重置】均集成于棋盘面板内部
      const btnW = 48;
      const headW = sizePx - 16 - btnW * 2 - 12;
      ui.roundRectPath(ctx, bx + 8, by + 7, headW, 30, 9);
      ctx.fillStyle = 'rgba(30, 42, 76, 0.90)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(240, 212, 148, 0.65)';
      ctx.stroke();

      ctx.font = '700 11.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#FFF3C4';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`目标：${rd.cards.length}张牌算完 = ${rd.target}`, bx + 8 + headW * 0.5, by + 22);

      const undoX = bx + sizePx - 8 - btnW * 2 - 6;
      ui.drawGoldButton(ctx, undoX, by + 7, btnW, 30, '撤回', {
        fontSize: 11,
        r: 9,
        secondary: true,
        pressed: hitZones.isPressed('tf-undo')
      });
      hitZones.add('tf-undo', undoX, by + 7, btnW, 30, () => this._undoTwentyFourStep());

      const resetX = bx + sizePx - 8 - btnW;
      ui.drawGoldButton(ctx, resetX, by + 7, btnW, 30, '重置', {
        fontSize: 11,
        r: 9,
        themed: true,
        subject: activeSubj,
        pressed: hitZones.isPressed('tf-reset')
      });
      hitZones.add('tf-reset', resetX, by + 7, btnW, 30, () => this._resetTwentyFourRound());

      // 2. 可视化实时算式台（清晰展示“第几步”、“选了哪张牌”、“选了什么符号”以及历史步骤）
      const eqY = by + 43;
      const eqH = 66;
      ui.roundRectPath(ctx, bx + 8, eqY, sizePx - 16, eqH, 12);
      ctx.fillStyle = 'rgba(244, 236, 216, 0.88)';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(198, 162, 98, 0.62)';
      ctx.stroke();

      const c1 = this.tfSelIdx !== -1 ? this.tfCards[this.tfSelIdx] : null;
      const c2 = this.tfSecondIdx !== -1 ? this.tfCards[this.tfSecondIdx] : null;
      let guideText = '';
      if (this.tfLastWrongText && this.tfHistory.length === 0 && !c1 && !this.tfOp) {
        guideText = this.tfLastWrongText;
        ctx.fillStyle = '#B4431E';
      } else if (this.tfHistory.length > 0 && !c1 && !this.tfOp) {
        guideText = `已算：${this.tfHistory.map((h) => h.stepText).join(' ； ')}  -> 请进行第 ${curStep}/${totalSteps} 步`;
        ctx.fillStyle = '#1E5E4A';
      } else if (!c1 && !this.tfOp) {
        guideText = `第 ${curStep}/${totalSteps} 步：先点击下方一张数字牌`;
        ctx.fillStyle = '#4A3C68';
      } else if (c1 && !this.tfOp && !c2) {
        guideText = `已选数字 ${c1.val} -> 请点击最下方的运算符号`;
        ctx.fillStyle = '#B85C14';
      } else if (c1 && this.tfOp && !c2) {
        guideText = `算式 ${c1.val} ${this.tfOp} ? -> 请再点另一张数字牌得出结果`;
        ctx.fillStyle = '#1B6884';
      } else if (c1 && c2 && !this.tfOp) {
        guideText = `已选 ${c1.val} 和 ${c2.val} -> 请点击最下方的运算符号合并`;
        ctx.fillStyle = '#B85C14';
      } else {
        guideText = `已选符号 ${this.tfOp} -> 请依次点击两张数字牌`;
        ctx.fillStyle = '#1B6884';
      }
      ctx.font = '600 10.2px "PingFang SC", sans-serif';
      while (guideText.length > 6 && ctx.measureText(guideText).width > sizePx - 28) {
        guideText = guideText.slice(0, -2) + '…';
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(guideText, bx + sizePx * 0.5, eqY + 14);

      // 三槽可视化公式：[ 第1张牌 ]  [ 符号 ]  [ 第2张牌 ]  =  [ 目标 / 新牌 ]
      const slotY = eqY + 27;
      const slotH = 31;
      const s1W = 64;
      const sOpW = 44;
      const s2W = 64;
      const eqSpan = s1W + 8 + sOpW + 8 + s2W + 82;
      const sx0 = bx + (sizePx - eqSpan) * 0.5;

      const drawFormulaSlot = (x, w, text, filled, waiting) => {
        ui.roundRectPath(ctx, x, slotY, w, slotH, 8);
        ctx.fillStyle = filled ? '#FFE9A6' : waiting ? `rgba(255, 244, 206, ${0.65 + pulse * 0.3})` : '#FFFDF8';
        ctx.fill();
        ctx.lineWidth = filled ? 2 : waiting ? 1.8 : 1.1;
        ctx.strokeStyle = filled ? '#C87A18' : waiting ? '#D9821E' : 'rgba(130, 108, 78, 0.45)';
        if (!filled) ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = filled ? '800 15px "PingFang SC", sans-serif' : '600 10.5px "PingFang SC", sans-serif';
        ctx.fillStyle = filled ? '#2A1C10' : waiting ? '#B85C14' : '#8C7A64';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x + w * 0.5, slotY + slotH * 0.5);
      };

      const waitCard1 = !c1;
      const waitOp = Boolean(c1 && !this.tfOp);
      const waitCard2 = Boolean(c1 && this.tfOp && !c2);

      drawFormulaSlot(sx0, s1W, c1 ? String(c1.val) : '点第1张', Boolean(c1), waitCard1);
      drawFormulaSlot(sx0 + s1W + 8, sOpW, this.tfOp ? this.tfOp : '点符号', Boolean(this.tfOp), waitOp);
      drawFormulaSlot(sx0 + s1W + 8 + sOpW + 8, s2W, c2 ? String(c2.val) : '点第2张', Boolean(c2), waitCard2);

      const resX = sx0 + s1W + 8 + sOpW + 8 + s2W + 8;
      ctx.font = '700 11.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#3B3054';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        this.tfCards.length === 2 ? `= 凑 ${rd.target}` : '= 合并新牌',
        resX,
        slotY + slotH * 0.5
      );

      // 3. 中部数字星牌区（3张牌一字居中排开，4张牌 2x2 排布，告别右下角空缺）
      const opTrayH = 54;
      const cardsTop = eqY + eqH + 8;
      const cardsAvailH = Math.max(82, sizePx - (cardsTop - by) - opTrayH - 12);
      const n = this.tfCards.length;
      const cols = n <= 3 ? n : 2;
      const rows = Math.ceil(n / Math.max(1, cols));
      const gap = n === 3 ? 9 : 11;
      const cardW = Math.min(126, (sizePx - 20 - gap * (cols - 1)) / Math.max(1, cols));
      const cardH = Math.min(106, (cardsAvailH - gap * (rows - 1)) / Math.max(1, rows));
      const gridW = cols * cardW + (cols - 1) * gap;
      const gridH = rows * cardH + (rows - 1) * gap;
      const startX = bx + (sizePx - gridW) * 0.5;
      const startY = cardsTop + Math.max(0, (cardsAvailH - gridH) * 0.5);

      this.tfCards.forEach((card, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const cx = startX + c * (cardW + gap);
        const cy = startY + r * (cardH + gap);
        const isSel1 = this.tfSelIdx === idx;
        const isSel2 = this.tfSecondIdx === idx;
        const isSel = isSel1 || isSel2;

        ui.roundRectPath(ctx, cx, cy + 2.5, cardW, cardH, 13);
        ctx.fillStyle = 'rgba(34, 28, 52, 0.22)';
        ctx.fill();

        ui.roundRectPath(ctx, cx, cy, cardW, cardH, 13);
        ctx.fillStyle = isSel1 ? '#FFE79A' : isSel2 ? '#DDF3FF' : '#FFFDF8';
        ctx.fill();
        ctx.lineWidth = isSel ? 2.6 : 1.5;
        ctx.strokeStyle = isSel1 ? '#C87214' : isSel2 ? '#2B84B8' : 'rgba(92, 72, 48, 0.55)';
        ctx.stroke();

        if (isSel) {
          ctx.font = '700 9px "PingFang SC", sans-serif';
          ctx.fillStyle = isSel1 ? '#A6540C' : '#1E6694';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(isSel1 ? '第1张' : '第2张', cx + 6, cy + 5);
        }

        ctx.font = `800 ${rows > 1 ? 23 : 27}px "PingFang SC", "Songti SC", serif`;
        ctx.fillStyle = '#241C38';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(card.val), cx + cardW * 0.5, cy + cardH * 0.46);

        if (card.fromStep) {
          ctx.font = '600 9.5px "PingFang SC", sans-serif';
          ctx.fillStyle = '#246B52';
          ctx.fillText(`由 ${card.fromStep} 合成`, cx + cardW * 0.5, cy + cardH - 11);
        } else {
          ctx.font = '500 9.5px "PingFang SC", sans-serif';
          ctx.fillStyle = 'rgba(110, 96, 128, 0.72)';
          ctx.fillText('点击选牌', cx + cardW * 0.5, cy + cardH - 11);
        }

        hitZones.add(`tf-card-${idx}`, cx, cy, cardW, cardH, () => {
          this._tapTwentyFourCard(idx, cx + cardW * 0.5, cy + cardH * 0.5);
        });
      });

      // 4. 棋盘内部底栏：高对比运算符号按键（内置在面板内，绝不会被屏幕底部裁切或遗漏！）
      const trayY = by + sizePx - opTrayH - 4;
      ui.roundRectPath(ctx, bx + 8, trayY, sizePx - 16, opTrayH - 2, 13);
      ctx.fillStyle = waitOp ? `rgba(255, 236, 184, ${0.55 + pulse * 0.35})` : 'rgba(34, 38, 68, 0.10)';
      ctx.fill();
      ctx.lineWidth = waitOp ? 1.8 : 1;
      ctx.strokeStyle = waitOp ? '#D9821E' : 'rgba(182, 152, 98, 0.38)';
      ctx.stroke();

      const ops = pz.allowedOps || ['+', '-'];
      const labelW = ops.length <= 3 ? 64 : 52;
      ctx.font = '700 11px "PingFang SC", sans-serif';
      ctx.fillStyle = waitOp ? '#B85410' : '#4A4266';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(waitOp ? '点选符号' : '运算符号', bx + 12 + labelW * 0.5, trayY + (opTrayH - 2) * 0.5);

      const opsAreaX = bx + 14 + labelW;
      const opsAreaW = sizePx - 26 - labelW;
      const opGap = 8;
      const opW = (opsAreaW - opGap * (ops.length - 1)) / ops.length;
      const opH = 38;
      const opY = trayY + (opTrayH - 2 - opH) * 0.5;

      ops.forEach((op, idx) => {
        const ox = opsAreaX + idx * (opW + opGap);
        const active = this.tfOp === op;
        const opName = op === '+' ? '+ 加' : op === '-' ? '- 减' : op === '×' ? '× 乘' : '÷ 除';
        const btnLabel = ops.length <= 2 ? opName : op;

        ui.roundRectPath(ctx, ox, opY, opW, opH, 11);
        ctx.fillStyle = active ? '#D97B1E' : '#2C3359';
        ctx.fill();
        ctx.lineWidth = active ? 2.4 : waitOp ? 1.8 : 1.2;
        ctx.strokeStyle = active ? '#FFF3B0' : waitOp ? '#F2B84B' : '#DFC07C';
        ctx.stroke();

        ctx.font = ops.length <= 2 ? '800 15px "PingFang SC", sans-serif' : '800 19px "PingFang SC", sans-serif';
        ctx.fillStyle = '#FFFDF6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(btnLabel, ox + opW * 0.5, opY + opH * 0.5);
        hitZones.add(`tf-op-${idx}`, ox, opY, opW, opH, () => this._tapTwentyFourOp(op));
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

      // 底部四向寻路方向键（同时支持手指在棋盘上直接滑动寻路）
      const dirs = [
        { id: 'left', label: '← 左', dr: 0, dc: -1 },
        { id: 'up', label: '↑ 上', dr: -1, dc: 0 },
        { id: 'down', label: '↓ 下', dr: 1, dc: 0 },
        { id: 'right', label: '→ 右', dr: 0, dc: 1 }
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

    _renderCrosswordBoard(ctx, hitZones, bx, by, sizePx, W, H) {
      const pz = this.puzzle;
      const sel = this.selCell;
      const activeWord = this._getActiveCrossWord();
      const activeSubj = this.regionId || this.subject || 'english';
      const isEnglish = this.puzzleKind === 'word_cross';

      // 1. 顶部可点选横竖词号快捷切换栏（[1横] [1竖] [2竖] [3横]... 一眼总览全部纵横分支，已拼完词条亮绿底）
      const words = pz.words || [];
      const stripH = 26;
      const pillGap = 4;
      const pillCount = Math.max(1, words.length);
      const pillW = Math.min(52, (sizePx - pillGap * (pillCount - 1)) / pillCount);
      const stripW = pillCount * pillW + (pillCount - 1) * pillGap;
      const stripStartX = bx + (sizePx - stripW) * 0.5;
      const stripY = by - 2;

      words.forEach((w, wIdx) => {
        const px = stripStartX + wIdx * (pillW + pillGap);
        const isCur = activeWord === w;
        const isDone = w.cells.every((pt) => pz.grid[pt.r][pt.c] === pz.solution[pt.r][pt.c]);
        ui.roundRectPath(ctx, px, stripY, pillW, 22, 7);
        ctx.fillStyle = isCur
          ? '#D88B1E'
          : isDone
          ? 'rgba(54, 138, 78, 0.22)'
          : 'rgba(66, 48, 30, 0.12)';
        ctx.fill();
        ctx.lineWidth = isCur ? 1.8 : 1;
        ctx.strokeStyle = isCur ? '#7A4308' : isDone ? '#3E8E53' : 'rgba(96, 72, 46, 0.35)';
        ctx.stroke();

        ctx.font = '700 10px "PingFang SC", sans-serif';
        ctx.fillStyle = isCur ? '#FFFDF6' : isDone ? '#256636' : '#4E3924';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${w.num}${w.dir === 'across' ? '横' : '竖'}`, px + pillW * 0.5, stripY + 11.5);
        hitZones.add(`cross-clue-${wIdx}`, px, stripY - 2, pillW, 26, () => {
          this._selectCrossWord(wIdx);
        });
      });

      // 2. 开放式无废格连体十字骨架（严格剔除空白背景废格，紧凑包围盒等比居中，还原经典纵横拼字图！）
      const b = pz.bounds || {
        minR: 0,
        maxR: pz.size - 1,
        minC: 0,
        maxC: pz.size - 1,
        rows: pz.size,
        cols: pz.size
      };
      const skelAreaY = by + stripH + 2;
      const skelAreaH = Math.max(140, sizePx - stripH - 4);
      const skelAreaW = sizePx - 4;
      const cellPx = Math.max(
        26,
        Math.min(
          50,
          Math.floor(Math.min(skelAreaW / Math.max(1, b.cols), skelAreaH / Math.max(1, b.rows)))
        )
      );
      const totalSkelW = b.cols * cellPx;
      const totalSkelH = b.rows * cellPx;
      const originX = bx + (sizePx - totalSkelW) * 0.5;
      const originY = skelAreaY + (skelAreaH - totalSkelH) * 0.5;

      const activeSet = new Set();
      if (activeWord) {
        activeWord.cells.forEach((pt) => activeSet.add(`${pt.r},${pt.c}`));
      }
      const startNumMap = {};
      words.forEach((w) => {
        const k = `${w.r},${w.c}`;
        if (!startNumMap[k]) startNumMap[k] = String(w.num);
      });

      let selRect = null;

      for (let r = b.minR; r <= b.maxR; r++) {
        for (let c = b.minC; c <= b.maxC; c++) {
          const ans = pz.solution[r] && pz.solution[r][c];
          if (ans === null || ans === undefined) continue;

          const cx = originX + (c - b.minC) * cellPx;
          const cy = originY + (r - b.minR) * cellPx;
          const isFixed = pz.fixed[r][c];
          const isSel = sel && sel.r === r && sel.c === c;
          const inActive = activeSet.has(`${r},${c}`);
          const isErr = this._isFlashingCell(r, c);
          const val = pz.grid[r][c];

          if (isSel) {
            selRect = { cx, cy, cellPx };
          }

          // 柔和底部微投影让开放式十字白格在羊皮纸上更立体清透
          ctx.fillStyle = 'rgba(54, 38, 22, 0.08)';
          ctx.fillRect(cx + 1.5, cy + 2, cellPx, cellPx);

          ctx.fillStyle = isErr
            ? '#F69A86'
            : isSel
            ? '#FFE694'
            : inActive
            ? '#FFF6D6'
            : isFixed
            ? '#F4ECDC'
            : '#FFFFFF';
          ctx.fillRect(cx, cy, cellPx, cellPx);

          ctx.lineWidth = 1.6;
          ctx.strokeStyle = inActive ? '#8C5818' : '#2C241E';
          ctx.strokeRect(cx, cy, cellPx, cellPx);

          // 左上角唯一词首序号（1 / 2 / 3 / 4，同起点横竖共享同一编号）
          const numTag = startNumMap[`${r},${c}`];
          if (numTag) {
            ctx.font = `700 ${Math.max(8.5, Math.min(10.5, Math.round(cellPx * 0.24)))}px "PingFang SC", "Helvetica Neue", sans-serif`;
            ctx.fillStyle = '#5A3D1C';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(numTag, cx + 3, cy + 2);
          }

          if (val !== '' && val !== null) {
            const dispVal = isEnglish ? String(val).toLowerCase() : String(val);
            ctx.font = isEnglish
              ? `700 ${Math.round(cellPx * 0.5)}px "PingFang SC", "Helvetica Neue", sans-serif`
              : `700 ${Math.round(cellPx * 0.45)}px "Songti SC", "PingFang SC", serif`;
            ctx.fillStyle = isFixed ? '#1F1A24' : '#136882';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(dispVal, cx + cellPx * 0.5, cy + cellPx * 0.55);
          } else if (isSel) {
            // 当前待填焦点格绘制柔和呼吸下划线光标，无杂乱问号干扰
            ctx.strokeStyle = '#B8640A';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx + cellPx * 0.26, cy + cellPx * 0.76);
            ctx.lineTo(cx + cellPx * 0.74, cy + cellPx * 0.76);
            ctx.stroke();
          }

          hitZones.add(`cross-cell-${r}-${c}`, cx, cy, cellPx, cellPx, () => {
            this._tapCrossCell(r, c);
          });
        }
      }

      // 顶层高亮当前选中焦点格描边（避免被相邻格共用边覆盖）
      if (selRect) {
        ctx.save();
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = '#C96A08';
        ctx.strokeRect(selRect.cx + 0.5, selRect.cy + 0.5, selRect.cellPx - 1, selRect.cellPx - 1);
        ctx.restore();
      }

      // 3. 底部双排候选字/小写字母键（英语强制 100% 小写 a-z）
      const keys = pz.keys || [];
      const cols = Math.max(4, Math.ceil(keys.length / 2));
      const kGap = cols >= 7 ? 4.5 : 6;
      const keyW = Math.min(56, (W - 28 - kGap * Math.max(0, cols - 1)) / Math.max(1, cols));
      const keyH = 38;
      const rowW = cols * keyW + Math.max(0, cols - 1) * kGap;
      const startX = (W - rowW) * 0.5;
      const baseY = Math.min(H - 92 - this.app.runtime.safeBottom * 0.35, by + sizePx + 15);

      keys.forEach((ch, idx) => {
        const rr = Math.floor(idx / cols);
        const cc = idx % cols;
        const kx = startX + cc * (keyW + kGap);
        const ky = baseY + rr * (keyH + 6);
        const keyLabel = isEnglish ? String(ch).toLowerCase() : String(ch);
        ui.drawGoldButton(ctx, kx, ky, keyW, keyH, keyLabel, {
          fontSize: isEnglish ? 16 : 14.5,
          r: 11,
          themed: true,
          subject: activeSubj,
          pressed: hitZones.isPressed(`cross-key-${idx}`)
        });
        hitZones.add(`cross-key-${idx}`, kx, ky, keyW, keyH, () => {
          const tx = selRect ? selRect.cx + selRect.cellPx * 0.5 : bx + sizePx * 0.5;
          const ty = selRect ? selRect.cy + selRect.cellPx * 0.5 : by + sizePx * 0.5;
          this._inputCrossKey(keyLabel, tx, ty);
        });
      });
    }

    _renderWordSearchBoard(ctx, hitZones, bx, by, sizePx, W, H) {
      const pz = this.puzzle;
      const n = pz.size;
      const gap = 6;
      const cellPx = (sizePx - gap * (n - 1)) / n;
      const pickedSet = new Set(this.wsPicked.map((pt) => `${pt.r},${pt.c}`));

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cx = bx + c * (cellPx + gap);
          const cy = by + r * (cellPx + gap);
          const key = `${r},${c}`;
          const isPicked = pickedSet.has(key);
          const isFound = this.wsFoundCells.has(key);
          const isErr = this._isFlashingCell(r, c);
          const ch = pz.board[r][c];

          ui.roundRectPath(ctx, cx, cy, cellPx, cellPx, 11);
          ctx.fillStyle = isErr
            ? 'rgba(232, 118, 96, 0.72)'
            : isPicked
            ? '#FFE99E'
            : isFound
            ? '#D8F5E3'
            : '#FFFDF8';
          ctx.fill();
          ctx.lineWidth = isPicked ? 2.5 : isFound ? 2.0 : 1.3;
          ctx.strokeStyle = isPicked ? '#D08218' : isFound ? '#3B9B68' : 'rgba(92, 68, 44, 0.42)';
          ctx.stroke();

          ctx.font = `700 ${Math.round(cellPx * 0.46)}px "PingFang SC", "Helvetica Neue", sans-serif`;
          ctx.fillStyle = isFound ? '#1E6642' : isPicked ? '#7A420A' : '#281E38';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(ch), cx + cellPx * 0.5, cy + cellPx * 0.52);

          hitZones.add(`ws-cell-${r}-${c}`, cx, cy, cellPx, cellPx, () => {
            this._tapWordSearchCell(r, c, cx + cellPx * 0.5, cy + cellPx * 0.5);
          });
        }
      }

      // 选词连线光带
      if (this.wsPicked.length >= 2) {
        const p0 = this.wsPicked[0];
        const p1 = this.wsPicked[this.wsPicked.length - 1];
        ctx.save();
        ctx.strokeStyle = 'rgba(218, 138, 28, 0.45)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx + p0.c * (cellPx + gap) + cellPx * 0.5, by + p0.r * (cellPx + gap) + cellPx * 0.5);
        ctx.lineTo(bx + p1.c * (cellPx + gap) + cellPx * 0.5, by + p1.r * (cellPx + gap) + cellPx * 0.5);
        ctx.stroke();
        ctx.restore();
      }

      // 底部目标词汇卡与【重选】按钮
      const barY = Math.min(H - 68 - this.app.runtime.safeBottom * 0.35, by + sizePx + 18);
      const listW = W - 104;
      const chipGap = 6;
      const chipW = (listW - chipGap * (pz.targets.length - 1)) / pz.targets.length;

      pz.targets.forEach((t, idx) => {
        const tx = 16 + idx * (chipW + chipGap);
        const found = this.wsFoundWords.has(t.word);
        ui.roundRectPath(ctx, tx, barY, chipW, 44, 11);
        ctx.fillStyle = found ? 'rgba(212, 245, 224, 0.94)' : 'rgba(255, 251, 242, 0.92)';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = found ? '#3B9B68' : '#C9A462';
        ctx.stroke();

        ctx.font = '700 10.5px "PingFang SC", sans-serif';
        ctx.fillStyle = found ? '#1D6B44' : '#3E3254';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.cn, tx + chipW * 0.5, barY + 14);
        ctx.font = '700 10px "PingFang SC", sans-serif';
        ctx.fillStyle = found ? '#227C4E' : '#8A6E48';
        ctx.fillText(found ? t.word : `${t.word.length}字母`, tx + chipW * 0.5, barY + 31);
      });

      ui.drawGoldButton(ctx, W - 80, barY, 64, 44, '重选', {
        fontSize: 12,
        r: 11,
        secondary: true,
        pressed: hitZones.isPressed('ws-clear')
      });
      hitZones.add('ws-clear', W - 80, barY, 64, 44, () => {
        this.wsPicked = [];
        if (this.app.audio) this.app.audio.playTap();
      });
    }

    _renderPoemGridBoard(ctx, hitZones, bx, by, sizePx, W, H) {
      const pz = this.puzzle;
      const rd = pz.rounds[this.poemRoundIdx];
      const activeSubj = this.regionId || this.subject || 'general';

      // 棋盘顶部诗题卷轴提示条
      ui.roundRectPath(ctx, bx + 6, by + 6, sizePx - 12, 32, 10);
      ctx.fillStyle = 'rgba(30, 56, 52, 0.88)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(242, 212, 148, 0.65)';
      ctx.stroke();

      ctx.font = '600 11px "PingFang SC", "Songti SC", serif';
      ctx.fillStyle = '#FFF5D6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let bannerClue = rd.clue;
      while (bannerClue.length > 4 && ctx.measureText(bannerClue).width > sizePx - 26) {
        bannerClue = bannerClue.slice(0, -2) + '…';
      }
      ctx.fillText(bannerClue, bx + sizePx * 0.5, by + 22);

      // 九宫 (3x3) 或十二宫 (4x3) 玉简方格阵
      const cols = rd.cols;
      const rows = rd.rows;
      const gap = 8;
      const gridTop = by + 46;
      const availGridH = sizePx - 52;
      const cellW = (sizePx - 16 - gap * (cols - 1)) / cols;
      const cellH = (availGridH - gap * (rows - 1)) / rows;
      const tilePx = Math.min(cellW, cellH);
      const totalGridW = cols * tilePx + (cols - 1) * gap;
      const totalGridH = rows * tilePx + (rows - 1) * gap;
      const gx = bx + (sizePx - totalGridW) * 0.5;
      const gy = gridTop + (availGridH - totalGridH) * 0.5;

      rd.tiles.forEach((ch, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const cx = gx + c * (tilePx + gap);
        const cy = gy + r * (tilePx + gap);
        const pickOrder = this.poemPickedIndices.indexOf(idx);
        const isPicked = pickOrder !== -1;
        const isErr = this._isFlashingCell(r, c);

        ui.roundRectPath(ctx, cx, cy + 2, tilePx, tilePx, 12);
        ctx.fillStyle = 'rgba(28, 38, 36, 0.24)';
        ctx.fill();

        ui.roundRectPath(ctx, cx, cy, tilePx, tilePx, 12);
        ctx.fillStyle = isErr ? '#EA8572' : isPicked ? '#FBE6A6' : '#FFFDF7';
        ctx.fill();
        ctx.lineWidth = isPicked ? 2.4 : 1.4;
        ctx.strokeStyle = isPicked ? '#C8821E' : '#B89B64';
        ctx.stroke();

        if (isPicked) {
          ctx.font = '700 9.5px "PingFang SC", sans-serif';
          ctx.fillStyle = '#9A5B12';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(String(pickOrder + 1), cx + 5, cy + 4);
        }

        ctx.font = `700 ${Math.round(tilePx * 0.46)}px "Songti SC", "PingFang SC", serif`;
        ctx.fillStyle = isPicked ? '#6E3C0A' : '#232C2B';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, cx + tilePx * 0.5, cy + tilePx * 0.53);

        hitZones.add(`poem-tile-${idx}`, cx, cy, tilePx, tilePx, () => {
          this._tapPoemTile(idx, cx + tilePx * 0.5, cy + tilePx * 0.5);
        });
      });

      // 底部诗句成句槽位 + 撤回按钮
      const slotCount = rd.verseChars.length;
      const barY = Math.min(H - 68 - this.app.runtime.safeBottom * 0.35, by + sizePx + 18);
      const undoW = 58;
      const slotsSpan = W - 32 - undoW - 8;
      const sGap = 5;
      const slotW = Math.min(44, (slotsSpan - sGap * (slotCount - 1)) / slotCount);
      const realSlotsW = slotCount * slotW + (slotCount - 1) * sGap;
      const startX = 16 + (slotsSpan - realSlotsW) * 0.5;

      for (let i = 0; i < slotCount; i++) {
        const sx = startX + i * (slotW + sGap);
        const tIdx = this.poemPickedIndices[i];
        const filled = tIdx !== undefined;
        ui.roundRectPath(ctx, sx, barY, slotW, 44, 10);
        ctx.fillStyle = filled ? '#FFF4CE' : 'rgba(255, 252, 244, 0.85)';
        ctx.fill();
        ctx.lineWidth = filled ? 2 : 1.3;
        ctx.strokeStyle = filled ? '#C88420' : 'rgba(180, 152, 102, 0.65)';
        ctx.stroke();

        ctx.font = '700 17px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = filled ? '#2B1E10' : 'rgba(130, 110, 82, 0.45)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(filled ? rd.tiles[tIdx] : '·', sx + slotW * 0.5, barY + 22.5);
      }
      hitZones.add('poem-slots-undo', startX, barY, realSlotsW, 44, () => this._undoPoemChar());

      ui.drawGoldButton(ctx, W - 16 - undoW, barY, undoW, 44, '撤回', {
        fontSize: 12,
        r: 11,
        themed: true,
        subject: activeSubj,
        pressed: hitZones.isPressed('poem-undo')
      });
      hitZones.add('poem-undo', W - 16 - undoW, barY, undoW, 44, () => this._undoPoemChar());
    }

    _renderCalcCrossBoard(ctx, hitZones, bx, by, sizePx, W, H) {
      const pz = this.puzzle;
      const n = 5;
      const gap = 5;
      const cellPx = (sizePx - gap * (n - 1)) / n;
      const sel = this.selCell;
      const activeSubj = this.regionId || this.subject || 'math';

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cx = bx + c * (cellPx + gap);
          const cy = by + r * (cellPx + gap);
          const sol = pz.solution[r][c];

          if (sol === null) {
            ui.roundRectPath(ctx, cx, cy, cellPx, cellPx, 9);
            ctx.fillStyle = 'rgba(24, 30, 56, 0.30)';
            ctx.fill();
            continue;
          }

          const isSymbol = typeof sol === 'string';
          if (isSymbol) {
            ui.roundRectPath(ctx, cx + 3, cy + 3, cellPx - 6, cellPx - 6, 10);
            ctx.fillStyle = 'rgba(238, 208, 142, 0.46)';
            ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = 'rgba(186, 142, 68, 0.52)';
            ctx.stroke();

            ctx.font = `800 ${Math.round(cellPx * 0.42)}px "PingFang SC", sans-serif`;
            ctx.fillStyle = '#683E14';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(sol, cx + cellPx * 0.5, cy + cellPx * 0.52);
            continue;
          }

          const isFixed = pz.fixed[r][c];
          const isSel = sel && sel.r === r && sel.c === c;
          const isErr = this._isFlashingCell(r, c);
          const val = pz.grid[r][c];

          ui.roundRectPath(ctx, cx, cy, cellPx, cellPx, 10);
          ctx.fillStyle = isErr
            ? 'rgba(232, 118, 96, 0.72)'
            : isSel
            ? '#FFF0B4'
            : isFixed
            ? '#ECE0C6'
            : '#FFFDF8';
          ctx.fill();
          ctx.lineWidth = isSel ? 2.6 : 1.4;
          ctx.strokeStyle = isSel ? '#D6891F' : 'rgba(82, 64, 44, 0.48)';
          ctx.stroke();

          if (val !== '' && val !== null) {
            ctx.font = `800 ${Math.round(cellPx * 0.42)}px "PingFang SC", sans-serif`;
            ctx.fillStyle = isFixed ? '#281E38' : '#186B88';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(val), cx + cellPx * 0.5, cy + cellPx * 0.52);
          } else {
            ctx.font = '700 15px "PingFang SC", sans-serif';
            ctx.fillStyle = 'rgba(150, 118, 72, 0.45)';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', cx + cellPx * 0.5, cy + cellPx * 0.52);
          }

          if (!isFixed) {
            hitZones.add(`calc-cell-${r}-${c}`, cx, cy, cellPx, cellPx, () => {
              if (this.app.audio) this.app.audio.playTap();
              this.selCell = { r, c };
            });
          }
        }
      }

      // 底部双排数字候选按键
      const keys = pz.keys || [];
      const cols = Math.ceil(keys.length / 2);
      const kGap = 8;
      const keyW = Math.min(68, (W - 36 - kGap * Math.max(0, cols - 1)) / Math.max(1, cols));
      const keyH = 38;
      const rowW = cols * keyW + Math.max(0, cols - 1) * kGap;
      const startX = (W - rowW) * 0.5;
      const baseY = Math.min(H - 92 - this.app.runtime.safeBottom * 0.35, by + sizePx + 15);

      keys.forEach((num, idx) => {
        const rr = Math.floor(idx / cols);
        const cc = idx % cols;
        const kx = startX + cc * (keyW + kGap);
        const ky = baseY + rr * (keyH + 6);
        ui.drawGoldButton(ctx, kx, ky, keyW, keyH, String(num), {
          fontSize: 16,
          r: 11,
          themed: true,
          subject: activeSubj,
          pressed: hitZones.isPressed(`calc-key-${idx}`)
        });
        hitZones.add(`calc-key-${idx}`, kx, ky, keyW, keyH, () => {
          const tx = sel ? bx + sel.c * (cellPx + gap) + cellPx * 0.5 : bx + sizePx * 0.5;
          const ty = sel ? by + sel.r * (cellPx + gap) + cellPx * 0.5 : by + sizePx * 0.5;
          this._inputCalcCrossKey(num, tx, ty);
        });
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
