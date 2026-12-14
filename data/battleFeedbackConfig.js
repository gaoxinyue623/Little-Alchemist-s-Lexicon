/**
 * 水墨吟唱战 答题反馈配置 (battleFeedbackConfig.js)
 * - 所有台词、分龄表现参数集中于此，替换文案无需改动场景代码
 * - 台词支持 {name}（玩家名讳）与 {combo}（当前连击数）占位符
 * - 本配置仅影响表现层，不改变任何判定 / 扣血 / 计分规则
 */
(function () {
  const BATTLE_FEEDBACK = {
    // 连击分层阈值
    combo: {
      ringThreshold: 3, // 达到即点亮法阵一环 + 小法师号令台词
      owlThreshold: 5 // 达到（及其倍数）即召唤星灵小猫头鹰绕场一周（纯视觉）
    },

    lines: {
      // 3 连击小法师号令（按性别区分）
      comboCall: {
        girl: ['星露听我号令！'],
        boy: ['星尘听我号令！']
      },
      // 5 连击星灵猫头鹰登场台词
      owlComboCheer: ['星灵之羽，为你护航！', '咕咕！五连星辉，漂亮！'],
      // 答错：猫头鹰温和提示（不嘲讽）
      owlWrongHints: [
        '迷雾有点厚，再念一次',
        '别急，再读一遍题干的关键词',
        '差一点点，看看下面的解析吧',
        '魔杖只是被缠住了，深呼吸再来'
      ],
      // 超时：猫头鹰温和提示
      owlTimeoutHints: ['慢慢想也没关系，下题再试', '先看解析，记住它就好'],
      // 答错：怪兽台词（俏皮但不嘲讽）
      bossWrong: ['迷雾缠住你的魔杖啦～', '嘿，这道秘卷有点难吧'],
      // 超时：怪兽做鬼脸台词
      bossTimeout: ['迷雾变浓了，再试一次', '呼～迷雾变浓了，再试一次'],
      // 圣光护盾抵挡时的猫头鹰台词
      owlShieldSaved: '护盾挡住了迷雾，稳住！',
      // 底部解析条前缀（{answer} 为正确答案）
      explainCorrectPrefix: '破障命中：',
      explainWrongPrefix: '迷雾缠杖，记一记正解【{answer}】：',
      explainTimeoutPrefix: '迷雾变浓了，正解是【{answer}】：'
    },

    // 年级表现差异
    tiers: {
      // 一二年级：多语音夸奖、活泼动画、少文字
      junior: {
        voicePraise: true,
        praiseVoice: ['真棒', '太厉害啦', '答对啦', '你真聪明', '好耶'],
        praiseFloat: ['棒!', '好耶!', '对啦!'],
        floatSize: 24,
        burstScale: 1.7,
        shakeNormal: 5,
        shakeCombo: 8,
        cheerJumpOnHit: true, // 命中后小法师欢呼跳跃
        showComboNumber: false, // 连击横幅只显示星星，不堆文字
        showCritNumber: false,
        showBossShield: false,
        wrongFloat: '', // 答错不弹扣血文字，只靠红心变暗
        auraUpgradeText: ''
      },
      // 三四年级：突出连击数字与法阵升级
      middle: {
        voicePraise: false,
        praiseVoice: [],
        praiseFloat: [],
        floatSize: 17,
        burstScale: 1.2,
        shakeNormal: 4.5,
        shakeCombo: 7,
        cheerJumpOnHit: false,
        showComboNumber: true,
        showCritNumber: false,
        showBossShield: false,
        wrongFloat: '-1 生命',
        auraUpgradeText: '法阵升级 Lv{level}'
      },
      // 五六年级：连击法阵升级 + 速破暴击与破盾反馈
      upper: {
        voicePraise: false,
        praiseVoice: [],
        praiseFloat: [],
        floatSize: 17.5,
        burstScale: 1.12,
        shakeNormal: 4.2,
        shakeCombo: 7.8,
        cheerJumpOnHit: false,
        showComboNumber: true,
        showCritNumber: true,
        critTimeRatio: 0.65,
        showBossShield: true,
        wrongFloat: '-1 生命',
        auraUpgradeText: '法阵升级 Lv{level}'
      },
      // 初中：突出暴击数字、Boss 破盾感，干练沉稳
      senior: {
        voicePraise: false,
        praiseVoice: [],
        praiseFloat: [],
        floatSize: 18,
        burstScale: 1.0,
        shakeNormal: 4,
        shakeCombo: 8.5,
        cheerJumpOnHit: false,
        showComboNumber: true,
        showCritNumber: true,
        critTimeRatio: 0.6, // 剩余时间占比高于此值视为"速破暴击"（仅展示）
        showBossShield: true,
        wrongFloat: '-1 HP',
        auraUpgradeText: ''
      }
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

  function getTierFeedback(ageTier) {
    return BATTLE_FEEDBACK.tiers[ageTier] || BATTLE_FEEDBACK.tiers.junior;
  }

  const exported = { BATTLE_FEEDBACK, pickLine, formatLine, getTierFeedback };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.battleFeedbackConfig = exported;
  }
})();
