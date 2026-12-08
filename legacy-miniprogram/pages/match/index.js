const storage = require('../../utils/storage');
const gameEngine = require('../../utils/gameEngine');
const audio = require('../../utils/audioManager');

Page({
  data: {
    subject: 'all',
    ageTier: 'junior',
    genderMeta: storage.GENDERS[0],
    tierMeta: null,
    cards: [],
    pairCount: 4,
    matchedPairs: 0,
    firstIndex: -1,
    locked: false,
    hintPairId: '',
    hintsLeft: 2,
    timeLeft: 60,
    maxTime: 60,
    score: 0,
    combo: 0,
    maxCombo: 0,
    mistakesInRound: 0,
    beamSurge: false,
    knowledgeToast: '轻触两枚共鸣棱晶，使词咒、算式或诗句遥相呼应',
    finished: false,
    starsEarned: 0,
    settlement: null
  },

  timerId: null,

  onLoad(options) {
    const profile = storage.loadProfile();
    const genderMeta = storage.getGenderMeta(profile.gender);
    const subject = options.subject || profile.selectedSubject || 'all';
    const ageTier = options.ageTier || profile.ageTier || 'junior';
    audio.playBgm('workshop');
    this.setData({ subject, ageTier, genderMeta }, () => this.initBoard());
  },

  onUnload() {
    this.clearTimer();
  },

  clearTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  },

  initBoard() {
    this.clearTimer();
    const { subject, ageTier } = this.data;
    const tierMeta = storage.getAgeTierMeta(ageTier);
    const board = gameEngine.getMatchBoard({ subject, ageTier });

    this.setData({
      tierMeta,
      cards: board.cards,
      pairCount: board.pairCount,
      matchedPairs: 0,
      firstIndex: -1,
      locked: false,
      hintPairId: '',
      hintsLeft: 2,
      timeLeft: board.timeLimitSeconds,
      maxTime: board.timeLimitSeconds,
      score: 0,
      combo: 0,
      maxCombo: 0,
      mistakesInRound: 0,
      knowledgeToast: '点选两座关联棱晶完成星轨共鸣',
      finished: false,
      settlement: null
    });

    this.timerId = setInterval(() => {
      if (this.data.finished) return;
      const next = this.data.timeLeft - 1;
      if (next <= 0) {
        this.setData({ timeLeft: 0 });
        this.finishGame();
      } else {
        this.setData({ timeLeft: next });
      }
    }, 1000);
  },

  onTapCard(e) {
    if (this.data.locked || this.data.finished) return;
    const index = Number(e.currentTarget.dataset.index);
    const cards = this.data.cards.slice();
    const tapped = cards[index];
    if (!tapped || tapped.matched) return;

    if (this.data.firstIndex === index) {
      cards[index] = { ...tapped, selected: false };
      this.setData({ cards, firstIndex: -1 });
      return;
    }

    if (this.data.firstIndex === -1) {
      audio.playTap();
      cards[index] = { ...tapped, selected: true };
      this.setData({ cards, firstIndex: index, hintPairId: '' });
      return;
    }

    const prevIndex = this.data.firstIndex;
    const prevCard = cards[prevIndex];
    cards[index] = { ...tapped, selected: true };

    const isMatch = prevCard.pairId === tapped.pairId && prevCard.side !== tapped.side;
    if (isMatch) {
      audio.playMatch();
      if (typeof wx !== 'undefined' && wx.vibrateShort) {
        wx.vibrateShort({ type: 'light' });
      }
      cards[prevIndex] = { ...prevCard, selected: false, matched: true };
      cards[index] = { ...cards[index], selected: false, matched: true };

      const combo = this.data.combo + 1;
      const maxCombo = Math.max(this.data.maxCombo, combo);
      const matchedPairs = this.data.matchedPairs + 1;
      const gained = 120 + combo * 25;

      storage.recordAnswer({
        question: { id: prevCard.pairId, subject: prevCard.subject },
        isCorrect: true
      });

      this.setData(
        {
          cards,
          firstIndex: -1,
          combo,
          maxCombo,
          matchedPairs,
          beamSurge: true,
          score: this.data.score + gained,
          knowledgeToast: `星轨共鸣：${tapped.note}`
        },
        () => {
          setTimeout(() => this.setData({ beamSurge: false }), 500);
          if (matchedPairs >= this.data.pairCount) {
            setTimeout(() => this.finishGame(), 320);
          }
        }
      );
    } else {
      audio.playWrong();
      if (typeof wx !== 'undefined' && wx.vibrateShort) {
        wx.vibrateShort({ type: 'medium' });
      }
      cards[prevIndex] = { ...prevCard, selected: false, wrongFlash: true };
      cards[index] = { ...cards[index], selected: false, wrongFlash: true };

      this.setData({
        cards,
        firstIndex: -1,
        locked: true,
        combo: 0,
        mistakesInRound: this.data.mistakesInRound + 1,
        knowledgeToast: '两枚棱晶魔力排斥，请重新审视碑文'
      });

      setTimeout(() => {
        const cleaned = this.data.cards.map((c) => ({ ...c, wrongFlash: false }));
        this.setData({ cards: cleaned, locked: false });
      }, 460);
    }
  },

  onUseHint() {
    if (this.data.finished || this.data.hintsLeft <= 0) return;
    const unmatched = this.data.cards.find((c) => !c.matched);
    if (!unmatched) return;

    audio.playTap();
    this.setData({
      hintPairId: unmatched.pairId,
      hintsLeft: this.data.hintsLeft - 1,
      knowledgeToast: `星盘指针已唤醒一对共鸣：${unmatched.note}`
    });
    setTimeout(() => {
      this.setData({ hintPairId: '' });
    }, 1500);
  },

  finishGame() {
    this.clearTimer();
    const { matchedPairs, pairCount, timeLeft, score, maxCombo, mistakesInRound, ageTier } =
      this.data;
    const clearedAll = matchedPairs >= pairCount;
    const finalScore = clearedAll ? score + timeLeft * 5 : score;

    let stars = 0;
    if (matchedPairs >= Math.ceil(pairCount / 2)) stars = 1;
    if (clearedAll) stars = 2;
    if (clearedAll && mistakesInRound <= 2) stars = 3;

    const settlement = storage.settleGameSession({
      mode: 'match',
      ageTier,
      score: finalScore,
      stars,
      correctCount: matchedPairs,
      maxCombo
    });

    audio.playVictory();
    this.setData({
      score: finalScore,
      finished: true,
      starsEarned: stars,
      settlement
    });
  },

  onPlayAgain() {
    this.initBoard();
  },

  onBackHome() {
    wx.navigateBack({
      fail: () => wx.switchTab({ url: '/pages/home/index' })
    });
  }
});
