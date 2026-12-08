/**
 * 四大秘境独立闯关地图与 24 关递进战役配置 (stageCampaign.js)
 * - 每个秘境拥有独立视觉主题、背景原画、地形配色、6 个递进关卡节点坐标与多题型玩法编排
 * - 首页不再堆砌全部关卡入口；进入具体秘境后，小法师在专属秘境地图上逐关解锁推进
 */
(function () {
  const REGION_CAMPAIGNS = {
    english: {
      id: 'english',
      name: '语灵溪谷',
      subtitle: '灯火溪畔 · 异域真言试炼',
      bgArt: 'assets/art/map-english.jpg',
      themePalette: {
        tintTop: 'rgba(255, 244, 210, 0.08)',
        tintBottom: 'rgba(34, 48, 36, 0.16)',
        trailBase: '#D9BC8C',
        trailStroke: '#4A3120',
        trailGlow: '#FFE699',
        waterColor: 'rgba(104, 198, 212, 0.55)',
        accent: '#E9B94E',
        badgeBg: '#5C4B8A'
      },
      ambientType: 'creek',
      stages: [
        {
          id: 'english_1',
          index: 1,
          code: '1-1',
          name: '晨露识词',
          mode: 'quiz',
          questionStyle: 'choice',
          styleLabel: '破障四选一',
          desc: '溪畔初遇异域单词，吟唱破除晨雾迷障',
          count: 5,
          bossName: '晨露词灵',
          rx: 0.22,
          ry: 0.80
        },
        {
          id: 'english_2',
          index: 2,
          code: '1-2',
          name: '溪桥对韵',
          mode: 'match',
          questionStyle: 'match',
          styleLabel: '星盘共鸣配对',
          desc: '连接中英词义与反义棱晶，点亮木桥灯火',
          count: 4,
          rx: 0.68,
          ry: 0.70
        },
        {
          id: 'english_3',
          index: 3,
          code: '1-3',
          name: '魔药拼词',
          mode: 'spell',
          questionStyle: 'spell',
          styleLabel: '坩埚拼词成句',
          desc: '将字母与词块魔药投入坩埚，炼成完整真言',
          count: 4,
          rx: 0.30,
          ry: 0.56
        },
        {
          id: 'english_4',
          index: 4,
          code: '1-4',
          name: '真伪辨咒',
          mode: 'quiz',
          questionStyle: 'judge',
          styleLabel: '闪电真伪辨识',
          desc: '快速识破拼写与语法伪咒，印下真言判印',
          count: 6,
          bossName: '迷雾伪咒灵',
          rx: 0.74,
          ry: 0.44
        },
        {
          id: 'english_5',
          index: 5,
          code: '1-5',
          name: '秘语补卷',
          mode: 'quiz',
          questionStyle: 'cloze',
          styleLabel: '情景秘卷填空',
          desc: '根据对话语境补全残缺秘卷中的关键真言',
          count: 5,
          bossName: '卷轴守望者',
          rx: 0.34,
          ry: 0.30
        },
        {
          id: 'english_6',
          index: 6,
          code: '1-6',
          name: '溪谷灯灵王',
          mode: 'quiz',
          questionStyle: 'boss_gauntlet',
          styleLabel: '秘境守关 Boss',
          desc: '四选一 + 真伪辨识 + 情景填空混合终极试炼',
          count: 7,
          bossName: '溪谷灯灵王',
          isBoss: true,
          rx: 0.60,
          ry: 0.16
        }
      ]
    },

    math: {
      id: 'math',
      name: '数理浮岛',
      subtitle: '云海悬岛 · 算术几何秘阵',
      bgArt: 'assets/art/map-math.jpg',
      themePalette: {
        tintTop: 'rgba(220, 246, 255, 0.08)',
        tintBottom: 'rgba(28, 56, 86, 0.16)',
        trailBase: '#E2D3B5',
        trailStroke: '#3A4B5C',
        trailGlow: '#8EF2FF',
        waterColor: 'rgba(138, 224, 245, 0.5)',
        accent: '#49B5C9',
        badgeBg: '#2E7D94'
      },
      ambientType: 'sky',
      stages: [
        {
          id: 'math_1',
          index: 1,
          code: '2-1',
          name: '启蒙石阶',
          mode: 'quiz',
          questionStyle: 'choice',
          styleLabel: '算术应用破障',
          desc: '踏上浮空石阶，破解生活应用题与速算符文',
          count: 5,
          bossName: '算符石卫',
          rx: 0.24,
          ry: 0.80
        },
        {
          id: 'math_2',
          index: 2,
          code: '2-2',
          name: '星盘等式',
          mode: 'match',
          questionStyle: 'match',
          styleLabel: '等式星盘共鸣',
          desc: '配对算式、几何公式与单位换算棱晶',
          count: 4,
          rx: 0.72,
          ry: 0.69
        },
        {
          id: 'math_3',
          index: 3,
          code: '2-3',
          name: '算式炼金',
          mode: 'spell',
          questionStyle: 'spell',
          styleLabel: '算式数列构筑',
          desc: '组合数字与运算符号药水，炼出目标等式与数列',
          count: 4,
          rx: 0.28,
          ry: 0.55
        },
        {
          id: 'math_4',
          index: 4,
          code: '2-4',
          name: '伪算破障',
          mode: 'quiz',
          questionStyle: 'judge',
          styleLabel: '闪电算理辨伪',
          desc: '火眼金睛判别等式、几何定理与奇偶真伪',
          count: 6,
          bossName: '错算幻影',
          rx: 0.70,
          ry: 0.42
        },
        {
          id: 'math_5',
          index: 5,
          code: '2-5',
          name: '巧思推理',
          mode: 'quiz',
          questionStyle: 'cloze',
          styleLabel: '数列缺项填空',
          desc: '补全残缺数列、钟表推理与几何空缺数值',
          count: 5,
          bossName: '星环构筑师',
          rx: 0.34,
          ry: 0.28
        },
        {
          id: 'math_6',
          index: 6,
          code: '2-6',
          name: '星环虹晶兽',
          mode: 'quiz',
          questionStyle: 'boss_gauntlet',
          styleLabel: '秘境守关 Boss',
          desc: '应用题 + 算理判伪 + 数列填空全能决战',
          count: 7,
          bossName: '星环虹晶兽',
          isBoss: true,
          rx: 0.60,
          ry: 0.16
        }
      ]
    },

    general: {
      id: 'general',
      name: '云梦竹林',
      subtitle: '水墨翠岭 · 诗词博物奇卷',
      bgArt: 'assets/art/map-general.jpg',
      themePalette: {
        tintTop: 'rgba(240, 252, 224, 0.08)',
        tintBottom: 'rgba(22, 46, 32, 0.18)',
        trailBase: '#D8C89E',
        trailStroke: '#384A32',
        trailGlow: '#B8F59C',
        waterColor: 'rgba(130, 212, 168, 0.48)',
        accent: '#57A35D',
        badgeBg: '#3D7848'
      },
      ambientType: 'bamboo',
      stages: [
        {
          id: 'general_1',
          index: 1,
          code: '3-1',
          name: '翠竹诗韵',
          mode: 'quiz',
          questionStyle: 'choice',
          styleLabel: '诗词典故吟唱',
          desc: '漫步翠竹石阶，品读古诗名篇与成语智慧',
          count: 5,
          bossName: '墨竹诗灵',
          rx: 0.25,
          ry: 0.80
        },
        {
          id: 'general_2',
          index: 2,
          code: '3-2',
          name: '博物星盘',
          mode: 'match',
          questionStyle: 'match',
          styleLabel: '诗画百科共鸣',
          desc: '连接诗人名句、历史发明与自然万物奥秘',
          count: 4,
          rx: 0.70,
          ry: 0.69
        },
        {
          id: 'general_3',
          index: 3,
          code: '3-3',
          name: '锦句炼字',
          mode: 'spell',
          questionStyle: 'spell',
          styleLabel: '诗句成语排序',
          desc: '按古诗格律与成语典故次序调配文墨药剂',
          count: 4,
          rx: 0.28,
          ry: 0.55
        },
        {
          id: 'general_4',
          index: 4,
          code: '3-4',
          name: '典故辨真',
          mode: 'quiz',
          questionStyle: 'judge',
          styleLabel: '科普常识辨伪',
          desc: '识破自然谣言与历史误传，守护真实博物志',
          count: 6,
          bossName: '虚言雾妖',
          rx: 0.72,
          ry: 0.42
        },
        {
          id: 'general_5',
          index: 5,
          code: '3-5',
          name: '天工格物',
          mode: 'quiz',
          questionStyle: 'cloze',
          styleLabel: '飞花令秘卷填空',
          desc: '补全传世诗句缺字与科学探索关键线索',
          count: 5,
          bossName: '竹亭隐士',
          rx: 0.34,
          ry: 0.28
        },
        {
          id: 'general_6',
          index: 6,
          code: '3-6',
          name: '古林岩巨像',
          mode: 'quiz',
          questionStyle: 'boss_gauntlet',
          styleLabel: '秘境守关 Boss',
          desc: '诗词 + 百科判伪 + 飞花填空综合守关之战',
          count: 7,
          bossName: '古林岩巨像',
          isBoss: true,
          rx: 0.60,
          ry: 0.16
        }
      ]
    },

    all: {
      id: 'all',
      name: '万象星坛',
      subtitle: '三界交汇 · 全科贤者圣殿',
      bgArt: 'assets/art/map-all.jpg',
      themePalette: {
        tintTop: 'rgba(24, 22, 54, 0.22)',
        tintBottom: 'rgba(20, 16, 44, 0.30)',
        trailBase: '#E5C67E',
        trailStroke: '#422B18',
        trailGlow: '#FFE899',
        waterColor: 'rgba(240, 206, 118, 0.48)',
        accent: '#E3B04B',
        badgeBg: '#6B4C8A'
      },
      ambientType: 'starlight',
      stages: [
        {
          id: 'all_1',
          index: 1,
          code: '4-1',
          name: '星辉初试',
          mode: 'quiz',
          questionStyle: 'choice',
          styleLabel: '全科综合吟唱',
          desc: '语数外三界秘卷交错降临，开启星坛试炼',
          count: 5,
          bossName: '星坛试炼使',
          rx: 0.24,
          ry: 0.80
        },
        {
          id: 'all_2',
          index: 2,
          code: '4-2',
          name: '三界星盘',
          mode: 'match',
          questionStyle: 'match',
          styleLabel: '全科星盘共鸣',
          desc: '在璀璨星阵中同时共鸣三界知识棱晶',
          count: 4,
          rx: 0.72,
          ry: 0.69
        },
        {
          id: 'all_3',
          index: 3,
          code: '4-3',
          name: '万象炼金',
          mode: 'spell',
          questionStyle: 'spell',
          styleLabel: '全科魔药炼金',
          desc: '融汇拼词、算式与古诗排序的高阶炼金台',
          count: 4,
          rx: 0.28,
          ry: 0.55
        },
        {
          id: 'all_4',
          index: 4,
          code: '4-4',
          name: '真言圣殿',
          mode: 'quiz',
          questionStyle: 'judge',
          styleLabel: '全科闪电辨伪',
          desc: '跨学科闪电真伪审判，考验博学与敏锐直觉',
          count: 6,
          bossName: '双面星影',
          rx: 0.72,
          ry: 0.42
        },
        {
          id: 'all_5',
          index: 5,
          code: '4-5',
          name: '贤者密室',
          mode: 'quiz',
          questionStyle: 'cloze',
          styleLabel: '全科情景填空',
          desc: '修补三界古卷残篇，唤醒沉睡星辉遗迹',
          count: 5,
          bossName: '星辰书记官',
          rx: 0.34,
          ry: 0.28
        },
        {
          id: 'all_6',
          index: 6,
          code: '4-6',
          name: '万象守护神',
          mode: 'quiz',
          questionStyle: 'boss_gauntlet',
          styleLabel: '终极全科 Boss',
          desc: '全科五界终极混合试炼，赢取万象大贤者荣光',
          count: 8,
          bossName: '万象守护神',
          isBoss: true,
          rx: 0.60,
          ry: 0.16
        }
      ]
    },

    life: {
      id: 'life',
      name: '生活百科镇',
      subtitle: '暖阳集市 · 安全健康与生活妙招',
      bgArt: 'assets/art/map-english.jpg',
      themePalette: {
        tintTop: 'rgba(255, 232, 178, 0.14)',
        tintBottom: 'rgba(84, 52, 24, 0.22)',
        trailBase: '#F0D4A2',
        trailStroke: '#4E3119',
        trailGlow: '#FFE68F',
        waterColor: 'rgba(255, 212, 132, 0.45)',
        accent: '#E59C3C',
        badgeBg: '#A6632E'
      },
      ambientType: 'town',
      stages: [
        {
          id: 'life_1',
          index: 1,
          code: '5-1',
          name: '烟火初探',
          mode: 'quiz',
          questionStyle: 'choice',
          styleLabel: '生活常识四选一',
          desc: '漫步阳光小镇，掌握交通、健康与居家安全妙招',
          count: 5,
          bossName: '糊涂小火灵',
          rx: 0.22,
          ry: 0.80
        },
        {
          id: 'life_2',
          index: 2,
          code: '5-2',
          name: '百宝箱配对',
          mode: 'match',
          questionStyle: 'match',
          styleLabel: '常识星盘共鸣',
          desc: '快速匹配紧急电话、垃圾分类与节气生活对应关系',
          count: 4,
          rx: 0.70,
          ry: 0.69
        },
        {
          id: 'life_3',
          index: 3,
          code: '5-3',
          name: '健康炼金房',
          mode: 'spell',
          questionStyle: 'spell',
          styleLabel: '生活热词炼金',
          desc: '调配安全急救与营养常识关键词魔药',
          count: 4,
          rx: 0.28,
          ry: 0.55
        },
        {
          id: 'life_4',
          index: 4,
          code: '5-4',
          name: '谣言粉碎机',
          mode: 'quiz',
          questionStyle: 'judge',
          styleLabel: '生活误区辨伪',
          desc: '识破“烫伤涂酱油”“流鼻血仰头”等常见生活伪常识',
          count: 6,
          bossName: '谣言迷雾怪',
          rx: 0.72,
          ry: 0.42
        },
        {
          id: 'life_5',
          index: 5,
          code: '5-5',
          name: '节气记事卷',
          mode: 'quiz',
          questionStyle: 'cloze',
          styleLabel: '生活秘卷填空',
          desc: '补全安全守则、传统节气与环保小贴士关键空缺',
          count: 5,
          bossName: '集市书记官',
          rx: 0.34,
          ry: 0.28
        },
        {
          id: 'life_6',
          index: 6,
          code: '5-6',
          name: '小镇智者王',
          mode: 'quiz',
          questionStyle: 'boss_gauntlet',
          styleLabel: '秘境守关 Boss',
          desc: '生活百科四选一 + 谣言辨伪 + 秘卷填空综合大考',
          count: 7,
          bossName: '小镇智者王',
          isBoss: true,
          rx: 0.60,
          ry: 0.16
        }
      ]
    },

    science: {
      id: 'science',
      name: '星海博物湾',
      subtitle: '奇观海岸 · 天文地理与自然奥秘',
      bgArt: 'assets/art/map-math.jpg',
      themePalette: {
        tintTop: 'rgba(28, 86, 138, 0.16)',
        tintBottom: 'rgba(16, 48, 84, 0.28)',
        trailBase: '#D6E8F2',
        trailStroke: '#244563',
        trailGlow: '#8CF4FF',
        waterColor: 'rgba(116, 224, 246, 0.52)',
        accent: '#39A7C4',
        badgeBg: '#25698C'
      },
      ambientType: 'ocean',
      stages: [
        {
          id: 'science_1',
          index: 1,
          code: '6-1',
          name: '观星启航',
          mode: 'quiz',
          questionStyle: 'choice',
          styleLabel: '奇观探索四选一',
          desc: '从星海灯塔出发，探索七大洲四大洋与宇宙奇观',
          count: 5,
          bossName: '潮汐水精灵',
          rx: 0.24,
          ry: 0.80
        },
        {
          id: 'science_2',
          index: 2,
          code: '6-2',
          name: '星海图鉴阵',
          mode: 'match',
          questionStyle: 'match',
          styleLabel: '博物星盘共鸣',
          desc: '连接世界地理、行星奥秘与奇妙生物的特征棱晶',
          count: 4,
          rx: 0.72,
          ry: 0.69
        },
        {
          id: 'science_3',
          index: 3,
          code: '6-3',
          name: '自然炼金炉',
          mode: 'spell',
          questionStyle: 'spell',
          styleLabel: '博物概念炼金',
          desc: '拼装天文航天、海洋生物与自然奇观核心名词',
          count: 4,
          rx: 0.28,
          ry: 0.55
        },
        {
          id: 'science_4',
          index: 4,
          code: '6-4',
          name: '自然辨真伪',
          mode: 'quiz',
          questionStyle: 'judge',
          styleLabel: '科学真相辨伪',
          desc: '辨别“光年是时间单位吗”“珊瑚是植物吗”等奇趣谜题',
          count: 6,
          bossName: '幻海蜃楼灵',
          rx: 0.70,
          ry: 0.42
        },
        {
          id: 'science_5',
          index: 5,
          code: '6-5',
          name: '深海科考卷',
          mode: 'quiz',
          questionStyle: 'cloze',
          styleLabel: '科学秘卷填空',
          desc: '填补天宫空间站、物理定律与世界之最的神秘档案',
          count: 5,
          bossName: '灯塔观测者',
          rx: 0.34,
          ry: 0.28
        },
        {
          id: 'science_6',
          index: 6,
          code: '6-6',
          name: '深海星鲸王',
          mode: 'quiz',
          questionStyle: 'boss_gauntlet',
          styleLabel: '秘境守关 Boss',
          desc: '地理天文 + 科学辨伪 + 科考填空全能博物大决战',
          count: 7,
          bossName: '深海星鲸王',
          isBoss: true,
          rx: 0.60,
          ry: 0.16
        }
      ]
    }
  };

  function getRegionCampaign(regionId) {
    return REGION_CAMPAIGNS[regionId] || REGION_CAMPAIGNS.all;
  }

  function getStageConfig(regionId, stageIndex) {
    const campaign = getRegionCampaign(regionId);
    const idx = Math.max(1, Math.min(campaign.stages.length, Number(stageIndex) || 1));
    return campaign.stages[idx - 1];
  }

  const exported = {
    REGION_CAMPAIGNS,
    getRegionCampaign,
    getStageConfig
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.stageCampaign = exported;
  }
})();
