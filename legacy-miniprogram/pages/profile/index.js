const storage = require('../../utils/storage');
const audio = require('../../utils/audioManager');

Page({
  data: {
    profile: null,
    genderMeta: storage.GENDERS[0],
    genders: storage.GENDERS,
    rank: null,
    ageTiers: storage.AGE_TIERS,
    subjectBars: [],
    achievements: []
  },

  onShow() {
    this.loadData();
    audio.playBgm('world');
  },

  loadData() {
    const profile = storage.loadProfile();
    const genderMeta = storage.getGenderMeta(profile.gender);
    const rank = storage.getRankInfo(profile.xp);

    const subjectOrder = [
      { id: 'math', name: '数理浮岛 · 数学思维', iconKey: 'biome-math', color: '#47A8B5' },
      { id: 'general', name: '云梦竹林 · 语文百科', iconKey: 'biome-general', color: '#5D9B59' },
      { id: 'english', name: '语灵沼泽 · 趣味英语', iconKey: 'biome-english', color: '#8E62C7' }
    ];

    const subjectBars = subjectOrder.map((s) => {
      const stat = profile.subjectStats[s.id] || { answered: 0, correct: 0 };
      const rate = stat.answered > 0 ? Math.round((stat.correct / stat.answered) * 100) : 0;
      return {
        ...s,
        answered: stat.answered,
        correct: stat.correct,
        rate
      };
    });

    const achievements = storage.ACHIEVEMENTS.map((item) => ({
      ...item,
      unlocked: profile.unlockedAchievements.indexOf(item.id) !== -1
    }));

    this.setData({
      profile,
      genderMeta,
      rank,
      subjectBars,
      achievements
    });
  },

  onSwitchGender(e) {
    const gender = e.currentTarget.dataset.gender;
    storage.setGender(gender);
    audio.playCreate();
    wx.showToast({ title: '已切换学徒形象', icon: 'success' });
    this.loadData();
  },

  onToggleSound() {
    const enabled = audio.toggleSound();
    this.loadData();
    wx.showToast({ title: enabled ? '音律已开启' : '音律已静音', icon: 'none' });
  },

  onChangeAge(e) {
    const tier = e.currentTarget.dataset.tier;
    storage.setAgeTier(tier);
    audio.playTap();
    wx.showToast({ title: '已切换试炼境界', icon: 'success' });
    this.loadData();
  },

  onResetData() {
    audio.playTap();
    wx.showModal({
      title: '重铸魔导档案',
      content: '确定要清空当前星辉、魔力水晶、勋章与手札记录吗？（重铸后可重新创建角色）',
      confirmColor: '#B8432E',
      success: (res) => {
        if (res.confirm) {
          storage.resetProfile();
          this.loadData();
          wx.showToast({ title: '档案已重铸', icon: 'success' });
        }
      }
    });
  }
});
