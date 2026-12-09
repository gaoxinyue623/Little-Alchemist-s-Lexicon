/**
 * 迷雾小精灵净化 配置 (purifyConfig.js)
 * - 学科配色、净化小远征参数、真言碎片兑换的帽饰 / 魔杖光效、图鉴故事页、猫头鹰鼓励语
 * - 奖励仅限：真言碎片（光效碎片）、装扮试穿券、图鉴故事页；不发体力 / 金币 / 经验
 */
(function () {
  const PURIFY = {
    roundSize: 3, // 每轮净化小远征题数
    shardCost: 5, // 集齐 5 枚真言碎片兑换 1 件装扮
    dailyShardCap: 9, // 每日最多获得的真言碎片（约 3 轮），防止刻意答错刷碎片
    storyEvery: 5, // 每累计净化 5 只解锁 1 页图鉴故事
    streakDaysForOwl: 3, // 连续净化天数达到即触发猫头鹰鼓励

    // 学科迷雾小精灵配色：light 内芯 / mid 雾团 / body 身体 / line 描边
    subjectColors: {
      english: { light: '#FFF1C8', mid: '#F2B84B', body: '#D99A2B', line: '#5A3A10', name: '琥珀语灵' },
      math: { light: '#E2FAFF', mid: '#4FC3D9', body: '#2E9AB3', line: '#123E4A', name: '青晶数灵' },
      general: { light: '#E9FBE6', mid: '#6CBF73', body: '#4A9A52', line: '#1F4422', name: '竹青文灵' },
      life: { light: '#FFE9DA', mid: '#F08A4B', body: '#D2692C', line: '#5A2A10', name: '暖橘生活灵' },
      science: { light: '#E8EAFF', mid: '#7C8CF0', body: '#5A68D0', line: '#1E2660', name: '星蓝博物灵' },
      logic: { light: '#FFF4D4', mid: '#DDA348', body: '#B57B24', line: '#4A2F0C', name: '黄铜发条灵' },
      art: { light: '#FFE6F4', mid: '#E07AB8', body: '#BC5493', line: '#4E1C3A', name: '琉璃音画灵' },
      default: { light: '#E8DCFF', mid: '#8A74C8', body: '#6B58A6', line: '#2D1E4A', name: '迷雾小精灵' }
    },

    tabs: [
      { id: 'all', label: '全部' },
      { id: 'english', label: '语灵' },
      { id: 'math', label: '数理' },
      { id: 'general', label: '文史' },
      { id: 'life', label: '生活' },
      { id: 'science', label: '博物' },
      { id: 'logic', label: '机关' },
      { id: 'art', label: '音画' }
    ],

    // 装扮：帽饰（hat）与魔杖光效（staff）
    cosmetics: [
      { id: 'hat_star', slot: 'hat', name: '星坠发夹', color: '#FFD54F' },
      { id: 'hat_feather', slot: 'hat', name: '青羽帽饰', color: '#4FC3D9' },
      { id: 'hat_flower', slot: 'hat', name: '樱花帽饰', color: '#F48FB1' },
      { id: 'staff_aurora', slot: 'staff', name: '极光杖辉', color: '#7CF5C8' },
      { id: 'staff_rose', slot: 'staff', name: '蔷薇杖辉', color: '#FF8FB8' },
      { id: 'staff_moon', slot: 'staff', name: '月白杖辉', color: '#DCE8FF' }
    ],

    // 图鉴故事页（按累计净化数依次解锁）
    stories: [
      { title: '迷雾从哪里来', text: '每当有人把答案记错，一缕小小的迷雾就会悄悄飘出来，躲进手札的角落。它们并不坏，只是迷了路。' },
      { title: '琥珀语灵', text: '语灵溪谷的迷雾小精灵最爱模仿说话。只要你把单词念对，它就会开心地化成一枚亮晶晶的真言碎片。' },
      { title: '青晶数灵', text: '数理浮岛的小精灵总把数字搬来搬去。算对一次，它就会把数字放回原位，然后安静地睡着。' },
      { title: '竹青文灵', text: '云梦竹林的小精灵喜欢藏在诗句的空隙里。补全一句诗，它就会伴着竹叶沙沙声飘走。' },
      { title: '暖橘生活灵', text: '生活百科镇的小精灵常常把谣言当真。告诉它正确的生活常识，它会红着脸说谢谢。' },
      { title: '星蓝博物灵', text: '星海博物湾的小精灵想知道星星为什么会眨眼。答对它的问题，它会把一颗星光留给你。' },
      { title: '火漆封印的秘密', text: '火漆封印不是惩罚，而是一张小小的回家车票。被封印的小精灵会回到真言之泉，等待下一位小法师。' }
    ],

    owlLines: [
      '你最近在{region}很勇敢',
      '连续{days}天净化迷雾，{region}的小精灵都认识你啦',
      '咕咕！{region}的迷雾越来越薄，因为你一直在坚持'
    ],

    texts: {
      title: '迷雾小精灵净化',
      shardChip: '真言碎片 {n}/{cost}',
      wardrobe: '衣橱',
      stories: '故事页 {n}/{total}',
      tickets: '试穿券 {n}',
      expedition: '净化小远征 · {n}题 · 免体力',
      empty: '这里的迷雾都被净化啦，手札清清爽爽！',
      release: '放走',
      releaseToast: '小精灵飘走了（主动放走不获得碎片）',
      noPool: '这个分卷暂时没有可净化的迷雾小精灵',
      purifiedFloat: '火漆封印！真言碎片 +1',
      cappedFloat: '火漆封印！今日碎片已满',
      expeditionTitle: '净化小远征完成！',
      redeem: '兑换 {cost} 碎片',
      tryOn: '试穿 1 券',
      equip: '装备',
      unequip: '卸下',
      equipped: '已装备',
      trying: '今日试穿中',
      storyLocked: '累计净化 {n} 只后解锁',
      back: '返回手札'
    }
  };

  function subjectColor(subject) {
    return PURIFY.subjectColors[subject] || PURIFY.subjectColors.default;
  }

  /** 绘制学科迷雾小精灵（纯 Canvas 程序绘制，无贴图依赖） */
  function drawMistSprite(ctx, x, y, r, subject, t, opts = {}) {
    const c = subjectColor(subject);
    const bob = Math.sin(t * 2.4 + x * 0.05) * r * 0.08;
    ctx.save();
    ctx.translate(x, y + bob);
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    const g = ctx.createRadialGradient(0, -r * 0.1, r * 0.15, 0, 0, r * 1.25);
    g.addColorStop(0, c.light);
    g.addColorStop(0.6, c.mid);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
    ctx.fill();
    // 身体 + 飘荡小尾巴
    const w = Math.sin(t * 5 + x) * r * 0.1;
    ctx.fillStyle = c.body;
    ctx.strokeStyle = c.line;
    ctx.lineWidth = Math.max(1.2, r * 0.08);
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 0.62, Math.PI, 0);
    ctx.quadraticCurveTo(r * 0.64, r * 0.5, r * 0.38, r * 0.62 + w);
    ctx.quadraticCurveTo(r * 0.14, r * 0.42, 0, r * 0.66 - w);
    ctx.quadraticCurveTo(-r * 0.14, r * 0.42, -r * 0.38, r * 0.62 + w);
    ctx.quadraticCurveTo(-r * 0.64, r * 0.5, -r * 0.62, -r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 圆眼睛
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.12, r * 0.15, 0, Math.PI * 2);
    ctx.arc(r * 0.22, -r * 0.12, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2A1A10';
    ctx.beginPath();
    ctx.arc(-r * 0.2, -r * 0.1, r * 0.07, 0, Math.PI * 2);
    ctx.arc(r * 0.24, -r * 0.1, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
    // 腮红
    ctx.fillStyle = 'rgba(255, 140, 140, 0.45)';
    ctx.beginPath();
    ctx.arc(-r * 0.36, r * 0.08, r * 0.08, 0, Math.PI * 2);
    ctx.arc(r * 0.36, r * 0.08, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** 绘制真言碎片（菱形晶片） */
  function drawTruthShard(ctx, x, y, r, color = '#FFE07A') {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#5A3A10';
    ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.62, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.62, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.7);
    ctx.lineTo(r * 0.22, -r * 0.1);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function formatLine(text, vars = {}) {
    return String(text || '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  }

  const exported = { PURIFY, subjectColor, drawMistSprite, drawTruthShard, formatLine };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.purifyConfig = exported;
  }
})();
