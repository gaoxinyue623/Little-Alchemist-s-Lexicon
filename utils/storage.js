/**
 * 玩家学习档案、分龄配置、错题本与成就系统本地存储
 * 同时兼容微信小程序 wx Storage 与 Node 测试环境
 */

(function () {
const STORAGE_KEY = 'FUN_LEARN_ARCADE_PROFILE_V1';

const GENDERS = [
  {
    id: 'girl',
    label: '见习小女巫',
    shortLabel: '小女孩',
    defaultName: '星露',
    portraitFile: 'girl-portrait.jpg',
    idleSprite: 'girl-idle.png',
    castSprite: 'girl-idle.png',
    desc: '星坠紫檐帽与晶石魔杖，擅长温润星露魔法'
  },
  {
    id: 'boy',
    label: '见习小男巫',
    shortLabel: '小男孩',
    defaultName: '星尘',
    portraitFile: 'boy-portrait.jpg',
    idleSprite: 'boy-idle.png',
    castSprite: 'boy-idle.png',
    desc: '提灯魔杖与秘卷行囊，擅长博学破障魔法'
  }
];

const AGE_TIERS = [
  {
    id: 'junior',
    label: '6-8岁',
    badge: '见习学徒',
    gradeText: '一至二年级 · 晨光启蒙试炼',
    quizSeconds: 18,
    matchPairs: 4,
    matchSeconds: 60,
    spellHints: 3,
    monsterHp: 5
  },
  {
    id: 'middle',
    label: '9-11岁',
    badge: '游历法师',
    gradeText: '三至五年级 · 秘境进阶试炼',
    quizSeconds: 15,
    matchPairs: 6,
    matchSeconds: 65,
    spellHints: 2,
    monsterHp: 6
  },
  {
    id: 'senior',
    label: '12-15岁',
    badge: '秘境贤者',
    gradeText: '六年级至初中 · 贤者深渊试炼',
    quizSeconds: 12,
    matchPairs: 6,
    matchSeconds: 52,
    spellHints: 1,
    monsterHp: 6
  }
];

const SUBJECT_META = {
  all: {
    id: 'all',
    name: '万象星盘',
    biomeName: '万象星坛',
    biomeDesc: '三界魔力交汇之地，随机抽选全科秘卷试炼',
    shortName: '万象',
    iconKey: 'biome-all',
    tagClass: 'tag-all'
  },
  math: {
    id: 'math',
    name: '数理浮岛',
    biomeName: '几何符文浮空岛',
    biomeDesc: '漂浮于云海的发光符文石岛，蕴含算术与几何奥秘',
    shortName: '数理',
    iconKey: 'biome-math',
    tagClass: 'tag-math'
  },
  general: {
    id: 'general',
    name: '云梦竹林',
    biomeName: '水墨迷雾竹林',
    biomeDesc: '古卷漂浮的幽静翠竹秘林，记载诗词典故与天地博物',
    shortName: '文史',
    iconKey: 'biome-general',
    tagClass: 'tag-general'
  },
  english: {
    id: 'english',
    name: '语灵溪谷',
    biomeName: '灯火语灵溪谷',
    biomeDesc: '溪畔灯笼木屋与琥珀晶石，封印着异域真言词咒',
    shortName: '语灵',
    iconKey: 'biome-english',
    tagClass: 'tag-english'
  },
  life: {
    id: 'life',
    name: '生活百科镇',
    biomeName: '暖阳生活百科镇',
    biomeDesc: '烟火小镇集市与健康工坊，藏满安全急救、节气与生活妙招',
    shortName: '生活',
    iconKey: 'mode-cauldron',
    tagClass: 'tag-life'
  },
  science: {
    id: 'science',
    name: '星海博物湾',
    biomeName: '星海奇观博物湾',
    biomeDesc: '观星灯塔与深海奇观之湾，探索宇宙天文、世界地理与奇妙自然',
    shortName: '博物',
    iconKey: 'star-gem',
    tagClass: 'tag-science'
  }
};

const RANKS = [
  { level: 1, minXp: 0, title: '见习魔导学徒', iconKey: 'mage-token' },
  { level: 2, minXp: 120, title: '星火吟唱者', iconKey: 'mode-battle' },
  { level: 3, minXp: 300, title: '符文巡林客', iconKey: 'mode-runes' },
  { level: 4, minXp: 600, title: '秘境炼金师', iconKey: 'mode-cauldron' },
  { level: 5, minXp: 1000, title: '万象大贤者', iconKey: 'wax-medal' }
];

const ACHIEVEMENTS = [
  { id: 'first_win', title: '初踏秘境', desc: '完成第 1 场奇幻学习试炼', iconKey: 'mode-battle' },
  { id: 'combo_5', title: '五重咏唱', desc: '单局达成 5 次以上连续吟唱命中', iconKey: 'star-gem' },
  { id: 'all_rounder', title: '三界旅人', desc: '浮空岛、竹林、沼泽各答对至少 3 题', iconKey: 'biome-all' },
  { id: 'mistake_slayer', title: '破障封印师', desc: '在魔导手札讨伐战中净化错题', iconKey: 'quill-scroll' },
  { id: 'star_20', title: '星辉满囊', desc: '累计收集 20 枚星辉宝石', iconKey: 'mana-crystal' },
  { id: 'senior_clear', title: '贤者试炼印', desc: '在 12-15岁 秘境贤者难度下完成试炼', iconKey: 'wax-medal' }
];

let memoryFallback = null;

function getBrowserLocalStorage() {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    try {
      return window.localStorage || null;
    } catch (e) {
      return null;
    }
  }
  return null;
}

function readRaw() {
  if (typeof wx !== 'undefined' && typeof wx.getStorageSync === 'function') {
    try {
      return wx.getStorageSync(STORAGE_KEY);
    } catch (e) {
      return memoryFallback;
    }
  }
  const browserStore = getBrowserLocalStorage();
  if (browserStore && typeof browserStore.getItem === 'function') {
    try {
      const text = browserStore.getItem(STORAGE_KEY);
      return text ? JSON.parse(text) : memoryFallback;
    } catch (e) {
      return memoryFallback;
    }
  }
  return memoryFallback;
}

function writeRaw(data) {
  memoryFallback = data;
  if (typeof wx !== 'undefined' && typeof wx.setStorageSync === 'function') {
    try {
      wx.setStorageSync(STORAGE_KEY, data);
      return;
    } catch (e) {
      // ignore storage quota errors
    }
  }
  const browserStore = getBrowserLocalStorage();
  if (browserStore && typeof browserStore.setItem === 'function') {
    try {
      browserStore.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // ignore browser private mode quota errors
    }
  }
}

function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createDefaultProfile() {
  return {
    version: 2,
    gender: 'girl',
    nickname: '星露',
    characterCreated: false,
    soundEnabled: true,
    ageTier: 'junior',
    selectedSubject: 'all',
    coins: 50,
    stars: 0,
    xp: 0,
    gamesPlayed: 0,
    maxComboEver: 0,
    mistakesCleared: 0,
    streakDays: 1,
    lastActiveDate: getTodayKey(),
    todayGames: 0,
    todayCorrect: 0,
    dailyGoalCorrect: 12,
    bestScores: {
      quiz: 0,
      match: 0,
      spell: 0
    },
    subjectStats: {
      english: { answered: 0, correct: 0 },
      math: { answered: 0, correct: 0 },
      general: { answered: 0, correct: 0 },
      life: { answered: 0, correct: 0 },
      science: { answered: 0, correct: 0 }
    },
    stageProgress: {
      english: { unlockedStage: 1, stars: {} },
      math: { unlockedStage: 1, stars: {} },
      general: { unlockedStage: 1, stars: {} },
      life: { unlockedStage: 1, stars: {} },
      science: { unlockedStage: 1, stars: {} },
      all: { unlockedStage: 1, stars: {} }
    },
    unlockedAchievements: [],
    mistakes: [],
    recentQuestionIds: []
  };
}

function loadProfile() {
  const raw = readRaw();
  const defaults = createDefaultProfile();
  if (!raw || typeof raw !== 'object') {
    writeRaw(defaults);
    return defaults;
  }
  return {
    ...defaults,
    ...raw,
    gender: raw.gender === 'boy' ? 'boy' : 'girl',
    nickname: typeof raw.nickname === 'string' && raw.nickname.trim()
      ? raw.nickname.trim().slice(0, 8)
      : (raw.gender === 'boy' ? '星尘' : '星露'),
    characterCreated: Boolean(raw.characterCreated),
    soundEnabled: raw.soundEnabled !== false,
    bestScores: { ...defaults.bestScores, ...(raw.bestScores || {}) },
    subjectStats: {
      english: { ...defaults.subjectStats.english, ...(raw.subjectStats && raw.subjectStats.english) },
      math: { ...defaults.subjectStats.math, ...(raw.subjectStats && raw.subjectStats.math) },
      general: { ...defaults.subjectStats.general, ...(raw.subjectStats && raw.subjectStats.general) },
      life: { ...defaults.subjectStats.life, ...(raw.subjectStats && raw.subjectStats.life) },
      science: { ...defaults.subjectStats.science, ...(raw.subjectStats && raw.subjectStats.science) }
    },
    stageProgress: {
      english: {
        unlockedStage: Math.max(1, Number(raw.stageProgress && raw.stageProgress.english && raw.stageProgress.english.unlockedStage) || 1),
        stars: { ...((raw.stageProgress && raw.stageProgress.english && raw.stageProgress.english.stars) || {}) }
      },
      math: {
        unlockedStage: Math.max(1, Number(raw.stageProgress && raw.stageProgress.math && raw.stageProgress.math.unlockedStage) || 1),
        stars: { ...((raw.stageProgress && raw.stageProgress.math && raw.stageProgress.math.stars) || {}) }
      },
      general: {
        unlockedStage: Math.max(1, Number(raw.stageProgress && raw.stageProgress.general && raw.stageProgress.general.unlockedStage) || 1),
        stars: { ...((raw.stageProgress && raw.stageProgress.general && raw.stageProgress.general.stars) || {}) }
      },
      life: {
        unlockedStage: Math.max(1, Number(raw.stageProgress && raw.stageProgress.life && raw.stageProgress.life.unlockedStage) || 1),
        stars: { ...((raw.stageProgress && raw.stageProgress.life && raw.stageProgress.life.stars) || {}) }
      },
      science: {
        unlockedStage: Math.max(1, Number(raw.stageProgress && raw.stageProgress.science && raw.stageProgress.science.unlockedStage) || 1),
        stars: { ...((raw.stageProgress && raw.stageProgress.science && raw.stageProgress.science.stars) || {}) }
      },
      all: {
        unlockedStage: Math.max(1, Number(raw.stageProgress && raw.stageProgress.all && raw.stageProgress.all.unlockedStage) || 1),
        stars: { ...((raw.stageProgress && raw.stageProgress.all && raw.stageProgress.all.stars) || {}) }
      }
    },
    unlockedAchievements: Array.isArray(raw.unlockedAchievements) ? raw.unlockedAchievements : [],
    mistakes: Array.isArray(raw.mistakes) ? raw.mistakes : [],
    recentQuestionIds: Array.isArray(raw.recentQuestionIds) ? raw.recentQuestionIds.slice(0, 120) : []
  };
}

function saveProfile(profile) {
  writeRaw(profile);
  return profile;
}

function resetProfile() {
  const fresh = createDefaultProfile();
  writeRaw(fresh);
  return fresh;
}

function getAgeTierMeta(ageTierId) {
  return AGE_TIERS.find((item) => item.id === ageTierId) || AGE_TIERS[0];
}

function getGenderMeta(genderId) {
  return GENDERS.find((item) => item.id === genderId) || GENDERS[0];
}

function completeCharacterCreation({ gender = 'girl', nickname = '', ageTier } = {}) {
  const profile = loadProfile();
  const safeGender = gender === 'boy' ? 'boy' : 'girl';
  const meta = getGenderMeta(safeGender);
  const trimmed = typeof nickname === 'string' ? nickname.trim().slice(0, 8) : '';
  profile.gender = safeGender;
  profile.nickname = trimmed || meta.defaultName;
  if (ageTier && AGE_TIERS.some((t) => t.id === ageTier)) {
    profile.ageTier = ageTier;
  }
  profile.characterCreated = true;
  saveProfile(profile);
  return profile;
}

function setGender(gender) {
  const profile = loadProfile();
  const safeGender = gender === 'boy' ? 'boy' : 'girl';
  const prevMeta = getGenderMeta(profile.gender);
  const nextMeta = getGenderMeta(safeGender);
  profile.gender = safeGender;
  if (!profile.nickname || profile.nickname === prevMeta.defaultName) {
    profile.nickname = nextMeta.defaultName;
  }
  saveProfile(profile);
  return profile;
}

function toggleSound() {
  const profile = loadProfile();
  profile.soundEnabled = !profile.soundEnabled;
  saveProfile(profile);
  return profile.soundEnabled;
}

function getRankInfo(xp) {
  let current = RANKS[0];
  let next = null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  const progressPercent = next
    ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;
  return {
    ...current,
    nextTitle: next ? next.title : '已达最高段位',
    nextMinXp: next ? next.minXp : current.minXp,
    progressPercent
  };
}

function touchDailyStreak() {
  const profile = loadProfile();
  const today = getTodayKey();
  if (profile.lastActiveDate !== today) {
    const prev = new Date(profile.lastActiveDate);
    const curr = new Date(today);
    const diffDays = Math.round((curr - prev) / (1000 * 3600 * 24));
    profile.streakDays = diffDays === 1 ? (profile.streakDays || 1) + 1 : 1;
    profile.lastActiveDate = today;
    profile.todayGames = 0;
    profile.todayCorrect = 0;
    saveProfile(profile);
  }
  return profile;
}

function setAgeTier(ageTier) {
  const profile = loadProfile();
  if (AGE_TIERS.some((t) => t.id === ageTier)) {
    profile.ageTier = ageTier;
    saveProfile(profile);
  }
  return profile;
}

function setSelectedSubject(subject) {
  const profile = loadProfile();
  if (SUBJECT_META[subject]) {
    profile.selectedSubject = subject;
    saveProfile(profile);
  }
  return profile;
}

/**
 * 记录单道知识点的作答情况，自动维护学科正确率与错题本
 */
function recordAnswer({ question, isCorrect, isReviewMode = false }) {
  if (!question) return loadProfile();
  const profile = touchDailyStreak();
  const subj = question.subject;
  if (profile.subjectStats[subj]) {
    profile.subjectStats[subj].answered += 1;
    if (isCorrect) {
      profile.subjectStats[subj].correct += 1;
    }
  }
  if (isCorrect) {
    profile.todayCorrect += 1;
    if (isReviewMode) {
      const beforeLen = profile.mistakes.length;
      profile.mistakes = profile.mistakes.filter((m) => m.id !== question.id);
      if (profile.mistakes.length < beforeLen) {
        profile.mistakesCleared += 1;
      }
    }
  } else {
    const existing = profile.mistakes.find((m) => m.id === question.id);
    if (existing) {
      existing.wrongCount = (existing.wrongCount || 1) + 1;
      existing.updatedAt = Date.now();
    } else {
      profile.mistakes.unshift({
        id: question.id,
        subject: question.subject,
        ageTier: question.ageTier || profile.ageTier,
        prompt: question.prompt || question.title || '',
        subPrompt: question.subPrompt || question.hint || '',
        options: Array.isArray(question.options) && question.options.length >= 2
          ? question.options
          : null,
        answerText: question.answerText || (Array.isArray(question.tokens) ? question.tokens.join(question.displayJoiner || '') : ''),
        explain: question.explain || '',
        wrongCount: 1,
        updatedAt: Date.now()
      });
      if (profile.mistakes.length > 50) {
        profile.mistakes = profile.mistakes.slice(0, 50);
      }
    }
  }

  evaluateAchievements(profile, {});
  saveProfile(profile);
  return profile;
}

function removeMistake(questionId) {
  const profile = loadProfile();
  const before = profile.mistakes.length;
  profile.mistakes = profile.mistakes.filter((item) => item.id !== questionId);
  if (profile.mistakes.length < before) {
    profile.mistakesCleared += 1;
    evaluateAchievements(profile, {});
    saveProfile(profile);
  }
  return profile;
}

function spendCoins(amount) {
  const profile = loadProfile();
  if (profile.coins < amount) {
    return { ok: false, profile };
  }
  profile.coins -= amount;
  saveProfile(profile);
  return { ok: true, profile };
}

function evaluateAchievements(profile, sessionContext) {
  const newlyUnlocked = [];
  const unlock = (id) => {
    if (profile.unlockedAchievements.indexOf(id) === -1) {
      profile.unlockedAchievements.push(id);
      const meta = ACHIEVEMENTS.find((a) => a.id === id);
      if (meta) newlyUnlocked.push(meta);
    }
  };

  if (profile.gamesPlayed >= 1) unlock('first_win');
  if (profile.maxComboEver >= 5) unlock('combo_5');
  if (
    profile.subjectStats.english.correct >= 3 &&
    profile.subjectStats.math.correct >= 3 &&
    profile.subjectStats.general.correct >= 3
  ) {
    unlock('all_rounder');
  }
  if (profile.mistakesCleared >= 1) unlock('mistake_slayer');
  if (profile.stars >= 20) unlock('star_20');
  if (sessionContext && sessionContext.ageTier === 'senior' && sessionContext.stars >= 1) {
    unlock('senior_clear');
  }
  return newlyUnlocked;
}

function markQuestionsSeen(ids) {
  if (!Array.isArray(ids) || ids.length === 0) return;
  const profile = loadProfile();
  const prev = Array.isArray(profile.recentQuestionIds) ? profile.recentQuestionIds : [];
  const merged = [];
  const seen = new Set();
  for (const id of ids.concat(prev)) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    merged.push(id);
    if (merged.length >= 100) break;
  }
  profile.recentQuestionIds = merged;
  saveProfile(profile);
}

function getRegionProgressSummary(profile, regionId) {
  const sp = (profile && profile.stageProgress && profile.stageProgress[regionId]) || {
    unlockedStage: 1,
    stars: {}
  };
  const starsMap = sp.stars || {};
  let earnedStars = 0;
  let clearedCount = 0;
  for (let i = 1; i <= 6; i++) {
    const s = Number(starsMap[String(i)] || 0);
    if (s > 0) {
      earnedStars += Math.min(3, s);
      clearedCount += 1;
    }
  }
  return {
    unlockedStage: Math.max(1, Math.min(6, Number(sp.unlockedStage) || 1)),
    starsMap,
    earnedStars,
    maxStars: 18,
    clearedCount,
    totalStages: 6
  };
}

/**
 * 结算任意一局小游戏，发放金币、星星、经验并检查段位晋升、关卡解锁与成就解锁
 */
function settleGameSession({
  mode,
  ageTier,
  score = 0,
  stars = 1,
  correctCount = 0,
  maxCombo = 0,
  regionId = null,
  stageIndex = null
}) {
  const profile = touchDailyStreak();
  const prevRank = getRankInfo(profile.xp);

  const tierBonus = ageTier === 'senior' ? 1.35 : ageTier === 'middle' ? 1.15 : 1;
  const earnedCoins = Math.max(10, Math.round((correctCount * 8 + stars * 12) * tierBonus));
  const earnedXp = Math.max(15, Math.round((correctCount * 12 + stars * 15 + maxCombo * 3) * tierBonus));

  profile.coins += earnedCoins;
  profile.stars += Math.max(0, Math.min(3, stars));
  profile.xp += earnedXp;
  profile.gamesPlayed += 1;
  profile.todayGames += 1;
  if (maxCombo > profile.maxComboEver) {
    profile.maxComboEver = maxCombo;
  }
  if (mode && typeof profile.bestScores[mode] === 'number') {
    profile.bestScores[mode] = Math.max(profile.bestScores[mode], score);
  }

  let newlyUnlockedStage = null;
  if (regionId && profile.stageProgress && profile.stageProgress[regionId] && stageIndex >= 1) {
    const rp = profile.stageProgress[regionId];
    const key = String(stageIndex);
    const clampedStars = Math.max(0, Math.min(3, stars));
    const prevBest = Number(rp.stars[key] || 0);
    if (clampedStars > prevBest) {
      rp.stars[key] = clampedStars;
    }
    if (clampedStars >= 1 && stageIndex < 6 && rp.unlockedStage <= stageIndex) {
      rp.unlockedStage = stageIndex + 1;
      newlyUnlockedStage = stageIndex + 1;
    }
  }

  const newlyUnlockedBadges = evaluateAchievements(profile, { ageTier, stars });
  const currentRank = getRankInfo(profile.xp);
  const rankUp = currentRank.level > prevRank.level ? currentRank : null;

  saveProfile(profile);
  return {
    profile,
    earnedCoins,
    earnedXp,
    xpGain: earnedXp,
    coinsGain: earnedCoins,
    currentRank,
    rankUp,
    newlyUnlockedBadges,
    newlyUnlockedStage
  };
}

const storageExport = {
  GENDERS,
  AGE_TIERS,
  SUBJECT_META,
  RANKS,
  ACHIEVEMENTS,
  loadProfile,
  saveProfile,
  resetProfile,
  getAgeTierMeta,
  getGenderMeta,
  completeCharacterCreation,
  setGender,
  toggleSound,
  getRankInfo,
  touchDailyStreak,
  setAgeTier,
  setSelectedSubject,
  recordAnswer,
  removeMistake,
  spendCoins,
  markQuestionsSeen,
  getRegionProgressSummary,
  settleGameSession
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = storageExport;
}
if (typeof globalThis !== 'undefined') {
  globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
  globalThis.FLA_MODULES.storage = storageExport;
}
})();
