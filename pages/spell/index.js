const storage = require('../../utils/storage');
const gameEngine = require('../../utils/gameEngine');
const audio = require('../../utils/audioManager');

const POTION_ICONS = [
  '/assets/icons/potion-red.svg',
  '/assets/icons/potion-blue.svg',
  '/assets/icons/potion-amber.svg'
];

Page({
  data: {
    subject: 'all',
    ageTier: 'junior',
    genderMeta: storage.GENDERS[0],
    tierMeta: null,
    subjectMeta: storage.SUBJECT_META,
    puzzles: [],
    currentIndex: 0,
    currentPuzzle: null,
    slots: [],
    tiles: [],
    hintsLeft: 2,
    wrongAttempts: 0,
    draggingId: '',
    cauldronGlow: false,
    status: 'playing', // playing | wrong | solved | revealed
    score: 0,
    combo: 0,
    maxCombo: 0,
    correctCount: 0,
    finished: false,
    starsEarned: 0,
    settlement: null
  },

  dragStartY: 0,

  onLoad(options) {
    const profile = storage.loadProfile();
    const genderMeta = storage.getGenderMeta(profile.gender);
    const subject = options.subject || profile.selectedSubject || 'all';
    const ageTier = options.ageTier || profile.ageTier || 'junior';
    audio.playBgm('workshop');
    this.setData({ subject, ageTier, genderMeta }, () => this.startWorkshop());
  },

  startWorkshop() {
    const { subject, ageTier } = this.data;
    const tierMeta = storage.getAgeTierMeta(ageTier);
    const puzzles = gameEngine.getSpellRound({ subject, ageTier, count: 4 });

    this.setData(
      {
        tierMeta,
        puzzles,
        currentIndex: 0,
        hintsLeft: tierMeta.spellHints,
        score: 0,
        combo: 0,
        maxCombo: 0,
        correctCount: 0,
        finished: false,
        settlement: null
      },
      () => this.loadPuzzle(0)
    );
  },

  loadPuzzle(index) {
    const puzzle = this.data.puzzles[index];
    if (!puzzle) return;
    const slots = puzzle.tokens.map((_, i) => ({
      slotIndex: i,
      tileId: '',
      text: ''
    }));
    const tiles = puzzle.tilePool.map((t, idx) => ({
      ...t,
      used: false,
      bottleIcon: POTION_ICONS[idx % POTION_ICONS.length]
    }));

    this.setData({
      currentIndex: index,
      currentPuzzle: puzzle,
      slots,
      tiles,
      wrongAttempts: 0,
      draggingId: '',
      cauldronGlow: false,
      status: 'playing'
    });
  },

  onBottleTouchStart(e) {
    const id = e.currentTarget.dataset.id;
    const touch = e.touches && e.touches[0];
    this.dragStartY = touch ? touch.clientY : 0;
    this.setData({ draggingId: id });
  },

  onBottleTouchEnd(e) {
    const id = e.currentTarget.dataset.id;
    const touch = e.changedTouches && e.changedTouches[0];
    const dy = touch ? this.dragStartY - touch.clientY : 0;
    this.setData({ draggingId: '' });
    // 向上拖拽超过 28px 视为拖入坩埚倾倒；点击同样由 bindtap 触发倾倒
    if (dy > 28) {
      this.pourBottleById(id);
    }
  },

  onTapTile(e) {
    this.pourBottleById(e.currentTarget.dataset.id);
  },

  pourBottleById(tileId) {
    const { status, slots, tiles } = this.data;
    if (status === 'solved' || status === 'revealed') return;

    const tileIdx = tiles.findIndex((t) => t.tileId === tileId);
    if (tileIdx === -1 || tiles[tileIdx].used) return;

    const emptySlotIdx = slots.findIndex((s) => !s.tileId);
    if (emptySlotIdx === -1) return;

    const nextTiles = tiles.slice();
    nextTiles[tileIdx] = { ...nextTiles[tileIdx], used: true };

    const nextSlots = slots.slice();
    nextSlots[emptySlotIdx] = {
      ...nextSlots[emptySlotIdx],
      tileId: tiles[tileIdx].tileId,
      text: tiles[tileIdx].text
    };

    audio.playPour();
    this.setData(
      {
        tiles: nextTiles,
        slots: nextSlots,
        cauldronGlow: true,
        status: 'playing'
      },
      () => {
        setTimeout(() => this.setData({ cauldronGlow: false }), 260);
        if (nextSlots.every((s) => Boolean(s.tileId))) {
          this.validateSlots();
        }
      }
    );
  },

  onTapSlot(e) {
    const { status, slots, tiles } = this.data;
    if (status === 'solved' || status === 'revealed') return;

    const slotIdx = Number(e.currentTarget.dataset.index);
    const slot = slots[slotIdx];
    if (!slot || !slot.tileId) return;

    const nextTiles = tiles.map((t) =>
      t.tileId === slot.tileId ? { ...t, used: false } : t
    );
    const nextSlots = slots.slice();
    nextSlots[slotIdx] = { slotIndex: slotIdx, tileId: '', text: '' };

    audio.playTap();
    this.setData({
      tiles: nextTiles,
      slots: nextSlots,
      status: 'playing'
    });
  },

  onClearSlots() {
    const { status, currentPuzzle } = this.data;
    if (status === 'solved' || status === 'revealed' || !currentPuzzle) return;

    const slots = this.data.slots.map((_, i) => ({
      slotIndex: i,
      tileId: '',
      text: ''
    }));
    const tiles = this.data.tiles.map((t) => ({ ...t, used: false }));
    this.setData({ slots, tiles, status: 'playing' });
  },

  onUseMagicHint() {
    const { status, hintsLeft, currentPuzzle, slots, tiles } = this.data;
    if (status === 'solved' || status === 'revealed' || !currentPuzzle) return;

    if (hintsLeft <= 0) {
      const spend = storage.spendCoins(15);
      if (!spend.ok) {
        wx.showToast({ title: '需消耗 15 魔力水晶', icon: 'none' });
        return;
      }
    }

    const targetTokens = currentPuzzle.tokens;
    const mismatchIdx = slots.findIndex((s, i) => s.text !== targetTokens[i]);
    if (mismatchIdx === -1) return;

    const nextSlots = slots.slice();
    const nextTiles = tiles.map((t) => ({ ...t }));

    if (nextSlots[mismatchIdx].tileId) {
      const oldId = nextSlots[mismatchIdx].tileId;
      const oldTile = nextTiles.find((t) => t.tileId === oldId);
      if (oldTile) oldTile.used = false;
      nextSlots[mismatchIdx] = { slotIndex: mismatchIdx, tileId: '', text: '' };
    }

    const neededText = targetTokens[mismatchIdx];
    let candidate = nextTiles.find((t) => !t.used && t.text === neededText);
    if (!candidate) {
      for (let j = mismatchIdx + 1; j < nextSlots.length; j++) {
        if (nextSlots[j].text === neededText) {
          const movedId = nextSlots[j].tileId;
          nextSlots[j] = { slotIndex: j, tileId: '', text: '' };
          candidate = nextTiles.find((t) => t.tileId === movedId);
          break;
        }
      }
    }

    if (!candidate) return;
    candidate.used = true;
    nextSlots[mismatchIdx] = {
      slotIndex: mismatchIdx,
      tileId: candidate.tileId,
      text: candidate.text
    };

    this.setData(
      {
        slots: nextSlots,
        tiles: nextTiles,
        hintsLeft: Math.max(0, hintsLeft - 1),
        cauldronGlow: true,
        status: 'playing'
      },
      () => {
        setTimeout(() => this.setData({ cauldronGlow: false }), 260);
        if (nextSlots.every((s) => Boolean(s.tileId))) {
          this.validateSlots();
        }
      }
    );
  },

  validateSlots() {
    const { currentPuzzle, slots } = this.data;
    const userTokens = slots.map((s) => s.text);
    const ok = gameEngine.checkSpellAnswer(currentPuzzle, userTokens);

    if (ok) {
      audio.playMatch();
      if (typeof wx !== 'undefined' && wx.vibrateShort) {
        wx.vibrateShort({ type: 'light' });
      }
      const combo = this.data.combo + 1;
      const maxCombo = Math.max(this.data.maxCombo, combo);
      const firstTryBonus = this.data.wrongAttempts === 0 ? 40 : 0;
      const gained = 120 + combo * 20 + firstTryBonus;

      storage.recordAnswer({ question: currentPuzzle, isCorrect: true });

      this.setData({
        status: 'solved',
        combo,
        maxCombo,
        correctCount: this.data.correctCount + 1,
        score: this.data.score + gained
      });
    } else {
      audio.playWrong();
      if (typeof wx !== 'undefined' && wx.vibrateShort) {
        wx.vibrateShort({ type: 'medium' });
      }
      this.setData({
        status: 'wrong',
        combo: 0,
        wrongAttempts: this.data.wrongAttempts + 1
      });
    }
  },

  onRevealAnswer() {
    const { currentPuzzle } = this.data;
    if (!currentPuzzle) return;
    storage.recordAnswer({ question: currentPuzzle, isCorrect: false });

    const solvedSlots = currentPuzzle.tokens.map((text, idx) => ({
      slotIndex: idx,
      tileId: `rev_${idx}`,
      text
    }));
    this.setData({
      slots: solvedSlots,
      status: 'revealed',
      combo: 0
    });
  },

  onNextPuzzle() {
    const { currentIndex, puzzles } = this.data;
    if (currentIndex + 1 >= puzzles.length) {
      this.finishWorkshop();
      return;
    }
    this.loadPuzzle(currentIndex + 1);
  },

  finishWorkshop() {
    const { correctCount, puzzles, score, maxCombo, ageTier } = this.data;
    const total = Math.max(1, puzzles.length);
    let stars = 0;
    if (correctCount >= 1) stars = 1;
    if (correctCount >= Math.ceil(total * 0.7)) stars = 2;
    if (correctCount === total) stars = 3;

    const settlement = storage.settleGameSession({
      mode: 'spell',
      ageTier,
      score,
      stars,
      correctCount,
      maxCombo
    });

    audio.playVictory();
    this.setData({
      finished: true,
      starsEarned: stars,
      settlement
    });
  },

  onPlayAgain() {
    this.startWorkshop();
  },

  onBackHome() {
    wx.navigateBack({
      fail: () => wx.switchTab({ url: '/pages/home/index' })
    });
  }
});
