/**
 * 玩家学习档案、年级难度配置、错题本与成就系统本地存储
 * 同时兼容微信小程序 wx Storage 与 Node 测试环境
 */

(function () {
const STORAGE_KEY = 'FUN_LEARN_ARCADE_PROFILE_V1';
const PURIFY_CFG = (
  (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES && globalThis.FLA_MODULES.purifyConfig) ||
  require('../data/purifyConfig')
).PURIFY;
const COMMISSION_CFG =
  (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES && globalThis.FLA_MODULES.dailyCommissionConfig) ||
  require('../data/dailyCommissionConfig');
const THEME_CFG =
  (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES && globalThis.FLA_MODULES.themeEditionConfig) ||
  require('../data/themeEditionConfig');
let cosmeticsCache = null;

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
    label: '一二年级',
    badge: '启蒙学徒',
    gradeText: '一至二年级 · 晨光启蒙试炼',
    quizSeconds: 18,
    matchPairs: 4,
    matchSeconds: 60,
    spellHints: 3,
    monsterHp: 5
  },
  {
    id: 'middle',
    label: '三四年级',
    badge: '进阶学徒',
    gradeText: '三至四年级 · 星火进阶试炼',
    quizSeconds: 16,
    matchPairs: 5,
    matchSeconds: 62,
    spellHints: 2,
    monsterHp: 5
  },
  {
    id: 'upper',
    label: '五六年级',
    badge: '高阶法师',
    gradeText: '五至六年级 · 秘境高阶试炼',
    quizSeconds: 14,
    matchPairs: 6,
    matchSeconds: 58,
    spellHints: 2,
    monsterHp: 6
  },
  {
    id: 'senior',
    label: '初中',
    badge: '秘境贤者',
    gradeText: '初中七至九年级 · 贤者深渊试炼',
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
    iconKey: 'biome-life',
    tagClass: 'tag-life'
  },
  science: {
    id: 'science',
    name: '星海博物湾',
    biomeName: '星海奇观博物湾',
    biomeDesc: '观星灯塔与深海奇观之湾，探索宇宙天文、世界地理与奇妙自然',
    shortName: '博物',
    iconKey: 'biome-science',
    tagClass: 'tag-science'
  },
  logic: {
    id: 'logic',
    name: '奇巧机关城',
    biomeName: '云端发条机关城',
    biomeDesc: '精密黄铜齿轮与符文密码运转之城，淬炼逻辑推理、密码破译与算法思维',
    shortName: '机关',
    iconKey: 'biome-logic',
    tagClass: 'tag-logic'
  },
  art: {
    id: 'art',
    name: '幻彩音画廊',
    biomeName: '虹桥琉璃音画廊',
    biomeDesc: '流淌五线星音与水彩画卷的艺术圣殿，漫游音乐乐理、美学名作与非遗人文',
    shortName: '音画',
    iconKey: 'biome-art',
    tagClass: 'tag-art'
  }
};

const RANKS = [
  { level: 1, minXp: 0, title: '见习魔导学徒', iconKey: 'mage-token' },
  { level: 2, minXp: 120, title: '星火吟唱者', iconKey: 'mode-battle' },
  { level: 3, minXp: 300, title: '符文巡林客', iconKey: 'mode-runes' },
  { level: 4, minXp: 600, title: '秘境炼金师', iconKey: 'mode-cauldron' },
  { level: 5, minXp: 1000, title: '万象大贤者', iconKey: 'wax-medal' },
  { level: 6, minXp: 1550, title: '星轨破译师', iconKey: 'prism-core' },
  { level: 7, minXp: 2250, title: '奇巧大宗师', iconKey: 'star-gem' },
  { level: 8, minXp: 3100, title: '幻彩咏叹者', iconKey: 'mana-crystal' },
  { level: 9, minXp: 4200, title: '无尽巡界使', iconKey: 'biome-all' },
  { level: 10, minXp: 5600, title: '寰宇至高贤者', iconKey: 'wax-medal' }
];

const ACHIEVEMENTS = [
  { id: 'first_win', title: '初踏秘境', desc: '完成第 1 场奇幻学习试炼', iconKey: 'mode-battle' },
  { id: 'combo_5', title: '五重咏唱', desc: '单局达成 5 次以上连续吟唱命中', iconKey: 'star-gem' },
  { id: 'all_rounder', title: '八界旅人', desc: '在至少 4 座不同秘境各答对 3 题以上', iconKey: 'biome-all' },
  { id: 'mistake_slayer', title: '破障封印师', desc: '在魔导手札讨伐战中净化错题', iconKey: 'quill-scroll' },
  { id: 'star_20', title: '星辉满囊', desc: '累计收集 20 枚星辉宝石', iconKey: 'mana-crystal' },
  { id: 'senior_clear', title: '贤者试炼印', desc: '在 初中 秘境贤者难度下完成试炼', iconKey: 'wax-medal' },
  { id: 'endless_pioneer', title: '无尽破雾者', desc: '在任意秘境突破第 10 关踏入无尽云途', iconKey: 'prism-ring' },
  { id: 'combo_10', title: '十连星陨', desc: '单局达成 10 次以上无瑕连击', iconKey: 'prism-core' },
  { id: 'star_60', title: '苍穹星冠', desc: '累计收集 60 枚星辉宝石', iconKey: 'star-wood-on' }
];

const DAILY_ENERGY_MAX = 8;
const DAILY_PLAY_LIMIT_SEC = 1800; // 每日防沉迷护眼上限 30 分钟
const ENERGY_REGEN_MS = 15 * 60 * 1000; // 每 15 分钟自然恢复 1 点冒险体力
const TOTAL_STAGES_PER_REGION = 10;

const SHOP_TABS = [
  { id: 'props', label: '闯关秘宝' },
  { id: 'head', label: '头饰面饰' },
  { id: 'back', label: '披风羽翼' },
  { id: 'aura', label: '杖饰灵宠' }
];

const SHOP_ITEMS = [
  {
    id: 'potion_hp',
    name: '星露生命药水',
    desc: '闯关中使用，立刻恢复 +1 颗红心生命，并悬挂于腰间行囊',
    icon: 'assets/ui/potion-red.png',
    category: 'props',
    rarity: 'common',
    costCoins: 35,
    costStars: 0,
    type: 'consumable'
  },
  {
    id: 'shield_charm',
    name: '圣光护盾符',
    desc: '闯关中展开六芒圣光护盾，抵挡下一次答错或超时扣血',
    icon: 'assets/ui/potion-blue.png',
    category: 'props',
    rarity: 'rare',
    costCoins: 45,
    costStars: 0,
    type: 'consumable'
  },
  {
    id: 'time_sand',
    name: '时光续命沙漏',
    desc: '闯关中使用，当前题目或试炼立刻增加 +10 秒思考时间',
    icon: 'assets/ui/hourglass.png',
    category: 'props',
    rarity: 'common',
    costCoins: 30,
    costStars: 0,
    type: 'consumable'
  },
  {
    id: 'max_hp_upgrade',
    name: '永恒生命晶核',
    desc: '永久提升每关生命上限 +1 心（最高 5 心），点亮胸前护心红晶',
    icon: 'assets/ui/heart-ruby.png',
    category: 'props',
    rarity: 'epic',
    costCoins: 60,
    costStars: 5,
    type: 'upgrade'
  },
  {
    id: 'dress_ears_cat',
    name: '星灵猫耳饰',
    desc: '会随呼吸灵动轻抖的绒绒魔法猫耳与金铃铛',
    icon: 'assets/ui/mage-token.png',
    category: 'head',
    rarity: 'common',
    slot: 'headwear',
    costCoins: 45,
    costStars: 0,
    type: 'dress'
  },
  {
    id: 'dress_crown_star',
    name: '星辉小皇冠',
    desc: '镶嵌三颗闪烁蓝珀星钻的鎏金皇冠，加冕帽顶',
    icon: 'assets/ui/wax-medal.png',
    category: 'head',
    rarity: 'rare',
    slot: 'headwear',
    costCoins: 55,
    costStars: 2,
    type: 'dress'
  },
  {
    id: 'dress_halo_moon',
    name: '弦月星冕环',
    desc: '悬浮于帽尖之上的发光弯月与环绕流萤微星',
    icon: 'assets/ui/prism-ring.png',
    category: 'head',
    rarity: 'epic',
    slot: 'headwear',
    costCoins: 70,
    costStars: 3,
    type: 'dress'
  },
  {
    id: 'dress_glasses_scholar',
    name: '博学金丝镜',
    desc: '炼金学派圆框金丝眼镜，镜片流转灵动光泽',
    icon: 'assets/ui/quill-scroll.png',
    category: 'head',
    rarity: 'common',
    slot: 'face',
    costCoins: 40,
    costStars: 0,
    type: 'dress'
  },
  {
    id: 'dress_mask_star',
    name: '星芒蝶翼面饰',
    desc: '半透明幻彩星蝶眼饰与脸颊星辉印记',
    icon: 'assets/ui/star-gem.png',
    category: 'head',
    rarity: 'rare',
    slot: 'face',
    costCoins: 65,
    costStars: 2,
    type: 'dress'
  },
  {
    id: 'dress_cape_emerald',
    name: '翠竹流云斗篷',
    desc: '云梦竹林织就的青玉流云披风，随风轻盈鼓动',
    icon: 'assets/ui/biome-general.png',
    category: 'back',
    rarity: 'common',
    slot: 'back',
    costCoins: 50,
    costStars: 0,
    type: 'dress'
  },
  {
    id: 'dress_cape_royal',
    name: '绯金星穹披风',
    desc: '绣有金线星轨纹章的绯红大法师披风，气场十足',
    icon: 'assets/ui/wax-medal.png',
    category: 'back',
    rarity: 'rare',
    slot: 'back',
    costCoins: 60,
    costStars: 2,
    type: 'dress'
  },
  {
    id: 'dress_wings_aurora',
    name: '极光精灵羽翼',
    desc: '半透明虹彩精灵双翼，随呼吸与施法实时轻扇发光',
    icon: 'assets/ui/prism-core.png',
    category: 'back',
    rarity: 'epic',
    slot: 'back',
    costCoins: 95,
    costStars: 4,
    type: 'dress'
  },
  {
    id: 'dress_astro_ring',
    name: '万象星轨背环',
    desc: '悬浮身后的黄金浑天星轨法环，符文星珠实时自转',
    icon: 'assets/ui/prism-ring.png',
    category: 'back',
    rarity: 'epic',
    slot: 'back',
    costCoins: 110,
    costStars: 5,
    type: 'dress'
  },
  {
    id: 'dress_staff_phoenix',
    name: '鸾羽星晶杖饰',
    desc: '为魔杖顶端加冕黄金鸾羽护翼与自转棱晶星核',
    icon: 'assets/ui/mode-battle.png',
    category: 'aura',
    rarity: 'rare',
    slot: 'staffSkin',
    costCoins: 65,
    costStars: 2,
    type: 'dress'
  },
  {
    id: 'dress_pet_star',
    name: '伴飞星灵团子',
    desc: '软萌发光的小星灵全程伴飞左右，陪你闯遍八大秘境',
    icon: 'assets/ui/cloud-spirit.png',
    category: 'aura',
    rarity: 'epic',
    slot: 'pet',
    costCoins: 85,
    costStars: 3,
    type: 'dress'
  },
  {
    id: 'trail_cyan',
    name: '碧海星辰光尾',
    desc: '脚踏碧海星阵，飞行与施法化作碧青彗星流光',
    icon: 'assets/ui/star-gem.png',
    category: 'aura',
    rarity: 'rare',
    costCoins: 80,
    costStars: 3,
    type: 'trail',
    trailKey: 'cyan'
  },
  {
    id: 'trail_sakura',
    name: '樱粉星露光尾',
    desc: '脚踏落樱法阵，飞行与施法绽放樱粉花瓣星尘',
    icon: 'assets/ui/mana-crystal.png',
    category: 'aura',
    rarity: 'rare',
    costCoins: 100,
    costStars: 4,
    type: 'trail',
    trailKey: 'sakura'
  },
  {
    id: 'trail_violet',
    name: '紫曜星河光尾',
    desc: '脚踏紫曜星云阵，飞行与施法拖曳梦幻星河极光',
    icon: 'assets/ui/prism-core.png',
    category: 'aura',
    rarity: 'epic',
    costCoins: 115,
    costStars: 5,
    type: 'trail',
    trailKey: 'violet'
  }
];

const MONSTER_BESTIARY = [
  { id: 'lantern', name: '迷雾灯笼精', title: '语灵溪谷游灵', desc: '爱在晨雾里提灯出题，最怕响亮的英语吟唱。' },
  { id: 'golem', name: '古林岩巨像', title: '青苔石阵守卫', desc: '身披古卷符文石甲，只有精准破障才能击碎护盾。' },
  { id: 'crystal_drake', name: '星环虹晶龙', title: '浮空岛天穹龙', desc: '双翼由透明棱晶凝成，常在数理浮岛盘旋巡游。' },
  { id: 'mist_wisp', name: '迷雾幻灵', title: '伪咒迷雾编织者', desc: '擅长制造似是而非的伪常识陷阱，最怕火眼金睛。' },
  { id: 'flame_imp', name: '烟火小精', title: '集市灶火精灵', desc: '活力满满的暖橙火苗精，最喜欢在生活百科镇捣蛋。' },
  { id: 'star_whale', name: '深海星鲸', title: '星海博物湾神兽', desc: '背负璀璨星座遨游云海，守护着宇宙与地理奥秘。' },
  { id: 'clockwork_gear', name: '奇巧发条傀儡', title: '云端机关城守卫', desc: '由精密黄铜齿轮与琥珀星核驱动，唯有用严密逻辑方能解开它的锁扣。' },
  { id: 'prism_muse', name: '幻彩音律灵', title: '琉璃音画廊仙灵', desc: '双翼流淌五彩水墨与琴弦星音，最欣赏懂乐理与美学的知音法师。' }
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

function formatDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getTodayKey() {
  return formatDateKey(new Date());
}

function shiftDateKey(key, days) {
  const parts = String(key).split('-').map(Number);
  return formatDateKey(new Date(parts[0], parts[1] - 1, parts[2] + days));
}

/** 迷雾小精灵净化数据（仅存本地） */
function createDefaultPurify() {
  return {
    truthShards: 0,
    totalPurified: 0,
    dailyKey: '',
    dailyShards: 0,
    streakDate: '',
    streakCount: 0,
    streakSubjects: {},
    tryOnTickets: 0,
    storyPages: 0,
    unlockedCosmetics: [],
    equippedHat: null,
    equippedStaff: null,
    tryOn: null
  };
}

function normalizePurify(raw) {
  const d = createDefaultPurify();
  if (!raw || typeof raw !== 'object') return d;
  const num = (v) => Math.max(0, Number(v) || 0);
  return {
    ...d,
    truthShards: num(raw.truthShards),
    totalPurified: num(raw.totalPurified),
    dailyKey: typeof raw.dailyKey === 'string' ? raw.dailyKey : '',
    dailyShards: num(raw.dailyShards),
    streakDate: typeof raw.streakDate === 'string' ? raw.streakDate : '',
    streakCount: num(raw.streakCount),
    streakSubjects: raw.streakSubjects && typeof raw.streakSubjects === 'object' ? { ...raw.streakSubjects } : {},
    tryOnTickets: num(raw.tryOnTickets),
    storyPages: num(raw.storyPages),
    unlockedCosmetics: Array.isArray(raw.unlockedCosmetics) ? raw.unlockedCosmetics.slice() : [],
    equippedHat: typeof raw.equippedHat === 'string' ? raw.equippedHat : null,
    equippedStaff: typeof raw.equippedStaff === 'string' ? raw.equippedStaff : null,
    tryOn: raw.tryOn && typeof raw.tryOn === 'object' ? { ...raw.tryOn } : null
  };
}

function createDefaultProfile() {
  return {
    version: 2,
    gender: 'girl',
    nickname: '星露',
    uiStyle: 'storybook',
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
      spell: 0,
      mind: 0
    },
    subjectStats: {
      english: { answered: 0, correct: 0 },
      math: { answered: 0, correct: 0 },
      general: { answered: 0, correct: 0 },
      life: { answered: 0, correct: 0 },
      science: { answered: 0, correct: 0 },
      logic: { answered: 0, correct: 0 },
      art: { answered: 0, correct: 0 }
    },
    stageProgress: {
      english: { unlockedStage: 1, stars: {} },
      math: { unlockedStage: 1, stars: {} },
      general: { unlockedStage: 1, stars: {} },
      life: { unlockedStage: 1, stars: {} },
      science: { unlockedStage: 1, stars: {} },
      logic: { unlockedStage: 1, stars: {} },
      art: { unlockedStage: 1, stars: {} },
      all: { unlockedStage: 1, stars: {} }
    },
    unlockedAchievements: [],
    achievementDates: {},
    mistakes: [],
    recentQuestionIds: [],
    recentPromptKeys: [],
    playerMaxHp: 3,
    inventory: {
      potion_hp: 1,
      shield_charm: 1,
      time_sand: 1
    },
    energy: DAILY_ENERGY_MAX,
    lastEnergyTime: Date.now(),
    dailyPlaySeconds: 0,
    dailyLimitMinutes: 30,
    dailyChestClaimed: false,
    defeatedMonsters: [],
    unlockedTrails: ['gold'],
    equippedTrail: 'gold',
    unlockedDress: [],
    equippedDress: {
      headwear: null,
      face: null,
      back: null,
      staffSkin: null,
      pet: null
    },
    onboardingStep: 0,
    starShards: 0,
    dailyExplore: null,
    dailyLantern: null,
    dailyCommissions: null,
    todayHighlight: null,
    purify: createDefaultPurify()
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
    uiStyle: raw.uiStyle === 'eggy' ? 'eggy' : 'storybook',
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
      science: { ...defaults.subjectStats.science, ...(raw.subjectStats && raw.subjectStats.science) },
      logic: { ...defaults.subjectStats.logic, ...(raw.subjectStats && raw.subjectStats.logic) },
      art: { ...defaults.subjectStats.art, ...(raw.subjectStats && raw.subjectStats.art) }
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
      logic: {
        unlockedStage: Math.max(1, Number(raw.stageProgress && raw.stageProgress.logic && raw.stageProgress.logic.unlockedStage) || 1),
        stars: { ...((raw.stageProgress && raw.stageProgress.logic && raw.stageProgress.logic.stars) || {}) }
      },
      art: {
        unlockedStage: Math.max(1, Number(raw.stageProgress && raw.stageProgress.art && raw.stageProgress.art.unlockedStage) || 1),
        stars: { ...((raw.stageProgress && raw.stageProgress.art && raw.stageProgress.art.stars) || {}) }
      },
      all: {
        unlockedStage: Math.max(1, Number(raw.stageProgress && raw.stageProgress.all && raw.stageProgress.all.unlockedStage) || 1),
        stars: { ...((raw.stageProgress && raw.stageProgress.all && raw.stageProgress.all.stars) || {}) }
      }
    },
    unlockedAchievements: Array.isArray(raw.unlockedAchievements) ? raw.unlockedAchievements : [],
    achievementDates: raw.achievementDates && typeof raw.achievementDates === 'object' ? { ...raw.achievementDates } : {},
    mistakes: Array.isArray(raw.mistakes) ? raw.mistakes : [],
    recentQuestionIds: Array.isArray(raw.recentQuestionIds) ? raw.recentQuestionIds.slice(0, 220) : [],
    recentPromptKeys: Array.isArray(raw.recentPromptKeys) ? raw.recentPromptKeys.slice(0, 180) : [],
    playerMaxHp: Math.max(3, Math.min(5, Number(raw.playerMaxHp) || 3)),
    inventory: {
      potion_hp: Number(raw.inventory && raw.inventory.potion_hp !== undefined ? raw.inventory.potion_hp : 1),
      shield_charm: Number(raw.inventory && raw.inventory.shield_charm !== undefined ? raw.inventory.shield_charm : 1),
      time_sand: Number(raw.inventory && raw.inventory.time_sand !== undefined ? raw.inventory.time_sand : 1)
    },
    energy: Math.max(0, Math.min(DAILY_ENERGY_MAX, raw.energy !== undefined ? Number(raw.energy) : DAILY_ENERGY_MAX)),
    lastEnergyTime: Number(raw.lastEnergyTime) || Date.now(),
    dailyPlaySeconds: Math.max(0, Number(raw.dailyPlaySeconds) || 0),
    dailyLimitMinutes: [15, 30, 45, 60].includes(Number(raw.dailyLimitMinutes)) ? Number(raw.dailyLimitMinutes) : 30,
    dailyChestClaimed: Boolean(raw.dailyChestClaimed),
    defeatedMonsters: Array.isArray(raw.defeatedMonsters) ? raw.defeatedMonsters : [],
    unlockedTrails: Array.isArray(raw.unlockedTrails) && raw.unlockedTrails.length > 0 ? raw.unlockedTrails : ['gold'],
    equippedTrail: typeof raw.equippedTrail === 'string' ? raw.equippedTrail : 'gold',
    unlockedDress: Array.isArray(raw.unlockedDress) ? raw.unlockedDress : [],
    equippedDress: {
      headwear: (raw.equippedDress && raw.equippedDress.headwear) || null,
      face: (raw.equippedDress && raw.equippedDress.face) || null,
      back: (raw.equippedDress && raw.equippedDress.back) || null,
      staffSkin: (raw.equippedDress && raw.equippedDress.staffSkin) || null,
      pet: (raw.equippedDress && raw.equippedDress.pet) || null
    },
    onboardingStep: Number(raw.onboardingStep) || 0,
    starShards: Math.max(0, Number(raw.starShards) || 0),
    dailyExplore: raw.dailyExplore && typeof raw.dailyExplore === 'object' ? raw.dailyExplore : null,
    dailyLantern: raw.dailyLantern && typeof raw.dailyLantern === 'object' ? raw.dailyLantern : null,
    dailyCommissions: raw.dailyCommissions && typeof raw.dailyCommissions === 'object' ? raw.dailyCommissions : null,
    todayHighlight: raw.todayHighlight && typeof raw.todayHighlight === 'object' ? raw.todayHighlight : null,
    purify: normalizePurify(raw.purify)
  };
}

/** 迷路灯笼精（秘境地图轻量绕路事件）：每关每天仅领一次金币，不消耗也不增加体力 */
function isLanternClaimed(regionId, stageIndex, dateKey) {
  const today = dateKey || getTodayKey();
  const dl = loadProfile().dailyLantern;
  if (!dl || dl.dateKey !== today || !Array.isArray(dl.claimed)) return false;
  return dl.claimed.indexOf(`${regionId}_${stageIndex}`) !== -1;
}

function claimLanternReward({ regionId, stageIndex, coins = 20, dateKey } = {}) {
  const today = dateKey || getTodayKey();
  const key = `${regionId}_${stageIndex}`;
  const profile = loadProfile();
  if (!profile.dailyLantern || profile.dailyLantern.dateKey !== today) {
    profile.dailyLantern = { dateKey: today, claimed: [] };
  }
  if (profile.dailyLantern.claimed.indexOf(key) !== -1) {
    return { ok: false, coins: 0, totalCoins: profile.coins };
  }
  const add = Math.max(0, Number(coins) || 0);
  profile.dailyLantern.claimed.push(key);
  profile.coins += add;
  saveProfile(profile);
  return { ok: true, coins: add, totalCoins: profile.coins };
}

function saveProfile(profile) {
  writeRaw(profile);
  cosmeticsCache = null;
  return profile;
}

// ================= 迷雾小精灵净化 =================

function getPurifyState() {
  return loadProfile().purify;
}

/**
 * 净化小远征中答对一道错题：发放真言碎片（每日上限）、累计净化数、连续净化天数、图鉴故事页
 * 注意：错题移除仍由 recordAnswer(isReviewMode) 完成，收录逻辑不变
 */
function recordPurification(subject) {
  const profile = loadProfile();
  const ps = profile.purify;
  const today = getTodayKey();
  if (ps.dailyKey !== today) {
    ps.dailyKey = today;
    ps.dailyShards = 0;
  }
  let gained = 0;
  if (ps.dailyShards < PURIFY_CFG.dailyShardCap) {
    gained = 1;
    ps.dailyShards += 1;
    ps.truthShards += 1;
  }
  ps.totalPurified += 1;

  if (ps.streakDate !== today) {
    ps.streakCount = ps.streakDate === shiftDateKey(today, -1) ? ps.streakCount + 1 : 1;
    if (ps.streakCount === 1) ps.streakSubjects = {};
    ps.streakDate = today;
  }
  if (subject) ps.streakSubjects[subject] = (ps.streakSubjects[subject] || 0) + 1;

  let newStoryPage = null;
  const shouldPages = Math.min(PURIFY_CFG.stories.length, Math.floor(ps.totalPurified / PURIFY_CFG.storyEvery));
  if (shouldPages > ps.storyPages) {
    ps.storyPages = shouldPages;
    newStoryPage = shouldPages;
  }
  const subjName = (SUBJECT_META[subject] && SUBJECT_META[subject].name) || '秘境';
  if (!profile.todayHighlight || profile.todayHighlight.dateKey !== today || (profile.todayHighlight.priority || 0) <= 2) {
    profile.todayHighlight = {
      dateKey: today,
      priority: 2,
      text: `今天在${subjName}净化了 ${Math.max(1, ps.dailyShards)} 只迷雾小精灵`
    };
  }
  saveProfile(profile);
  const newlyCompletedCommissions = recordCommissionProgress({ type: 'purify', value: 1 });
  return { gained, capped: gained === 0, total: ps.truthShards, newStoryPage, streak: ps.streakCount, newlyCompletedCommissions };
}

// ================= 每日星辉委托（无打卡压力，不奖励体力） =================

function ensureDailyCommissionRecord(profile, dateKey) {
  const today = dateKey || getTodayKey();
  if (!profile.dailyCommissions || profile.dailyCommissions.dateKey !== today) {
    profile.dailyCommissions = { dateKey: today, progress: {}, completed: {} };
  }
  return profile.dailyCommissions;
}

function getDailyCommissionStatus(dateKey) {
  const today = dateKey || getTodayKey();
  const profile = loadProfile();
  const rec = profile.dailyCommissions && profile.dailyCommissions.dateKey === today
    ? profile.dailyCommissions
    : { dateKey: today, progress: {}, completed: {} };
  const style = profile.uiStyle === 'eggy' ? 'eggy' : 'storybook';
  const list = COMMISSION_CFG.getDailyCommissions(today).map((c) => {
    const cur = Math.min(c.target, Number(rec.progress[c.id]) || 0);
    const done = Boolean(rec.completed[c.id]);
    const styledTitle = THEME_CFG ? THEME_CFG.translateText(c.title, style) : c.title;
    const styledReward =
      c.reward && THEME_CFG
        ? { ...c.reward, label: THEME_CFG.translateText(c.reward.label, style) }
        : c.reward;
    return { ...c, title: styledTitle, reward: styledReward, current: done ? c.target : cur, done };
  });
  const doneCount = list.filter((x) => x.done).length;
  return { dateKey: today, list, doneCount, total: list.length };
}

/**
 * 推进当日星辉委托进度并在达成时自动发放非体力奖励（光效碎片 / 装扮试穿券 / 图鉴故事页）
 */
function recordCommissionProgress({ type, regionId = null, value = 1, setMax = false, dateKey } = {}) {
  if (!type) return [];
  const today = dateKey || getTodayKey();
  const profile = loadProfile();
  const rec = ensureDailyCommissionRecord(profile, today);
  const items = COMMISSION_CFG.getDailyCommissions(today);
  const newlyCompleted = [];
  let changed = false;

  for (const item of items) {
    if (rec.completed[item.id]) continue;
    if (item.eventType !== type) continue;
    if (item.regionId && item.regionId !== regionId) continue;

    const prev = Number(rec.progress[item.id]) || 0;
    const next = setMax ? Math.max(prev, Number(value) || 0) : prev + (Number(value) || 1);
    const clamped = Math.min(item.target, next);
    if (clamped !== prev) {
      rec.progress[item.id] = clamped;
      changed = true;
    }

    if (clamped >= item.target) {
      rec.completed[item.id] = true;
      changed = true;
      // 严格只发放光效碎片 / 装扮试穿券 / 图鉴故事页，绝不奖励体力
      const ps = profile.purify;
      const rew = item.reward || {};
      let rewardText = rew.label || '光效碎片 +2';
      if (rew.kind === 'try_on_ticket') {
        ps.tryOnTickets += Math.max(1, rew.amount || 1);
      } else if (rew.kind === 'story_page') {
        if (ps.storyPages < PURIFY_CFG.stories.length) {
          ps.storyPages = Math.min(PURIFY_CFG.stories.length, ps.storyPages + (rew.amount || 1));
        } else {
          ps.truthShards += 2;
          rewardText = '故事页已集齐 · 转为光效碎片 +2';
        }
      } else {
        ps.truthShards += Math.max(1, rew.amount || 2);
      }
      newlyCompleted.push({ id: item.id, title: item.title, rewardText });
    }
  }

  if (changed) saveProfile(profile);
  return newlyCompleted;
}

/** 连续净化达标时的猫头鹰鼓励（按日期稳定选句） */
function getOwlPurifyEncouragement() {
  const ps = loadProfile().purify;
  const today = getTodayKey();
  const active = ps.streakDate === today || ps.streakDate === shiftDateKey(today, -1);
  if (!active || ps.streakCount < PURIFY_CFG.streakDaysForOwl) return null;
  let top = null;
  Object.keys(ps.streakSubjects || {}).forEach((k) => {
    if (!top || ps.streakSubjects[k] > ps.streakSubjects[top]) top = k;
  });
  const meta = SUBJECT_META[top] || SUBJECT_META.all;
  let h = 0;
  for (let i = 0; i < today.length; i++) h = (h * 31 + today.charCodeAt(i)) >>> 0;
  const tpl = PURIFY_CFG.owlLines[h % PURIFY_CFG.owlLines.length];
  const line = tpl.replace('{region}', meta.name).replace('{days}', String(ps.streakCount));
  return { line, days: ps.streakCount, subject: top };
}

/** 结算一轮净化小远征：满轮全部净化奖励 1 张装扮试穿券；不发体力 / 金币 / 经验 */
function finishPurifyExpedition({ purified = 0, roundSize = 0 } = {}) {
  const profile = loadProfile();
  const ps = profile.purify;
  const ticket = roundSize >= PURIFY_CFG.roundSize && purified >= roundSize;
  if (ticket) ps.tryOnTickets += 1;
  saveProfile(profile);
  return {
    profile,
    earnedXp: 0,
    earnedCoins: 0,
    purify: {
      ticket,
      tickets: ps.tryOnTickets,
      shards: ps.truthShards,
      storyPages: ps.storyPages,
      owl: getOwlPurifyEncouragement()
    }
  };
}

function findCosmetic(id) {
  return PURIFY_CFG.cosmetics.find((c) => c.id === id) || null;
}

function redeemCosmetic(id) {
  const item = findCosmetic(id);
  if (!item) return { ok: false, msg: '没有这件装扮' };
  const profile = loadProfile();
  const ps = profile.purify;
  if (ps.unlockedCosmetics.indexOf(id) !== -1) return { ok: false, msg: '已经拥有啦' };
  if (ps.truthShards < PURIFY_CFG.shardCost) {
    return { ok: false, msg: `还差 ${PURIFY_CFG.shardCost - ps.truthShards} 枚真言碎片` };
  }
  ps.truthShards -= PURIFY_CFG.shardCost;
  ps.unlockedCosmetics.push(id);
  if (item.slot === 'hat') ps.equippedHat = id;
  else ps.equippedStaff = id;
  if (ps.tryOn && findCosmetic(ps.tryOn.id) && findCosmetic(ps.tryOn.id).slot === item.slot) ps.tryOn = null;
  saveProfile(profile);
  return { ok: true, msg: `兑换成功：${item.name}` };
}

function equipCosmetic(id) {
  const item = findCosmetic(id);
  const profile = loadProfile();
  const ps = profile.purify;
  if (!item || ps.unlockedCosmetics.indexOf(id) === -1) return { ok: false, msg: '尚未拥有' };
  const key = item.slot === 'hat' ? 'equippedHat' : 'equippedStaff';
  ps[key] = ps[key] === id ? null : id;
  if (ps.tryOn && findCosmetic(ps.tryOn.id) && findCosmetic(ps.tryOn.id).slot === item.slot) ps.tryOn = null;
  saveProfile(profile);
  return { ok: true, equipped: ps[key] === id };
}

/** 使用装扮试穿券：当天试穿一件未拥有的装扮 */
function useTryOnTicket(id) {
  const item = findCosmetic(id);
  const profile = loadProfile();
  const ps = profile.purify;
  if (!item) return { ok: false, msg: '没有这件装扮' };
  if (ps.unlockedCosmetics.indexOf(id) !== -1) return equipCosmetic(id);
  if (ps.tryOnTickets <= 0) return { ok: false, msg: '没有试穿券了，完整净化一轮可获得' };
  ps.tryOnTickets -= 1;
  ps.tryOn = { id, dateKey: getTodayKey() };
  saveProfile(profile);
  return { ok: true, msg: `今日试穿：${item.name}` };
}

/** 当前生效的全套角色装扮与装备状态（含道具坊装扮、真言衣橱、光尾、永久护心晶核、行囊秘宝），带缓存供骨骼角色 60fps 每帧读取 */
function getEquippedCosmetics() {
  if (cosmeticsCache) return cosmeticsCache;
  const profile = loadProfile();
  const ps = profile.purify;
  const ed = profile.equippedDress || {};
  const inv = profile.inventory || {};
  const res = {
    hat: ps.equippedHat,
    staff: ps.equippedStaff,
    tryOnId: null,
    headwear: ed.headwear || null,
    face: ed.face || null,
    back: ed.back || null,
    staffSkin: ed.staffSkin || null,
    pet: ed.pet || null,
    trail: profile.equippedTrail || 'gold',
    maxHp: profile.playerMaxHp || 3,
    hasPotion: (Number(inv.potion_hp) || 0) > 0,
    hasShield: (Number(inv.shield_charm) || 0) > 0,
    hasSand: (Number(inv.time_sand) || 0) > 0
  };
  if (ps.tryOn && ps.tryOn.dateKey === getTodayKey()) {
    const item = findCosmetic(ps.tryOn.id);
    if (item) {
      res[item.slot] = item.id;
      res.tryOnId = item.id;
    }
  }
  cosmeticsCache = res;
  return res;
}

function equipShopDress(itemId) {
  const item = SHOP_ITEMS.find((x) => x.id === itemId && x.type === 'dress');
  if (!item) return { ok: false, msg: '未找到该角色装扮' };
  const profile = loadProfile();
  if ((profile.unlockedDress || []).indexOf(itemId) === -1) {
    return { ok: false, msg: '尚未解锁该角色装扮' };
  }
  profile.equippedDress = profile.equippedDress || {};
  const wasEquipped = profile.equippedDress[item.slot] === item.id;
  profile.equippedDress[item.slot] = wasEquipped ? null : item.id;
  saveProfile(profile);
  return {
    ok: true,
    equipped: !wasEquipped,
    msg: wasEquipped ? `已卸下【${item.name}】` : `已穿戴【${item.name}】！`,
    profile
  };
}

/**
 * 大世界每日探索状态（过日自动重置）：迷雾小径题目、是否已完成
 */
function getDailyExplore(dateKey) {
  const today = dateKey || getTodayKey();
  const profile = loadProfile();
  const de = profile.dailyExplore;
  if (de && de.dateKey === today) return de;
  return { dateKey: today, fogQuestion: null, fogDone: false, fogCorrect: false };
}

function saveDailyFogQuestion(question, dateKey) {
  const profile = loadProfile();
  const de = getDailyExplore(dateKey);
  if (!de.fogQuestion) {
    de.fogQuestion = question;
    profile.dailyExplore = de;
    saveProfile(profile);
  }
  return de;
}

/** 完成当日迷雾小径：每天仅结算一次，只发星辉碎片，不发体力 */
function completeDailyFog({ correct, rewardCorrect = 3, rewardTry = 1, dateKey } = {}) {
  const profile = loadProfile();
  const de = getDailyExplore(dateKey);
  if (de.fogDone) {
    return { ok: false, gained: 0, total: profile.starShards };
  }
  const gained = correct ? rewardCorrect : rewardTry;
  de.fogDone = true;
  de.fogCorrect = Boolean(correct);
  profile.dailyExplore = de;
  profile.starShards = (Number(profile.starShards) || 0) + gained;
  saveProfile(profile);
  return { ok: true, gained, total: profile.starShards };
}

function resetProfile() {
  const fresh = createDefaultProfile();
  writeRaw(fresh);
  cosmeticsCache = null;
  return fresh;
}

function getUiStyle() {
  const p = loadProfile();
  return p && p.uiStyle === 'eggy' ? 'eggy' : 'storybook';
}

function isEggyStyle() {
  return getUiStyle() === 'eggy';
}

function getEditionMeta(styleOverride) {
  const st = styleOverride ? (styleOverride === 'eggy' ? 'eggy' : 'storybook') : getUiStyle();
  return THEME_CFG ? THEME_CFG.getEditionMeta(st) : { id: st, name: st === 'eggy' ? '蛋仔派对版' : '水墨绘本版' };
}

function setUiStyle(style) {
  const profile = loadProfile();
  const nextStyle = style === 'eggy' ? 'eggy' : 'storybook';
  const prevStyle = profile.uiStyle === 'eggy' ? 'eggy' : 'storybook';
  profile.uiStyle = nextStyle;
  // 若昵称仍为旧版默认名，切换版图时贴心同步为对应版图默认萌名
  if (prevStyle !== nextStyle && THEME_CFG) {
    const prevDef = getGenderMeta(profile.gender, prevStyle).defaultName;
    const nextDef = getGenderMeta(profile.gender, nextStyle).defaultName;
    if (profile.nickname === prevDef) {
      profile.nickname = nextDef;
    }
  }
  saveProfile(profile);
  return profile;
}

function toggleUiStyle() {
  const next = getUiStyle() === 'eggy' ? 'storybook' : 'eggy';
  return setUiStyle(next);
}

function translateText(text, styleOverride) {
  const st = styleOverride || getUiStyle();
  return THEME_CFG ? THEME_CFG.translateText(text, st) : String(text == null ? '' : text);
}

function getSubjectMeta(subjectId, styleOverride) {
  const base = SUBJECT_META[subjectId] || SUBJECT_META.all;
  const st = styleOverride || getUiStyle();
  return THEME_CFG ? THEME_CFG.getSubjectCopy(base.id, base, st) : base;
}

function getStyledAchievements(styleOverride) {
  const st = styleOverride || getUiStyle();
  return THEME_CFG ? ACHIEVEMENTS.map((a) => THEME_CFG.getAchievementCopy(a, st)) : ACHIEVEMENTS;
}

function getStyledShopTabs(styleOverride) {
  const st = styleOverride || getUiStyle();
  return THEME_CFG
    ? SHOP_TABS.map((t) => ({ ...t, label: THEME_CFG.getShopTabLabel(t.id, t.label, st) }))
    : SHOP_TABS;
}

function getStyledShopItems(styleOverride) {
  const st = styleOverride || getUiStyle();
  return THEME_CFG ? SHOP_ITEMS.map((it) => THEME_CFG.getShopItemCopy(it, st)) : SHOP_ITEMS;
}

function getStyledBestiary(styleOverride) {
  const st = styleOverride || getUiStyle();
  return THEME_CFG ? MONSTER_BESTIARY.map((m) => THEME_CFG.getMonsterCopy(m, st)) : MONSTER_BESTIARY;
}

function getAgeTierMeta(ageTierId, styleOverride) {
  const base = AGE_TIERS.find((item) => item.id === ageTierId) || AGE_TIERS[0];
  const st = styleOverride || getUiStyle();
  return THEME_CFG ? THEME_CFG.getAgeTierCopy(base.id, base, st) : base;
}

function getGenderMeta(genderId, styleOverride) {
  const base = GENDERS.find((item) => item.id === genderId) || GENDERS[0];
  const st = styleOverride || getUiStyle();
  return THEME_CFG ? THEME_CFG.getGenderCopy(base.id, base, st) : base;
}

function completeCharacterCreation({ gender = 'girl', nickname = '', ageTier, uiStyle } = {}) {
  const profile = loadProfile();
  if (uiStyle === 'eggy' || uiStyle === 'storybook') {
    profile.uiStyle = uiStyle;
  }
  const safeGender = gender === 'boy' ? 'boy' : 'girl';
  const meta = getGenderMeta(safeGender, profile.uiStyle);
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

function getRankInfo(xp, styleOverride) {
  const st = styleOverride || getUiStyle();
  let current = RANKS[0];
  let next = null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  const curTitle = THEME_CFG ? THEME_CFG.getRankTitle(current.level, current.title, st) : current.title;
  const nxtTitle = next
    ? THEME_CFG
      ? THEME_CFG.getRankTitle(next.level, next.title, st)
      : next.title
    : '已达最高段位';
  const progressPercent = next
    ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;
  return {
    ...current,
    title: curTitle,
    nextTitle: nxtTitle,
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
    profile.energy = DAILY_ENERGY_MAX;
    profile.lastEnergyTime = Date.now();
    profile.dailyPlaySeconds = 0;
    profile.dailyChestClaimed = false;
    saveProfile(profile);
  }
  return profile;
}

function getAntiAddictionStatus() {
  const profile = touchDailyStreak();
  const now = Date.now();
  if (profile.energy < DAILY_ENERGY_MAX) {
    const elapsed = Math.max(0, now - (profile.lastEnergyTime || now));
    const recovered = Math.floor(elapsed / ENERGY_REGEN_MS);
    if (recovered > 0) {
      profile.energy = Math.min(DAILY_ENERGY_MAX, profile.energy + recovered);
      profile.lastEnergyTime =
        profile.energy >= DAILY_ENERGY_MAX ? now : (profile.lastEnergyTime || now) + recovered * ENERGY_REGEN_MS;
      saveProfile(profile);
    }
  }
  const limitSec = (profile.dailyLimitMinutes || 30) * 60;
  const remainSec = Math.max(0, limitSec - (profile.dailyPlaySeconds || 0));
  const timeExceeded = remainSec <= 0;
  const outOfEnergy = profile.energy <= 0;
  const nextEnergyMin =
    profile.energy >= DAILY_ENERGY_MAX
      ? 0
      : Math.max(1, Math.ceil((ENERGY_REGEN_MS - (now - (profile.lastEnergyTime || now))) / 60000));
  return {
    energy: profile.energy,
    maxEnergy: DAILY_ENERGY_MAX,
    dailyPlaySeconds: profile.dailyPlaySeconds || 0,
    limitSeconds: limitSec,
    dailyLimitMinutes: profile.dailyLimitMinutes || 30,
    remainSeconds: remainSec,
    remainMinutes: Math.ceil(remainSec / 60),
    timeExceeded,
    outOfEnergy,
    blocked: timeExceeded || outOfEnergy,
    nextEnergyMin
  };
}

function setDailyLimitMinutes(mins) {
  const valid = [15, 30, 45, 60].includes(Number(mins)) ? Number(mins) : 30;
  const profile = loadProfile();
  profile.dailyLimitMinutes = valid;
  saveProfile(profile);
  return profile;
}

function recordMonsterDefeated(monsterKind) {
  if (!monsterKind) return false;
  const profile = loadProfile();
  if (!Array.isArray(profile.defeatedMonsters)) profile.defeatedMonsters = [];
  if (profile.defeatedMonsters.indexOf(monsterKind) === -1) {
    profile.defeatedMonsters.push(monsterKind);
    saveProfile(profile);
    return true;
  }
  return false;
}

function claimDailyChest() {
  const profile = touchDailyStreak();
  if (profile.dailyChestClaimed) {
    return { ok: false, msg: '今日修行宝箱已领取过了哦！', profile };
  }
  if ((profile.todayCorrect || 0) < (profile.dailyGoalCorrect || 12)) {
    return { ok: false, msg: `再答对 ${(profile.dailyGoalCorrect || 12) - (profile.todayCorrect || 0)} 题即可开启宝箱！`, profile };
  }
  const bonusItems = ['potion_hp', 'shield_charm', 'time_sand'];
  const picked = bonusItems[Math.floor(Math.random() * bonusItems.length)];
  const itemLabel = picked === 'potion_hp' ? '星露生命药水' : picked === 'shield_charm' ? '圣光护盾符' : '时光续命沙漏';
  profile.dailyChestClaimed = true;
  profile.coins += 50;
  profile.inventory[picked] = (profile.inventory[picked] || 0) + 1;
  saveProfile(profile);
  return { ok: true, msg: `开启每日宝箱：+50 水晶 & 【${itemLabel}】×1！`, profile };
}

function advanceOnboarding(step) {
  const profile = loadProfile();
  if ((profile.onboardingStep || 0) < step) {
    profile.onboardingStep = step;
    saveProfile(profile);
  }
  return profile;
}

function equipTrail(trailKey) {
  const profile = loadProfile();
  if (profile.unlockedTrails.indexOf(trailKey) === -1) return { ok: false, msg: '尚未解锁该光尾特效' };
  profile.equippedTrail = trailKey;
  saveProfile(profile);
  return { ok: true, msg: '已装备新魔杖飞行光尾！', profile };
}

function consumeEnergy(amount = 1) {
  const status = getAntiAddictionStatus();
  if (status.timeExceeded) {
    return { ok: false, reason: 'time', status };
  }
  if (status.energy < amount) {
    return { ok: false, reason: 'energy', status };
  }
  const profile = loadProfile();
  if (profile.energy >= DAILY_ENERGY_MAX) {
    profile.lastEnergyTime = Date.now();
  }
  profile.energy = Math.max(0, profile.energy - amount);
  saveProfile(profile);
  return { ok: true, reason: '', status: getAntiAddictionStatus() };
}

function refundEnergy(amount = 1) {
  const profile = loadProfile();
  profile.energy = Math.min(DAILY_ENERGY_MAX, (profile.energy || 0) + amount);
  saveProfile(profile);
  return profile;
}

function addPlaySeconds(sec) {
  if (!sec || sec <= 0) return;
  const profile = loadProfile();
  const limitCap = Math.max(DAILY_PLAY_LIMIT_SEC, (profile.dailyLimitMinutes || 30) * 60) + 60;
  profile.dailyPlaySeconds = Math.min(limitCap, (profile.dailyPlaySeconds || 0) + sec);
  saveProfile(profile);
}

function buyShopItem(itemId) {
  const rawItem = SHOP_ITEMS.find((x) => x.id === itemId);
  if (!rawItem) return { ok: false, msg: translateText('未找到该魔法道具') };
  const profile = loadProfile();
  const item = THEME_CFG ? THEME_CFG.getShopItemCopy(rawItem, profile.uiStyle) : rawItem;

  if (item.id === 'max_hp_upgrade' && profile.playerMaxHp >= 5) {
    return { ok: false, msg: '生命上限已升至最高 5 颗心！' };
  }
  if (item.type === 'trail' && profile.unlockedTrails.indexOf(item.trailKey) !== -1) {
    if (profile.equippedTrail === item.trailKey && item.trailKey !== 'gold') {
      profile.equippedTrail = 'gold';
      saveProfile(profile);
      return { ok: true, equipped: false, msg: translateText('已切换回默认暖金星尘光尾'), profile };
    }
    return equipTrail(item.trailKey);
  }
  if (item.type === 'dress' && (profile.unlockedDress || []).indexOf(item.id) !== -1) {
    return equipShopDress(item.id);
  }
  if (profile.coins < item.costCoins) {
    return { ok: false, msg: translateText(`魔力水晶不足（需要 ${item.costCoins}）`) };
  }
  if (profile.stars < item.costStars) {
    return { ok: false, msg: translateText(`星辉不足（需要 ${item.costStars} 星）`) };
  }

  profile.coins -= item.costCoins;
  if (item.costStars > 0) {
    profile.stars = Math.max(0, profile.stars - item.costStars);
  }
  if (item.id === 'max_hp_upgrade') {
    profile.playerMaxHp = Math.min(5, (profile.playerMaxHp || 3) + 1);
  } else if (item.type === 'trail') {
    profile.unlockedTrails.push(item.trailKey);
    profile.equippedTrail = item.trailKey;
  } else if (item.type === 'dress') {
    profile.unlockedDress = Array.isArray(profile.unlockedDress) ? profile.unlockedDress : [];
    profile.unlockedDress.push(item.id);
    profile.equippedDress = profile.equippedDress || {};
    profile.equippedDress[item.slot] = item.id;
  } else {
    profile.inventory[item.id] = (profile.inventory[item.id] || 0) + 1;
  }
  saveProfile(profile);
  return {
    ok: true,
    equipped: item.type === 'dress' || item.type === 'trail',
    msg:
      item.id === 'max_hp_upgrade'
        ? `生命上限永久提升至 ${profile.playerMaxHp} 颗心！`
        : item.type === 'trail' || item.type === 'dress'
        ? `已解锁并穿戴【${item.name}】！`
        : `成功兑换【${item.name}】！`,
    profile
  };
}

function useInventoryItem(itemId) {
  const profile = loadProfile();
  const count = Number(profile.inventory && profile.inventory[itemId]) || 0;
  if (count <= 0) {
    return { ok: false, count: 0, profile };
  }
  profile.inventory[itemId] = count - 1;
  saveProfile(profile);
  return { ok: true, count: count - 1, profile };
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
        qType: question.qType || 'choice',
        prompt: question.prompt || question.stem || question.title || '',
        subPrompt: question.subPrompt || question.hint || '',
        options: Array.isArray(question.options) && question.options.length >= 2
          ? question.options
          : null,
        answerTexts: Array.isArray(question.answerTexts) ? question.answerTexts.slice() : undefined,
        orderedItems: Array.isArray(question.orderedItems) ? question.orderedItems.slice() : undefined,
        clues: Array.isArray(question.clues) ? question.clues.slice() : undefined,
        buckets: Array.isArray(question.buckets) ? question.buckets.slice() : undefined,
        bucketMap: question.bucketMap ? { ...question.bucketMap } : undefined,
        answerText: question.answerText || (Array.isArray(question.tokens) ? question.tokens.join(question.displayJoiner || '') : ''),
        explain: question.explain || question.explanation || '',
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
      if (!profile.achievementDates || typeof profile.achievementDates !== 'object') {
        profile.achievementDates = {};
      }
      profile.achievementDates[id] = getTodayKey();
      const meta = ACHIEVEMENTS.find((a) => a.id === id);
      if (meta) newlyUnlocked.push(meta);
    }
  };

  if (profile.gamesPlayed >= 1) unlock('first_win');
  if (profile.maxComboEver >= 5) unlock('combo_5');
  if (profile.maxComboEver >= 10) unlock('combo_10');
  const activeRealms = Object.keys(profile.subjectStats || {}).filter(
    (k) => profile.subjectStats[k] && profile.subjectStats[k].correct >= 3
  );
  if (
    activeRealms.length >= 4 ||
    (profile.subjectStats.english.correct >= 3 &&
      profile.subjectStats.math.correct >= 3 &&
      profile.subjectStats.general.correct >= 3)
  ) {
    unlock('all_rounder');
  }
  if (profile.mistakesCleared >= 1) unlock('mistake_slayer');
  const lifetimeStars = Math.max(profile.stars || 0, profile.totalStarsEarned || 0);
  if (lifetimeStars >= 20) unlock('star_20');
  if (lifetimeStars >= 60) unlock('star_60');
  const anyEndless = Object.keys(profile.stageProgress || {}).some(
    (rk) => Number(profile.stageProgress[rk] && profile.stageProgress[rk].unlockedStage) > 10
  );
  if (anyEndless) unlock('endless_pioneer');
  if (sessionContext && sessionContext.ageTier === 'senior' && sessionContext.stars >= 1) {
    unlock('senior_clear');
  }
  return newlyUnlocked;
}

function markQuestionsSeen(ids, promptKeys = []) {
  if ((!Array.isArray(ids) || ids.length === 0) && (!Array.isArray(promptKeys) || promptKeys.length === 0)) return;
  const profile = loadProfile();
  if (Array.isArray(ids) && ids.length > 0) {
    const prev = Array.isArray(profile.recentQuestionIds) ? profile.recentQuestionIds : [];
    const merged = [];
    const seen = new Set();
    for (const id of ids.concat(prev)) {
      if (!id || seen.has(id)) continue;
      seen.add(id);
      merged.push(id);
      if (merged.length >= 220) break;
    }
    profile.recentQuestionIds = merged;
  }
  if (Array.isArray(promptKeys) && promptKeys.length > 0) {
    const prevP = Array.isArray(profile.recentPromptKeys) ? profile.recentPromptKeys : [];
    const mergedP = [];
    const seenP = new Set();
    for (const pk of promptKeys.concat(prevP)) {
      if (!pk || seenP.has(pk)) continue;
      seenP.add(pk);
      mergedP.push(pk);
      if (mergedP.length >= 180) break;
    }
    profile.recentPromptKeys = mergedP;
  }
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
  let highestCleared = 0;
  Object.keys(starsMap).forEach((k) => {
    const idx = Number(k);
    const s = Number(starsMap[k] || 0);
    if (idx >= 1 && s > 0) {
      earnedStars += Math.min(3, s);
      clearedCount += 1;
      if (idx > highestCleared) highestCleared = idx;
    }
  });
  const unlockedStage = Math.max(1, Number(sp.unlockedStage) || 1, highestCleared + (highestCleared > 0 ? 1 : 0));
  const horizonStages = Math.max(15, unlockedStage + 8);
  return {
    unlockedStage,
    starsMap,
    earnedStars,
    maxStars: Math.max(TOTAL_STAGES_PER_REGION, clearedCount) * 3,
    clearedCount,
    highestCleared,
    horizonStages,
    totalStages: TOTAL_STAGES_PER_REGION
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

  const tierBonus = ageTier === 'senior' ? 1.4 : ageTier === 'upper' ? 1.25 : ageTier === 'middle' ? 1.15 : 1;
  const clampedStars = Math.max(0, Math.min(3, stars));
  const earnedCoins = clampedStars > 0 ? Math.max(10, Math.round((correctCount * 8 + clampedStars * 12) * tierBonus)) : Math.max(4, correctCount * 3);
  const earnedXp = clampedStars > 0 ? Math.max(15, Math.round((correctCount * 12 + clampedStars * 15 + maxCombo * 3) * tierBonus)) : Math.max(5, correctCount * 4);

  profile.coins += earnedCoins;
  profile.stars += clampedStars;
  profile.totalStarsEarned = Math.max(profile.stars, (profile.totalStarsEarned || 0) + clampedStars);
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
    const prevBest = Number(rp.stars[key] || 0);
    if (clampedStars > prevBest) {
      rp.stars[key] = clampedStars;
    }
    if (clampedStars >= 1 && rp.unlockedStage <= stageIndex) {
      rp.unlockedStage = stageIndex + 1;
      newlyUnlockedStage = stageIndex + 1;
    }
  }

  const newlyUnlockedBadges = evaluateAchievements(profile, { ageTier, stars });
  const currentRank = getRankInfo(profile.xp);
  const rankUp = currentRank.level > prevRank.level ? currentRank : null;

  // 记录家长报告「今日高光」（复用营地/秘境日记口吻，只保留当日最亮眼一句）
  const today = getTodayKey();
  const rName = (SUBJECT_META[regionId] && SUBJECT_META[regionId].name) || '奇幻秘境';
  let hlText = '';
  let hlPri = 0;
  if (maxCombo >= 3) {
    hlText = `今天在${rName}连续 ${maxCombo} 题全对`;
    hlPri = 3 + Math.min(5, maxCombo) * 0.01;
  } else if (clampedStars >= 1) {
    hlText = stageIndex ? `今天在${rName}点亮了第 ${stageIndex} 关` : `今天在${rName}完成了试炼`;
    hlPri = 2;
  }
  if (hlText && (!profile.todayHighlight || profile.todayHighlight.dateKey !== today || hlPri >= (profile.todayHighlight.priority || 0))) {
    profile.todayHighlight = { dateKey: today, priority: hlPri, text: hlText };
  }

  saveProfile(profile);

  // 推进每日星辉委托（仅通关时推进，不奖励体力）
  let newlyCompletedCommissions = [];
  if (clampedStars >= 1) {
    if (regionId) {
      newlyCompletedCommissions = newlyCompletedCommissions.concat(
        recordCommissionProgress({ type: 'stage_clear', regionId, value: 1 })
      );
    }
    if (mode === 'match') {
      newlyCompletedCommissions = newlyCompletedCommissions.concat(
        recordCommissionProgress({ type: 'match_clear', value: 1 })
      );
    }
  }

  return {
    profile,
    earnedCoins,
    earnedXp,
    xpGain: earnedXp,
    coinsGain: earnedCoins,
    currentRank,
    rankUp,
    newlyUnlockedBadges,
    newlyUnlockedStage,
    newlyCompletedCommissions
  };
}

function getTodayHighlight() {
  const today = getTodayKey();
  const profile = loadProfile();
  if (profile.todayHighlight && profile.todayHighlight.dateKey === today && profile.todayHighlight.text) {
    return translateText(profile.todayHighlight.text, profile.uiStyle);
  }
  if (profile.todayCorrect > 0) {
    return translateText(`今天在秘境一共答对了 ${profile.todayCorrect} 道题`, profile.uiStyle);
  }
  return profile.uiStyle === 'eggy'
    ? '今天刚跳上蛋仔派对岛，准备开启第一场开心闯关'
    : '今天刚推开树屋木门，准备开始第一场冒险';
}

const storageExport = {
  getUiStyle,
  isEggyStyle,
  getEditionMeta,
  setUiStyle,
  toggleUiStyle,
  translateText,
  getSubjectMeta,
  getStyledAchievements,
  getStyledShopTabs,
  getStyledShopItems,
  getStyledBestiary,
  getTodayHighlight,
  getDailyCommissionStatus,
  recordCommissionProgress,
  isLanternClaimed,
  claimLanternReward,
  getPurifyState,
  recordPurification,
  getOwlPurifyEncouragement,
  finishPurifyExpedition,
  redeemCosmetic,
  equipCosmetic,
  useTryOnTicket,
  getEquippedCosmetics,
  shiftDateKey,
  getTodayKey,
  getDailyExplore,
  saveDailyFogQuestion,
  completeDailyFog,
  GENDERS,
  AGE_TIERS,
  SUBJECT_META,
  RANKS,
  ACHIEVEMENTS,
  SHOP_TABS,
  SHOP_ITEMS,
  MONSTER_BESTIARY,
  DAILY_ENERGY_MAX,
  DAILY_PLAY_LIMIT_SEC,
  TOTAL_STAGES_PER_REGION,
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
  getAntiAddictionStatus,
  setDailyLimitMinutes,
  recordMonsterDefeated,
  claimDailyChest,
  advanceOnboarding,
  equipTrail,
  equipShopDress,
  consumeEnergy,
  refundEnergy,
  addPlaySeconds,
  buyShopItem,
  useInventoryItem,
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
