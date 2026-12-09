/**
 * 轻量「每日星辉委托」配置 (dailyCommissionConfig.js)
 * - 每天按日期种子随机生成 3 个轻松小目标，同一天结果稳定
 * - 奖励仅限：光效碎片 (truth_shards)、装扮试穿券 (try_on_ticket)、图鉴故事页 (story_page)
 * - 绝不奖励体力，不做连续未完成惩罚，不诱导超时游玩
 */
(function () {
  const COMMISSION_POOL = [
    {
      id: 'region_general_2',
      eventType: 'stage_clear',
      regionId: 'general',
      target: 2,
      title: '今天在云梦竹林完成 2 关',
      reward: { kind: 'truth_shards', amount: 2, label: '光效碎片 +2' }
    },
    {
      id: 'region_english_2',
      eventType: 'stage_clear',
      regionId: 'english',
      target: 2,
      title: '今天在语灵溪谷完成 2 关',
      reward: { kind: 'truth_shards', amount: 2, label: '光效碎片 +2' }
    },
    {
      id: 'region_math_2',
      eventType: 'stage_clear',
      regionId: 'math',
      target: 2,
      title: '今天在数理浮岛完成 2 关',
      reward: { kind: 'try_on_ticket', amount: 1, label: '装扮试穿券 +1' }
    },
    {
      id: 'region_logic_1',
      eventType: 'stage_clear',
      regionId: 'logic',
      target: 1,
      title: '今天在奇巧机关城破解 1 关',
      reward: { kind: 'truth_shards', amount: 2, label: '光效碎片 +2' }
    },
    {
      id: 'region_art_1',
      eventType: 'stage_clear',
      regionId: 'art',
      target: 1,
      title: '今天在幻彩音画廊漫游 1 关',
      reward: { kind: 'try_on_ticket', amount: 1, label: '装扮试穿券 +1' }
    },
    {
      id: 'choice_streak_3',
      eventType: 'choice_streak',
      target: 3,
      title: '连续 3 题四选一全对',
      reward: { kind: 'truth_shards', amount: 2, label: '光效碎片 +2' }
    },
    {
      id: 'purify_2',
      eventType: 'purify',
      target: 2,
      title: '净化 2 只错题小精灵',
      reward: { kind: 'story_page', amount: 1, label: '图鉴故事页 +1' }
    },
    {
      id: 'match_clear_1',
      eventType: 'match_clear',
      target: 1,
      title: '在星盘共鸣阵完成 1 次配对',
      reward: { kind: 'try_on_ticket', amount: 1, label: '装扮试穿券 +1' }
    },
    {
      id: 'spell_solve_2',
      eventType: 'spell_solve',
      target: 2,
      title: '在树屋炼金台炼成 2 瓶真言',
      reward: { kind: 'truth_shards', amount: 2, label: '光效碎片 +2' }
    },
    {
      id: 'any_correct_5',
      eventType: 'answer_correct',
      target: 5,
      title: '今天在任意秘境答对 5 题',
      reward: { kind: 'story_page', amount: 1, label: '图鉴故事页 +1' }
    }
  ];

  function hashString(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * 按日期种子确定性挑选 3 个不同事件类型的轻量委托
   */
  function getDailyCommissions(dateKey) {
    const rng = mulberry32(hashString(`${dateKey}|daily_starlight_commissions`));
    const pool = COMMISSION_POOL.slice();
    // Fisher-Yates 确定性洗牌
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const chosen = [];
    const usedTypes = new Set();
    for (const item of pool) {
      if (usedTypes.has(item.eventType)) continue;
      usedTypes.add(item.eventType);
      chosen.push(item);
      if (chosen.length >= 3) break;
    }
    return chosen;
  }

  const exported = {
    COMMISSION_POOL,
    DAILY_COUNT: 3,
    GENTLE_NOTE: '随缘完成，今天没做完也没关系哦',
    getDailyCommissions
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.dailyCommissionConfig = exported;
  }
})();
