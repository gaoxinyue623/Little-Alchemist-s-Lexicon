/**
 * 「星盘共鸣阵」与「树屋炼金台」趣味反馈配置 (trialFeedbackConfig.js)
 * - 星座连线与星座小故事、星尘散开文案、炼金彩色药雾、猫头鹰指路分龄阈值与炼金小爆炸彩蛋
 * - 不改变配对与拼词判定逻辑，不联网
 */
(function () {
  const CONSTELLATIONS = {
    english: {
      name: '词羽座',
      color: '#FFE082',
      stars: [
        { rx: 0.14, ry: 0.62 },
        { rx: 0.28, ry: 0.34 },
        { rx: 0.44, ry: 0.50 },
        { rx: 0.60, ry: 0.28 },
        { rx: 0.76, ry: 0.48 },
        { rx: 0.88, ry: 0.26 }
      ],
      storyJunior: '词羽座像一只会念单词的小飞鸟，你连亮了它的羽毛，它正拍着翅膀夸你呢！',
      storySenior: '古星图中的词羽座由六颗明珠连成，传说每当异域真言被准确共鸣，它便在溪谷夜空振翅。'
    },
    math: {
      name: '星规座',
      color: '#80DEEA',
      stars: [
        { rx: 0.16, ry: 0.72 },
        { rx: 0.36, ry: 0.28 },
        { rx: 0.56, ry: 0.72 },
        { rx: 0.50, ry: 0.44 },
        { rx: 0.72, ry: 0.34 },
        { rx: 0.86, ry: 0.60 }
      ],
      storyJunior: '星规座像一把亮晶晶的小三角尺，帮你把每个数字都排得整整齐齐！',
      storySenior: '星规座的折线暗合黄金比例，古代数理学者常借它的星芒校准浮空岛上的星盘刻度。'
    },
    general: {
      name: '竹笛座',
      color: '#A5D6A7',
      stars: [
        { rx: 0.14, ry: 0.58 },
        { rx: 0.30, ry: 0.50 },
        { rx: 0.46, ry: 0.42 },
        { rx: 0.62, ry: 0.36 },
        { rx: 0.76, ry: 0.30 },
        { rx: 0.86, ry: 0.48 }
      ],
      storyJunior: '竹笛座轻轻一吹，云梦竹林的叶子就跟着沙沙唱歌，为你庆祝通关！',
      storySenior: '云梦竹林流传着竹笛座的传说：六颗星依次亮起时，风里便会响起古人吟诗的清越笛音。'
    },
    life: {
      name: '暖灯座',
      color: '#FFCC80',
      stars: [
        { rx: 0.24, ry: 0.66 },
        { rx: 0.32, ry: 0.34 },
        { rx: 0.50, ry: 0.22 },
        { rx: 0.68, ry: 0.34 },
        { rx: 0.74, ry: 0.66 },
        { rx: 0.50, ry: 0.74 }
      ],
      storyJunior: '暖灯座像一盏温暖的小夜灯，照亮回家的路，守护你的每一天！',
      storySenior: '生活百科镇的灯匠以暖灯座为蓝本制灯，提醒旅人无论走多远，都要记得安全与健康。'
    },
    science: {
      name: '星鲸座',
      color: '#90CAF9',
      stars: [
        { rx: 0.14, ry: 0.52 },
        { rx: 0.30, ry: 0.32 },
        { rx: 0.52, ry: 0.36 },
        { rx: 0.70, ry: 0.52 },
        { rx: 0.84, ry: 0.34 },
        { rx: 0.86, ry: 0.68 }
      ],
      storyJunior: '星鲸座是大海里飞上天空的小鲸鱼，你点亮了它背上的全部星星！',
      storySenior: '星海博物湾的观星者称它为星鲸座，它横跨银河潮汐，见证着人类对宇宙与自然的每一次探索。'
    },
    all: {
      name: '天穹座',
      color: '#FFE57F',
      stars: [
        { rx: 0.18, ry: 0.54 },
        { rx: 0.34, ry: 0.28 },
        { rx: 0.50, ry: 0.58 },
        { rx: 0.66, ry: 0.28 },
        { rx: 0.82, ry: 0.54 },
        { rx: 0.50, ry: 0.20 }
      ],
      storyJunior: '天穹座是一顶闪闪发光的小皇冠，五界星星全都为你点亮啦！',
      storySenior: '万象天穹座汇聚五界星辉，唯有融会贯通的游历法师，方能令六颗星辰同时共鸣。'
    }
  };

  const ALCHEMY_FEEDBACK = {
    comboEggTarget: 2, // 连续拼对 2 题及以上触发「炼金小爆炸」彩蛋
    mistColors: {
      english: '#FFE082',
      math: '#80DEEA',
      general: '#A5D6A7',
      life: '#FFAB91',
      science: '#9FA8DA',
      all: '#F48FB1'
    },
    // 按年级设定的卡住指路阈值（低年级提示更早更明显，高年级更克制）
    stuckSeconds: {
      junior: 6.0,
      middle: 8.5,
      upper: 10.5,
      senior: 12.5
    },
    owlGuideText: {
      junior: '点亮晶晶的这个瓶子哦！',
      middle: '先试试把发光的瓶子放进第一格吧',
      upper: '留意首个发光瓶，顺着线索往下排',
      senior: '提示：留意首个高亮词块'
    },
    eggText: {
      junior: '嘭！彩虹炼金小爆炸！',
      middle: '炼金小爆炸！连击彩蛋触发！',
      upper: '高阶炼金爆鸣 · 连击共鸣！',
      senior: '炼金共鸣爆裂 · 连续炼成'
    }
  };

  function getConstellation(subject) {
    return CONSTELLATIONS[subject] || CONSTELLATIONS.all;
  }

  function getConstellationStory(subject, ageTier) {
    const c = getConstellation(subject);
    return ageTier === 'junior' ? c.storyJunior : c.storySenior;
  }

  function getStuckThreshold(ageTier) {
    return ALCHEMY_FEEDBACK.stuckSeconds[ageTier] || 9.0;
  }

  const exported = {
    CONSTELLATIONS,
    ALCHEMY_FEEDBACK,
    getConstellation,
    getConstellationStory,
    getStuckThreshold
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.trialFeedbackConfig = exported;
  }
})();
