/**
 * 八大秘境递进战役与无尽云途生成引擎 (stageCampaign.js)
 * - 涵盖八大秘境：语灵溪谷、数理浮岛、云梦竹林、生活百科镇、星海博物湾、奇巧机关城、幻彩音画廊、万象星坛
 * - 每个秘境前 10 关为精雕章节叙事战役（共 80 关核心剧情），第 11 关起无缝衔接「无尽云途 · 星渊远征」(Stage 11 -> 无穷)
 * - 无尽云途采用确定性种子按 5 关一章螺旋推进，自动轮换吟唱战、星盘配对、坩埚炼金与五大思维秘阵，永远看不到尽头
 */
(function () {
  const PAGE_SLOTS = [
    { rx: 0.24, ry: 0.82 },
    { rx: 0.72, ry: 0.67 },
    { rx: 0.28, ry: 0.51 },
    { rx: 0.72, ry: 0.34 },
    { rx: 0.48, ry: 0.17 }
  ];

  // 无尽云途连续蜿蜒山径横坐标律动表（柔和 S 弯折向云海深处）
  const ENDLESS_RX_WAVE = [0.25, 0.68, 0.34, 0.75, 0.48, 0.22, 0.71, 0.31, 0.74, 0.50];

  const CHAPTER_TITLES = [
    '初探秘境 · 第 1~5 关',
    '觉醒真言 · 第 6~10 关',
    '云海无垠 · 第 11~15 关',
    '星轨巡礼 · 第 16~20 关',
    '苍穹破障 · 第 21~25 关',
    '天阶回响 · 第 26~30 关',
    '星渊秘卷 · 第 31~35 关',
    '破界凌霄 · 第 36~40 关',
    '万古星河 · 第 41~45 关',
    '寰宇无极 · 第 46~50 关'
  ];

  const ENDLESS_TIER_NAMES = ['流云', '星芒', '天穹', '凌霄', '幻月', '破晓', '太虚', '星渊', '永恒', '万象'];

  const ENDLESS_LEXICON = {
    english: {
      prefix: '1',
      nouns: ['浮灯渡', '回音阶', '星词屿', '风语桥', '虹晶台', '晨曦亭', '流萤径', '银羽阁'],
      bosses: ['天穹词灵领主', '星河虹晶灯皇', '流云咏叹巨灵', '极光真言龙王'],
      bossTypes: ['lantern', 'crystal_drake', 'mist_wisp', 'star_whale']
    },
    math: {
      prefix: '2',
      nouns: ['星算阶', '几何台', '棱晶桥', '黄金旋', '天平屿', '矩阵门', '云海晷', '极数峰'],
      bosses: ['星轨算理领主', '天穹棱晶龙皇', '万象几何巨像', '无极矩阵神兽'],
      bossTypes: ['crystal_drake', 'golem', 'clockwork_gear', 'star_whale']
    },
    general: {
      prefix: '3',
      nouns: ['听竹轩', '飞花渡', '翰墨台', '青简桥', '松风岭', '兰亭径', '丹青阁', '云章峰'],
      bosses: ['墨韵书灵领主', '苍翠古林尊王', '千秋竹简巨像', '云梦诗魂龙王'],
      bossTypes: ['golem', 'lantern', 'prism_muse', 'mist_wisp']
    },
    life: {
      prefix: '5',
      nouns: ['暖风巷', '晴光坊', '百草亭', '平安桥', '晨露集', '烟火台', '向阳坡', '灯火驿'],
      bosses: ['暖阳守护领主', '晴空智者炎皇', '百草炉火巨灵', '万家灯火神兽'],
      bossTypes: ['flame_imp', 'lantern', 'golem', 'prism_muse']
    },
    science: {
      prefix: '6',
      nouns: ['观星崖', '极光湾', '星云阶', '深海门', '引力桥', '银河渡', '量子台', '苍穹顶'],
      bosses: ['星海潮汐领主', '银河星鲸古皇', '极光天体巨龙', '深空引力神王'],
      bossTypes: ['star_whale', 'crystal_drake', 'clockwork_gear', 'mist_wisp']
    },
    logic: {
      prefix: '7',
      nouns: ['发条阶', '齿轮桥', '迷宫门', '密码台', '星锁阁', '推演亭', '灵枢阵', '天机峰'],
      bosses: ['黄铜天机领主', '奇巧星核傀儡王', '万枢发条巨像', '无尽密码龙皇'],
      bossTypes: ['clockwork_gear', 'golem', 'crystal_drake', 'mist_wisp']
    },
    art: {
      prefix: '8',
      nouns: ['五线桥', '琉璃轩', '丹青渡', '霓裳台', '弦月亭', '幻彩阶', '流光廊', '天籁峰'],
      bosses: ['幻彩弦音领主', '天籁琉璃仙皇', '霓虹画卷灵王', '星河交响神兽'],
      bossTypes: ['prism_muse', 'crystal_drake', 'star_whale', 'lantern']
    },
    all: {
      prefix: '4',
      nouns: ['众星阶', '万界桥', '天穹门', '圣殿台', '虹光径', '星冕阁', '乾坤屿', '至高峰'],
      bosses: ['八界巡天领主', '万象星海神皇', '寰宇真言巨龙', '永恒星冕神王'],
      bossTypes: ['star_whale', 'crystal_drake', 'clockwork_gear', 'prism_muse']
    }
  };

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function buildTenStages(prefix, regionId, specs) {
    return specs.map((sp, i) => {
      const slot = PAGE_SLOTS[i % 5];
      return {
        id: `${regionId}_${i + 1}`,
        index: i + 1,
        page: Math.floor(i / 5),
        chapterIndex: Math.floor(i / 5) + 1,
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
        isEndless: false,
        rx: slot.rx,
        ry: slot.ry
      };
    });
  }

  function getChapterTitle(chapterIndex) {
    const idx = Math.max(1, Number(chapterIndex) || 1);
    if (idx <= CHAPTER_TITLES.length) {
      return CHAPTER_TITLES[idx - 1];
    }
    const startStage = (idx - 1) * 5 + 1;
    const endStage = idx * 5;
    const tierWord = ENDLESS_TIER_NAMES[(idx - 3) % ENDLESS_TIER_NAMES.length];
    return `无尽云途 · ${tierWord}第 ${idx} 章 (${startStage}~${endStage}关)`;
  }

  /**
   * 为第 11 关及之后的无尽云途动态合成永不枯竭的差异化关卡
   */
  function buildProceduralStage(regionId, stageIndex) {
    const lex = ENDLESS_LEXICON[regionId] || ENDLESS_LEXICON.all;
    const seed = hashSeed(`${regionId}|endless_stage|${stageIndex}`);
    const chapterIndex = Math.floor((stageIndex - 1) / 5) + 1;
    const posInArc = ((stageIndex - 1) % 5) + 1; // 1..5
    const isGrandBoss = stageIndex % 10 === 0;
    const isMidBoss = !isGrandBoss && posInArc === 5;
    const isBoss = isGrandBoss || isMidBoss;

    const tierWord = ENDLESS_TIER_NAMES[(chapterIndex - 3 + ENDLESS_TIER_NAMES.length) % ENDLESS_TIER_NAMES.length];
    const noun = lex.nouns[(stageIndex + (seed % 5)) % lex.nouns.length];
    const bossIdx = (Math.floor(stageIndex / 5) + (seed % 3)) % lex.bosses.length;
    const regularType = lex.bossTypes[(stageIndex + (seed % 4)) % lex.bossTypes.length];

    let mode = 'quiz';
    let questionStyle = 'choice';
    let styleLabel = '无尽破障吟唱';
    let count = 7;
    let desc = `深入${tierWord}云海第 ${stageIndex} 层，吟唱高阶真言点亮前路星标`;

    if (isBoss) {
      mode = 'quiz';
      questionStyle = 'boss_gauntlet';
      styleLabel = isGrandBoss ? '星渊魔王决战' : '云途领主试炼';
      count = isGrandBoss ? 10 : 9;
      desc = isGrandBoss
        ? `无尽第 ${chapterIndex} 章终极魔王降临，三阶段混合试炼冲击更高星渊`
        : `无尽云途守关领主拦路，破盾封印合击赢取丰厚星辉`;
    } else if (posInArc === 1) {
      const p1Styles = [
        { s: 'choice', l: '云途四选一破障' },
        { s: 'riddle', l: '星渊三阶寻踪' },
        { s: 'cloze', l: '星渊秘卷填空' },
        { s: 'odd_one', l: '天穹火眼破妄' }
      ];
      const p1 = p1Styles[(chapterIndex + seed) % p1Styles.length];
      mode = 'quiz';
      questionStyle = p1.s;
      styleLabel = p1.l;
      count = 6;
    } else if (posInArc === 2) {
      if (chapterIndex % 3 === 1) {
        mode = 'match';
        questionStyle = 'match';
        styleLabel = '天穹星盘共鸣';
        count = 6;
        desc = `云海高空散落着成对知识棱晶，激发闪电光弧接通${noun}`;
      } else {
        const subjGridMap = {
          english: [
            { s: 'word_cross', l: '异域纵横字格' },
            { s: 'word_search', l: '星溪字母寻词' },
            { s: 'alpha_sudoku', l: '真言字母数独' }
          ],
          math: [
            { s: 'calc_cross', l: '纵横双向算格' },
            { s: 'magic_square', l: '洛书星盘等和阵' },
            { s: 'sudoku', l: '天穹数理数独' }
          ],
          general: [
            { s: 'poem_cross', l: '飞花十字诗阵' },
            { s: 'idiom_cross', l: '翰墨十字成语' },
            { s: 'poem_grid', l: '飞花诗词九宫' },
            { s: 'memory_flip', l: '星象知识翻牌阵' }
          ],
          life: [
            { s: 'idiom_cross', l: '百科纵横字格' },
            { s: 'star_maze', l: '星轨寻钥迷宫' },
            { s: 'sudoku', l: '暖阳宫格数独' }
          ],
          science: [
            { s: 'idiom_cross', l: '博物纵横字格' },
            { s: 'memory_matrix', l: '高阶星轨记忆阵' },
            { s: 'sudoku', l: '星海宫格数独' }
          ],
          logic: [
            { s: 'magic_square', l: '洛书星盘等和阵' },
            { s: 'calc_cross', l: '天机纵横算格' },
            { s: 'pattern_cipher', l: '秘卷符文密码阵' }
          ],
          art: [
            { s: 'poem_cross', l: '诗画十字填字' },
            { s: 'idiom_cross', l: '音画十字填字' },
            { s: 'poem_grid', l: '雅韵诗词九宫' },
            { s: 'pattern_cipher', l: '琉璃韵律密码阵' }
          ],
          all: [
            { s: 'word_cross', l: '英语十字拼词' },
            { s: 'poem_cross', l: '诗词十字填字' },
            { s: 'idiom_cross', l: '万象十字成语' },
            { s: 'calc_cross', l: '万象纵横算格' }
          ]
        };
        const pool = subjGridMap[regionId] || subjGridMap.all;
        const pickedGrid = pool[(chapterIndex + seed) % pool.length];
        mode = 'mind';
        questionStyle = pickedGrid.s;
        styleLabel = pickedGrid.l;
        count = 6;
        desc = `调动空间观察与学科方格推演，解开${noun}上空的古老题阵`;
      }
    } else if (posInArc === 3) {
      if (chapterIndex % 3 === 1) {
        mode = 'spell';
        questionStyle = 'spell';
        styleLabel = '云端坩埚炼金';
        count = 5;
        desc = `按正确序列倾倒真言魔药，在${noun}炼成破雾灵剂`;
      } else {
        const mindPool2 =
          regionId === 'english'
            ? ['alpha_sudoku', 'word_cross', 'word_search', 'schulte', 'memory_matrix']
            : regionId === 'general' || regionId === 'art'
            ? ['poem_cross', 'idiom_cross', 'poem_grid', 'sudoku', 'memory_flip', 'pattern_cipher']
            : ['sudoku', 'calc_cross', 'twenty_four', 'schulte', 'star_maze', 'magic_square', 'pattern_cipher', 'memory_matrix'];
        const pickedMind2 = mindPool2[(stageIndex + seed) % mindPool2.length];
        mode = 'mind';
        questionStyle = pickedMind2;
        styleLabel =
          pickedMind2 === 'sudoku'
            ? '天穹符文数独'
            : pickedMind2 === 'alpha_sudoku'
            ? '真言字母数独'
            : pickedMind2 === 'word_cross'
            ? '云途纵横词格'
            : pickedMind2 === 'word_search'
            ? '云途字母寻词'
            : pickedMind2 === 'poem_cross'
            ? '飞花诗词十字阵'
            : pickedMind2 === 'poem_grid'
            ? '云章诗词九宫'
            : pickedMind2 === 'idiom_cross'
            ? '云途纵横字格'
            : pickedMind2 === 'calc_cross'
            ? '天穹纵横算格'
            : pickedMind2 === 'schulte'
            ? '极速舒尔特星阵'
            : pickedMind2 === 'twenty_four'
            ? '巧算星盘凑标阵'
            : pickedMind2 === 'star_maze'
            ? '星轨寻钥迷宫'
            : pickedMind2 === 'memory_flip'
            ? '翰墨星象翻牌'
            : pickedMind2 === 'pattern_cipher'
            ? '秘卷符文密码阵'
            : pickedMind2 === 'memory_matrix'
            ? '高阶星轨记忆阵'
            : '洛书星盘等和阵';
        count = 6;
        desc = `凝神静气看破方格阵眼规律，稳步攀登无尽云阶`;
      }
    } else if (posInArc === 4) {
      const p4Styles = [
        { s: 'classify', l: '苍穹双匣归类', c: 6 },
        { s: 'multi', l: '苍穹多选星印', c: 6 },
        { s: 'sort', l: '无尽星轨连珠', c: 6 },
        { s: 'judge', l: '极速真伪审判', c: 8 },
        { s: 'variety', l: '星渊百变秘卷', c: 7 }
      ];
      const p4 = p4Styles[(chapterIndex + (seed >>> 2)) % p4Styles.length];
      mode = 'quiz';
      questionStyle = p4.s;
      styleLabel = p4.l;
      count = p4.c;
      desc = `云雾渐浓秘卷百变，灵活切换思维直指领主殿前`;
    }

    const waveBase = ENDLESS_RX_WAVE[(stageIndex - 1) % ENDLESS_RX_WAVE.length];
    const jitter = (((seed >>> 4) % 9) - 4) * 0.012;
    const rx = isBoss ? 0.5 : Math.max(0.2, Math.min(0.8, waveBase + jitter));
    const slot = PAGE_SLOTS[(stageIndex - 1) % 5];

    return {
      id: `${regionId}_${stageIndex}`,
      index: stageIndex,
      page: Math.floor((stageIndex - 1) / 5),
      chapterIndex,
      code: `${lex.prefix}-${stageIndex}`,
      name: isBoss ? `${tierWord}·${lex.bosses[bossIdx].slice(0, 4)}` : `${tierWord}${noun}`,
      mode,
      questionStyle,
      styleLabel,
      desc,
      count,
      bossType: isBoss ? lex.bossTypes[bossIdx % lex.bossTypes.length] : regularType,
      bossName: isBoss ? lex.bosses[bossIdx] : `${tierWord}巡界灵`,
      isBoss,
      isGrandBoss,
      isEndless: true,
      rx,
      ry: slot.ry
    };
  }

  const REGION_CAMPAIGNS = {
    english: {
      id: 'english',
      name: '语灵溪谷',
      subtitle: '灯火溪畔 · 异域真言试炼',
      bgArt: 'assets/art/map-english.jpg',
      stageArt: 'assets/art/stage-english.jpg',
      icon: 'assets/ui/biome-english.png',
      themePalette: {
        tintTop: 'rgba(255, 236, 186, 0.08)',
        tintBottom: 'rgba(14, 48, 52, 0.22)',
        skyHighTop: 'rgba(24, 34, 76, 0.44)',
        trailBase: '#F6DEB0',
        trailStroke: '#C88D38',
        trailGlow: '#FFE699',
        accent: '#F4A940',
        badgeBg: '#185858'
      },
      ambientType: 'creek',
      stages: buildTenStages('1', 'english', [
        { name: '灯灭溪口', mode: 'quiz', questionStyle: 'choice', styleLabel: '破障四选一', desc: '发现溪谷灯火熄灭，吟唱异域真言点亮第一盏灯', count: 6, bossType: 'lantern', bossName: '迷雾灯笼精' },
        { name: '溪桥拼词', mode: 'mind', questionStyle: 'word_cross', styleLabel: '英语十字拼词', desc: '横竖交错共用小写字母，按中文词义拼出完整单词点亮石桥', count: 5, bossType: 'lantern', bossName: '迷雾灯笼精' },
        { name: '萤火词滩', mode: 'match', questionStyle: 'match', styleLabel: '异域星盘共鸣', desc: '溪滩萤火散作双语棱晶，连接中英词句唤醒流萤小路', count: 5, bossType: 'flame_imp', bossName: '萤火小灵' },
        { name: '雾灯迷渡', mode: 'quiz', questionStyle: 'judge', styleLabel: '闪电真伪辨识', desc: '雾中渡口真假路牌混在一起，极速辨识伪咒陷阱', count: 7, bossType: 'mist_wisp', bossName: '迷雾幻灵' },
        { name: '吞词雾灯兽', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '中章 Boss 被伪咒塞满喉咙，三阶段合击帮它吐出虹晶', count: 8, bossType: 'golem', bossName: '吞词雾灯兽', isBoss: true },
        { name: '断桥短语', mode: 'quiz', questionStyle: 'cloze', styleLabel: '情景秘卷填空', desc: '断桥需要短语真言搭桥，补全对话让断桥复原', count: 7, bossType: 'lantern', bossName: '迷雾灯笼精' },
        { name: '虹晶字母宫', mode: 'mind', questionStyle: 'alpha_sudoku', styleLabel: '真言字母数独', desc: '每行每列每宫字母不重复，首行将拼出神秘真言单词唤醒虹晶', count: 6, bossType: 'star_whale', bossName: '虹晶回音' },
        { name: '倒影语法', mode: 'spell', questionStyle: 'spell', styleLabel: '进阶连词炼金', desc: '溪水倒影里语序被打乱，炼回流畅地道英语句型', count: 5, bossType: 'mist_wisp', bossName: '迷雾幻灵' },
        { name: '灯王前夜', mode: 'quiz', questionStyle: 'odd_one', styleLabel: '火眼语法破妄', desc: '魔镜映出似是而非的词句，揪出隐藏的异类与语法破绽', count: 6, bossType: 'crystal_drake', bossName: '溪谷虹晶灯王' },
        { name: '虹晶灯王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极守关 Boss', desc: '终极 Boss 战，三阶段多元题型净化伪咒让灯王归位', count: 10, bossType: 'crystal_drake', bossName: '溪谷虹晶灯王', isBoss: true }
      ])
    },

    math: {
      id: 'math',
      name: '数理浮岛',
      subtitle: '云海悬岛 · 算术几何秘阵',
      bgArt: 'assets/art/map-math.jpg',
      stageArt: 'assets/art/stage-math.jpg',
      icon: 'assets/ui/biome-math.png',
      themePalette: {
        tintTop: 'rgba(220, 248, 255, 0.08)',
        tintBottom: 'rgba(18, 42, 82, 0.22)',
        skyHighTop: 'rgba(14, 36, 86, 0.46)',
        trailBase: '#F0F8FF',
        trailStroke: '#5FAEE0',
        trailGlow: '#8EF2FF',
        accent: '#46C6F8',
        badgeBg: '#1B4378'
      },
      ambientType: 'sky',
      stages: buildTenStages('2', 'math', [
        { name: '数独浮桥', mode: 'mind', questionStyle: 'sudoku', styleLabel: '数理宫格数独', desc: '每行每列每宫数字均不重复，推演填满宫格点亮第一座数理浮桥', count: 6, bossType: 'golem', bossName: '错算星尘' },
        { name: '云海刻度', mode: 'match', questionStyle: 'match', styleLabel: '算理星盘共鸣', desc: '在云海星盘上配对等值算式与几何规律，校准浮岛刻度', count: 5, bossType: 'crystal_drake', bossName: '云海刻度灵' },
        { name: '几何风车', mode: 'mind', questionStyle: 'twenty_four', styleLabel: '巧算星盘凑标', desc: '灵活组合数字星牌与运算符号凑出目标灵数，驱动算理风车旋转', count: 5, bossType: 'flame_imp', bossName: '风车小灵' },
        { name: '迷雾数列', mode: 'quiz', questionStyle: 'judge', styleLabel: '闪电算理辨伪', desc: '识破藏在雾后的运算与几何陷阱，找回数列规律', count: 7, bossType: 'mist_wisp', bossName: '迷雾数列兽' },
        { name: '错算星环兽', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '符号被雾吹乱了，三阶段合击帮它吐出半枚星环', count: 8, bossType: 'golem', bossName: '错算星环兽', isBoss: true },
        { name: '星环算式', mode: 'quiz', questionStyle: 'cloze', styleLabel: '数列缺项填空', desc: '把运算符号与数列缺项放回原位，复原星环', count: 7, bossType: 'star_whale', bossName: '星环回音' },
        { name: '洛书悬岛', mode: 'mind', questionStyle: 'magic_square', styleLabel: '洛书九宫幻方', desc: '让九宫格每行每列数字之和严格相等，用幻方平衡云海悬岛', count: 6, bossType: 'crystal_drake', bossName: '方程小灵' },
        { name: '云桥应用题', mode: 'spell', questionStyle: 'spell', styleLabel: '公式数列炼金', desc: '先读题再搭桥，精准排布代数公式接通云桥', count: 5, bossType: 'lantern', bossName: '云桥守卫' },
        { name: '星环前夜', mode: 'quiz', questionStyle: 'multi', styleLabel: '多选星印共鸣', desc: '不止一枚星印蕴藏真解，选齐所有正确数理星印凝印破雾', count: 6, bossType: 'mist_wisp', bossName: '星环虹晶王' },
        { name: '星环虹晶王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极守关 Boss', desc: '终极三阶段决战，打碎迷雾让浮岛星轨恢复', count: 10, bossType: 'crystal_drake', bossName: '星环虹晶王', isBoss: true }
      ])
    },

    general: {
      id: 'general',
      name: '云梦竹林',
      subtitle: '翠玉云岭 · 诗词文史成语卷',
      bgArt: 'assets/art/map-general.jpg',
      stageArt: 'assets/art/stage-general.jpg',
      icon: 'assets/ui/biome-general.png',
      themePalette: {
        tintTop: 'rgba(228, 255, 240, 0.08)',
        tintBottom: 'rgba(14, 48, 38, 0.22)',
        skyHighTop: 'rgba(16, 56, 48, 0.44)',
        trailBase: '#DFF7EC',
        trailStroke: '#58B896',
        trailGlow: '#A8F8D8',
        accent: '#4ED4A4',
        badgeBg: '#195443'
      },
      ambientType: 'bamboo',
      stages: buildTenStages('3', 'general', [
        { name: '墨竹失声', mode: 'quiz', questionStyle: 'choice', styleLabel: '诗词文学吟唱', desc: '诗被雾吃掉了，漫步翠竹点亮第一片竹叶', count: 6, bossType: 'lantern', bossName: '墨雾小书蠹' },
        { name: '飞花十字阵', mode: 'mind', questionStyle: 'poem_cross', styleLabel: '古诗十字填字', desc: '五言七言名句与雅词横竖交错，依诗篇线索补全交点唤醒竹林清音', count: 5, bossType: 'mist_wisp', bossName: '落叶精灵' },
        { name: '竹桥诗句', mode: 'match', questionStyle: 'match', styleLabel: '诗句星盘共鸣', desc: '上句在桥头下句在桥尾，激发金弧连接传世诗词与典故', count: 5, bossType: 'flame_imp', bossName: '竹桥回音' },
        { name: '古碑迷雾', mode: 'quiz', questionStyle: 'judge', styleLabel: '文史典故辨伪', desc: '碑文是真的雾是假的，辨清朝代与诗人真伪', count: 7, bossType: 'mist_wisp', bossName: '古碑雾灵' },
        { name: '墨雾书蠹王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '书页里全是雾，三阶段合击帮书蠹王吐出半页诗', count: 8, bossType: 'golem', bossName: '墨雾书蠹王', isBoss: true },
        { name: '诗篓补句', mode: 'spell', questionStyle: 'spell', styleLabel: '诗词成语炼金', desc: '按诗意与平仄次序把字词魔药倾入坩埚，复原竹林诗篓', count: 5, bossType: 'lantern', bossName: '诗篓小灵' },
        { name: '竹林史话', mode: 'quiz', questionStyle: 'riddle', styleLabel: '三阶名士寻踪', desc: '竹简逐层浮现三条线索，越早看破历史名士与名篇得分越高', count: 6, bossType: 'golem', bossName: '史话竹灵' },
        { name: '成语石阵', mode: 'mind', questionStyle: 'memory_flip', styleLabel: '翰墨星象翻牌', desc: '铭记并翻开成对的经典词句与学科卡片，唤醒竹林石阵', count: 5, bossType: 'crystal_drake', bossName: '石阵守卫' },
        { name: '古林前夜', mode: 'quiz', questionStyle: 'sort', styleLabel: '星轨诗史连珠', desc: '按原诗句序与历史朝代先后，依次点亮四枚竹简连成星轨', count: 6, bossType: 'flame_imp', bossName: '青苔古林巨王' },
        { name: '青苔古林巨王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极守关 Boss', desc: '终极三阶段决战，打碎年轮上的雾让古林复苏', count: 10, bossType: 'golem', bossName: '青苔古林巨王', isBoss: true }
      ])
    },

    life: {
      id: 'life',
      name: '生活百科镇',
      subtitle: '暖阳集市 · 安全健康与生活妙招',
      bgArt: 'assets/art/map-life.jpg',
      stageArt: 'assets/art/stage-life.jpg',
      icon: 'assets/ui/biome-life.png',
      themePalette: {
        tintTop: 'rgba(255, 232, 198, 0.10)',
        tintBottom: 'rgba(72, 30, 22, 0.22)',
        skyHighTop: 'rgba(88, 38, 34, 0.42)',
        trailBase: '#F8DEC8',
        trailStroke: '#CF7852',
        trailGlow: '#FFD8B0',
        accent: '#F9845B',
        badgeBg: '#782F22'
      },
      ambientType: 'town',
      stages: buildTenStages('5', 'life', [
        { name: '集市字格', mode: 'mind', questionStyle: 'idiom_cross', styleLabel: '生活百科字格', desc: '横竖交叉补全交通安全、卫生健康与节气作息四字常识词格', count: 6, bossType: 'flame_imp', bossName: '迷雾小贩' },
        { name: '红绿灯谣', mode: 'match', questionStyle: 'match', styleLabel: '常识星盘共鸣', desc: '红灯停雾里也别闯，配对交通急救与生活常识', count: 5, bossType: 'lantern', bossName: '信号灯精灵' },
        { name: '急救口诀炉', mode: 'spell', questionStyle: 'spell', styleLabel: '安全口诀炼金', desc: '按正确急救与安全流程倾倒魔药，点亮集市守护街灯', count: 5, bossType: 'flame_imp', bossName: '急救小灵' },
        { name: '垃圾分类雾', mode: 'quiz', questionStyle: 'judge', styleLabel: '生活误区辨伪', desc: '丢错桶雾就多一团，识破生活分类与伪常识陷阱', count: 7, bossType: 'mist_wisp', bossName: '分类雾灵' },
        { name: '谣言烟火精', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '它不是火是传错的烟，三阶段合击帮它散去谣言', count: 8, bossType: 'golem', bossName: '谣言烟火精', isBoss: true },
        { name: '营养餐盘', mode: 'quiz', questionStyle: 'cloze', styleLabel: '生活秘卷填空', desc: '荤素搭配雾就少，补全营养护眼与生活妙招', count: 7, bossType: 'lantern', bossName: '餐盘小灵' },
        { name: '消防小巷', mode: 'quiz', questionStyle: 'classify', styleLabel: '双匣安全归类', desc: '把交通守则、垃圾分类与火场逃生卡片精准归入双魔法匣', count: 6, bossType: 'crystal_drake', bossName: '消防雾灵' },
        { name: '真相告示牌', mode: 'mind', questionStyle: 'star_maze', styleLabel: '安全疏散寻钥迷宫', desc: '规划最优路线收集全部应急星钥，避开石墙安全抵达疏散出口', count: 5, bossType: 'flame_imp', bossName: '告示牌灵' },
        { name: '炎王前夜', mode: 'quiz', questionStyle: 'multi', styleLabel: '多选安全星印', desc: '点亮所有正确的急救护眼与防诈守则，凝印守护小镇平安', count: 6, bossType: 'mist_wisp', bossName: '暖阳智者炎王' },
        { name: '暖阳智者炎王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极守关 Boss', desc: '终极三阶段决战，打碎谣言让集市恢复暖阳', count: 10, bossType: 'flame_imp', bossName: '暖阳智者炎王', isBoss: true }
      ])
    },

    science: {
      id: 'science',
      name: '星海博物湾',
      subtitle: '奇观海岸 · 天文地理与自然科学',
      bgArt: 'assets/art/map-science.jpg',
      stageArt: 'assets/art/stage-science.jpg',
      icon: 'assets/ui/biome-science.png',
      themePalette: {
        tintTop: 'rgba(24, 96, 138, 0.10)',
        tintBottom: 'rgba(10, 34, 64, 0.26)',
        skyHighTop: 'rgba(10, 22, 64, 0.50)',
        trailBase: '#D6F6FA',
        trailStroke: '#3AAEC8',
        trailGlow: '#8CF8FF',
        accent: '#2CE0E6',
        badgeBg: '#124066'
      },
      ambientType: 'ocean',
      stages: buildTenStages('6', 'science', [
        { name: '观星字格', mode: 'mind', questionStyle: 'idiom_cross', styleLabel: '博物纵横字格', desc: '横竖交叉共用关键汉字，补全天文星象与自然生态四字科学词格', count: 6, bossType: 'star_whale', bossName: '潮汐小灵' },
        { name: '星座暗语', mode: 'match', questionStyle: 'match', styleLabel: '博物星盘共鸣', desc: '连对星雾就退，连接世界地理与自然奥秘', count: 5, bossType: 'crystal_drake', bossName: '星座回音' },
        { name: '岩石年轮', mode: 'mind', questionStyle: 'memory_matrix', styleLabel: '星轨记忆矩阵', desc: '地层会记事，记住亮起的年轮星石并精准复原', count: 5, bossType: 'flame_imp', bossName: '岩石小灵' },
        { name: '深海微光', mode: 'quiz', questionStyle: 'judge', styleLabel: '科学真相辨伪', desc: '海面下有雾鲸的影子，辨别天文生物真伪谜题', count: 7, bossType: 'mist_wisp', bossName: '微光鱼' },
        { name: '迷雾潮汐鲸', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '它吞雾是想让海干净，三阶段合击帮它吐出星贝', count: 8, bossType: 'star_whale', bossName: '迷雾潮汐鲸', isBoss: true },
        { name: '星海数独', mode: 'mind', questionStyle: 'sudoku', styleLabel: '星海宫格数独', desc: '像天文学家一样严密推演行列宫坐标，校准行星运行轨道', count: 7, bossType: 'crystal_drake', bossName: '轨道小灵' },
        { name: '人体小宇宙', mode: 'mind', questionStyle: 'schulte', styleLabel: '节律舒尔特阵', desc: '身体也有专注节律，按序点亮方格激发观察潜能', count: 7, bossType: 'golem', bossName: '心跳小灵' },
        { name: '物理浪花', mode: 'spell', questionStyle: 'spell', styleLabel: '高阶科学炼金', desc: '力有方向雾也有，组合地理与天文核心专有名词', count: 5, bossType: 'lantern', bossName: '浪花守卫' },
        { name: '星鲸前夜', mode: 'quiz', questionStyle: 'riddle', styleLabel: '三阶万物寻踪', desc: '顺着三条渐进科考线索抽丝剥茧，锁定神秘天体与生命奥秘', count: 6, bossType: 'mist_wisp', bossName: '深海星鲸古王' },
        { name: '深海星鲸古王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极守关 Boss', desc: '终极三阶段决战，打碎背上的雾让星光恢复', count: 10, bossType: 'star_whale', bossName: '深海星鲸古王', isBoss: true }
      ])
    },

    logic: {
      id: 'logic',
      name: '奇巧机关城',
      subtitle: '云端齿轮 · 逻辑密码与算法推演',
      bgArt: 'assets/art/map-logic.jpg',
      stageArt: 'assets/art/stage-logic.jpg',
      icon: 'assets/ui/biome-logic.png',
      themePalette: {
        tintTop: 'rgba(255, 226, 162, 0.10)',
        tintBottom: 'rgba(38, 24, 54, 0.24)',
        skyHighTop: 'rgba(42, 26, 68, 0.48)',
        trailBase: '#EED8AE',
        trailStroke: '#B88438',
        trailGlow: '#FFE28A',
        accent: '#E8B654',
        badgeBg: '#3D2954'
      },
      ambientType: 'clockwork',
      stages: buildTenStages('7', 'logic', [
        { name: '钟塔数独', mode: 'mind', questionStyle: 'sudoku', styleLabel: '机关宫格数独', desc: '钟塔齿轮被迷雾卡住，用严密行列宫数独转动第一枚发条', count: 6, bossType: 'clockwork_gear', bossName: '发条小偶' },
        { name: '齿轮契合', mode: 'match', questionStyle: 'match', styleLabel: '因果星盘共鸣', desc: '找准大小齿轮咬合规律，配对密码线索与算法指令', count: 5, bossType: 'clockwork_gear', bossName: '啮合精灵' },
        { name: '洛书铜盘', mode: 'mind', questionStyle: 'magic_square', styleLabel: '洛书星盘等和阵', desc: '让铜盘每行每列数字之和相等，唤醒机关城能量槽', count: 5, bossType: 'crystal_drake', bossName: '铜盘星灵' },
        { name: '真假守门人', mode: 'quiz', questionStyle: 'judge', styleLabel: '闪电命题辨伪', desc: '两扇城门一真一假，极速识破自相矛盾的伪命题', count: 7, bossType: 'mist_wisp', bossName: '命题幻灵' },
        { name: '卡壳天机偶', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '天机偶核心塞进了错乱指令，三阶段合击重启星核', count: 8, bossType: 'clockwork_gear', bossName: '卡壳天机偶', isBoss: true },
        { name: '天机算格', mode: 'mind', questionStyle: 'calc_cross', styleLabel: '天机算式方格', desc: '横竖六道算术等式联动咬合，破译云端传讯塔的双向算理密码', count: 7, bossType: 'lantern', bossName: '密电小灵' },
        { name: '符文密码锁', mode: 'mind', questionStyle: 'pattern_cipher', styleLabel: '秘卷符文密码阵', desc: '观察序列周期与递进法则，选出缺失阵眼解锁大门', count: 6, bossType: 'clockwork_gear', bossName: '星锁守卫' },
        { name: '指令炼金术', mode: 'spell', questionStyle: 'spell', styleLabel: '算法步骤炼金', desc: '先后次序决定成败，按严谨步骤排列机关运行流程', count: 5, bossType: 'flame_imp', bossName: '流程小灵' },
        { name: '主脑前夜', mode: 'quiz', questionStyle: 'odd_one', styleLabel: '火眼逻辑破妄', desc: '在四面魔镜中一眼揪出违背密码规律或逻辑推论的异类项', count: 6, bossType: 'golem', bossName: '奇巧星核主脑' },
        { name: '奇巧星核主脑', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极守关 Boss', desc: '终极三阶段决战，校准天机星核让机关城永续运转', count: 10, bossType: 'clockwork_gear', bossName: '奇巧星核主脑', isBoss: true }
      ])
    },

    art: {
      id: 'art',
      name: '幻彩音画廊',
      subtitle: '虹桥画境 · 音乐美学与非遗人文',
      bgArt: 'assets/art/map-art.jpg',
      stageArt: 'assets/art/stage-art.jpg',
      icon: 'assets/ui/biome-art.png',
      themePalette: {
        tintTop: 'rgba(255, 214, 242, 0.10)',
        tintBottom: 'rgba(48, 22, 64, 0.24)',
        skyHighTop: 'rgba(56, 24, 82, 0.46)',
        trailBase: '#F8E2F0',
        trailStroke: '#CF7AB6',
        trailGlow: '#FFC2EA',
        accent: '#EC82C8',
        badgeBg: '#562668'
      },
      ambientType: 'gallery',
      stages: buildTenStages('8', 'art', [
        { name: '诗画九宫', mode: 'mind', questionStyle: 'poem_grid', styleLabel: '雅韵诗词九宫', desc: '在九宫与十二宫方格字阵中点亮充满画意与音律之美的传世名句', count: 6, bossType: 'prism_muse', bossName: '调色小灵' },
        { name: '琴瑟和鸣', mode: 'match', questionStyle: 'match', styleLabel: '知音星盘共鸣', desc: '聆听八音盒回响，将中外名曲、名画与大师一一共鸣', count: 5, bossType: 'prism_muse', bossName: '弦音小灵' },
        { name: '诗画十字卷', mode: 'mind', questionStyle: 'poem_cross', styleLabel: '诗画十字填字', desc: '横竖交错补全充满画意音律的古诗名句与四字雅词', count: 5, bossType: 'lantern', bossName: '织锦仙灵' },
        { name: '幻音迷廊', mode: 'quiz', questionStyle: 'judge', styleLabel: '艺术常识辨伪', desc: '走音的回声混在廊间，极速分辨乐器与非遗真伪', count: 7, bossType: 'mist_wisp', bossName: '走音雾灵' },
        { name: '断弦琉璃兽', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '琉璃琴弦被浓雾缠紧，三阶段合击帮它奏响清音', count: 8, bossType: 'prism_muse', bossName: '断弦琉璃兽', isBoss: true },
        { name: '非遗匠心', mode: 'quiz', questionStyle: 'cloze', styleLabel: '人文秘卷填空', desc: '从青花瓷到皮影戏，补全流传千年的中华匠心密码', count: 7, bossType: 'golem', bossName: '青花瓷灵' },
        { name: '色彩韵律阵', mode: 'mind', questionStyle: 'pattern_cipher', styleLabel: '幻彩韵律密码阵', desc: '色彩与节拍皆有章法，推演规律补全缺失的琉璃花窗', count: 6, bossType: 'prism_muse', bossName: '花窗精灵' },
        { name: '丹青调色炉', mode: 'spell', questionStyle: 'spell', styleLabel: '美学非遗炼金', desc: '调配三原色与传统非遗工序魔药，在坩埚中重现东方雅韵', count: 5, bossType: 'star_whale', bossName: '和弦回音' },
        { name: '仙灵前夜', mode: 'quiz', questionStyle: 'sort', styleLabel: '星轨美学连珠', desc: '按音阶高低、非遗烧造工序与艺术史脉络依次点亮星轨', count: 6, bossType: 'crystal_drake', bossName: '天籁虹彩仙王' },
        { name: '天籁虹彩仙王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极守关 Boss', desc: '终极三阶段决战，拂去画廊尘雾让万千色彩重绽光芒', count: 10, bossType: 'prism_muse', bossName: '天籁虹彩仙王', isBoss: true }
      ])
    },

    all: {
      id: 'all',
      name: '万象星坛',
      subtitle: '八界交汇 · 全科贤者圣殿',
      bgArt: 'assets/art/map-all.jpg',
      stageArt: 'assets/art/stage-all.jpg',
      icon: 'assets/ui/biome-all.png',
      themePalette: {
        tintTop: 'rgba(24, 20, 58, 0.14)',
        tintBottom: 'rgba(16, 12, 42, 0.28)',
        skyHighTop: 'rgba(10, 8, 36, 0.56)',
        trailBase: '#F2DFB4',
        trailStroke: '#C89B46',
        trailGlow: '#FFEAA0',
        accent: '#F2C55C',
        badgeBg: '#2A205E'
      },
      ambientType: 'starlight',
      stages: buildTenStages('4', 'all', [
        { name: '星坛诗宫', mode: 'mind', questionStyle: 'poem_grid', styleLabel: '万象诗词九宫', desc: '在九宫或十二宫方格中点字成诗，点亮八界交汇的第一座星坛', count: 6, bossType: 'lantern', bossName: '混雾小灵' },
        { name: '异域十字阵', mode: 'mind', questionStyle: 'word_cross', styleLabel: '英语十字拼词', desc: '开放式横竖交错拼写小写英文核心词，接通八界真言回廊', count: 5, bossType: 'crystal_drake', bossName: '回廊回音' },
        { name: '词与数', mode: 'spell', questionStyle: 'spell', styleLabel: '全科魔药炼金', desc: '词有形数有轨，融汇拼词算式与古诗炼金', count: 5, bossType: 'flame_imp', bossName: '双生小灵' },
        { name: '史与海', mode: 'quiz', questionStyle: 'judge', styleLabel: '全科闪电辨伪', desc: '历史沉在海底星光照得到，跨学科极速辨伪', count: 7, bossType: 'mist_wisp', bossName: '海史雾灵' },
        { name: '混雾八界灵', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '中章守关 Boss', desc: '它把八界混在一起藏起害怕，三阶段合击吐出星核', count: 8, bossType: 'golem', bossName: '混雾八界灵', isBoss: true },
        { name: '博学字格', mode: 'mind', questionStyle: 'idiom_cross', styleLabel: '万象博学字格', desc: '融汇诗词、博物、生活与音画的跨学科四字纵横填字方格', count: 7, bossType: 'star_whale', bossName: '星桥小灵' },
        { name: '万象题阵', mode: 'mind', questionStyle: 'sudoku', styleLabel: '万象符文数独', desc: '先看清规律再落子，挑战全科贤者逻辑数独试炼', count: 6, bossType: 'clockwork_gear', bossName: '题阵守卫' },
        { name: '乾坤算格', mode: 'mind', questionStyle: 'calc_cross', styleLabel: '万象算式方格', desc: '横竖六道等式同时成立，用双向数理方格铸就贤者试炼印', count: 5, bossType: 'prism_muse', bossName: '试炼印灵' },
        { name: '神王前夜', mode: 'quiz', questionStyle: 'variety', styleLabel: '万象百变秘卷', desc: '多选星印、星轨连珠、火眼破妄与三阶寻踪轮番上阵的全能试炼', count: 8, bossType: 'mist_wisp', bossName: '万象星海神王' },
        { name: '万象星海神王', mode: 'quiz', questionStyle: 'boss_gauntlet', styleLabel: '终极全科 Boss', desc: '终极三阶段决战，打碎混雾让八界星轨合一', count: 10, bossType: 'star_whale', bossName: '万象星海神王', isBoss: true }
      ])
    }
  };

  function getRegionCampaign(regionId) {
    return REGION_CAMPAIGNS[regionId] || REGION_CAMPAIGNS.all;
  }

  function getStageConfig(regionId, stageIndex) {
    const campaign = getRegionCampaign(regionId);
    const idx = Math.max(1, Math.floor(Number(stageIndex) || 1));
    if (idx <= campaign.stages.length) {
      return campaign.stages[idx - 1];
    }
    return buildProceduralStage(campaign.id, idx);
  }

  /**
   * 返回秘境地图当前可见的连续延展关卡列表：
   * 始终在玩家当前解锁进度之上自动向前延展 lookahead 关，形成永远看不到尽头的无尽云途！
   */
  function getVisibleStages(regionId, unlockedStage = 1, lookahead = 8) {
    const campaign = getRegionCampaign(regionId);
    const frontier = Math.max(1, Math.floor(Number(unlockedStage) || 1));
    const horizon = Math.max(15, frontier + Math.max(5, lookahead));
    const list = [];
    for (let i = 1; i <= horizon; i++) {
      if (i <= campaign.stages.length) {
        list.push(campaign.stages[i - 1]);
      } else {
        list.push(buildProceduralStage(campaign.id, i));
      }
    }
    return list;
  }

  const exported = {
    REGION_CAMPAIGNS,
    getRegionCampaign,
    getStageConfig,
    getVisibleStages,
    getChapterTitle
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.stageCampaign = exported;
  }
})();
