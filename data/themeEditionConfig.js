/**
 * 双版图视觉与分龄话术体系配置 (themeEditionConfig.js)
 * - storybook: 吉卜力水墨山水手绘绘本版（适合高阶学童，保留唯美奇幻文学修辞）
 * - eggy:      蛋仔派对潮玩糖果乐园版（适合低龄萌娃，全套 Q 弹潮玩视觉 + 零门槛大白话童趣表述）
 * - 支持一键实时热切换，档案进度、星数、金币、装扮与题库 100% 互通共享
 */
(function () {
  const EDITION_META = {
    storybook: {
      id: 'storybook',
      name: '水墨绘本版',
      fullName: '吉卜力水墨绘本版',
      tag: '高阶奇幻',
      recommend: '适合三至九年级 · 唯美山水秘境',
      switchBtnLabel: '蛋仔萌趣版',
      switchShort: '换蛋仔版',
      toastSwitch: '已切换为：水墨绘本版（高阶奇幻秘境风格）'
    },
    eggy: {
      id: 'eggy',
      name: '蛋仔派对版',
      fullName: '蛋仔派对潮玩乐园版',
      tag: '低龄好懂',
      recommend: '适合低龄宝贝 · Q弹乐园简单好懂',
      switchBtnLabel: '水墨绘本版',
      switchShort: '换绘本版',
      toastSwitch: '已切换为：蛋仔派对版（低龄萌趣大白话模式）'
    }
  };

  // 八大主题岛屿在【蛋仔派对版】下的儿童友好命名与色彩主题
  const EGGY_SUBJECTS = {
    all: {
      name: '派对中心岛',
      shortName: '全科欢乐闯',
      biomeName: '彩虹扭蛋派对广场',
      biomeDesc: '八座乐园交汇的巨型扭蛋机广场，各科趣味题目随机抽选',
      worldLabel: '派对中心岛',
      subjectTag: '全科',
      subtitle: '扭蛋广场 · 全科开心大冲关'
    },
    math: {
      name: '数字积木岛',
      shortName: '趣味算一算',
      biomeName: '缤纷数字积木乐园',
      biomeDesc: '搭满彩色数字积木与彩虹滑梯的浮空岛，边玩边学加减乘除与图形',
      worldLabel: '数字积木岛',
      subjectTag: '数学',
      subtitle: '彩色积木 · 趣味数字与图形'
    },
    general: {
      name: '童话故事岛',
      shortName: '开心学语文',
      biomeName: '糖果绘本故事森林',
      biomeDesc: '长满奶油蘑菇的立体故事书小岛，一起读古诗、认汉字、听故事',
      worldLabel: '童话故事岛',
      subjectTag: '语文',
      subtitle: '立体故事书 · 古诗汉字与成语'
    },
    english: {
      name: '欢唱字母岛',
      shortName: '快乐学英语',
      biomeName: '气球字母音乐舞台',
      biomeDesc: '飘满 ABC 彩色气球的派对舞台，大声跟读英语单词和日常对话',
      worldLabel: '欢唱字母岛',
      subjectTag: '英语',
      subtitle: 'ABC舞台 · 快乐单词与开口说'
    },
    life: {
      name: '阳光生活镇',
      shortName: '安全小常识',
      biomeName: '冰淇淋阳光小镇',
      biomeDesc: '有摩天轮与红绿灯广场的温馨小镇，学会安全保护、讲卫生与好习惯',
      worldLabel: '阳光生活镇',
      subjectTag: '生活',
      subtitle: '阳光小镇 · 安全健康与好习惯'
    },
    science: {
      name: '奇妙科学湾',
      shortName: '自然大发现',
      biomeName: '玩具火箭海洋湾',
      biomeDesc: '停着Q萌小火箭与泡泡潜艇的海湾，探索太空星星、动物植物与地球奥秘',
      worldLabel: '奇妙科学湾',
      subjectTag: '科学',
      subtitle: '火箭海湾 · 动物太空与大自然'
    },
    logic: {
      name: '脑力玩具城',
      shortName: '动脑找规律',
      biomeName: '发条积木玩具城堡',
      biomeDesc: '会转动的彩色发条积木城，开动小脑筋找规律、走迷宫、玩推理',
      worldLabel: '脑力玩具城',
      subjectTag: '动脑',
      subtitle: '玩具城堡 · 找规律与聪明推理'
    },
    art: {
      name: '彩虹音画岛',
      shortName: '唱歌与画画',
      biomeName: '钢琴彩虹涂鸦乐园',
      biomeDesc: '踩上去会叮咚响的彩虹琴键桥，认识好听的乐器、漂亮颜色与传统艺术',
      worldLabel: '彩虹音画岛',
      subjectTag: '音画',
      subtitle: '琴键彩虹 · 音乐画画与小艺术'
    }
  };

  // 角色形象双版图映射
  const EGGY_GENDERS = {
    girl: {
      label: '甜心蛋小粉',
      shortLabel: '蛋小粉',
      defaultName: '粉粉',
      desc: '圆滚滚草莓粉Q弹小蛋仔，头顶爱心呆毛与星星糖果棒'
    },
    boy: {
      label: '活力蛋小黄',
      shortLabel: '蛋小黄',
      defaultName: '仔仔',
      desc: '圆滚滚阳光黄Q弹小蛋仔，头戴派对潮帽与闪电星星棒'
    }
  };

  // 年级徽章双版图映射
  const EGGY_AGE_TIERS = {
    junior: {
      badge: '萌新小蛋仔',
      gradeText: '一至二年级 · 开心启蒙派对'
    },
    middle: {
      badge: '活力小蛋仔',
      gradeText: '三至四年级 · 快乐冲关派对'
    },
    upper: {
      badge: '冲关大队长',
      gradeText: '五至六年级 · 聪明脑力派对'
    },
    senior: {
      badge: '超级派对王',
      gradeText: '初中七至九年级 · 巅峰学霸派对'
    }
  };

  // 段位头衔映射（Lv.1 ~ Lv.10）
  const EGGY_RANK_TITLES = {
    1: '新手小萌蛋',
    2: '快乐跳跳蛋',
    3: '聪明机灵蛋',
    4: '彩虹糖果蛋',
    5: '派对小达人',
    6: '闪亮智慧星',
    7: '闯关小冠军',
    8: '百变潮玩蛋',
    9: '无敌冲关王',
    10: '超级派对星神'
  };

  // 成就奖章低龄好懂映射
  const EGGY_ACHIEVEMENTS = {
    first_win: {
      title: '第一次过关',
      desc: '完成第 1 场蛋仔闯关游戏',
      story: '噗通一声跳上彩虹赛道，你笑着答对了第一组题目，五彩礼花在头顶炸开——快乐派对正式开始啦！'
    },
    combo_5: {
      title: '五连全答对',
      desc: '一局里连续答对 5 道题不出错',
      story: '啪啪啪连续五题全对！小蛋仔开心得原地蹦高转圈，连旁边的啾啾小黄鸡都拍着翅膀给你鼓掌！'
    },
    all_rounder: {
      title: '全能小蛋仔',
      desc: '在至少 4 座不同乐园岛各答对 3 题',
      story: '积木岛的滑梯、故事岛的蘑菇、字母岛的气球都留下了你的脚印，不挑食、爱动脑的小蛋仔最棒啦！'
    },
    mistake_slayer: {
      title: '错题小克星',
      desc: '在错题屋里把做错过的题目重新答对',
      story: '遇到做错过的题一点也不怕，你勇敢地回到错题屋把小泡泡全都变没啦，真是爱动脑筋的好宝贝！'
    },
    star_20: {
      title: '二十颗星星',
      desc: '累计收集 20 颗过关金星星',
      story: '二十颗亮晶晶的大星星装满小背包，走起路来叮当响，每一颗都是你认真思考得来的小奖品！'
    },
    senior_clear: {
      title: '高难大挑战',
      desc: '在初中最高难度下成功过关',
      story: '面对最难的学霸关卡，你也稳稳拿下了胜利，你已经是蛋仔岛上最让人佩服的超级派对王啦！'
    },
    endless_pioneer: {
      title: '冲进无限赛',
      desc: '在任意乐园岛闯过第 10 关进入无限赛道',
      story: '冲过第 10 关的终点彩带后，前方竟然升起了飞向彩虹云朵的无限蹦床赛道，新的惊喜永远玩不完！'
    },
    combo_10: {
      title: '十连超级棒',
      desc: '一局里连续答对 10 道题不出错',
      story: '一口气连对十道题！小蛋仔脚下亮起了双层彩虹光圈，全场都在为你欢呼喝彩！'
    },
    star_60: {
      title: '六十星皇冠',
      desc: '累计收集 60 颗过关金星星',
      story: '六十颗金星星拼成了一顶闪闪发光的派对皇冠，爱学习的小蛋仔每天都在闪闪发光！'
    }
  };

  // 商店分类与道具装扮低龄友好命名
  const EGGY_SHOP_TABS = {
    props: '闯关道具',
    head: '可爱头饰',
    back: '背饰翅膀',
    aura: '棒饰萌宠'
  };

  const EGGY_SHOP_ITEMS = {
    potion_hp: {
      name: '草莓加心奶昔',
      desc: '闯关时点一下，马上补回 +1 颗红心，不怕答错啦'
    },
    shield_charm: {
      name: '泡泡保护罩',
      desc: '闯关时套上彩色保护罩，帮小蛋仔挡住下一次扣心心'
    },
    time_sand: {
      name: '加时小闹钟',
      desc: '闯关时点一下，马上多加 +10 秒思考时间，慢慢想不着急'
    },
    max_hp_upgrade: {
      name: '超级爱心糖',
      desc: '永久让每关红心上限 +1 颗（最多 5 颗心），闯关更安心'
    },
    dress_ears_cat: {
      name: '萌萌小猫耳',
      desc: '会跟着走路一抖一抖的毛绒粉猫耳与小金铃铛'
    },
    dress_crown_star: {
      name: '派对小皇冠',
      desc: '镶着彩色糖果宝石的金色小皇冠，戴在蛋仔头顶超神气'
    },
    dress_halo_moon: {
      name: '月亮小光环',
      desc: '飘在头顶发光的弯弯小月亮与一闪一闪小星星'
    },
    dress_glasses_scholar: {
      name: '聪明圆眼镜',
      desc: '圆溜溜的金边小博士眼镜，戴上就是最聪明的学霸蛋'
    },
    dress_mask_star: {
      name: '蝴蝶小面具',
      desc: '亮晶晶的彩色蝴蝶眼罩，参加化装舞会超好看'
    },
    dress_cape_emerald: {
      name: '薄荷小披风',
      desc: '清爽薄荷绿小超人披风，跑起来随风飘呀飘'
    },
    dress_cape_royal: {
      name: '冠军红披风',
      desc: '印着金色星星的红色冠军大披风，威风凛凛'
    },
    dress_wings_aurora: {
      name: '彩虹小翅膀',
      desc: '透明发光的彩虹精灵小翅膀，跳起来还会轻轻扇动哦'
    },
    dress_astro_ring: {
      name: '旋转星星圈',
      desc: '漂浮在背后的金色旋转星星呼啦圈，超酷炫'
    },
    dress_staff_phoenix: {
      name: '金色翅膀棒饰',
      desc: '给手里的星星棒装上金色小翅膀和旋转大宝石'
    },
    dress_pet_star: {
      name: '跟飞小汤圆',
      desc: '软乎乎发光的小团子萌宠，一路飞在身边陪你闯关'
    },
    trail_cyan: {
      name: '苏打蓝拖尾',
      desc: '跑动和跳跃时脚下冒出清爽苏打蓝泡泡星光'
    },
    trail_sakura: {
      name: '草莓粉拖尾',
      desc: '跑动和跳跃时脚下飘出甜甜的粉色花瓣与小星星'
    },
    trail_violet: {
      name: '葡萄紫拖尾',
      desc: '跑动和跳跃时脚下拖出梦幻的紫色彩虹星光'
    }
  };

  // 捣蛋鬼图鉴（原怪兽图鉴）低龄友好描述
  const EGGY_MONSTERS = {
    lantern: {
      name: '跳跳小灯笼',
      title: '字母岛小捣蛋',
      desc: '喜欢提着小灯笼出英语题考大家，答对了它就会开心鼓掌。',
      weakness: '小妙招：看清楚题目里的单词意思，连着答对就能赢过它！'
    },
    golem: {
      name: '积木大块头',
      title: '故事岛守门员',
      desc: '用彩色大积木搭成的憨憨大块头，最喜欢认真读题的小朋友。',
      weakness: '小妙招：题目长也别着急，找到关键的字就能敲开它的积木盾！'
    },
    crystal_drake: {
      name: '彩虹泡泡龙',
      title: '数字岛飞行员',
      desc: '长着透明彩虹翅膀的可爱小飞龙，最爱和小朋友玩算术游戏。',
      weakness: '小妙招：算术题仔细数一数，连对 3 题就能让它乖乖认输！'
    },
    mist_wisp: {
      name: '棉花糖噗噗',
      title: '爱出对错题的小淘气',
      desc: '软绵绵像棉花糖一样的小家伙，爱出对错判断题逗你玩。',
      weakness: '小妙招：先想一想平时是不是这样，别被它的小玩笑骗到啦！'
    },
    flame_imp: {
      name: '暖暖小太阳',
      title: '生活镇热心肠',
      desc: '蹦蹦跳跳的橙色小团子，专门考大家安全与讲卫生小常识。',
      weakness: '小妙招：记住安全好习惯（过马路看灯、勤洗手），轻松拿满分！'
    },
    star_whale: {
      name: '云朵小蓝鲸',
      title: '科学湾大宝贝',
      desc: '背着亮晶晶小星星在云朵里游泳的蓝鲸鱼，肚子装满科学小秘密。',
      weakness: '小妙招：多留意大自然和动物小知识，小蓝鲸就会送你大星星！'
    },
    clockwork_gear: {
      name: '发条小机器人',
      title: '玩具城小队长',
      desc: '拧上发条就会滴答滴答走路的玩具机器人，最爱找规律游戏。',
      weakness: '小妙招：先看前面几个图形或数字怎么变，顺着规律就能猜出来！'
    },
    prism_muse: {
      name: '音乐小布丁',
      title: '音画岛小歌手',
      desc: '会跟着音乐晃来晃去的彩虹果冻小精灵，喜欢爱唱歌画画的孩子。',
      weakness: '小妙招：想想学过的乐器声音和漂亮颜色，马上就能选对啦！'
    }
  };

  // 题型标签低龄大白话映射
  const EGGY_QUESTION_TYPES = {
    choice: '选出正确答案',
    judge: '判断对还是错',
    cloze: '选词填进空格',
    multi: '选出所有对的',
    sort: '按顺序排排队',
    odd_one: '找出不一样',
    riddle: '看提示猜一猜',
    classify: '分分类装进盒',
    match: '双双配对消消乐',
    spell: '彩虹糖果拼拼乐',
    boss_gauntlet: '守关大队长挑战',
    sudoku: '趣味数字方格',
    alpha_sudoku: '趣味字母方格',
    word_cross: '英文填字积木',
    word_search: '方格找找单词',
    poem_cross: '古诗填字游戏',
    poem_grid: '点字连成古诗',
    idiom_cross: '开心四字填词',
    calc_cross: '横竖算术方格',
    schulte: '按顺序找数字',
    twenty_four: '数字凑数游戏',
    star_maze: '小蛋仔走迷宫',
    memory_flip: '翻牌找找同款',
    pattern_cipher: '图形找找规律',
    memory_matrix: '记住发光格子',
    magic_square: '九宫格凑等和'
  };

  /**
   * 有序词组翻译表（仅用于 UI 界面文案、关卡说明、反馈提示，绝不触碰题目本身题干与选项！）
   * 长词优先匹配，彻底把晦涩古风/玄幻词替换成低龄宝贝一听就懂的蛋仔乐园话术
   */
  const PHRASE_PAIRS = [
    ['魔导学堂 · 入学缔约星卷', '蛋仔派对岛 · 快乐报到卡'],
    ['小法师档案 · 形象与年级', '小蛋仔档案 · 换形象与年级'],
    ['选择你的小法师形象与所在年级（默认小女孩）', '选一个喜欢的小蛋仔和年级吧（随时都能换哦）'],
    ['缔结契约 · 踏入奇幻大陆', '开心出发 · 冲向蛋仔派对岛'],
    ['保存小法师档案', '保存小蛋仔档案'],
    ['学徒名讳', '蛋仔昵称'],
    ['修改名讳', '改个名字'],
    ['魔法秘宝与角色装扮坊', '蛋仔道具与潮玩换装屋'],
    ['进入秘境地图', '出发去闯关'],
    ['返回秘境地图', '回到关卡地图'],
    ['返回奇幻大陆', '回到派对大地图'],
    ['无尽云途开启 · 星渊远征无上限', '无限冲关赛开启 · 越闯越开心'],
    ['无尽云途', '无限冲关赛'],
    ['星渊远征', '快乐大冲关'],
    ['每日星辉委托', '今日快乐小任务'],
    ['今日星辉委托（随缘小目标）', '今日蛋仔小任务（轻松小目标）'],
    ['星辉委托完成', '蛋仔小任务完成'],
    ['星辉委托', '快乐小任务'],
    ['迷雾小精灵净化', '错题泡泡大扫除'],
    ['净化小远征 · 3题 · 免体力', '错题大扫除 · 3题 · 免体力'],
    ['净化小远征完成！', '错题大扫除完成啦！'],
    ['净化小远征', '错题大扫除'],
    ['翻翻错题手札', '去错题屋看看'],
    ['去错题手札', '去错题屋'],
    ['魔导错题手札', '蛋仔错题屋'],
    ['错题手札', '错题屋'],
    ['真言手札帽饰与杖辉', '错题屋奖励帽饰与棒棒光效'],
    ['火漆勋章陈列墙（点击查看日期与故事）', '闪亮奖章展示架（点一点看故事）'],
    ['火漆勋章', '闪亮奖章'],
    ['秘境怪兽图鉴', '派对捣蛋鬼图鉴'],
    ['未知秘境怪兽', '还没遇到的捣蛋鬼'],
    ['怪兽图鉴', '捣蛋鬼图鉴'],
    ['封印前故事', '小伙伴故事'],
    ['封印前身份', '原本的身份'],
    ['护眼防沉迷 · 休息时刻', '小蛋仔护眼时间 · 歇一歇眼睛吧'],
    ['家长小站 · 护眼与学情', '家长中心 · 护眼时间与学习报告'],
    ['今日学情简报', '今日宝贝学习报告'],
    ['魔导学徒营地', '蛋仔快乐小屋'],
    ['回树屋', '回小屋'],
    ['点小法师转圈互动', '点小蛋仔转圈圈'],
    ['点小法师转圈预览', '点小蛋仔转圈看看'],
    ['已切换小法师形象！', '已换好小蛋仔形象啦！'],
    ['秘境音律已开启', '派对音乐打开啦'],
    ['秘境音律已静音', '派对音乐已静音'],
    ['迷路灯笼精 · 绕路小事件', '迷路小蛋仔 · 顺路帮帮忙'],
    ['已经帮这只小灯笼精指过路啦！', '已经帮过这只小蛋仔指路啦！'],
    ['小灯笼精自己找到路飞走啦~', '小蛋仔自己找到路跑走啦~'],
    ['迷路灯笼精', '迷路小蛋仔'],
    ['灯笼精', '小蛋仔'],
    ['已引路', '已帮忙'],
    ['直行不绕路', '先不帮，直接闯关'],
    ['图标图例：魔杖·问答战  |  星盘·配对  |  坩埚·炼金  |  方格·思维阵', '玩法图标：答题PK  |  双双配对  |  糖果拼词  |  趣味方格'],
    ['定位前沿', '跳到最新关'],
    ['方格题阵', '趣味方格'],
    ['开启方格', '开始玩'],
    ['道具坊·体力', '道具屋·体力'],
    ['装扮坊', '换装屋'],
    ['手札', '错题屋'],
    ['营地', '蛋仔屋'],
    ['委托', '小任务'],
    ['万象星盘', '派对中心岛'],
    ['万象星坛', '派对中心岛'],
    ['数理浮岛', '数字积木岛'],
    ['云梦竹林', '童话故事岛'],
    ['语灵溪谷', '欢唱字母岛'],
    ['生活百科镇', '阳光生活镇'],
    ['星海博物湾', '奇妙科学湾'],
    ['奇巧机关城', '脑力玩具城'],
    ['幻彩音画廊', '彩虹音画岛'],
    ['异域真言', '快乐英语'],
    ['数理几何', '趣味数学'],
    ['语文文史', '开心语文'],
    ['逻辑推演', '动脑闯关'],
    ['音乐美学', '唱歌画画'],
    ['万象全科', '全科闯关'],
    ['破障四选一', '选出正确答案'],
    ['闪电真伪辨识', '判断对还是错'],
    ['闪电算理辨伪', '算式对错快快猜'],
    ['文史典故辨伪', '故事对错快快猜'],
    ['生活误区辨伪', '常识对错快快猜'],
    ['极速真伪审判', '快速判断对错'],
    ['情景秘卷填空', '选词填进空格'],
    ['数列缺项填空', '找规律填数字'],
    ['生活秘卷填空', '生活常识填空'],
    ['星渊秘卷填空', '选词填进空格'],
    ['多选星印共鸣', '选出所有对的'],
    ['苍穹多选星印', '选出所有对的'],
    ['星轨连珠排序', '按顺序排排队'],
    ['星轨诗史连珠', '按顺序排排坐'],
    ['无尽星轨连珠', '按顺序排排队'],
    ['火眼破妄找茬', '找出不一样'],
    ['火眼语法破妄', '找出不一样'],
    ['天穹火眼破妄', '找出不一样'],
    ['三阶线索寻踪', '看提示猜答案'],
    ['三阶名士寻踪', '看提示猜人物'],
    ['星渊三阶寻踪', '看提示猜答案'],
    ['双匣知识归类', '分分类装进盒'],
    ['双匣安全归类', '分分类装进盒'],
    ['苍穹双匣归类', '分分类装进盒'],
    ['异域星盘共鸣', '中英双双配对'],
    ['算理星盘共鸣', '算式双双配对'],
    ['诗句星盘共鸣', '古诗上下句配对'],
    ['常识星盘共鸣', '生活常识配对'],
    ['天穹星盘共鸣', '双双配对消消乐'],
    ['星盘共鸣阵', '双双配对派对'],
    ['星盘共鸣', '双双配对'],
    ['进阶连词炼金', '连词成句拼拼乐'],
    ['公式数列炼金', '算式排排拼拼乐'],
    ['诗词成语炼金', '古诗成语拼拼乐'],
    ['安全口诀炼金', '安全口诀拼拼乐'],
    ['云端坩埚炼金', '彩虹糖果拼拼乐'],
    ['树屋炼金台', '彩虹糖果甜品屋'],
    ['中章守关 Boss', '半程守关大队长'],
    ['终极守关 Boss', '终极守关大魔王'],
    ['星渊魔王决战', '超级大魔王挑战'],
    ['云途领主试炼', '守关大队长挑战'],
    ['挑战 Boss', '挑战大队长'],
    ['破障(免)', '提示(免)'],
    ['破障(15)', '提示(15)'],
    ['星轨(10)', '找一对(10)'],
    ['提示 10晶', '提示(10币)'],
    ['凝印施法', '选好啦，确定'],
    ['凝轨施法', '排好啦，确定'],
    ['归匣完毕 · 选好啦，确定', '分好啦 · 确定答案'],
    ['归匣完毕 · 凝印施法', '分好啦 · 确定答案'],
    ['归匣施法', '分好啦，确定'],
    ['未归匣 · 点此放入', '还没放 · 点我装盒'],
    ['点亮入轨', '点我排队'],
    ['误选伪印', '选错啦'],
    ['漏选正解', '漏选啦'],
    ['正解命中', '选对啦'],
    ['破障命中：', '答对啦！真棒：'],
    ['迷雾缠杖，记一记正解', '没关系，正确答案是'],
    ['迷雾变浓了，正解是', '时间到啦，正确答案是'],
    ['迷雾封印中（早破有加分，点右上可揭晓）', '提示藏起来啦（越早猜对分越高，点右上翻开）'],
    ['迷雾缓缓散开中...（轻触可拨开）', '泡泡云飘过来啦...（点一下就能拨开）'],
    ['迷雾正在散开...（轻触可拨开）', '泡泡云飘过来啦...（点一下就能拨开）'],
    ['迷雾缓缓散开中...', '泡泡云马上散开哦...'],
    ['迷雾天气', '泡泡云朵'],
    ['星辉祝福', '幸运爱心保护'],
    ['怪兽弱点', '捣蛋鬼破绽'],
    ['星辉宝箱加分中', '派对礼盒双倍加分'],
    ['来破除我的迷雾秘卷吧！', '来试试能不能答对我的派对考题吧！'],
    ['点我可获得时光庇护哦~', '点我可以多加思考时间哦~'],
    ['点击或将魔药瓶拖入上方坩埚', '点一点糖果瓶，或者拖进上面的彩虹甜品锅'],
    ['配方顺序失衡：点上方红槽可单格取出，或点右侧一键重摆', '顺序摆错啦：点上面红格子拿出来，或点右边重排'],
    ['清空重摆', '重新摆'],
    ['下一配方', '下一题'],
    ['查看成果', '看看成绩'],
    ['查看战果', '看看成绩'],
    ['下一卷', '下一题'],
    ['试炼圆满完成！', '闯关大成功！太棒啦！'],
    ['这次迷雾更浓一些', '差一点点就过关啦，加油！'],
    ['魔导资历', '蛋仔成长值'],
    ['帽尖吊坠亮了：晋升', '头顶小呆毛发光啦：升级为'],
    ['收下星辉', '收下奖励'],
    ['真言碎片', '彩虹糖果星'],
    ['光效碎片', '彩虹糖果星'],
    ['迷雾小精灵', '错题小泡泡'],
    ['净化', '扫除'],
    ['火漆封印！', '消灭错题！'],
    ['魔力水晶', '彩虹币'],
    ['水晶', '彩虹币'],
    ['星辉', '星星'],
    ['猫头鹰助教', '啾啾小黄鸡'],
    ['猫头鹰', '啾啾鸡'],
    ['小法师', '小蛋仔'],
    ['魔杖', '星星棒'],
    ['坩埚', '彩虹锅'],
    ['魔药瓶', '糖果瓶'],
    ['魔药', '糖果'],
    ['秘卷', '题目卡'],
    ['古卷', '故事卡'],
    ['真言', '好词'],
    ['伪咒', '小陷阱'],
    ['破障', '闯关'],
    ['吟唱', '答题'],
    ['试炼', '闯关'],
    ['修行', '学习玩耍'],
    ['秘境', '乐园岛'],
    ['奥义', '大招'],
    ['法阵', '光圈'],
    ['甲匣', '1号盒'],
    ['乙匣', '2号盒'],
    ['甲镜 · 辨妄', '1号卡片'],
    ['乙镜 · 辨妄', '2号卡片'],
    ['丙镜 · 辨妄', '3号卡片'],
    ['丁镜 · 辨妄', '4号卡片'],
    ['谜印 · 壹', '1号答案'],
    ['谜印 · 贰', '2号答案'],
    ['谜印 · 叁', '3号答案'],
    ['谜印 · 肆', '4号答案'],
    ['第一阶段 · 破盾', '第1步 · 敲开保护罩'],
    ['第二阶段 · 封印', '第2步 · 填词补空格'],
    ['第三阶段 · 合击', '第3步 · 快乐放大招'],
    ['补卷!', '填词!'],
    ['碎盾!', '破罩!'],
    ['1.破盾', '1.破罩'],
    ['2.封印', '2.填词'],
    ['3.合击', '3.大招'],
    ['铭记星石', '记住发光格'],
    ['还原星石', '点出刚才的格子'],
    ['洛书等和目标', '九宫格相加目标'],
    ['剩余阵眼', '还剩空格'],
    ['符文破译', '图形找规律'],
    ['选出第 6 枚阵眼', '选出第 6 个正确图案'],
    ['铭记牌面', '快记住卡片'],
    ['免伤探索剩余', '免费翻错还剩'],
    ['星钥收集', '收集小钥匙'],
    ['传送门已开启！快前往右下角【终】', '出口大门开啦！快走到右下角【终】'],
    ['首行真言', '第一行单词'],
    ['五言九宫', '五字古诗格'],
    ['七言十二宫', '七字古诗格'],
    ['正解', '正确答案']
  ];

  function normalizeStyle(style) {
    return style === 'eggy' ? 'eggy' : 'storybook';
  }

  function getEditionMeta(style) {
    return EDITION_META[normalizeStyle(style)];
  }

  function translateText(text, style) {
    const s = String(text == null ? '' : text);
    if (!s || normalizeStyle(style) !== 'eggy') return s;
    let out = s;
    for (let i = 0; i < PHRASE_PAIRS.length; i++) {
      const from = PHRASE_PAIRS[i][0];
      if (out.indexOf(from) !== -1) {
        out = out.split(from).join(PHRASE_PAIRS[i][1]);
      }
    }
    // 将「第X/Y卷」替换为「第X/Y题」
    out = out.replace(/第(\s*\d+\s*\/\s*\d+\s*)卷/g, '第$1题');
    out = out.replace(/第(\s*\d+\s*)卷/g, '第$1题');
    out = out.replace(/配方(\s*\d+\s*\/\s*\d+)/g, '拼拼乐$1');
    out = out.replace(/共鸣(\s*\d+\s*\/\s*\d+)/g, '配对$1');
    return out;
  }

  function getSubjectCopy(subjectId, baseMeta, style) {
    const base = baseMeta || { id: subjectId, name: '派对中心岛', shortName: '全科' };
    if (normalizeStyle(style) !== 'eggy') return base;
    const eg = EGGY_SUBJECTS[subjectId] || EGGY_SUBJECTS.all;
    return {
      ...base,
      name: eg.name,
      shortName: eg.shortName,
      biomeName: eg.biomeName,
      biomeDesc: eg.biomeDesc,
      worldLabel: eg.worldLabel,
      subjectTag: eg.subjectTag,
      subtitle: eg.subtitle
    };
  }

  function getGenderCopy(genderId, baseMeta, style) {
    if (normalizeStyle(style) !== 'eggy') return baseMeta;
    const eg = EGGY_GENDERS[genderId === 'boy' ? 'boy' : 'girl'];
    return {
      ...baseMeta,
      label: eg.label,
      shortLabel: eg.shortLabel,
      defaultName: eg.defaultName,
      desc: eg.desc
    };
  }

  function getAgeTierCopy(ageTierId, baseMeta, style) {
    if (normalizeStyle(style) !== 'eggy') return baseMeta;
    const eg = EGGY_AGE_TIERS[ageTierId] || EGGY_AGE_TIERS.junior;
    return {
      ...baseMeta,
      badge: eg.badge,
      gradeText: eg.gradeText
    };
  }

  function getRankTitle(level, fallbackTitle, style) {
    if (normalizeStyle(style) !== 'eggy') return fallbackTitle;
    return EGGY_RANK_TITLES[level] || fallbackTitle;
  }

  function getAchievementCopy(ach, style) {
    if (!ach || normalizeStyle(style) !== 'eggy') return ach;
    const eg = EGGY_ACHIEVEMENTS[ach.id];
    if (!eg) return ach;
    return {
      ...ach,
      title: eg.title,
      desc: eg.desc,
      eggyStory: eg.story
    };
  }

  function getShopTabLabel(tabId, fallbackLabel, style) {
    if (normalizeStyle(style) !== 'eggy') return fallbackLabel;
    return EGGY_SHOP_TABS[tabId] || fallbackLabel;
  }

  function getShopItemCopy(item, style) {
    if (!item || normalizeStyle(style) !== 'eggy') return item;
    const eg = EGGY_SHOP_ITEMS[item.id];
    if (!eg) return item;
    return {
      ...item,
      name: eg.name,
      desc: eg.desc
    };
  }

  function getMonsterCopy(mon, style) {
    if (!mon || normalizeStyle(style) !== 'eggy') return mon;
    const eg = EGGY_MONSTERS[mon.id];
    if (!eg) return mon;
    return {
      ...mon,
      name: eg.name,
      title: eg.title,
      desc: eg.desc,
      weaknessTip: eg.weakness
    };
  }

  function getQuestionTypeLabel(qType, fallbackLabel, style) {
    if (normalizeStyle(style) !== 'eggy') return fallbackLabel;
    return EGGY_QUESTION_TYPES[qType] || translateText(fallbackLabel, 'eggy');
  }

  const exported = {
    EDITION_META,
    EGGY_SUBJECTS,
    EGGY_GENDERS,
    EGGY_AGE_TIERS,
    EGGY_RANK_TITLES,
    EGGY_ACHIEVEMENTS,
    EGGY_SHOP_TABS,
    EGGY_SHOP_ITEMS,
    EGGY_MONSTERS,
    EGGY_QUESTION_TYPES,
    normalizeStyle,
    getEditionMeta,
    translateText,
    getSubjectCopy,
    getGenderCopy,
    getAgeTierCopy,
    getRankTitle,
    getAchievementCopy,
    getShopTabLabel,
    getShopItemCopy,
    getMonsterCopy,
    getQuestionTypeLabel
  };

  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.themeEditionConfig = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
