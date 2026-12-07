const storage = require('../../utils/storage');
const audio = require('../../utils/audioManager');

Page({
  data: {
    filterSubject: 'all',
    tabs: [
      { id: 'all', name: '全部' },
      { id: 'english', name: '英语' },
      { id: 'math', name: '数学' },
      { id: 'general', name: '百科' }
    ],
    mistakes: [],
    quizPlayableCount: 0,
    totalCleared: 0,
    subjectMeta: storage.SUBJECT_META
  },

  onShow() {
    this.refreshList();
    audio.playBgm('world');
  },

  refreshList() {
    const profile = storage.loadProfile();
    const { filterSubject } = this.data;
    const filtered = profile.mistakes.filter(
      (item) => filterSubject === 'all' || item.subject === filterSubject
    );
    const quizPlayableCount = filtered.filter(
      (item) => Array.isArray(item.options) && item.options.length >= 2
    ).length;

    this.setData({
      mistakes: filtered,
      quizPlayableCount,
      totalCleared: profile.mistakesCleared || 0
    });
  },

  onSwitchTab(e) {
    const subject = e.currentTarget.dataset.subject;
    audio.playTap();
    this.setData({ filterSubject: subject }, () => this.refreshList());
  },

  onMarkMastered(e) {
    const id = e.currentTarget.dataset.id;
    storage.removeMistake(id);
    audio.playMatch();
    if (typeof wx !== 'undefined' && wx.showToast) {
      wx.showToast({ title: '已斩获该知识点！', icon: 'success' });
    }
    this.refreshList();
  },

  onStartReviewBattle() {
    const { filterSubject, quizPlayableCount } = this.data;
    if (quizPlayableCount <= 0) {
      wx.showToast({ title: '当前分类暂无选择题错题', icon: 'none' });
      return;
    }
    const profile = storage.loadProfile();
    wx.navigateTo({
      url: `/pages/quiz/index?subject=${filterSubject}&ageTier=${profile.ageTier}&review=1`
    });
  },

  onGoHome() {
    wx.switchTab({
      url: '/pages/home/index'
    });
  }
});
