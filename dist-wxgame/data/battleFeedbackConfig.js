(function () {
const BATTLE_FEEDBACK = {
combo: {
ringThreshold: 3, 
owlThreshold: 5 
},
lines: {
comboCall: {
girl: ['星露听我号令！'],
boy: ['星尘听我号令！']
},
owlComboCheer: ['星灵之羽，为你护航！', '咕咕！五连星辉，漂亮！'],
owlWrongHints: [
'迷雾有点厚，再念一次',
'别急，再读一遍题干的关键词',
'差一点点，看看下面的解析吧',
'魔杖只是被缠住了，深呼吸再来'
],
owlTimeoutHints: ['慢慢想也没关系，下题再试', '先看解析，记住它就好'],
bossWrong: ['迷雾缠住你的魔杖啦～', '嘿，这道秘卷有点难吧'],
bossTimeout: ['迷雾变浓了，再试一次', '呼～迷雾变浓了，再试一次'],
owlShieldSaved: '护盾挡住了迷雾，稳住！',
explainCorrectPrefix: '破障命中：',
explainWrongPrefix: '迷雾缠杖，记一记正解【{answer}】：',
explainTimeoutPrefix: '迷雾变浓了，正解是【{answer}】：'
},
tiers: {
junior: {
voicePraise: true,
praiseVoice: ['真棒', '太厉害啦', '答对啦', '你真聪明', '好耶'],
praiseFloat: ['棒!', '好耶!', '对啦!'],
floatSize: 24,
burstScale: 1.7,
shakeNormal: 5,
shakeCombo: 8,
cheerJumpOnHit: true, 
showComboNumber: false, 
showCritNumber: false,
showBossShield: false,
wrongFloat: '', 
auraUpgradeText: ''
},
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
critTimeRatio: 0.6, 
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