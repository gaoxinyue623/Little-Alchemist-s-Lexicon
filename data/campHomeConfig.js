/**
 * 「魔导学徒营地 · 有温度的家」配置 (campHomeConfig.js)
 * - 今日一句鼓励（分龄，低龄短且配语音）、猫头鹰今日复习建议、火漆勋章小故事、怪兽图鉴弱点提示
 * - 所有数据仅本地使用，无付费、无联网
 */
(function () {
  const CAMP_HOME = {
    // 点击小法师时的今日鼓励语（按年级段）
    dailyCheers: {
      junior: [
        '你今天超棒！',
        '小魔杖为你加油！',
        '慢慢来也会发光！',
        '今天也要开心学哦！',
        '勇敢的小法师真厉害！'
      ],
      middle: [
        '每答对一题，树屋的灯就更暖一分。',
        '今天也和魔杖一起探索新秘境吧！',
        '遇到迷雾别怕，多读一遍就会散开。',
        '你的星辉一直在悄悄变多哦！'
      ],
      upper: [
        '高阶秘卷虽有挑战，一步步推理就能点亮真相！',
        '每攻克一道难题，你的魔导星盘就更璀璨一分。',
        '善用错题手札复盘，五六年级的你已是营地栋梁！',
        '稳住呼吸找准关键词，没有解不开的符文谜阵。'
      ],
      senior: [
        '每天往前一小步，回头已是山海。',
        '保持节奏，难题拆开看就迎刃而解。',
        '沉淀下来的每一道错题，都是底气。',
        '专注当下这一关，其余交给时间。'
      ]
    },

    // 6 枚火漆勋章陈列小故事
    badgeStories: {
      first_win: {
        story: '推开树屋木门的那天，风里带着松木和墨水的味道。你挥出第一道星火，迷雾轻轻退开了一步——冒险从这一刻真正开始。'
      },
      combo_5: {
        story: '连续五次吟唱没有一丝犹豫，脚下的金色法阵一圈圈亮起，连窗外的星灵猫头鹰都忍不住为你绕场欢呼。'
      },
      all_rounder: {
        story: '浮空岛的风、竹林的露、溪谷的灯火，都曾映在你的帽檐上。你不偏科、不挑路，每片秘境都记住了你的脚步。'
      },
      mistake_slayer: {
        story: '你没有绕开曾经绊倒自己的迷雾，而是亲手点亮火漆，把迷路的小精灵送回真言之泉。真正的勇敢，就是敢和错题再见一面。'
      },
      star_20: {
        story: '二十枚星辉在行囊里轻轻碰撞，发出风铃般的脆响。每一枚背后，都是一次认真思考后的豁然开朗。'
      },
      senior_clear: {
        story: '在最深沉的秘境试炼中，你沉住气看破了层层伪咒与残卷。这一枚火漆印，见证着小法师真正独当一面。'
      },
      endless_pioneer: {
        story: '穿过第十关的终章薄雾后，你才发现真正的云海没有尽头。你迈向第十一阶星梯的那一刻，整片苍穹都为你亮起了引路星芒。'
      },
      combo_10: {
        story: '十道真言如流星般一气呵成，连击法阵绽放出璀璨双环金芒。这份专注与笃定，已是大师级法师的风范。'
      },
      star_60: {
        story: '六十枚星辉汇聚成一顶柔和的星冠，照亮了树屋的每一格书架。知识的银河没有终点，而你正乐在其中。'
      }
    },

    // 8 只怪兽图鉴的 1 句弱点提示
    monsterWeaknessTips: {
      lantern: '弱点提示：先看清题干里的冠词与单复数，连击最容易吹散它的灯雾。',
      golem: '弱点提示：遇到长题别急，先抓关键词再填真言，护盾会很快裂开。',
      crystal_drake: '弱点提示：心算先看尾数与规律，连续答对 3 题就能震碎它的星环。',
      mist_wisp: '弱点提示：真伪辨识最怕惯性直觉，停半秒核对反例即可一眼看穿。',
      flame_imp: '弱点提示：生活安全题记住「先断电、先通风、先冷水」，稳拿满分。',
      star_whale: '弱点提示：地理与天文题抓准单位和方位，别把光年当成时间单位。',
      clockwork_gear: '弱点提示：逻辑推理先找确定条件与周期差值，按排除法顺藤摸瓜。',
      prism_muse: '弱点提示：音画人文题留意乐器分类、冷暖色彩与传统非遗代表特征。'
    },

    // 飞行光尾中文名与颜色（用于试衣镜预览）
    trailMeta: [
      { id: 'gold', name: '暖金星尘光尾', color: '#FFD86B' },
      { id: 'cyan', name: '碧海星辰光尾', color: '#7EE8FA' },
      { id: 'sakura', name: '樱粉星露光尾', color: '#FF9EC4' },
      { id: 'violet', name: '紫曜星河光尾', color: '#C89BFF' }
    ]
  };

  function hashStr(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /** 获取当日一句鼓励语（同日稳定，重复点击可顺序轮换） */
  function getDailyCheer(dateKey, ageTier, tapCount = 0) {
    const tier = CAMP_HOME.dailyCheers[ageTier] ? ageTier : 'junior';
    const list = CAMP_HOME.dailyCheers[tier];
    const base = hashStr(`${dateKey}|camp_cheer|${tier}`) % list.length;
    return list[(base + tapCount) % list.length];
  }

  /** 猫头鹰助教「今日复习建议」 */
  function getOwlReviewAdvice(profile, subjectMeta) {
    const mistakes = Array.isArray(profile.mistakes) ? profile.mistakes : [];
    const ageTier = profile.ageTier || 'junior';
    if (mistakes.length > 0) {
      const counts = {};
      mistakes.forEach((m) => {
        const k = m.subject || 'all';
        counts[k] = (counts[k] || 0) + 1;
      });
      let topSubj = 'all';
      let topN = 0;
      Object.keys(counts).forEach((k) => {
        if (counts[k] > topN) {
          topN = counts[k];
          topSubj = k;
        }
      });
      const meta = (subjectMeta && subjectMeta[topSubj]) || { name: '秘境' };
      const text =
        ageTier === 'junior'
          ? `${meta.name}有${topN}只小精灵等你净化哦！`
          : `今日复习建议：${meta.name}还有 ${topN} 只迷雾小精灵待净化，去手札免体力复习吧。`;
      return { text, hasMistakes: true, subject: topSubj };
    }

    // 无错题时找出正确率偏低的学科
    const stats = profile.subjectStats || {};
    let weakSubj = null;
    let lowestRate = 1.1;
    ['english', 'math', 'general', 'life', 'science', 'logic', 'art'].forEach((k) => {
      const st = stats[k];
      if (st && st.answered >= 3) {
        const rate = st.correct / st.answered;
        if (rate < lowestRate) {
          lowestRate = rate;
          weakSubj = k;
        }
      }
    });
    if (weakSubj && lowestRate < 0.85) {
      const meta = (subjectMeta && subjectMeta[weakSubj]) || { name: '秘境' };
      const text =
        ageTier === 'junior'
          ? `今天去${meta.name}玩一关吧！`
          : `今日复习建议：${meta.name}可以再去巩固一关，稳住正确率。`;
      return { text, hasMistakes: false, subject: weakSubj };
    }

    return {
      text:
        ageTier === 'junior'
          ? '手札亮晶晶的，去大世界玩吧！'
          : '今日复习建议：错题手札清清爽爽，适合挑战新关卡或探索大世界奇遇！',
      hasMistakes: false,
      subject: 'all'
    };
  }

  function getBadgeStory(badgeId) {
    return (
      (CAMP_HOME.badgeStories[badgeId] && CAMP_HOME.badgeStories[badgeId].story) ||
      '这枚火漆勋章记录着你在秘境里闪闪发光的一刻。'
    );
  }

  function getMonsterWeaknessTip(monsterId) {
    return CAMP_HOME.monsterWeaknessTips[monsterId] || '弱点提示：看清题干关键词，连续答对就能破除迷雾。';
  }

  const exported = {
    CAMP_HOME,
    getDailyCheer,
    getOwlReviewAdvice,
    getBadgeStory,
    getMonsterWeaknessTip
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.campHomeConfig = exported;
  }
})();
