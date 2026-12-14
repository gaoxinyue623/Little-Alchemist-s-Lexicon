/**
 * 守关 Boss 三阶段战斗 & 图鉴「封印前故事」配置 (bossPhaseConfig.js)
 * - 适用于各秘境第 5 关（中章守关 Boss）与第 10 关（终极守关 Boss）
 * - 所有阶段定义、Boss 短台词、分龄提示与封印前故事集中配置，便于后续替换
 * - 约束：不改变总题量与星级计算核心逻辑，不增加单题限时，不联网
 */
(function () {
  const BOSS_PHASES = [
    {
      phase: 1,
      id: 'shield',
      name: '破盾',
      title: '第一阶段 · 破盾',
      qType: 'judge',
      iconType: 'shield',
      accent: '#7EE8FA',
      juniorLabel: '碎盾!',
      middleTip: '破盾：真伪辨识与火眼破妄打碎迷雾护盾',
      upperTip: '破盾阶段：速判真伪、揪出异类破绽，击碎迷雾护盾',
      seniorTip: '破盾策略：真伪审判+火眼破妄，留好道具应对合击'
    },
    {
      phase: 2,
      id: 'seal',
      name: '封印',
      title: '第二阶段 · 封印',
      qType: 'cloze',
      iconType: 'scroll',
      accent: '#FFE07A',
      juniorLabel: '补卷!',
      middleTip: '封印：秘卷填空与三阶寻踪补全真言',
      upperTip: '封印阶段：结合语境填空与渐进线索推理，保持连击',
      seniorTip: '封印策略：秘卷补全+三阶线索寻踪，稳住连击节奏'
    },
    {
      phase: 3,
      id: 'combo',
      name: '合击',
      title: '第三阶段 · 合击',
      qType: 'mixed',
      iconType: 'burst',
      accent: '#FFAE6B',
      juniorLabel: '放大招!',
      middleTip: '合击：多选星印+星轨连珠混合登场，奥义已满！',
      upperTip: '合击阶段：多选、连珠与四选一轮换，择机释放星辉奥义！',
      seniorTip: '合击策略：全题型大合击+奥义满格，把握时机双倍终结'
    }
  ];

  // 各 Boss 三阶段短台词（温和有仪式感，绝不嘲讽孩子）
  const BOSS_PHASE_LINES = {
    default: {
      1: ['迷雾护盾已升起，请看清真伪！', '先试试看破我的迷雾护盾吧！'],
      2: ['护盾碎了！来补全这段残缺真言！', '好厉害！接下来是真言封印卷！'],
      3: ['最后一程，拿出你的星辉大招吧！', '全力合击吧，让我见识你的博学！']
    },
    lantern: {
      1: ['提灯照出两道影，哪道才是真言？', '灯火摇曳，先破开我的雾盾吧！'],
      2: ['灯盾已破！请把残缺的诗句补全！', '迷雾散了些，快点亮封印秘卷！'],
      3: ['灯火全开，来一场堂堂正正的合击！', '你的魔杖亮起来了，放马过来吧！']
    },
    golem: {
      1: ['符文岩盾立起，用真伪之眼破开它！', '先击碎我的青苔迷雾护盾吧！'],
      2: ['岩盾裂开了！把古卷缺字填完整！', '稳住呼吸，补全封印石碑的真言！'],
      3: ['石阵共鸣！请用蓄力大招定胜负！', '三重合击来临，展示贤者的力量吧！']
    },
    crystal_drake: {
      1: ['棱晶雾盾展开，分辨真假光影吧！', '双翼起雾，先破除我的星环护盾！'],
      2: ['护盾化光了！来续写天穹秘卷吧！', '真言缺了一角，请你亲手封印！'],
      3: ['星环全速运转，接我最后三重合击！', '奥义已满，一起照亮这片云海吧！']
    },
    mist_wisp: {
      1: ['薄雾藏着真与假，仔细瞧一瞧哦！', '轻轻吹散我的迷雾护盾吧！'],
      2: ['护盾散开啦！把空缺的词念出来！', '真言卷展开了，就差你的这一笔！'],
      3: ['迷雾快要散尽，来一记星辉合击吧！', '最后冲刺啦，小法师全力出招吧！']
    },
    flame_imp: {
      1: ['暖火雾盾亮起，分辨真常识吧！', '先破开我的灶火迷雾护盾！'],
      2: ['哇，护盾碎了！快补全生活秘卷！', '真言炉开了，填上最关键的词吧！'],
      3: ['火花四溅，用你的星辉大招收尾吧！', '最后一回合，拿出全部本领来合击！']
    },
    star_whale: {
      1: ['星潮化作雾盾，请辨明自然真相！', '跃出云海！先击碎我的潮汐护盾！'],
      2: ['雾盾消散，请补全星海科考秘卷！', '星座连线中，填上真言封印潮汐！'],
      3: ['星海共鸣！迎向最后的合击终章吧！', '你的奥义在发光，一起划破夜空吧！']
    }
  };

  // 怪兽 / Boss 图鉴「封印前故事」一页（对应 storage.MONSTER_BESTIARY 的 6 种原型）
  const PRE_SEAL_STORIES = {
    lantern: {
      subtitle: '封印前身份 · 溪畔引路灯童',
      era: '语灵溪谷 · 晨雾纪事',
      story:
        '在被迷雾笼罩之前，迷雾灯笼精其实是语灵溪谷最热心的引路灯童。每天清晨，它都会提着琥珀小灯蹲在木桥头，帮背单词的小学徒照亮手里的词卡。后来一场浓雾吹散了桥头的词牌，它着急地把真词和假词混装进灯笼里，才变成爱出真伪谜题的提灯守卫。每当有人念对真言，它的灯火就会重新变暖。'
    },
    golem: {
      subtitle: '封印前身份 · 古林碑廊守卷人',
      era: '云梦竹林 · 石刻旧闻',
      story:
        '古林岩巨像原本不是怪兽，而是守护竹林诗碑的青苔石像。数百年间，山风吹淡了石碑上的诗句与算式，石像怕珍贵的知识就此消失，便把残缺的古卷刻在自己的护盾上，只让真正读懂句意的小法师通过。被封印回图鉴后，它身上的青苔开出了细小的白花。'
    },
    crystal_drake: {
      subtitle: '封印前身份 · 浮空岛星轨信使',
      era: '数理浮岛 · 云海手记',
      story:
        '星环虹晶龙的双翼由云海折射的晨光凝成，封印前它负责在浮空岛之间传递星盘刻度与算术密信。有一次迷雾遮住了航线，它的星环失去了平衡，只能在云端盘旋呼唤懂得等式与规律的旅人。当你击碎它的雾盾并完成合击时，它其实是在为你鼓掌。'
    },
    mist_wisp: {
      subtitle: '封印前身份 · 集市拾遗小风灵',
      era: '秘境回廊 · 轻风志',
      story:
        '迷雾幻灵诞生于书页翻动时的微风，封印前总喜欢把人们随口说错的传闻折成纸船放进水里。迷雾降临后，那些纸船全浮了起来，变成了似是而非的谜题。它从不讨厌答对的孩子，反而最爱看小法师用清亮的真言把纸船一张张叠回原样。'
    },
    flame_imp: {
      subtitle: '封印前身份 · 暖阳集市灶火精灵',
      era: '生活百科镇 · 烟火录',
      story:
        '烟火小精原本住在集市面包坊的砖炉里，每天听着街坊们聊节气、营养和居家安全的小窍门。后来它不小心把炉灰扬成了暖橙色的雾团，急得在镇口蹦蹦跳跳，只好用出题的方式提醒大家记住安全口诀。重新安静下来后，它又成了最温暖的小炉火。'
    },
    star_whale: {
      subtitle: '封印前身份 · 观星灯塔引航鲸',
      era: '星海博物湾 · 潮汐卷',
      story:
        '深海星鲸背上的光点，原本是古代航海家画在天球仪上的星图。它在云海与深海之间往返，收集着关于行星、洋流与生命的秘密。迷雾涌上灯塔时，它用星潮筑起护盾保护星图不被冲散，静静等待一位既细心又勇敢的小法师来唤醒整片星空。'
    }
  };

  /**
   * 将总题量分配到三阶段（严格保持总题量不变）
   * - 8 题 -> [2, 2, 4]（破盾 2 + 封印 2 + 合击 4）
   * - 10 题 -> [3, 3, 4]（破盾 3 + 封印 3 + 合击 4）
   */
  function splitBossPhaseCounts(totalCount) {
    const total = Math.max(3, Number(totalCount) || 8);
    if (total === 8) return [2, 2, 4];
    if (total === 10) return [3, 3, 4];
    const p1 = Math.max(1, Math.round(total * 0.28));
    const p2 = Math.max(1, Math.round(total * 0.28));
    const p3 = Math.max(1, total - p1 - p2);
    return [p1, p2, p3];
  }

  function getPhaseMeta(phaseNum) {
    return BOSS_PHASES.find((p) => p.phase === phaseNum) || BOSS_PHASES[0];
  }

  // 中章(第5关)与终章(第10关)专属补充台词（让前后两个 Boss 战语境拉开层次）
  const STAGE_TIER_PHASE_LINES = {
    mid: {
      1: '想穿过前章秘境，先用真伪之眼破开我的中章雾盾吧！',
      2: '雾盾碎了！补全这段残缺秘卷，我就交出后章线索！',
      3: '最后一轮合击！通过中章考验，秘境深处的大门会为你打开！'
    },
    final: {
      1: '终章的迷雾护盾已升起，让我看看你一路积攒的真言吧！',
      2: '好厉害！补全最后这段真言卷，我的记忆就要苏醒了！',
      3: '我的迷雾快散尽了，用蓄满的星辉大招为这片秘境画上句号吧！'
    }
  };

  function pickBossPhaseLine(bossKind, phaseNum, stageIndex) {
    if (stageIndex === 5 && STAGE_TIER_PHASE_LINES.mid[phaseNum]) {
      return STAGE_TIER_PHASE_LINES.mid[phaseNum];
    }
    if (stageIndex === 10 && STAGE_TIER_PHASE_LINES.final[phaseNum]) {
      return STAGE_TIER_PHASE_LINES.final[phaseNum];
    }
    const group = BOSS_PHASE_LINES[bossKind] || BOSS_PHASE_LINES.default;
    const list = (group && group[phaseNum]) || BOSS_PHASE_LINES.default[phaseNum] || [];
    if (!list.length) return '';
    return list[Math.floor(Math.random() * list.length)];
  }

  function getPhaseTipForTier(phaseNum, ageTier) {
    const meta = getPhaseMeta(phaseNum);
    if (ageTier === 'junior') return meta.juniorLabel;
    if (ageTier === 'senior') return meta.seniorTip;
    if (ageTier === 'upper') return meta.upperTip || meta.middleTip;
    return meta.middleTip;
  }

  function getPreSealStory(monsterId) {
    return (
      PRE_SEAL_STORIES[monsterId] || {
        subtitle: '封印前身份 · 秘境守望者',
        era: '秘境手记',
        story: '在迷雾降临前，它曾静静守望着这片山水与古老的知识卷轴。'
      }
    );
  }

  const exported = {
    BOSS_PHASES,
    BOSS_PHASE_LINES,
    PRE_SEAL_STORIES,
    splitBossPhaseCounts,
    getPhaseMeta,
    pickBossPhaseLine,
    getPhaseTipForTier,
    getPreSealStory
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.bossPhaseConfig = exported;
  }
})();
