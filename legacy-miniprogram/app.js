const storage = require('./utils/storage');
const audio = require('./utils/audioManager');

App({
  globalData: {
    profile: null
  },

  onLaunch() {
    storage.loadProfile();
    storage.touchDailyStreak();
    this.globalData.profile = storage.loadProfile();
  },

  onShow() {
    audio.resumeBgm();
  },

  onHide() {
    audio.pauseBgm();
  },

  refreshProfile() {
    this.globalData.profile = storage.loadProfile();
    return this.globalData.profile;
  }
});
