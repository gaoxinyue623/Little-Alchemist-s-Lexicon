/**
 * 大世界探索配置 (worldExploreConfig.js)
 * - 可点击装饰物（童谣 / 知识点）、每日迷雾小径候选点、秘境"今日高光"、奖励数值
 * - 所有随机均以"日期 + 用途盐值"做种子：同一天无论刷新多少次结果完全一致，避免刷奖励
 * - 低龄段（junior）：图片 + 语音 + 极短字幕；中高龄段：短文字
 */
(function () {
  const EXPLORE = {
    // 迷雾小径奖励：只发星辉碎片，不发体力；每天仅 1 次
    fogReward: { correct: 3, tryAgain: 1 },

    texts: {
      fogTag: '迷雾小径',
      fogDoneTag: '已探索',
      fogSubtitle: '1 道轻量谜题 · 不消耗体力',
      fogDoneToast: '今日迷雾小径已探索，明天会出现在新的地方',
      fogCorrect: '迷雾散开了！获得 {n} 枚星辉碎片',
      fogWrong: '迷雾里也有收获，获得 {n} 枚星辉碎片',
      fogTotal: '已收集星辉碎片 {total} 枚',
      fogClose: '收下星辉',
      fogLater: '稍后再来',
      highlightPrefix: '今日高光：'
    },

    // 可点击装饰物（非关卡）。rx/ry 为原画归一化坐标；stand 为小法师跑到的站位偏移
    decorations: [
      {
        id: 'waterfall', rx: 0.54, ry: 0.25, icon: 'assets/ui/potion-blue.png',
        junior: [
          { caption: '哗啦啦', voice: '小瀑布，哗啦啦，唱着歌儿去安家' },
          { caption: '水往低处流', voice: '水总是往低处流哦' }
        ],
        middle: ['小瀑布哗啦啦，唱着歌儿去安家。', '水往低处流，是因为地球引力。'],
        senior: ['落差越大，瀑布水流的能量越强。', '世界最高的瀑布是委内瑞拉的安赫尔瀑布。']
      },
      {
        id: 'bamboo', rx: 0.14, ry: 0.37, icon: 'assets/ui/biome-general.png',
        junior: [
          { caption: '竹子节节高', voice: '小竹子，节节高，一天能长好几十厘米' },
          { caption: '咬定青山', voice: '咬定青山不放松，立根原在破岩中' }
        ],
        middle: ['咬定青山不放松，立根原在破岩中。', '竹子其实是禾本科植物，不是树。'],
        senior: ['"咬定青山不放松"出自郑板桥《竹石》。', '竹子开花后，常会成片枯萎。']
      },
      {
        id: 'bamboo_bridge', rx: 0.39, ry: 0.47, icon: 'assets/ui/quill-scroll.png',
        junior: [
          { caption: '过小桥', voice: '小小桥，弯弯腰，小法师走过笑一笑' },
          { caption: '小桥流水', voice: '小桥流水人家' }
        ],
        middle: ['枯藤老树昏鸦，小桥流水人家。', '赵州桥是现存最早的石拱桥之一。'],
        senior: ['拱桥把压力分散到两端桥墩，更稳固。', '"小桥流水人家"出自《天净沙·秋思》。']
      },
      {
        id: 'leaf_bridge', rx: 0.34, ry: 0.60, icon: 'assets/ui/rune-tile-2.png',
        junior: [
          { caption: '落叶飘飘', voice: '秋风吹，叶儿飘，像一只只小蝴蝶' },
          { caption: '过桥靠右', voice: '过桥要靠右边走，不追跑打闹' }
        ],
        middle: ['停车坐爱枫林晚，霜叶红于二月花。', '秋天叶子变黄，是因为叶绿素减少了。'],
        senior: ['枫叶变红与花青素增多有关。', '过桥靠右行，不在桥上追跑打闹。']
      },
      {
        id: 'cottage', rx: 0.755, ry: 0.655, icon: 'assets/ui/mode-cauldron.png',
        junior: [
          { caption: '炊烟袅袅', voice: '小木屋，冒炊烟，晚饭香香在里面' },
          { caption: '关好燃气', voice: '做完饭，要记得关好燃气哦' }
        ],
        middle: ['做完饭后，要记得关好燃气阀门。', '炊烟往上飘，因为热空气比冷空气轻。'],
        senior: ['热空气密度小而上升，这就是对流。', '燃气泄漏时先开窗通风，不能开关电器。']
      },
      {
        id: 'creek', rx: 0.50, ry: 0.80, icon: 'assets/ui/mana-crystal.png',
        junior: [
          { caption: '小溪叮咚', voice: '小溪水，叮咚咚，流到大海去做工' },
          { caption: 'water 水', voice: '水的英文是 water' }
        ],
        middle: ['溪水流进江河，江河最终汇入大海。', 'water 是水，river 是河流。'],
        senior: ['地球表面约 71% 被水覆盖。', '水有三态：固态、液态、气态。']
      },
      {
        id: 'birds', rx: 0.30, ry: 0.11, icon: 'assets/ui/cloud-spirit.png',
        junior: [
          { caption: '小鸟飞飞', voice: '小鸟小鸟飞呀飞，飞过山头看太阳' },
          { caption: '两个黄鹂', voice: '两个黄鹂鸣翠柳，一行白鹭上青天' }
        ],
        middle: ['两个黄鹂鸣翠柳，一行白鹭上青天。', '候鸟每年会随季节迁徙。'],
        senior: ['鸟类骨骼中空，可以减轻飞行重量。', '北极燕鸥是迁徙距离最远的鸟。']
      },
      {
        id: 'sea', rx: 0.88, ry: 0.40, icon: 'assets/ui/star-gem.png',
        junior: [
          { caption: '亮晶晶', voice: '一闪一闪亮晶晶，满天都是小星星' },
          { caption: '北斗七星', voice: '北斗七星像一把大勺子' }
        ],
        middle: ['北斗七星像一把勺子。', '太阳是离地球最近的恒星。'],
        senior: ['光年是距离单位，不是时间单位。', '月球不发光，反射的是太阳光。']
      }
    ],

    // 每日迷雾小径候选点（每天按日期种子挑选 1 处）
    fogSpots: [
      { id: 'fog_bamboo', rx: 0.16, ry: 0.52, subject: 'general', name: '竹林迷雾小径' },
      { id: 'fog_creek', rx: 0.62, ry: 0.86, subject: 'english', name: '溪谷迷雾小径' },
      { id: 'fog_cloud', rx: 0.66, ry: 0.18, subject: 'math', name: '云海迷雾小径' },
      { id: 'fog_town', rx: 0.12, ry: 0.80, subject: 'life', name: '集市迷雾小径' },
      { id: 'fog_coast', rx: 0.90, ry: 0.55, subject: 'science', name: '海岸迷雾小径' },
      { id: 'fog_gear', rx: 0.33, ry: 0.27, subject: 'logic', name: '钟塔迷雾小径' },
      { id: 'fog_gallery', rx: 0.84, ry: 0.63, subject: 'art', name: '虹廊迷雾小径' }
    ],

    // 秘境今日高光（{spark}：小女巫=星露，小男巫=星尘）
    // fx: 'comboEasy' 表示当日该秘境水墨吟唱战中连击法阵 2 连即点亮第二环（纯视觉，不改数值）
    highlights: {
      english: [
        { text: '语灵溪谷今日多雾，连击更容易触发{spark}特效', fx: 'comboEasy' },
        { text: '语灵溪谷今日灯火通明，适合大声读单词' }
      ],
      math: [
        { text: '数理浮岛今日晴朗，飞瀑边的符文格外明亮' },
        { text: '数理浮岛今日起风，连击更容易点亮法阵', fx: 'comboEasy' }
      ],
      general: [
        { text: '云梦竹林今日微雨，适合吟诵一首古诗' },
        { text: '云梦竹林竹影摇曳，连击更容易触发{spark}特效', fx: 'comboEasy' }
      ],
      life: [
        { text: '生活百科镇今日赶集，留意安全小贴士' },
        { text: '生活百科镇今日暖阳，连击更容易点亮法阵', fx: 'comboEasy' }
      ],
      science: [
        { text: '星海博物湾今夜星光璀璨，适合认识星座' },
        { text: '星海博物湾潮汐涌动，连击更容易触发{spark}特效', fx: 'comboEasy' }
      ],
      logic: [
        { text: '奇巧机关城发条轻鸣，逻辑推演灵感倍增', fx: 'comboEasy' },
        { text: '奇巧机关城钟声清脆，适合挑战无尽密码阵' }
      ],
      art: [
        { text: '幻彩音画廊今日虹光流淌，连击更容易触发{spark}特效', fx: 'comboEasy' },
        { text: '幻彩音画廊琴音悠扬，适合漫步赏画听曲' }
      ],
      all: [
        { text: '万象星坛今日八界交汇，各科秘卷轮流登场' },
        { text: '万象星坛星盘转得快，连击更容易点亮法阵', fx: 'comboEasy' }
      ]
    }
  };

  // ---------- 日期种子随机 ----------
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

  /** 以"日期|盐值"生成可复现的随机函数 */
  function seededRandom(dateKey, salt) {
    return mulberry32(hashString(`${dateKey}|${salt}`));
  }

  /** 当天探索计划（纯函数：同一 dateKey 永远得到同一结果） */
  function getDailyPlan(dateKey) {
    const fogIdx = Math.floor(seededRandom(dateKey, 'fog')() * EXPLORE.fogSpots.length);
    const highlights = {};
    Object.keys(EXPLORE.highlights).forEach((rid) => {
      const list = EXPLORE.highlights[rid];
      highlights[rid] = list[Math.floor(seededRandom(dateKey, `hl:${rid}`)() * list.length)];
    });
    const decoOffsets = {};
    EXPLORE.decorations.forEach((d) => {
      decoOffsets[d.id] = Math.floor(seededRandom(dateKey, `deco:${d.id}`)() * 1000);
    });
    return { dateKey, fogSpot: EXPLORE.fogSpots[fogIdx], highlights, decoOffsets };
  }

  function formatLine(text, vars = {}) {
    return String(text || '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  }

  const exported = { EXPLORE, hashString, seededRandom, getDailyPlan, formatLine };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.worldExploreConfig = exported;
  }
})();
