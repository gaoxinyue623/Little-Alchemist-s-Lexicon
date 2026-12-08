const storage = require('../../utils/storage');
const audio = require('../../utils/audioManager');

const BIOME_NODES = [
  { id: 'math', left: 54, top: 18, label: '数理浮岛', sub: '数学思维', icon: '/assets/icons/biome-math.svg' },
  { id: 'general', left: 25, top: 44, label: '云梦竹林', sub: '语文百科', icon: '/assets/icons/biome-general.svg' },
  { id: 'all', left: 53, top: 49, label: '万象星坛', sub: '全科秘境', icon: '/assets/icons/biome-all.svg' },
  { id: 'english', left: 72, top: 73, label: '语灵溪谷', sub: '趣味英语', icon: '/assets/icons/biome-english.svg' }
];

Page({
  data: {
    genders: storage.GENDERS,
    ageTiers: storage.AGE_TIERS,
    biomes: BIOME_NODES,
    profile: null,
    genderMeta: storage.GENDERS[0],
    rank: null,
    currentTierMeta: null,
    currentSubjectMeta: null,
    dailyPercent: 0,
    mistakeCount: 0,
    magePos: { left: 42, top: 51 },
    mageWalking: false,
    mageFaceLeft: false,
    showCreator: false,
    draftGender: 'girl',
    draftNickname: '星露',
    draftAgeTier: 'junior'
  },

  walkTimer: null,

  onShow() {
    this.syncState();
    audio.playBgm('world');
  },

  syncState() {
    const profile = storage.touchDailyStreak();
    const genderMeta = storage.getGenderMeta(profile.gender);
    const rank = storage.getRankInfo(profile.xp);
    const currentTierMeta = storage.getAgeTierMeta(profile.ageTier);
    const currentSubjectMeta =
      storage.SUBJECT_META[profile.selectedSubject] || storage.SUBJECT_META.all;
    const dailyPercent = Math.min(
      100,
      Math.round((profile.todayCorrect / (profile.dailyGoalCorrect || 12)) * 100)
    );
    const targetNode =
      BIOME_NODES.find((b) => b.id === profile.selectedSubject) || BIOME_NODES[2];
    const nextLeft = targetNode.left - 11;
    const nextTop = targetNode.top + 2;
    const prevLeft = this.data.magePos ? this.data.magePos.left : nextLeft;
    const moved =
      Math.abs(nextLeft - prevLeft) > 1 ||
      Math.abs(nextTop - (this.data.magePos ? this.data.magePos.top : nextTop)) > 1;

    if (moved) {
      if (this.walkTimer) clearTimeout(this.walkTimer);
      this.walkTimer = setTimeout(() => {
        this.setData({ mageWalking: false });
      }, 540);
    }

    const needCreate = !profile.characterCreated;

    this.setData({
      profile,
      genderMeta,
      rank,
      currentTierMeta,
      currentSubjectMeta,
      dailyPercent,
      mistakeCount: profile.mistakes.length,
      mageFaceLeft: nextLeft < prevLeft,
      mageWalking: moved ? true : this.data.mageWalking,
      magePos: { left: nextLeft, top: nextTop },
      showCreator: needCreate ? true : this.data.showCreator,
      draftGender: needCreate ? (profile.gender || 'girl') : this.data.draftGender,
      draftNickname: needCreate ? (profile.nickname || '星露') : this.data.draftNickname,
      draftAgeTier: needCreate ? (profile.ageTier || 'junior') : this.data.draftAgeTier
    });
  },

  onOpenCreator() {
    const { profile } = this.data;
    audio.playTap();
    this.setData({
      showCreator: true,
      draftGender: profile.gender || 'girl',
      draftNickname: profile.nickname || '星露',
      draftAgeTier: profile.ageTier || 'junior'
    });
  },

  onPickDraftGender(e) {
    const gender = e.currentTarget.dataset.gender === 'boy' ? 'boy' : 'girl';
    const prevDefault = storage.getGenderMeta(this.data.draftGender).defaultName;
    const nextDefault = storage.getGenderMeta(gender).defaultName;
    const shouldSwapName =
      !this.data.draftNickname || this.data.draftNickname === prevDefault;

    audio.playTap();
    this.setData({
      draftGender: gender,
      draftNickname: shouldSwapName ? nextDefault : this.data.draftNickname
    });
  },

  onPickDraftAge(e) {
    audio.playTap();
    this.setData({ draftAgeTier: e.currentTarget.dataset.tier });
  },

  onNicknameInput(e) {
    this.setData({ draftNickname: e.detail.value });
  },

  onConfirmCharacter() {
    storage.completeCharacterCreation({
      gender: this.data.draftGender,
      nickname: this.data.draftNickname,
      ageTier: this.data.draftAgeTier
    });
    audio.playCreate();
    audio.playBgm('world');
    this.setData({ showCreator: false }, () => this.syncState());
  },

  onToggleSound() {
    const enabled = audio.toggleSound();
    this.syncState();
    if (typeof wx !== 'undefined' && wx.showToast) {
      wx.showToast({
        title: enabled ? '秘境音律已开启' : '秘境音律已静音',
        icon: 'none'
      });
    }
  },

  onSelectAgeTier(e) {
    const tier = e.currentTarget.dataset.tier;
    storage.setAgeTier(tier);
    audio.playTap();
    if (typeof wx !== 'undefined' && wx.vibrateShort) {
      wx.vibrateShort({ type: 'light' });
    }
    this.syncState();
  },

  onSelectBiome(e) {
    const subject = e.currentTarget.dataset.subject;
    storage.setSelectedSubject(subject);
    audio.playTap();
    if (typeof wx !== 'undefined' && wx.vibrateShort) {
      wx.vibrateShort({ type: 'light' });
    }
    this.syncState();
  },

  onStartGame(e) {
    const mode = e.currentTarget.dataset.mode;
    const { profile } = this.data;
    const subject = profile.selectedSubject || 'all';
    const ageTier = profile.ageTier || 'junior';

    audio.playTap();
    let targetMode = mode;
    if (mode === 'random') {
      const modes = ['quiz', 'match', 'spell'];
      targetMode = modes[Math.floor(Math.random() * modes.length)];
    }

    wx.navigateTo({
      url: `/pages/${targetMode}/index?subject=${subject}&ageTier=${ageTier}`
    });
  },

  onGoMistakes() {
    audio.playTap();
    wx.switchTab({
      url: '/pages/notebook/index'
    });
  }
});
