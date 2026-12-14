/**
 * 拟人化小女孩（星露）神经网络语音包清单与语义路由引擎 (voicePackManifest.js)
 * - 离线内置 36 条经静音精修的高表现力小女孩童声 MP3（双端通用：微信小游戏 + H5 零延迟瞬时发声）
 * - 支持防连重随机轮换（同一情绪池连续触发绝不复读同一条语音，彻底告别机械感）
 * - 区分「精确/意图直出语音」与「动态长文本」，以便 H5 本地服务按需调用同音色神经网络实时合成
 */
(function () {
  const CLIPS = {
    praise_1: { file: 'assets/audio/voices/praise_1.mp3', text: '哇，答对啦！你真厉害呀！' },
    praise_2: { file: 'assets/audio/voices/praise_2.mp3', text: '嘻嘻，太棒啦，一击命中！' },
    praise_3: { file: 'assets/audio/voices/praise_3.mp3', text: '好聪明呀，真言一下就亮起来啦！' },
    praise_4: { file: 'assets/audio/voices/praise_4.mp3', text: '好耶！魔杖都在为你闪闪发光呢！' },
    praise_5: { file: 'assets/audio/voices/praise_5.mp3', text: '真准呀，迷雾一下子就散开啦！' },
    praise_6: { file: 'assets/audio/voices/praise_6.mp3', text: '哇哦，这一题解得太漂亮啦！' },

    combo_ring: { file: 'assets/audio/voices/combo_ring.mp3', text: '星露听我号令，点亮法阵！' },
    combo_owl: { file: 'assets/audio/voices/combo_owl.mp3', text: '哇，五连击啦！小猫头鹰都飞来帮忙咯！' },
    ultimate_ready: { file: 'assets/audio/voices/ultimate_ready.mp3', text: '星辉攒满啦，快释放奥义大招吧！' },
    ultimate_cast: { file: 'assets/audio/voices/ultimate_cast.mp3', text: '嘿呀！双倍星辉，破除迷雾！' },

    gentle_wrong_1: { file: 'assets/audio/voices/gentle_wrong_1.mp3', text: '没关系呀，看一眼解析，下次一定行！' },
    gentle_wrong_2: { file: 'assets/audio/voices/gentle_wrong_2.mp3', text: '哎呀，差一点点呢，深呼吸再试一次吧！' },
    gentle_timeout: { file: 'assets/audio/voices/gentle_timeout.mp3', text: '慢慢想也没关系哦，下一题我们继续加油！' },
    shield_saved: { file: 'assets/audio/voices/shield_saved.mp3', text: '呼，还好有护盾挡住迷雾，稳住稳住！' },

    ev_mist: { file: 'assets/audio/voices/ev_mist.mp3', text: '起雾啦，等一秒钟雾散开再看选项哦！' },
    ev_blessing: { file: 'assets/audio/voices/ev_blessing.mp3', text: '星辉保护你，第一次答错不会扣心心哦！' },
    ev_weakness: { file: 'assets/audio/voices/ev_weakness.mp3', text: '悄悄告诉你，连续答对三题就能打碎怪兽护盾啦！' },
    ev_lantern: { file: 'assets/audio/voices/ev_lantern.mp3', text: '呀，遇到迷路的小灯笼精啦，帮它答一题就送水晶哦！' },

    guide_welcome: { file: 'assets/audio/voices/guide_welcome.mp3', text: '点一点发光的路标，我陪你一起进去探险呀！' },
    commission_done: { file: 'assets/audio/voices/commission_done.mp3', text: '太好啦，今天的星辉委托完成咯，你真棒！' },
    camp_cheer_1: { file: 'assets/audio/voices/camp_cheer_1.mp3', text: '今天见到你真开心呀，小魔杖一直在为你加油呢！' },
    camp_cheer_2: { file: 'assets/audio/voices/camp_cheer_2.mp3', text: '慢慢来也会闪闪发光，今天也要开心冒险哦！' },
    camp_cheer_3: { file: 'assets/audio/voices/camp_cheer_3.mp3', text: '每答对一道题，树屋的小灯就会更暖一分哟！' },
    camp_owl_advice: { file: 'assets/audio/voices/camp_owl_advice.mp3', text: '去错题手札看看吧，把迷路的小精灵送回家！' },

    settle_3star: { file: 'assets/audio/voices/settle_3star.mp3', text: '哇，三星通关！迷雾全被你一扫而空啦！' },
    settle_2star: { file: 'assets/audio/voices/settle_2star.mp3', text: '好稳呀！迷雾退了一大步，下次一定能拿满三星！' },
    settle_1star: { file: 'assets/audio/voices/settle_1star.mp3', text: '闯关成功啦！每前进一小步都是大大的进步哦！' },
    settle_fail: { file: 'assets/audio/voices/settle_fail.mp3', text: '每一次尝试魔杖都会更亮一点，翻翻手札我们下次再来！' },

    match_clear: { file: 'assets/audio/voices/match_clear.mp3', text: '星座连亮啦，满天小星星都在为你鼓掌呢！' },
    alchemy_guide: { file: 'assets/audio/voices/alchemy_guide.mp3', text: '试试看，把亮晶晶的魔药瓶拖进坩埚里吧！' },
    alchemy_boom: { file: 'assets/audio/voices/alchemy_boom.mp3', text: '嘭！彩虹炼金大成功，太神奇啦！' },
    mind_sudoku: { file: 'assets/audio/voices/mind_sudoku.mp3', text: '每行每列数字不重复，静下心来一定能推出来哦！' },
    mind_schulte: { file: 'assets/audio/voices/mind_schulte.mp3', text: '按从小到大的顺序，一颗颗点亮数字星星吧！' },
    mind_memory: { file: 'assets/audio/voices/mind_memory.mp3', text: '快看快看，先记住亮起来的星石位置哦！' },
    mind_magic: { file: 'assets/audio/voices/mind_magic.mp3', text: '让每行每列加起来都相等，星盘就会亮起来啦！' },
    mind_cipher: { file: 'assets/audio/voices/mind_cipher.mp3', text: '仔细看看图案和数字的规律，找出藏起来的密码吧！' }
  };

  const GROUPS = {
    praise: ['praise_1', 'praise_2', 'praise_3', 'praise_4', 'praise_5', 'praise_6'],
    wrong: ['gentle_wrong_1', 'gentle_wrong_2'],
    camp_cheer: ['camp_cheer_1', 'camp_cheer_2', 'camp_cheer_3']
  };

  const lastPickByGroup = {};

  function pickNonRepeating(groupKey) {
    const list = GROUPS[groupKey];
    if (!list || !list.length) return null;
    if (list.length === 1) return CLIPS[list[0]];
    const prev = lastPickByGroup[groupKey];
    const candidates = list.filter((id) => id !== prev);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    lastPickByGroup[groupKey] = chosen;
    return CLIPS[chosen];
  }

  /**
   * 根据台词文本与可选意图标签解析最匹配的小女孩录音片段
   * 返回 { clip, exact }：
   * - exact = true  表示该台词已被离线高表现力语音完整覆盖，直接零延迟播放本地 MP3
   * - exact = false 表示动态特色长句（如大世界童谣/定制故事），H5 本地服务优先走同音色实时合成，离线端优雅回退至 clip
   */
  function resolveVoiceClip(rawText, hint = '') {
    const s = String(rawText || '').trim();
    if (hint && CLIPS[hint]) {
      return { clip: CLIPS[hint], exact: true };
    }
    if (hint && GROUPS[hint]) {
      return { clip: pickNonRepeating(hint), exact: true };
    }
    if (!s) return { clip: null, exact: false };

    // 1. 短促高频答对夸奖池
    if (/^(真棒|太厉害啦|答对啦|你真聪明|好耶|太棒啦|漂亮|真准)[!！~～呀哦咯]*$/.test(s)) {
      return { clip: pickNonRepeating('praise'), exact: true };
    }

    // 2. 连击与大招号令
    if (s.indexOf('听我号令') !== -1 || s.indexOf('点亮法阵') !== -1) {
      return { clip: CLIPS.combo_ring, exact: true };
    }
    if (s.indexOf('五连') !== -1 || s.indexOf('星灵之羽') !== -1 || (s.indexOf('连续') !== -1 && s.indexOf('精准推演') !== -1)) {
      return { clip: CLIPS.combo_owl, exact: true };
    }
    if (s.indexOf('奥义') !== -1 && s.indexOf('攒满') !== -1) {
      return { clip: CLIPS.ultimate_ready, exact: true };
    }
    if (s.indexOf('双倍星辉') !== -1) {
      return { clip: CLIPS.ultimate_cast, exact: true };
    }

    // 3. 关卡随机事件与大世界新手引导
    if (s.indexOf('起雾啦') !== -1) return { clip: CLIPS.ev_mist, exact: true };
    if (s.indexOf('第一次答错不会扣') !== -1 || s.indexOf('星辉祝福护住') !== -1) return { clip: CLIPS.ev_blessing, exact: true };
    if (s.indexOf('连续答对三题') !== -1) return { clip: CLIPS.ev_weakness, exact: true };
    if (s.indexOf('迷路的小灯笼精') !== -1) return { clip: CLIPS.ev_lantern, exact: true };
    if (s.indexOf('点路标') !== -1 || s.indexOf('陪你进去') !== -1) return { clip: CLIPS.guide_welcome, exact: true };
    if (s.indexOf('星辉委托完成') !== -1) return { clip: CLIPS.commission_done, exact: true };

    // 4. 树屋营地互动与手札提醒
    if (s.indexOf('小精灵等你净化') !== -1 || s.indexOf('去手札') !== -1 || s.indexOf('迷路的小精灵') !== -1) {
      return { clip: CLIPS.camp_owl_advice, exact: true };
    }
    if (
      s.indexOf('你今天超棒') !== -1 ||
      s.indexOf('小魔杖为你加油') !== -1 ||
      s.indexOf('慢慢来也会发光') !== -1 ||
      s.indexOf('今天也要开心学') !== -1 ||
      s.indexOf('勇敢的小法师') !== -1 ||
      s.indexOf('树屋的灯') !== -1
    ) {
      return { clip: pickNonRepeating('camp_cheer'), exact: true };
    }

    // 5. 五大思维试炼、炼金与星盘
    if (s.indexOf('彩虹炼金小爆炸') !== -1 || s.indexOf('彩虹炼金大成功') !== -1) return { clip: CLIPS.alchemy_boom, exact: true };
    if (s.indexOf('亮晶晶的这个瓶子') !== -1 || s.indexOf('魔药瓶拖进坩埚') !== -1 || s.indexOf('发光的瓶子') !== -1) {
      return { clip: CLIPS.alchemy_guide, exact: true };
    }
    if (s.indexOf('每行每列和每个小宫格不重复') !== -1 || s.indexOf('每行、每列、每宫') !== -1) {
      return { clip: CLIPS.mind_sudoku, exact: true };
    }
    if (s.indexOf('按 1 到 9 顺序') !== -1 || s.indexOf('按数字从小到大') !== -1) {
      return { clip: CLIPS.mind_schulte, exact: true };
    }
    if ((s.indexOf('记住') !== -1 && s.indexOf('星石位置') !== -1) || s.indexOf('星轨再次亮起') !== -1) {
      return { clip: CLIPS.mind_memory, exact: true };
    }
    if (s.indexOf('每行每列相加都等于') !== -1) {
      return { clip: CLIPS.mind_magic, exact: true };
    }
    if (s.indexOf('徽章') !== -1 || s.indexOf('回文星阵') !== -1 || s.indexOf('规律') !== -1) {
      return { clip: CLIPS.mind_cipher, exact: false };
    }
    if (s.indexOf('座') !== -1 && (s.indexOf('翅膀') !== -1 || s.indexOf('星星') !== -1 || s.indexOf('点亮') !== -1 || s.indexOf('庆祝') !== -1)) {
      return { clip: CLIPS.match_clear, exact: false };
    }

    // 6. 答错、超时与护盾安慰
    if (s.indexOf('护盾挡住') !== -1) return { clip: CLIPS.shield_saved, exact: true };
    if (s.indexOf('慢慢想也没关系') !== -1) return { clip: CLIPS.gentle_timeout, exact: true };
    if (
      s.indexOf('已经有了') !== -1 ||
      s.indexOf('已经有这个数字') !== -1 ||
      s.indexOf('没有亮起') !== -1 ||
      s.indexOf('先找数字') !== -1 ||
      s.indexOf('再仔细推演') !== -1 ||
      s.indexOf('换颗星石') !== -1 ||
      s.indexOf('差一点点') !== -1
    ) {
      return { clip: pickNonRepeating('wrong'), exact: false };
    }

    // 7. 结算小剧场情绪匹配
    if (s.indexOf('三星闪耀') !== -1 || s.indexOf('撒星辉') !== -1) return { clip: CLIPS.settle_3star, exact: true };
    if (s.indexOf('迷雾退了一大步') !== -1 || s.indexOf('满星啦') !== -1) return { clip: CLIPS.settle_2star, exact: true };
    if (s.indexOf('迷雾退了一步') !== -1 || s.indexOf('通关就是进步') !== -1) return { clip: CLIPS.settle_1star, exact: true };
    if (s.indexOf('每一次尝试') !== -1 || s.indexOf('先歇一歇') !== -1 || s.indexOf('暂时更浓') !== -1) {
      return { clip: CLIPS.settle_fail, exact: true };
    }

    // 其余通关剧情短句或探索童谣：离线回退到甜美夸奖/通关录音，H5在线服务可实时合成原文
    if (s.indexOf('点亮') !== -1 || s.indexOf('归位') !== -1 || s.indexOf('复原') !== -1 || s.indexOf('复苏') !== -1) {
      return { clip: CLIPS.settle_1star, exact: false };
    }
    return { clip: pickNonRepeating('praise'), exact: false };
  }

  const exported = {
    CLIPS,
    GROUPS,
    pickNonRepeating,
    resolveVoiceClip
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.voicePackManifest = exported;
  }
})();
