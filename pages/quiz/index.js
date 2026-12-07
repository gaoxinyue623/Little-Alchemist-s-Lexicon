const storage = require('../../utils/storage');
const gameEngine = require('../../utils/gameEngine');
const audio = require('../../utils/audioManager');

const MONSTERS = {
  junior: {
    kind: 'lantern',
    name: '迷雾灯笼精',
    sprite: '/assets/sprites/boss-lantern.png'
  },
  middle: {
    kind: 'prism',
    name: '星环虹晶兽',
    core: '/assets/rigs/prism-core.svg',
    ring: '/assets/rigs/prism-ring.svg'
  },
  senior: {
    kind: 'golem',
    name: '古林岩巨像',
    sprite: '/assets/sprites/boss-golem.png'
  }
};

Page({
  data: {
    subject: 'all',
    ageTier: 'junior',
    isReviewMode: false,
    genderMeta: storage.GENDERS[0],
    tierMeta: null,
    runeIcons: [
      '/assets/icons/rune-tile-0.svg',
      '/assets/icons/rune-tile-1.svg',
      '/assets/icons/rune-tile-2.svg',
      '/assets/icons/rune-tile-3.svg'
    ],
    subjectMeta: storage.SUBJECT_META,
    monster: MONSTERS.junior,
    monsterHp: 5,
    monsterTrailHp: 5,
    monsterMaxHp: 5,
    mageState: '', // '' | 'casting' | 'hurt'
    bossState: '', // '' | 'hit' | 'attack'
    cometFlying: false,
    enemyWave: false,
    impactBurst: false,
    wardShield: false,
    stageShake: false,
    damagePop: '',
    questionAnimKey: 0,
    hearts: 3,
    questions: [],
    currentIndex: 0,
    currentQuestion: null,
    hiddenOptions: {},
    freeHintLeft: 1,
    timeLeft: 15,
    maxTime: 15,
    timePercent: 100,
    selectedOption: -1,
    answered: false,
    isLastCorrect: false,
    score: 0,
    combo: 0,
    maxCombo: 0,
    correctCount: 0,
    finished: false,
    settlement: null,
    starsEarned: 0
  },

  timerId: null,
  fxTimers: [],

  onLoad(options) {
    const profile = storage.loadProfile();
    const genderMeta = storage.getGenderMeta(profile.gender);
    const subject = options.subject || profile.selectedSubject || 'all';
    const ageTier = options.ageTier || profile.ageTier || 'junior';
    const isReviewMode = options.review === '1';

    if (isReviewMode) {
      wx.setNavigationBarTitle({ title: '手札迷雾讨伐' });
    }

    audio.playBgm('battle');
    this.setData({ subject, ageTier, isReviewMode, genderMeta }, () => {
      this.startRound();
    });
  },

  onUnload() {
    this.clearTimer();
    this.clearFxTimers();
  },

  clearTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  },

  clearFxTimers() {
    while (this.fxTimers.length) {
      clearTimeout(this.fxTimers.pop());
    }
  },

  scheduleFx(fn, delay) {
    const id = setTimeout(fn, delay);
    this.fxTimers.push(id);
  },

  startRound() {
    this.clearTimer();
    this.clearFxTimers();
    const { subject, ageTier, isReviewMode } = this.data;
    const tierMeta = storage.getAgeTierMeta(ageTier);
    const questions = gameEngine.getQuizRound({
      subject,
      ageTier,
      count: 6,
      reviewOnly: isReviewMode
    });

    if (!questions.length) {
      wx.showToast({ title: '手札暂无可讨伐卷轴', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1000);
      return;
    }

    const monsterMaxHp = questions.length;
    this.setData(
      {
        tierMeta,
        monster: MONSTERS[ageTier] || MONSTERS.junior,
        monsterHp: monsterMaxHp,
        monsterTrailHp: monsterMaxHp,
        monsterMaxHp,
        mageState: '',
        bossState: '',
        cometFlying: false,
        enemyWave: false,
        impactBurst: false,
        wardShield: false,
        stageShake: false,
        damagePop: '',
        questionAnimKey: 1,
        hearts: 3,
        questions,
        currentIndex: 0,
        currentQuestion: questions[0],
        hiddenOptions: {},
        freeHintLeft: 1,
        timeLeft: tierMeta.quizSeconds,
        maxTime: tierMeta.quizSeconds,
        timePercent: 100,
        selectedOption: -1,
        answered: false,
        score: 0,
        combo: 0,
        maxCombo: 0,
        correctCount: 0,
        finished: false,
        settlement: null
      },
      () => this.startQuestionTimer()
    );
  },

  startQuestionTimer() {
    this.clearTimer();
    this.timerId = setInterval(() => {
      if (this.data.answered || this.data.finished) return;
      const next = this.data.timeLeft - 1;
      if (next <= 0) {
        this.setData({ timeLeft: 0, timePercent: 0 });
        this.handleTimeout();
      } else {
        this.setData({
          timeLeft: next,
          timePercent: Math.round((next / this.data.maxTime) * 100)
        });
      }
    }, 1000);
  },

  playEnemyCounterSequence(nextHearts) {
    this.clearFxTimers();
    this.setData({
      bossState: 'attack',
      enemyWave: true
    });
    this.scheduleFx(() => {
      this.setData({
        enemyWave: false,
        mageState: 'hurt',
        wardShield: true,
        stageShake: true,
        hearts: nextHearts
      });
    }, 210);
    this.scheduleFx(() => {
      this.setData({
        bossState: '',
        mageState: '',
        wardShield: false,
        stageShake: false
      });
    }, 680);
  },

  handleTimeout() {
    this.clearTimer();
    const q = this.data.currentQuestion;
    storage.recordAnswer({
      question: q,
      isCorrect: false,
      isReviewMode: this.data.isReviewMode
    });
    const nextHearts = Math.max(0, this.data.hearts - 1);
    this.setData({
      answered: true,
      selectedOption: -1,
      isLastCorrect: false,
      combo: 0
    });
    audio.playWrong();
    this.playEnemyCounterSequence(nextHearts);
  },

  onUseFiftyFifty() {
    const { answered, currentQuestion, hiddenOptions, freeHintLeft } = this.data;
    if (answered || !currentQuestion || Object.keys(hiddenOptions).length > 0) return;

    if (freeHintLeft <= 0) {
      const res = storage.spendCoins(15);
      if (!res.ok) {
        wx.showToast({ title: '需消耗 15 魔力水晶', icon: 'none' });
        return;
      }
    }

    const wrongIndices = [];
    currentQuestion.options.forEach((_, idx) => {
      if (idx !== currentQuestion.answerIndex) wrongIndices.push(idx);
    });
    const toHide = gameEngine.shuffle(wrongIndices).slice(0, 2);
    const map = {};
    toHide.forEach((idx) => {
      map[idx] = true;
    });

    audio.playTap();
    this.setData({
      hiddenOptions: map,
      freeHintLeft: Math.max(0, freeHintLeft - 1)
    });
  },

  onPickOption(e) {
    if (this.data.answered || this.data.finished) return;
    const index = Number(e.currentTarget.dataset.index);
    if (this.data.hiddenOptions[index]) return;

    this.clearTimer();
    this.clearFxTimers();
    const q = this.data.currentQuestion;
    const isCorrect = index === q.answerIndex;

    storage.recordAnswer({
      question: q,
      isCorrect,
      isReviewMode: this.data.isReviewMode
    });

    if (typeof wx !== 'undefined' && wx.vibrateShort) {
      wx.vibrateShort({ type: isCorrect ? 'light' : 'medium' });
    }

    if (isCorrect) {
      audio.playCast();
      const combo = this.data.combo + 1;
      const maxCombo = Math.max(this.data.maxCombo, combo);
      const speedBonus = this.data.timeLeft * 3;
      const gained = 100 + Math.min(combo, 6) * 20 + speedBonus;
      const monsterHp = Math.max(0, this.data.monsterHp - 1);

      // 阶段 1 (0ms)：主角蓄力挥杖 + 星辉法球破空飞出
      this.setData({
        answered: true,
        selectedOption: index,
        isLastCorrect: true,
        combo,
        maxCombo,
        correctCount: this.data.correctCount + 1,
        score: this.data.score + gained,
        mageState: 'casting',
        cometFlying: true
      });

      // 阶段 2 (220ms)：法球精准命中精怪 -> 水彩火花炸裂 + 震屏 + 精怪受击形变 + 飘字扣血
      this.scheduleFx(() => {
        this.setData({
          cometFlying: false,
          impactBurst: true,
          stageShake: true,
          bossState: 'hit',
          monsterHp,
          damagePop: combo >= 2 ? `连咏×${combo} 暴击!` : '破障 -1'
        });
      }, 220);

      // 阶段 3 (560ms)：残影血条平滑追赶收束，清理特效
      this.scheduleFx(() => {
        this.setData({
          mageState: '',
          bossState: '',
          impactBurst: false,
          stageShake: false,
          monsterTrailHp: monsterHp
        });
      }, 560);

      this.scheduleFx(() => {
        this.setData({ damagePop: '' });
      }, 950);
    } else {
      const nextHearts = Math.max(0, this.data.hearts - 1);
      this.setData({
        answered: true,
        selectedOption: index,
        isLastCorrect: false,
        combo: 0
      });
      audio.playWrong();
    this.playEnemyCounterSequence(nextHearts);
    }
  },

  onNextQuestion() {
    audio.playTap();
    const { currentIndex, questions, hearts } = this.data;
    if (hearts <= 0 || currentIndex + 1 >= questions.length) {
      this.finishSession();
      return;
    }

    const nextIdx = currentIndex + 1;
    this.setData(
      {
        currentIndex: nextIdx,
        currentQuestion: questions[nextIdx],
        questionAnimKey: this.data.questionAnimKey + 1,
        hiddenOptions: {},
        selectedOption: -1,
        answered: false,
        timeLeft: this.data.maxTime,
        timePercent: 100
      },
      () => this.startQuestionTimer()
    );
  },

  finishSession() {
    this.clearTimer();
    const { correctCount, questions, hearts, score, maxCombo, ageTier } = this.data;
    const ratio = correctCount / Math.max(1, questions.length);
    let stars = 0;
    if (correctCount > 0) stars = 1;
    if (ratio >= 0.65) stars = 2;
    if (ratio >= 0.9 && hearts === 3) stars = 3;

    const settlement = storage.settleGameSession({
      mode: 'quiz',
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
    this.startRound();
  },

  onBackHome() {
    wx.navigateBack({
      fail: () => wx.switchTab({ url: '/pages/home/index' })
    });
  }
});
