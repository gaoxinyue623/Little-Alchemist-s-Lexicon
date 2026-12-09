/**
 * 六大秘境 60 关递进战役配置 (stageCampaign.js)
 * - 每个秘境拥有 10 个递进关卡（前章 1~5 关 + 进阶 6~10 关），共 60 关
 * - 每一关均配置独立差异化的怪兽原型 (bossType) 与专属名称，彻底告别“每关都是灯笼怪”
 * - 单关题量提升至 6~10 题，节奏充实耐玩
 */
(function () {
  // 每页 5 关的 S 形舒适节点坐标（前章 1~5 与进阶 6~10 复用干净无重叠布局）
  const PAGE_SLOTS = [
    { rx: 0.24, ry: 0.82 },
    { rx: 0.72, ry: 0.67 },
    { rx: 0.28, ry: 0.51 },
    { rx: 0.72, ry: 0.34 },
    { rx: 0.48, ry: 0.17 }
  ];

  function buildTenStages(prefix, regionId, specs) {
    return specs.map((sp, i) => {
      const slot = PAGE_SLOTS[i % 5];
      return {
        id: `${regionId}_${i + 1}`,
        index: i + 1,
        page: i < 5 ? 0 : 1,
        code: `${prefix}-${i + 1}`,
        name: sp.name,
        mode: sp.mode,
        questionStyle: sp.questionStyle,
        styleLabel: sp.styleLabel,
        desc: sp.desc,
        count: sp.count,
        bossType: sp.bossType || 'lantern',
        bossName: sp.bossName || '秘境守卫',
        isBoss: Boolean(sp.isBoss),
        rx: slot.rx,
        ry: slot.ry
      };
    });
  }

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
        accent: '#E9B94E',
        badgeBg: '#5C4B8A'
      },
      ambientType: 'creek',
      stages: buildTenStages('1', 'english', [
        { name: '灯灭溪口', mode: 'quiz', questionStyle: 'choice', styleLabel: '破障四选一', desc: '发现溪谷灯火熄灭，吟唱异域真言点亮第一盏灯', count: 6, bossType: 'lantern', bossName: '迷雾灯笼精' },
        { name: '石桥回音', mode: 'match', questionStyle: 'match', styleLabel: '星盘共鸣配对', desc: '石桥回音里藏着丢失的单词，共鸣棱晶点亮桥面', count: 5, bossType: 'lantern', bossName: '迷雾灯笼精' },
        { name: '萤火词滩', mode: 'spell', questionStyle: 'spell', styleLabel: '坩埚拼词成句', desc: '萤火虫衔着短语碎片，拼回真言照亮溪滩小路', count: 5, bossType: 'flame_imp', bossName: '萤火小灵' },
        { name: '雾灯迷渡', mode: 'quiz', questionStyle: 'judge', styleLabel: '闪电真伪辨识', desc: '雾中渡口真假路牌混在一起，极速辨识伪咒陷阱', count: 7, bossType: 'mist_wisp', bossName: '迷雾幻灵' },
        { name: '吞词雾灯兽', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '中章 Boss 被伪咒塞满喉咙，三阶段合击帮它吐出虹晶', count: 8, bossType: 'golem', bossName: '吞词雾灯兽', isBoss: true },
        { name: '断桥短语', mode: 'quiz', questionStyle: 'cloze', styleLabel: '情景秘卷填空', desc: '断桥需要短语真言搭桥，补全对话让断桥复原', count: 7, bossType: 'lantern', bossName: '迷雾灯笼精' },
        { name: '虹晶矿洞', mode: 'match', questionStyle: 'match', styleLabel: '进阶星盘共鸣', desc: '矿洞虹晶记录着灯王旧忆，共鸣词义唤醒石壁记忆', count: 6, bossType: 'star_whale', bossName: '虹晶回音' },
        { name: '倒影语法', mode: 'spell', questionStyle: 'spell', styleLabel: '进阶连词炼金', desc: '溪水倒影里语序被打乱，炼回流畅地道英语句型', count: 5, bossType: 'mist_wisp', bossName: '迷雾幻灵' },
        { name: '灯王前夜', mode: 'quiz', questionStyle: 'judge', styleLabel: '极速语法审判', desc: '灯王被伪咒缠住前留下最后真言，辨清迷雾线索', count: 8, bossType: 'crystal_drake', bossName: '溪谷虹晶灯王' },
        { name: '虹晶灯王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极守关 Boss', desc: '终极 Boss 战，三阶段净化伪咒让虹晶灯王归位', count: 10, bossType: 'crystal_drake', bossName: '溪谷虹晶灯王', isBoss: true }
      ])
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
        accent: '#49B5C9',
        badgeBg: '#2E7D94'
      },
      ambientType: 'sky',
      stages: buildTenStages('2', 'math', [
        { name: '断算浮桥', mode: 'quiz', questionStyle: 'choice', styleLabel: '算术应用破障', desc: '浮桥少了一截，补上算式让算术浮桥亮起', count: 6, bossType: 'golem', bossName: '错算星尘' },
        { name: '云海刻度', mode: 'match', questionStyle: 'match', styleLabel: '等式星盘共鸣', desc: '看清云海刻度，配对算式、几何公式与单位换算', count: 5, bossType: 'crystal_drake', bossName: '云海刻度灵' },
        { name: '几何风车', mode: 'spell', questionStyle: 'spell', styleLabel: '算式数列构筑', desc: '调正数字与运算角度，让云海风车重新转动', count: 5, bossType: 'flame_imp', bossName: '风车小灵' },
        { name: '迷雾数列', mode: 'quiz', questionStyle: 'judge', styleLabel: '闪电算理辨伪', desc: '识破藏在雾后的运算与几何陷阱，找回数列规律', count: 7, bossType: 'mist_wisp', bossName: '迷雾数列兽' },
        { name: '错算星环兽', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '符号被雾吹乱了，三阶段合击帮它吐出半枚星环', count: 8, bossType: 'golem', bossName: '错算星环兽', isBoss: true },
        { name: '星环算式', mode: 'quiz', questionStyle: 'cloze', styleLabel: '数列缺项填空', desc: '把运算符号与数列缺项放回原位，复原星环', count: 7, bossType: 'star_whale', bossName: '星环回音' },
        { name: '悬岛方程', mode: 'match', questionStyle: 'match', styleLabel: '进阶等式共鸣', desc: '等号两边一样重，共鸣高阶乘法与方程稳住悬岛', count: 6, bossType: 'crystal_drake', bossName: '方程小灵' },
        { name: '云桥应用题', mode: 'spell', questionStyle: 'spell', styleLabel: '公式数列炼金', desc: '先读题再搭桥，精准排布代数公式接通云桥', count: 5, bossType: 'lantern', bossName: '云桥守卫' },
        { name: '星环前夜', mode: 'quiz', questionStyle: 'judge', styleLabel: '高阶数理辨伪', desc: '别怕星环、怕的是环里的雾，辨明高阶数理真伪', count: 8, bossType: 'mist_wisp', bossName: '星环虹晶王' },
        { name: '星环虹晶王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极守关 Boss', desc: '终极三阶段决战，打碎迷雾让浮岛星轨恢复', count: 10, bossType: 'crystal_drake', bossName: '星环虹晶王', isBoss: true }
      ])
    },

    general: {
      id: 'general',
      name: '云梦竹林',
      subtitle: '水墨翠岭 · 诗词文史成语卷',
      bgArt: 'assets/art/map-general.jpg',
      themePalette: {
        tintTop: 'rgba(240, 252, 224, 0.08)',
        tintBottom: 'rgba(22, 46, 32, 0.18)',
        trailBase: '#D8C89E',
        trailStroke: '#384A32',
        trailGlow: '#B8F59C',
        accent: '#57A35D',
        badgeBg: '#3D7848'
      },
      ambientType: 'bamboo',
      stages: buildTenStages('3', 'general', [
        { name: '墨竹失声', mode: 'quiz', questionStyle: 'choice', styleLabel: '诗词文学吟唱', desc: '诗被雾吃掉了，漫步翠竹点亮第一片竹叶', count: 6, bossType: 'lantern', bossName: '墨雾小书蠹' },
        { name: '落叶成语', mode: 'match', questionStyle: 'match', styleLabel: '名句星盘共鸣', desc: '成语少一字风就吹不动，共鸣名句与经典典故', count: 5, bossType: 'mist_wisp', bossName: '落叶精灵' },
        { name: '竹桥诗句', mode: 'spell', questionStyle: 'spell', styleLabel: '古诗成语排序', desc: '上句在桥头下句在桥尾，接上诗句让竹桥复原', count: 5, bossType: 'flame_imp', bossName: '竹桥回音' },
        { name: '古碑迷雾', mode: 'quiz', questionStyle: 'judge', styleLabel: '文史典故辨伪', desc: '碑文是真的雾是假的，辨清朝代与诗人真伪', count: 7, bossType: 'mist_wisp', bossName: '古碑雾灵' },
        { name: '墨雾书蠹王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '书页里全是雾，三阶段合击帮书蠹王吐出半页诗', count: 8, bossType: 'golem', bossName: '墨雾书蠹王', isBoss: true },
        { name: '诗篓补句', mode: 'quiz', questionStyle: 'cloze', styleLabel: '飞花令秘卷填空', desc: '按顺序放回传世诗句缺字，点亮发光诗篓', count: 7, bossType: 'lantern', bossName: '诗篓小灵' },
        { name: '竹林史话', mode: 'quiz', questionStyle: 'choice', styleLabel: '中华历史探索', desc: '历史不是雾是人写的灯，纵览中华王朝与国粹', count: 7, bossType: 'golem', bossName: '史话竹灵' },
        { name: '成语石阵', mode: 'spell', questionStyle: 'spell', styleLabel: '高阶成语炼金', desc: '成语有来处别乱拼，精准拼出经典四字成语', count: 5, bossType: 'crystal_drake', bossName: '石阵守卫' },
        { name: '古林前夜', mode: 'quiz', questionStyle: 'judge', styleLabel: '闪电文史审判', desc: '守林太久雾把巨王当成了树，极速判别文史真伪', count: 8, bossType: 'flame_imp', bossName: '青苔古林巨王' },
        { name: '青苔古林巨王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极守关 Boss', desc: '终极三阶段决战，打碎年轮上的雾让古林复苏', count: 10, bossType: 'golem', bossName: '青苔古林巨王', isBoss: true }
      ])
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
        accent: '#E59C3C',
        badgeBg: '#A6632E'
      },
      ambientType: 'town',
      stages: buildTenStages('5', 'life', [
        { name: '集市迷雾', mode: 'quiz', questionStyle: 'choice', styleLabel: '生活常识四选一', desc: '谣言比雾散得还快，答对点亮第一盏集市灯', count: 6, bossType: 'flame_imp', bossName: '迷雾小贩' },
        { name: '红绿灯谣', mode: 'match', questionStyle: 'match', styleLabel: '常识星盘共鸣', desc: '红灯停雾里也别闯，配对交通急救与生活常识', count: 5, bossType: 'lantern', bossName: '信号灯精灵' },
        { name: '急救小摊', mode: 'spell', questionStyle: 'spell', styleLabel: '生活热词炼金', desc: '先判断再帮忙，调配安全急救与营养关键词魔药', count: 5, bossType: 'flame_imp', bossName: '急救小灵' },
        { name: '垃圾分类雾', mode: 'quiz', questionStyle: 'judge', styleLabel: '生活误区辨伪', desc: '丢错桶雾就多一团，识破生活分类与伪常识陷阱', count: 7, bossType: 'mist_wisp', bossName: '分类雾灵' },
        { name: '谣言烟火精', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '它不是火是传错的烟，三阶段合击帮它散去谣言', count: 8, bossType: 'golem', bossName: '谣言烟火精', isBoss: true },
        { name: '营养餐盘', mode: 'quiz', questionStyle: 'cloze', styleLabel: '生活秘卷填空', desc: '荤素搭配雾就少，补全营养护眼与生活妙招', count: 7, bossType: 'lantern', bossName: '餐盘小灵' },
        { name: '消防小巷', mode: 'match', questionStyle: 'match', styleLabel: '环保星盘共鸣', desc: '先逃生再报警，共鸣消防安全与低碳环保知识', count: 6, bossType: 'crystal_drake', bossName: '消防雾灵' },
        { name: '真相告示牌', mode: 'spell', questionStyle: 'spell', styleLabel: '安全热词炼金', desc: '先查证再转发，拼装安全防灾与网络安全核心词', count: 5, bossType: 'flame_imp', bossName: '告示牌灵' },
        { name: '炎王前夜', mode: 'quiz', questionStyle: 'judge', styleLabel: '高阶谣言辨伪', desc: '烧谣言不烧好奇心，快速识破饮食与急救陷阱', count: 8, bossType: 'mist_wisp', bossName: '暖阳智者炎王' },
        { name: '暖阳智者炎王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极守关 Boss', desc: '终极三阶段决战，打碎谣言让集市恢复暖阳', count: 10, bossType: 'flame_imp', bossName: '暖阳智者炎王', isBoss: true }
      ])
    },

    science: {
      id: 'science',
      name: '星海博物湾',
      subtitle: '奇观海岸 · 天文地理与自然科学',
      bgArt: 'assets/art/map-math.jpg',
      themePalette: {
        tintTop: 'rgba(28, 86, 138, 0.16)',
        tintBottom: 'rgba(16, 48, 84, 0.28)',
        trailBase: '#D6E8F2',
        trailStroke: '#244563',
        trailGlow: '#8CF4FF',
        accent: '#39A7C4',
        badgeBg: '#25698C'
      },
      ambientType: 'ocean',
      stages: buildTenStages('6', 'science', [
        { name: '潮汐失序', mode: 'quiz', questionStyle: 'choice', styleLabel: '地理天文四选一', desc: '月亮没变是雾在推海，探索大洲大洋让潮汐归位', count: 6, bossType: 'star_whale', bossName: '潮汐小灵' },
        { name: '星座暗语', mode: 'match', questionStyle: 'match', styleLabel: '博物星盘共鸣', desc: '连对星雾就退，连接世界地理与自然奥秘', count: 5, bossType: 'crystal_drake', bossName: '星座回音' },
        { name: '岩石年轮', mode: 'spell', questionStyle: 'spell', styleLabel: '博物概念炼金', desc: '地层会记事雾会撒谎，拼装自然奇观名词', count: 5, bossType: 'flame_imp', bossName: '岩石小灵' },
        { name: '深海微光', mode: 'quiz', questionStyle: 'judge', styleLabel: '科学真相辨伪', desc: '海面下有雾鲸的影子，辨别天文生物真伪谜题', count: 7, bossType: 'mist_wisp', bossName: '微光鱼' },
        { name: '迷雾潮汐鲸', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '它吞雾是想让海干净，三阶段合击帮它吐出星贝', count: 8, bossType: 'star_whale', bossName: '迷雾潮汐鲸', isBoss: true },
        { name: '行星轨道', mode: 'quiz', questionStyle: 'cloze', styleLabel: '科学秘卷填空', desc: '行星不抢道雾才不撞，补全空间站与物理定律', count: 7, bossType: 'crystal_drake', bossName: '轨道小灵' },
        { name: '人体小宇宙', mode: 'quiz', questionStyle: 'choice', styleLabel: '物理化学探索', desc: '身体也有节律别熬夜，解锁物理化学与人体科学', count: 7, bossType: 'golem', bossName: '心跳小灵' },
        { name: '物理浪花', mode: 'spell', questionStyle: 'spell', styleLabel: '高阶科学炼金', desc: '力有方向雾也有，组合地理与天文核心专有名词', count: 5, bossType: 'lantern', bossName: '浪花守卫' },
        { name: '星鲸前夜', mode: 'quiz', questionStyle: 'judge', styleLabel: '高阶科学审判', desc: '沉得太久雾把它当成了岛，闪电检验科学定律', count: 8, bossType: 'mist_wisp', bossName: '深海星鲸古王' },
        { name: '深海星鲸古王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极守关 Boss', desc: '终极三阶段决战，打碎背上的雾让星光恢复', count: 10, bossType: 'star_whale', bossName: '深海星鲸古王', isBoss: true }
      ])
    },

    all: {
      id: 'all',
      name: '万象星坛',
      subtitle: '五界交汇 · 全科贤者圣殿',
      bgArt: 'assets/art/map-all.jpg',
      themePalette: {
        tintTop: 'rgba(24, 22, 54, 0.22)',
        tintBottom: 'rgba(20, 16, 44, 0.30)',
        trailBase: '#E5C67E',
        trailStroke: '#422B18',
        trailGlow: '#FFE899',
        accent: '#E3B04B',
        badgeBg: '#6B4C8A'
      },
      ambientType: 'starlight',
      stages: buildTenStages('4', 'all', [
        { name: '五界失联', mode: 'quiz', questionStyle: 'choice', styleLabel: '五界综合吟唱', desc: '五条路都还在只是看不见，点亮第一座星坛', count: 6, bossType: 'lantern', bossName: '混雾小灵' },
        { name: '真言回廊', mode: 'match', questionStyle: 'match', styleLabel: '全科星盘共鸣', desc: '五科真言各留一句，共鸣五大领域知识棱晶', count: 5, bossType: 'crystal_drake', bossName: '回廊回音' },
        { name: '词与数', mode: 'spell', questionStyle: 'spell', styleLabel: '全科魔药炼金', desc: '词有形数有轨，融汇拼词算式与古诗炼金', count: 5, bossType: 'flame_imp', bossName: '双生小灵' },
        { name: '史与海', mode: 'quiz', questionStyle: 'judge', styleLabel: '全科闪电辨伪', desc: '历史沉在海底星光照得到，跨学科极速辨伪', count: 7, bossType: 'mist_wisp', bossName: '海史雾灵' },
        { name: '混雾五界灵', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '它把五界混在一起藏起害怕，三阶段合击吐出星核', count: 8, bossType: 'golem', bossName: '混雾五界灵', isBoss: true },
        { name: '生活星桥', mode: 'quiz', questionStyle: 'cloze', styleLabel: '全科情景填空', desc: '安全知识也是魔法，修补五界残卷接通星桥', count: 7, bossType: 'star_whale', bossName: '星桥小灵' },
        { name: '万象题阵', mode: 'match', questionStyle: 'match', styleLabel: '高阶全科共鸣', desc: '先看清题再选路，限时连击共鸣跨学科知识卡', count: 6, bossType: 'crystal_drake', bossName: '题阵守卫' },
        { name: '贤者试炼印', mode: 'spell', questionStyle: 'spell', styleLabel: '高阶万象炼金', desc: '不是全对才叫贤者是敢复习，高阶混合炼金', count: 5, bossType: 'flame_imp', bossName: '试炼印灵' },
        { name: '神王前夜', mode: 'quiz', questionStyle: 'judge', styleLabel: '终极全科审判', desc: '神王收拢五界是怕它们再散，连续识破伪咒', count: 8, bossType: 'mist_wisp', bossName: '万象星海神王' },
        { name: '万象星海神王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极全科 Boss', desc: '终极三阶段决战，打碎混雾让五界星轨合一', count: 10, bossType: 'star_whale', bossName: '万象星海神王', isBoss: true }
      ])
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
