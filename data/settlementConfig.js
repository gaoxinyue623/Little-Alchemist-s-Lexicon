/**
 * 结算小剧场配置 (settlementConfig.js)
 * - 所有台词、按钮文案、时间轴参数集中于此，替换文案无需改动弹层代码
 * - 占位符：{title} 新阶位名称、{boss} 怪兽名称、{n} 数量
 * - 仅影响表现层，不改变星级计算、奖励发放与关卡解锁规则
 */
(function () {
  const SETTLEMENT_THEATER = {
    // 小剧场总时长（秒），可轻触跳过
    duration: 5.0,

    // 时间轴关键节点（秒）
    timeline: {
      bossStart: 0.15,
      bossEnd: 1.5,
      starFirstPop: 1.0,
      starInterval: 0.45,
      starPopDur: 0.3,
      starFlyDur: 0.45,
      xpStart: 2.6,
      xpEnd: 3.8,
      owlStart: 2.7,
      lineFadeIn: 3.0,
      statsFadeIn: 3.5,
      // 失败结算
      failNearMissIn: 0.9,
      failLineIn: 1.8,
      failXpStart: 2.4,
      failXpEnd: 3.4,
      failReviewPulse: 3.4
    },

    texts: {
      skipHint: '轻触任意处跳过',
      failTitle: '这次迷雾更浓一些',
      nearMissTitle: '最接近正确的一题',
      nearMissAnswer: '正解：{answer}',
      xpLabel: '魔导资历',
      rankUp: '帽尖吊坠亮了：晋升「{title}」',
      bestiaryCard: '图鉴卡「{boss}」收入背包',
      bossFade: '{boss} 化作星尘散去',
      newStage: '第 {n} 关已点亮',
      newBadge: '新勋章：{title}',
      btnHomeRegion: '返回秘境地图',
      btnHomeWorld: '返回奇幻大陆',
      btnNext: '挑战下一关',
      btnReplay: '再次挑战',
      btnReview: '翻翻错题手札'
    },

    // 按星级区分的鼓励语
    lines: {
      three: ['三星闪耀！迷雾被你一扫而空。', '漂亮！猫头鹰都忍不住为你撒星辉。'],
      two: ['迷雾退了一大步，下次就是三星。', '很稳！再细心一点点就满星啦。'],
      one: ['迷雾退了一步，明天再来一步。', '通关就是进步，星星会越攒越多。'],
      // 失败：柔和鼓励，不羞辱、不催促重试
      fail: [
        '每一次尝试，魔杖都会更亮一点。',
        '先歇一歇，翻翻手札，下次会更顺。',
        '迷雾只是暂时更浓，知识已经记在心里了。'
      ]
    }
  };

  function pickLine(list) {
    if (!list) return '';
    if (typeof list === 'string') return list;
    if (!list.length) return '';
    return list[Math.floor(Math.random() * list.length)];
  }

  function formatLine(text, vars = {}) {
    return String(text || '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  }

  /**
   * 文本相似度（字符二元组 Dice 系数，0~1），用于挑选"最接近正确的一题"
   */
  function textSimilarity(a, b) {
    const s1 = String(a || '').replace(/\s+/g, '').toLowerCase();
    const s2 = String(b || '').replace(/\s+/g, '').toLowerCase();
    if (!s1 || !s2) return 0;
    if (s1 === s2) return 1;
    const grams = (s) => {
      if (s.length < 2) return [s];
      const out = [];
      for (let i = 0; i < s.length - 1; i++) out.push(s.slice(i, i + 2));
      return out;
    };
    const g1 = grams(s1);
    const g2 = grams(s2);
    const bag = new Map();
    g1.forEach((g) => bag.set(g, (bag.get(g) || 0) + 1));
    let hit = 0;
    g2.forEach((g) => {
      const c = bag.get(g) || 0;
      if (c > 0) {
        hit++;
        bag.set(g, c - 1);
      }
    });
    return (2 * hit) / (g1.length + g2.length);
  }

  const exported = { SETTLEMENT_THEATER, pickLine, formatLine, textSimilarity };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.settlementConfig = exported;
  }
})();
