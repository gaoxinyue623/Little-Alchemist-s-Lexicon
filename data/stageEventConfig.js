/**
 * 60 关轻量随机变化配置 (stageEventConfig.js)
 * - 每 2~3 关随机出现 4 种轻量变化之一，按「日期 + 秘境 + 关卡号」做确定性种子：
 *   同一天同一关结果稳定，且任意连续 3 关至少遇到 1 次变化、相邻不重复
 * - 支持总开关 (enabled) 与单项开关 (events[id].enabled)，便于一键关闭
 * - 不改变分龄难度表，不增加体力消耗，不诱导超时
 */
(function () {
  const STAGE_EVENTS = {
    enabled: true, // 总开关：设为 false 即可关闭全部 60 关轻量随机变化

    // 每 2~3 关触发一次的步长范围
    minGap: 2,
    maxGap: 3,

    // 迷路灯笼精奖励（只发金币，不发体力）
    lanternReward: {
      correctCoins: 20,
      tryCoins: 5
    },

    events: {
      mist_weather: {
        id: 'mist_weather',
        enabled: true,
        modes: ['quiz', 'match', 'spell', 'mind'],
        name: '迷雾天气',
        icon: 'assets/ui/cloud-spirit.png',
        mistSeconds: 1.0,
        juniorCaption: '起雾啦',
        juniorVoice: '起雾啦，等一秒钟雾散开再看选项哦',
        shortText: '迷雾天气：选项被薄雾遮住 1 秒后显现'
      },
      star_blessing: {
        id: 'star_blessing',
        enabled: true,
        modes: ['quiz', 'match', 'spell', 'mind'],
        name: '星辉祝福',
        icon: 'assets/ui/star-gem.png',
        juniorCaption: '星辉保护',
        juniorVoice: '星辉保护你，第一次答错不会扣心心哦',
        shortText: '星辉祝福：本关首次答错不扣生命'
      },
      boss_weakness: {
        id: 'boss_weakness',
        enabled: true,
        modes: ['quiz'],
        name: '怪兽弱点',
        icon: 'assets/ui/mode-battle.png',
        comboTarget: 3,
        juniorCaption: '三连破盾',
        juniorVoice: '连续答对三题，就能打碎怪兽护盾啦',
        shortText: '怪兽弱点：连续答对 3 题后 Boss 护盾破裂'
      },
      lost_lantern: {
        id: 'lost_lantern',
        enabled: true,
        modes: ['quiz', 'match', 'spell', 'mind'],
        name: '迷路灯笼精',
        icon: 'assets/ui/mana-crystal.png',
        juniorCaption: '小灯笼迷路',
        juniorVoice: '路上遇到迷路的小灯笼精，帮它答一题就送金币哦',
        shortText: '迷路灯笼精：地图绕路答 1 题送金币，也可直行闯关'
      }
    }
  };

  function hashString(str) {
    let h = 2166136261;
    const s = String(str);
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

  function getEnabledEventsForMode(mode) {
    if (!STAGE_EVENTS.enabled) return [];
    const list = [];
    Object.keys(STAGE_EVENTS.events).forEach((k) => {
      const ev = STAGE_EVENTS.events[k];
      if (!ev || !ev.enabled) return;
      if (!mode || !Array.isArray(ev.modes) || ev.modes.indexOf(mode) !== -1) {
        list.push(ev);
      }
    });
    return list;
  }

  /**
   * 为某个秘境的 10 关生成当日确定性事件表（索引 1..totalStages）
   * - 保证每 2~3 关出现一次，任意连续 3 关窗口内至少 1 次
   * - 相邻触发的事件类型尽量不重复
   */
  function buildRegionEventPlan(dateKey, regionId, stageModes = [], maxStage = 10) {
    const plan = {};
    if (!STAGE_EVENTS.enabled) return plan;
    const total = Math.max(10, stageModes.length || 10, Number(maxStage) || 10);
    const rng = mulberry32(hashString(`${dateKey}|stage_events|${regionId}`));

    // 首个触发点落在第 1~3 关之间，之后每次推进 2 或 3 关 -> 保证任意连续 3 关必有 >= 1 次事件
    const minG = Math.max(1, Number(STAGE_EVENTS.minGap) || 2);
    const maxG = Math.max(minG, Number(STAGE_EVENTS.maxGap) || 3);
    let cursor = 1 + Math.floor(rng() * maxG);
    let prevEventId = '';

    while (cursor <= total) {
      const mode = stageModes[cursor - 1] || 'quiz';
      const pool = getEnabledEventsForMode(mode);
      if (pool.length > 0) {
        const filtered = pool.length > 1 ? pool.filter((e) => e.id !== prevEventId) : pool;
        const pickRng = mulberry32(hashString(`${dateKey}|${regionId}|${cursor}`));
        const chosen = filtered[Math.floor(pickRng() * filtered.length)];
        plan[cursor] = chosen;
        prevEventId = chosen.id;
      }
      const step = minG + Math.floor(rng() * (maxG - minG + 1));
      cursor += step;
    }
    return plan;
  }

  /**
   * 查询指定秘境、关卡在指定日期的轻量随机变化
   */
  function getStageEvent({ dateKey, regionId = 'english', stageIndex = 1, stageModes = [] }) {
    if (!STAGE_EVENTS.enabled) return null;
    const idx = Math.max(1, Number(stageIndex) || 1);
    const plan = buildRegionEventPlan(dateKey, regionId, stageModes, idx + 3);
    return plan[idx] || null;
  }

  /**
   * 按年龄段返回事件提示：低龄段用图片+语音，中高龄段用短文字
   */
  function getEventPresentation(eventMeta, ageTier) {
    if (!eventMeta) return null;
    const isJunior = ageTier === 'junior';
    return {
      id: eventMeta.id,
      name: eventMeta.name,
      icon: eventMeta.icon,
      isJunior,
      caption: isJunior ? eventMeta.juniorCaption : eventMeta.name,
      voice: isJunior ? eventMeta.juniorVoice : '',
      text: isJunior ? eventMeta.juniorCaption : eventMeta.shortText
    };
  }

  const exported = {
    STAGE_EVENTS,
    hashString,
    mulberry32,
    buildRegionEventPlan,
    getStageEvent,
    getEventPresentation
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.stageEventConfig = exported;
  }
})();
