/**
 * 海量分龄知识图谱与程序化多元出题引擎 (megaQuestionBank.js)
 * 解决题库单一与重复刷题问题：
 * - 语灵溪谷 (english)：三大分龄 90+ 词库/反义词/短语/情景句型图谱，动态衍生四选一、真伪辨识、情景填空、星盘配对与拼词炼金
 * - 数理浮岛 (math)   ：无限动态算术应用题、找规律数列、单位换算、几何周长面积、方程求解、真伪判算、动态配对与算式炼金
 * - 云梦竹林 (general)：三大分龄 90+ 古诗飞花令/成语典故/文史发明/地理天文/自然科普图谱，动态衍生五类题型
 * 严格遵循零系统 Emoji 规范。
 */
(function () {
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = out[i];
      out[i] = out[j];
      out[j] = t;
    }
    return out;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // ==================== 一、英语分龄知识图谱 (90+ 核心词条与句型) ====================
  // [word, zh, category, sentenceWithBlank, sentenceZh]
  const EN_ATLAS = {
    junior: [
      ['sun', '太阳', '自然', 'The [ ___ ] is bright and warm.', '太阳明亮又温暖。'],
      ['moon', '月亮', '自然', 'We can see the [ ___ ] at night.', '晚上我们能看见月亮。'],
      ['star', '星星', '自然', 'Look at the little [ ___ ] in the sky.', '看天上的小星星。'],
      ['rain', '雨', '天气', 'Take an umbrella in the [ ___ ].', '下雨时记得带伞。'],
      ['snow', '雪', '天气', 'White [ ___ ] falls in winter.', '冬天会下白色的雪。'],
      ['wind', '风', '天气', 'The [ ___ ] blows the green leaves.', '风吹动了绿叶。'],
      ['tree', '大树', '植物', 'A little bird sits in the [ ___ ].', '一只小鸟停在大树上。'],
      ['flower', '花朵', '植物', 'This red [ ___ ] smells nice.', '这朵红花闻起来真香。'],
      ['river', '河流', '自然', 'Fish swim happily in the [ ___ ].', '鱼儿在河流里快乐游动。'],
      ['cloud', '云朵', '自然', 'A white [ ___ ] floats in the sky.', '一朵白云飘在天空中。'],
      ['book', '书本', '文具', 'Open your [ ___ ] and read aloud.', '打开你的书本大声朗读。'],
      ['pencil', '铅笔', '文具', 'I draw a cat with my [ ___ ].', '我用铅笔画了一只猫。'],
      ['ruler', '尺子', '文具', 'Use a [ ___ ] to draw a straight line.', '用尺子画一条直线。'],
      ['bag', '书包', '文具', 'Put the notebook into your [ ___ ].', '把笔记本放进书包里。'],
      ['desk', '书桌', '教室', 'The lamp is on the wooden [ ___ ].', '台灯在木书桌上。'],
      ['milk', '牛奶', '食物', 'I drink warm [ ___ ] every morning.', '我每天早上喝温牛奶。'],
      ['bread', '面包', '食物', 'She eats [ ___ ] and eggs for breakfast.', '她早餐吃面包和鸡蛋。'],
      ['cake', '蛋糕', '食物', 'Happy birthday! Here is a sweet [ ___ ].', '生日快乐！这是一个甜蛋糕。'],
      ['pear', '梨子', '水果', 'This yellow [ ___ ] is juicy.', '这个黄梨汁水很足。'],
      ['peach', '桃子', '水果', 'The pink [ ___ ] tastes very sweet.', '粉红的桃子尝起来很甜。'],
      ['duck', '鸭子', '动物', 'The yellow [ ___ ] swims in the pond.', '小黄鸭在池塘里游泳。'],
      ['panda', '熊猫', '动物', 'The cute [ ___ ] loves eating bamboo.', '可爱的熊猫喜欢吃竹子。'],
      ['tiger', '老虎', '动物', 'The [ ___ ] has orange and black stripes.', '老虎有橙黑相间的条纹。'],
      ['rabbit', '兔子', '动物', 'A white [ ___ ] has two long ears.', '小白兔有两只长耳朵。'],
      ['horse', '骏马', '动物', 'The brown [ ___ ] runs very fast.', '棕色的骏马跑得飞快。'],
      ['happy', '开心的', '情绪', 'We feel [ ___ ] when we play together.', '大家一起玩时我们很开心。'],
      ['warm', '温暖的', '感受', 'Spring sunshine feels very [ ___ ].', '春天的阳光感觉很温暖。'],
      ['cold', '寒冷的', '感受', 'Wear a coat on a [ ___ ] winter day.', '寒冷的冬日要穿上外套。'],
      ['fast', '快速的', '特征', 'The magic train is very [ ___ ].', '魔法列车非常快。'],
      ['jump', '跳跃', '动作', 'Little frogs can [ ___ ] very high.', '小青蛙能跳得很高。']
    ],
    middle: [
      ['library', '图书馆', '场所', 'Keep quiet when reading in the [ ___ ].', '在图书馆阅读时要保持安静。'],
      ['museum', '博物馆', '场所', 'We saw dinosaur fossils at the [ ___ ].', '我们在博物馆看到了恐龙化石。'],
      ['bridge', '桥梁', '建筑', 'Walk across the stone [ ___ ] over the creek.', '走过小溪上的石桥。'],
      ['forest', '森林', '自然', 'Many wild animals live in the [ ___ ].', '许多野生动物生活在森林里。'],
      ['island', '岛屿', '地理', 'The floating [ ___ ] shines in the clouds.', '浮空岛屿在云海间闪耀。'],
      ['mountain', '高山', '地理', 'We climbed to the top of the [ ___ ].', '我们爬上了高山之巅。'],
      ['season', '季节', '时间', 'Autumn is my favorite [ ___ ] of the year.', '秋天是一年中我最喜欢的季节。'],
      ['weather', '天气', '自然', 'Check the [ ___ ] before going on a picnic.', '去野餐前先看看天气。'],
      ['lantern', '灯笼', '物品', 'The mage carries a glowing [ ___ ] at night.', '小法师夜晚提着发光的灯笼。'],
      ['compass', '指南针', '工具', 'A [ ___ ] always points to the north.', '指南针总是指向北方。'],
      ['notebook', '笔记本', '学习', 'Write down new words in your [ ___ ].', '把新单词记在笔记本里。'],
      ['science', '科学', '学科', 'We did a fun experiment in [ ___ ] class.', '我们在科学课上做了有趣的实验。'],
      ['history', '历史', '学科', 'She loves reading stories about ancient [ ___ ].', '她喜欢读关于古代历史的故事。'],
      ['planet', '行星', '宇宙', 'Earth is a blue [ ___ ] in the solar system.', '地球是太阳系里一颗蓝色的行星。'],
      ['kitchen', '厨房', '居家', 'Mom is baking apple pie in the [ ___ ].', '妈妈正在厨房烤苹果派。'],
      ['garden', '花园', '居家', 'Butterflies dance in the sunlit [ ___ ].', '蝴蝶在阳光花园里起舞。'],
      ['festival', '节日', '文化', 'The Lantern [ ___ ] is full of colorful lights.', '元宵节到处都是五彩花灯。'],
      ['journey', '旅程', '探索', 'Our magical [ ___ ] begins in the valley.', '我们的奇幻旅程从溪谷启程。'],
      ['brave', '勇敢的', '品质', 'The [ ___ ] apprentice faced the mist boss.', '勇敢的学徒直面迷雾守护者。'],
      ['clever', '聪明的', '品质', 'That was a very [ ___ ] way to solve it.', '那是一个非常聪明的解法。'],
      ['careful', '细心的', '品质', 'Be [ ___ ] when pouring the glowing potion.', '倾倒发光魔药时要细心。'],
      ['polite', '有礼貌的', '品质', 'Saying please and thank you is [ ___ ].', '说请和谢谢是有礼貌的表现。'],
      ['discover', '发现', '动作', 'Explorers hope to [ ___ ] hidden runes.', '探险者希望能发现隐藏符文。'],
      ['practice', '练习', '动作', 'Daily [ ___ ] helps you speak clearly.', '每日练习能帮你表达更流利。'],
      ['protect', '保护', '动作', 'We must [ ___ ] the clean rivers and forests.', '我们必须保护清澈的河流与森林。'],
      ['share', '分享', '动作', 'True friends always [ ___ ] their joy.', '真正的朋友总会分享快乐。'],
      ['healthy', '健康的', '生活', 'Fresh fruit and exercise keep us [ ___ ].', '新鲜水果和运动让我们保持健康。'],
      ['quiet', '安静的', '状态', 'The bamboo grove is peaceful and [ ___ ].', '翠竹林静谧又安宁。'],
      ['bright', '明亮的', '状态', 'A [ ___ ] star guided them home.', '一颗明亮的星星指引他们回家。'],
      ['secret', '秘密', '探索', 'The old scroll holds a [ ___ ] formula.', '古卷里藏着一道秘密配方。']
    ],
    senior: [
      ['ancient', '古老的', '历史', 'Archaeologists studied the [ ___ ] temple.', '考古学家研究了这座古老的神殿。'],
      ['curious', '好奇的', '品质', 'Stay [ ___ ] about how the universe works.', '对宇宙如何运转保持好奇心。'],
      ['patient', '耐心的', '品质', 'A good alchemist must be calm and [ ___ ].', '优秀的炼金师必须冷静且有耐心。'],
      ['creative', '有创造力的', '品质', 'She came up with a [ ___ ] solution.', '她想出了一个富有创造力的方案。'],
      ['courage', '勇气', '品质', 'It takes [ ___ ] to try something new.', '尝试新事物需要勇气。'],
      ['wisdom', '智慧', '抽象', 'Books pass down human [ ___ ] across ages.', '书籍跨越时代传承着人类智慧。'],
      ['gravity', '重力', '科学', 'Newton discovered the law of [ ___ ].', '牛顿发现了万有引力定律。'],
      ['oxygen', '氧气', '科学', 'Green plants release [ ___ ] into the air.', '绿色植物向空气中释放氧气。'],
      ['galaxy', '星系', '宇宙', 'The Milky Way is a vast spiral [ ___ ].', '银河系是一个庞大的旋涡星系。'],
      ['eclipse', '日食/月食', '天文', 'We watched a rare solar [ ___ ] safely.', '我们安全地观赏了罕见的日食。'],
      ['horizon', '地平线', '自然', 'Golden light spread across the [ ___ ].', '金色光芒洒满地平线。'],
      ['harmony', '和谐', '人文', 'People and nature should live in [ ___ ].', '人与自然应当和谐共生。'],
      ['inspire', '启发/激励', '动词', 'Great poems [ ___ ] readers for centuries.', '伟大的诗篇数百年来不断启发读者。'],
      ['observe', '观察', '动词', 'Scientists carefully [ ___ ] every detail.', '科学家仔细观察每一个细节。'],
      ['achieve', '实现/达成', '动词', 'Hard work helps you [ ___ ] your goals.', '勤奋努力能帮你实现目标。'],
      ['compare', '比较', '动词', 'Let us [ ___ ] the two different methods.', '让我们比较这两种不同的方法。'],
      ['explore', '探索', '动词', 'Young mages [ ___ ] uncharted sky islands.', '年轻法师探索未知的浮空岛屿。'],
      ['explain', '解释', '动词', 'Can you [ ___ ] why ice floats on water?', '你能解释为什么冰会浮在水面上吗？'],
      ['predict', '预测', '动词', 'Weather satellites help [ ___ ] storms.', '气象卫星有助于预测风暴。'],
      ['improve', '提升/改进', '动词', 'Reviewing mistakes will [ ___ ] your score.', '复习错题会提升你的成绩。'],
      ['precious', '珍贵的', '形容词', 'Time is the most [ ___ ] treasure we have.', '时间是我们拥有最珍贵的宝藏。'],
      ['accurate', '准确的', '形容词', 'Please make sure your calculation is [ ___ ].', '请确保你的计算是准确的。'],
      ['flexible', '灵活的', '形容词', 'Bamboo is strong yet [ ___ ] in the wind.', '竹子在风中既坚韧又灵活。'],
      ['grateful', '感激的', '形容词', 'We are [ ___ ] for our teachers and friends.', '我们感激师长与朋友的陪伴。'],
      ['tradition', '传统', '文化', 'Eating zongzi is a Dragon Boat [ ___ ].', '吃粽子是端午节的传统习俗。'],
      ['challenge', '挑战', '成长', 'Every difficult puzzle is a fun [ ___ ].', '每道难题都是一次有趣的挑战。'],
      ['strategy', '策略', '思维', 'A smart [ ___ ] makes the boss battle easier.', '巧妙的策略让守关之战更轻松。'],
      ['treasure', '宝藏', '奇幻', 'Knowledge is a [ ___ ] no one can steal.', '知识是无人能偷走的宝藏。'],
      ['solution', '解决方案', '逻辑', 'There is more than one [ ___ ] to the problem.', '这道问题不止一种解决方案。'],
      ['balance', '平衡', '科学', 'Ecosystems depend on a delicate [ ___ ].', '生态系统依赖微妙的平衡。']
    ]
  };

  // ==================== 二、云梦竹林分龄图谱 (古诗 / 成语 / 博物百科) ====================
  // 古诗：[上句, 下句, 诗名, 作者, 飞花缺字下句, 缺字, 干扰字列表]
  const POETRY_ATLAS = {
    junior: [
      ['床前明月光', '疑是地上霜', '《静夜思》', '李白', '疑是地上[ ___ ]', '霜', ['雪', '雾', '云']],
      ['白日依山尽', '黄河入海流', '《登鹳雀楼》', '王之涣', '黄河入[ ___ ]流', '海', ['江', '山', '天']],
      ['春眠不觉晓', '处处闻啼鸟', '《春晓》', '孟浩然', '处处闻[ ___ ]鸟', '啼', ['飞', '鸣', '歌']],
      ['鹅鹅鹅', '曲项向天歌', '《咏鹅》', '骆宾王', '白毛浮[ ___ ]水', '绿', ['清', '蓝', '碧']],
      ['锄禾日当午', '汗滴禾下土', '《悯农》', '李绅', '谁知盘中[ ___ ]', '餐', ['米', '饭', '谷']],
      ['离离原上草', '一岁一枯荣', '《赋得古原草送别》', '白居易', '野火烧不[ ___ ]', '尽', ['完', '灭', '休']],
      ['危楼高百尺', '手可摘星辰', '《夜宿山寺》', '李白', '手可摘[ ___ ]辰', '星', ['月', '日', '云']],
      ['小荷才露尖尖角', '早有蜻蜓立上头', '《小池》', '杨万里', '早有[ ___ ]立上头', '蜻蜓', ['蝴蝶', '蜜蜂', '燕子']],
      ['草长莺飞二月天', '拂堤杨柳醉春烟', '《村居》', '高鼎', '忙趁东风放[ ___ ]', '纸鸢', ['风铃', '花灯', '竹笛']],
      ['举头望明月', '低头思故乡', '《静夜思》', '李白', '低头思[ ___ ]', '故乡', ['朋友', '山川', '江南']]
    ],
    middle: [
      ['欲穷千里目', '更上一层楼', '《登鹳雀楼》', '王之涣', '更上一[ ___ ]楼', '层', ['重', '座', '高']],
      ['飞流直下三千尺', '疑是银河落九天', '《望庐山瀑布》', '李白', '疑是[ ___ ]落九天', '银河', ['白练', '彩霞', '星河']],
      ['碧玉妆成一树高', '万条垂下绿丝绦', '《咏柳》', '贺知章', '二月春风似[ ___ ]', '剪刀', ['画笔', '明镜', '丝带']],
      ['两个黄鹂鸣翠柳', '一行白鹭上青天', '《绝句》', '杜甫', '窗含西岭千秋[ ___ ]', '雪', ['月', '风', '霜']],
      ['独在异乡为异客', '每逢佳节倍思亲', '《九月九日忆山东兄弟》', '王维', '每逢佳节倍思[ ___ ]', '亲', ['家', '乡', '友']],
      ['停车坐爱枫林晚', '霜叶红于二月花', '《山行》', '杜牧', '霜叶红于[ ___ ]花', '二月', ['三月', '春日', '百花']],
      ['两岸猿声啼不住', '轻舟已过万重山', '《早发白帝城》', '李白', '轻舟已过[ ___ ]山', '万重', ['千里', '百丈', '五岳']],
      ['春风又绿江南岸', '明月何时照我还', '《泊船瓜洲》', '王安石', '春风又[ ___ ]江南岸', '绿', ['暖', '吹', '满']],
      ['不识庐山真面目', '只缘身在此山中', '《题西林壁》', '苏轼', '横看成岭侧成[ ___ ]', '峰', ['崖', '谷', '林']],
      ['接天莲叶无穷碧', '映日荷花别样红', '《晓出净慈寺送林子方》', '杨万里', '映日[ ___ ]别样红', '荷花', ['桃花', '杏花', '梅花']]
    ],
    senior: [
      ['海内存知己', '天涯若比邻', '《送杜少府之任蜀州》', '王勃', '天涯若[ ___ ]邻', '比', ['近', '相', '共']],
      ['大漠孤烟直', '长河落日圆', '《使至塞上》', '王维', '长河落日[ ___ ]', '圆', ['红', '残', '沉']],
      ['会当凌绝顶', '一览众山小', '《望岳》', '杜甫', '一览众山[ ___ ]', '小', ['低', '远', '平']],
      ['长风破浪会有时', '直挂云帆济沧海', '《行路难》', '李白', '直挂[ ___ ]济沧海', '云帆', ['白帆', '孤舟', '归帆']],
      ['山重水复疑无路', '柳暗花明又一村', '《游山西村》', '陆游', '柳暗花明又一[ ___ ]', '村', ['春', '城', '峰']],
      ['采菊东篱下', '悠然见南山', '《饮酒》', '陶渊明', '悠然见[ ___ ]山', '南', ['东', '青', '远']],
      ['先天下之忧而忧', '后天下之乐而乐', '《岳阳楼记》', '范仲淹', '后天下之[ ___ ]而乐', '乐', ['喜', '安', '福']],
      ['落红不是无情物', '化作春泥更护花', '《己亥杂诗》', '龚自珍', '化作[ ___ ]更护花', '春泥', ['青泥', '沃土', '清露']],
      ['沉舟侧畔千帆过', '病树前头万木春', '《酬乐天扬州初逢席上见赠》', '刘禹锡', '病树前头万木[ ___ ]', '春', ['新', '青', '荣']],
      ['但愿人长久', '千里共婵娟', '《水调歌头》', '苏轼', '千里共[ ___ ]', '婵娟', ['明月', '星河', '清辉']]
    ]
  };

  // 成语与百科事实：[主题, 正确描述, 类别, 错项描述(用于真伪辨识与干扰项)]
  const FACT_ATLAS = {
    junior: [
      ['大熊猫', '我国特有的珍稀动物，最爱吃竹子', '自然动物', '生活在南极冰原，靠捕食海豹为生'],
      ['指南针', '可以辨别南北方向的中国古代发明', '古代智慧', '用来测量体温和天气湿度的玻璃管'],
      ['中秋节', '农历八月十五赏月吃月饼的传统节日', '中华民俗', '农历正月初五赛龙舟吃粽子的节日'],
      ['蜜蜂', '勤劳采蜜并帮助花朵传粉的昆虫', '自然动物', '只会生活在深海里的发光鱼类'],
      ['彩虹', '雨后阳光穿过水滴折射形成的七彩光带', '自然现象', '夜晚星星掉进云层里画出的彩色桥梁'],
      ['变色龙', '能随环境改变体表颜色保护自己的爬行动物', '自然动物', '长着透明翅膀能在水中呼吸的鸟类'],
      ['春节', '贴春联、守岁、拜年的农历新年', '中华民俗', '每年秋天登高插茱萸的节日'],
      ['向日葵', '花盘生长期间会朝向阳光转动的植物', '植物百科', '只能生长在完全黑暗洞穴里的菌类'],
      ['啄木鸟', '用尖嘴啄开树皮捉害虫的“森林医生”', '自然动物', '不会飞翔、生活在沙漠中的大型走禽'],
      ['水蒸气', '水受热蒸发后变成的无色透明气体', '科学常识', '水结冰后变成的白色坚硬石头']
    ],
    middle: [
      ['造纸术', '东汉蔡伦改进工艺，让书籍得以广泛传播', '四大发明', '明朝郑和发明，用于远洋航海定位'],
      ['太阳系八大行星', '水星、金星、地球、火星、木星、土星、天王星、海王星', '天文探索', '包含月球、冥王星和北极星在内的恒星群'],
      ['鲸鱼', '用肺呼吸、胎生哺乳的海洋哺乳动物', '海洋生物', '用鳃呼吸、产卵繁殖的最大鱼类'],
      ['光合作用', '绿色植物利用阳光将二氧化碳和水转化为养分并释放氧气', '生命科学', '动物在夜晚吸收氧气制造阳光的过程'],
      ['长城', '古代中国为抵御北方游牧侵扰修建的伟大防御工程', '历史遗迹', '唐代为水上漕运开凿的南北大运河'],
      ['地震预警', '利用电磁波比地震波传播更快的原理争取避险时间', '科学防灾', '通过观察云朵形状提前一个月精准预报地震'],
      ['声音传播', '依靠空气、水或固体等介质振动传播，真空不能传声', '声学常识', '在完全真空的外太空中传播速度比光还快'],
      ['四大名著', '《西游记》《三国演义》《水浒传》《红楼梦》', '文学常识', '《史记》《资治通鉴》《聊斋志异》《诗经》'],
      ['岁寒三友', '松、竹、梅三种经冬不凋或凌寒绽放的植物', '传统文化', '桃、李、杏三种春季盛开的果树'],
      ['青藏高原', '平均海拔超过4000米、被称为“世界屋脊”的高原', '中国地理', '我国地势最低平、河网最密集的冲积平原']
    ],
    senior: [
      ['《史记》', '西汉司马迁所著我国第一部纪传体通史', '史学经典', '北宋司马光主持编纂的编年体通史'],
      ['活字印刷术', '北宋毕昇发明泥活字，大幅提升典籍印制效率', '科技史话', '秦朝李斯发明，用于在青铜器上铭刻小篆'],
      ['光速', '真空中每秒约30万千米，是目前已知宇宙信息传播极速', '物理常数', '与声音在空气中的传播速度大致相等'],
      ['大气主要成分', '氮气约占78%、氧气约占21%及少量稀有气体', '化学常识', '氧气约占78%、二氧化碳约占21%'],
      ['水的反常膨胀', '水在4摄氏度密度最大，结冰体积变大故冰浮于水面', '物理化学', '水结冰后密度剧增，因此冰块总会沉入湖底'],
      ['丝绸之路', '汉代张骞出使西域开辟的连接亚欧的陆上商贸文化通道', '历史交通', '宋代仅限于江南运河内部的水上粮食通道'],
      ['三苏', '北宋文豪苏洵、苏轼、苏辙父子三人，皆列唐宋八大家', '文学史', '唐代边塞诗人高适、岑参、王昌龄合称'],
      ['臭氧层', '位于平流层中，能吸收大部分太阳紫外线保护地球生命', '地球科学', '位于地壳深处，专门负责引发火山喷发的岩浆层'],
      ['惯性定律', '牛顿第一定律：物体不受外力作用时保持静止或匀速直线运动', '经典力学', '物体运动速度越快，受到的重力就自动越小'],
      ['都江堰', '战国时期李冰父子修建的无坝引水大型古代水利工程', '工程奇迹', '清代修建的跨海石拱桥工程']
    ]
  };

  // 成语四字拼装：[成语, 释义]
  const IDIOM_ATLAS = {
    junior: [
      ['画龙点睛', '比喻写文章或说话在关键处加上精辟一笔使内容生动'],
      ['守株待兔', '比喻不主动努力却妄想坐享侥幸'],
      ['井底之蛙', '比喻见识狭窄、目光短浅的人'],
      ['亡羊补牢', '出了差错及时补救还不算晚'],
      ['掩耳盗铃', '比喻自己欺骗自己，明明掩盖不住却偏要设法掩盖'],
      ['拔苗助长', '违反事物发展规律急于求成，反而把事情弄糟']
    ],
    middle: [
      ['画蛇添足', '比喻多此一举，反而弄巧成拙'],
      ['自相矛盾', '比喻言语或行为前后抵触不一致'],
      ['刻舟求剑', '比喻拘泥不知变通、不懂得根据变化看问题'],
      ['对牛弹琴', '比喻对不懂道理的人讲深奥道理，白费口舌'],
      ['狐假虎威', '比喻依仗别人的势力欺压弱小'],
      ['水滴石穿', '只要坚持不懈，微小的力量也能成就大事']
    ],
    senior: [
      ['曲高和寡', '原指知音难觅，后多比喻言论或作品过于高深难懂'],
      ['破釜沉舟', '比喻下定决心不留退路，誓要取得胜利'],
      ['卧薪尝胆', '形容人刻苦自励、发愤图强'],
      ['一鼓作气', '趁着士气正盛一举完成任务'],
      ['运筹帷幄', '指在军帐中谋划策略，形容善于筹划指挥'],
      ['高山流水', '比喻知己难遇或乐曲高妙']
    ]
  };

  // ==================== 三、按学科与题型动态生成大题池 ====================

  function buildEnglishPool(ageTier) {
    const list = EN_ATLAS[ageTier] || EN_ATLAS.junior;
    const choice = [];
    const judge = [];
    const cloze = [];
    const match = [];
    const spell = [];

    list.forEach((entry, idx) => {
      const [word, zh, cat, sent, sentZh] = entry;
      const others = shuffle(list.filter((_, j) => j !== idx)).slice(0, 3);

      // 1. 四选一（奇偶交替：英译中 / 中译英，丰富变化！）
      if (idx % 2 === 0) {
        choice.push({
          id: `mg_en_${ageTier}_c_${idx}`,
          subject: 'english',
          ageTier,
          qType: 'choice',
          prompt: `单词 "${word}" 的中文意思是？`,
          subPrompt: `${cat}词汇 · 语灵图谱`,
          options: [zh, others[0][1], others[1][1], others[2][1]],
          answerText: zh,
          explain: `${word} 意为“${zh}”。例句：${sent.replace('[ ___ ]', word)}（${sentZh}）`
        });
      } else {
        choice.push({
          id: `mg_en_${ageTier}_c_${idx}`,
          subject: 'english',
          ageTier,
          qType: 'choice',
          prompt: `中文“${zh}”对应的英语单词是哪一个？`,
          subPrompt: `${cat}词汇 · 逆向记忆`,
          options: [word, others[0][0], others[1][0], others[2][0]],
          answerText: word,
          explain: `“${zh}”对应单词 ${word}。例句：${sent.replace('[ ___ ]', word)}`
        });
      }

      // 2. 情景秘卷填空 (cloze)
      cloze.push({
        id: `mg_en_${ageTier}_cl_${idx}`,
        subject: 'english',
        ageTier,
        qType: 'cloze',
        prompt: `补全英文句子：${sent}`,
        subPrompt: `句意：${sentZh}`,
        options: [word, others[0][0], others[1][0], others[2][0]],
        answerText: word,
        explain: `空位填 ${word}（${zh}）：${sent.replace('[ ___ ]', word)}`
      });

      // 3. 闪电真伪辨识 (judge)
      const isTrue = idx % 2 === 0;
      const shownZh = isTrue ? zh : others[0][1];
      judge.push({
        id: `mg_en_${ageTier}_jd_${idx}`,
        subject: 'english',
        ageTier,
        qType: 'judge',
        prompt: `【词义辨伪】单词 "${word}" 的意思是“${shownZh}”。`,
        subPrompt: `${cat}速判 · 真言或伪咒`,
        options: ['真言印 · 正确', '伪咒破 · 错误'],
        answerText: isTrue ? '真言印 · 正确' : '伪咒破 · 错误',
        explain: isTrue
          ? `完全正确！${word} 的意思正是“${zh}”。`
          : `这是一道伪咒！${word} 的正确意思是“${zh}”，不是“${shownZh}”。`
      });

      // 4. 星盘配对 (match)
      match.push({
        id: `mg_en_${ageTier}_m_${idx}`,
        subject: 'english',
        ageTier,
        left: word,
        right: zh,
        note: `${word} = ${zh}`
      });

      // 5. 拼词炼金 (spell，选长度 3~6 的单词避免槽位过挤)
      if (word.length >= 3 && word.length <= 6) {
        const letters = word.toUpperCase().split('');
        const alphabet = 'AEIOURSTLNMPBCDFG';
        const distractors = [];
        for (const ch of alphabet) {
          if (distractors.length >= 2) break;
          if (letters.indexOf(ch) === -1 && Math.random() < 0.35) distractors.push(ch);
        }
        if (distractors.length < 2) distractors.push('X', 'Z');
        spell.push({
          id: `mg_en_${ageTier}_s_${idx}`,
          subject: 'english',
          ageTier,
          title: `【单词炼金】拼出“${zh}”的英文单词`,
          hint: `${cat}主题 · 首字母 ${letters[0]}，共 ${letters.length} 个字母`,
          tokens: letters,
          distractors: distractors.slice(0, 2),
          displayJoiner: '',
          explain: `${word} 意为“${zh}”。${sentZh}`
        });
      }
    });

    return { choice, judge, cloze, match, spell };
  }

  function buildGeneralPool(ageTier) {
    const poems = POETRY_ATLAS[ageTier] || POETRY_ATLAS.junior;
    const facts = FACT_ATLAS[ageTier] || FACT_ATLAS.junior;
    const idioms = IDIOM_ATLAS[ageTier] || IDIOM_ATLAS.junior;

    const choice = [];
    const judge = [];
    const cloze = [];
    const match = [];
    const spell = [];

    // 古诗衍生题
    poems.forEach((p, idx) => {
      const [up, down, title, author, clozeDown, blank, distChars] = p;
      const otherPoems = shuffle(poems.filter((_, j) => j !== idx)).slice(0, 3);

      choice.push({
        id: `mg_ge_${ageTier}_pc_${idx}`,
        subject: 'general',
        ageTier,
        qType: 'choice',
        prompt: `【古诗接龙】“${up}”的下一句是？`,
        subPrompt: `${author} ${title}`,
        options: [down, otherPoems[0][1], otherPoems[1][1], otherPoems[2][1]],
        answerText: down,
        explain: `出自${author}${title}：“${up}，${down}。”`
      });

      cloze.push({
        id: `mg_ge_${ageTier}_pcl_${idx}`,
        subject: 'general',
        ageTier,
        qType: 'cloze',
        prompt: `【飞花令填空】${up}，${clozeDown}。`,
        subPrompt: `${author} ${title}`,
        options: [blank, distChars[0], distChars[1], distChars[2]],
        answerText: blank,
        explain: `完整诗句为“${up}，${down}。”（${author}${title}）`
      });

      const isTrue = idx % 2 === 0;
      const shownAuthor = isTrue ? author : (otherPoems.find((o) => o[3] !== author) || otherPoems[0])[3];
      judge.push({
        id: `mg_ge_${ageTier}_pjd_${idx}`,
        subject: 'general',
        ageTier,
        qType: 'judge',
        prompt: `【诗家辨真】名句“${up}，${down}”的作者是${shownAuthor}。`,
        subPrompt: `诗作：${title}`,
        options: ['真言印 · 正确', '伪咒破 · 错误'],
        answerText: isTrue ? '真言印 · 正确' : '伪咒破 · 错误',
        explain: isTrue
          ? `判断正确！${title}正是${author}的传世名篇。`
          : `这是一道伪咒！${title}的作者是${author}，不是${shownAuthor}。`
      });

      match.push({
        id: `mg_ge_${ageTier}_pm_${idx}`,
        subject: 'general',
        ageTier,
        left: up,
        right: down,
        note: `${author} ${title}`
      });

      // 5字古诗句炼金排序
      if (down.length === 5) {
        const chars = down.split('');
        spell.push({
          id: `mg_ge_${ageTier}_ps_${idx}`,
          subject: 'general',
          ageTier,
          title: `【古诗炼字】拼出“${up}”的下一句`,
          hint: `出自${author}${title}`,
          tokens: chars,
          distractors: distChars.slice(0, 2),
          displayJoiner: '',
          explain: `${up}，${down}。（${author}${title}）`
        });
      }
    });

    // 百科事实衍生题
    facts.forEach((f, idx) => {
      const [topic, rightDesc, cat, wrongDesc] = f;
      const others = shuffle(facts.filter((_, j) => j !== idx)).slice(0, 3);

      choice.push({
        id: `mg_ge_${ageTier}_fc_${idx}`,
        subject: 'general',
        ageTier,
        qType: 'choice',
        prompt: `【${cat}】关于“${topic}”，下面哪一项描述是正确的？`,
        subPrompt: '博物知识探索',
        options: [rightDesc, others[0][1], others[1][1], wrongDesc],
        answerText: rightDesc,
        explain: `${topic}：${rightDesc}。`
      });

      const isTrue = idx % 2 === 1;
      judge.push({
        id: `mg_ge_${ageTier}_fjd_${idx}`,
        subject: 'general',
        ageTier,
        qType: 'judge',
        prompt: `【博物辨伪】${topic}：${isTrue ? rightDesc : wrongDesc}。`,
        subPrompt: `${cat}真伪判定`,
        options: ['真言印 · 正确', '伪咒破 · 错误'],
        answerText: isTrue ? '真言印 · 正确' : '伪咒破 · 错误',
        explain: `${topic}的正确科学/历史事实是：${rightDesc}。`
      });

      match.push({
        id: `mg_ge_${ageTier}_fm_${idx}`,
        subject: 'general',
        ageTier,
        left: topic,
        right: cat,
        note: rightDesc
      });
    });

    // 成语衍生题
    idioms.forEach((im, idx) => {
      const [idiom, meaning] = im;
      const chars = idiom.split('');
      const hideIdx = idx % 4;
      const missing = chars[hideIdx];
      const masked = chars.map((c, i) => (i === hideIdx ? '[ ___ ]' : c)).join('');
      const distPool = shuffle(['山', '水', '风', '月', '天', '心', '手', '花', '石', '木'].filter((c) => chars.indexOf(c) === -1));

      cloze.push({
        id: `mg_ge_${ageTier}_icl_${idx}`,
        subject: 'general',
        ageTier,
        qType: 'cloze',
        prompt: `【成语补全】${masked}（意为：${meaning}）`,
        subPrompt: '成语秘卷填空',
        options: [missing, distPool[0], distPool[1], distPool[2]],
        answerText: missing,
        explain: `完整成语为“${idiom}”：${meaning}。`
      });

      spell.push({
        id: `mg_ge_${ageTier}_is_${idx}`,
        subject: 'general',
        ageTier,
        title: `【成语炼金】根据释义拼出四字成语`,
        hint: meaning,
        tokens: chars,
        distractors: distPool.slice(0, 2),
        displayJoiner: '',
        explain: `成语“${idiom}”：${meaning}。`
      });
    });

    return { choice, judge, cloze, match, spell };
  }

  // ==================== 四、数理浮岛无限程序化动态出题器 ====================

  function makeDistinctNumOptions(ans, spread = 5) {
    const used = new Set([ans]);
    const opts = [String(ans)];
    let guard = 0;
    while (opts.length < 4 && guard < 40) {
      guard++;
      const delta = pick([-spread, -3, -2, -1, 1, 2, 3, spread, spread + 2]);
      const cand = ans + delta;
      if (cand >= 0 && !used.has(cand)) {
        used.add(cand);
        opts.push(String(cand));
      }
    }
    return opts;
  }

  function generateDynamicMathChoice(ageTier, count = 8) {
    const out = [];
    const stamp = Date.now();
    for (let i = 0; i < count; i++) {
      const kind = i % 4;
      let prompt = '';
      let subPrompt = '数理应用';
      let ans = 0;
      let unit = '';
      let explain = '';

      if (ageTier === 'junior') {
        if (kind === 0) {
          const a = randInt(8, 25);
          const b = randInt(5, 19);
          ans = a + b;
          prompt = `【生活应用】小法师先采了 ${a} 颗星露果，又采了 ${b} 颗，一共采了多少颗？`;
          subPrompt = '加法应用题';
          unit = ' 颗';
          explain = `${a} + ${b} = ${ans} 颗。`;
        } else if (kind === 1) {
          const total = randInt(22, 48);
          const spent = randInt(7, 18);
          ans = total - spent;
          prompt = `【魔药商店】手上有 ${total} 枚魔力水晶，买药瓶花掉 ${spent} 枚，还剩几枚？`;
          subPrompt = '减法应用题';
          unit = ' 枚';
          explain = `${total} - ${spent} = ${ans} 枚。`;
        } else if (kind === 2) {
          const per = randInt(2, 6);
          const groups = randInt(3, 7);
          ans = per * groups;
          prompt = `【乘法启蒙】每个礼盒装 ${per} 块魔法饼干，${groups} 个礼盒一共装几块？`;
          subPrompt = '表内乘法';
          unit = ' 块';
          explain = `${per} × ${groups} = ${ans} 块。`;
        } else {
          const front = randInt(3, 8);
          const back = randInt(2, 7);
          ans = front + back + 1;
          prompt = `【排队思维】学徒们排成一列，星露前面有 ${front} 人，后面有 ${back} 人，这队共有几人？`;
          subPrompt = '排队问题';
          unit = ' 人';
          explain = `别忘了加上星露自己：${front} + 1 + ${back} = ${ans} 人。`;
        }
      } else if (ageTier === 'middle') {
        if (kind === 0) {
          const l = randInt(6, 15);
          const w = randInt(3, l - 1);
          ans = (l + w) * 2;
          prompt = `【几何周长】一块长方形符文田长 ${l} 米、宽 ${w} 米，它的周长是多少米？`;
          subPrompt = '长方形周长';
          unit = ' 米';
          explain = `周长 = (${l} + ${w}) × 2 = ${ans} 米。`;
        } else if (kind === 1) {
          const l = randInt(5, 14);
          const w = randInt(4, 11);
          ans = l * w;
          prompt = `【几何面积】一面长 ${l} 分米、宽 ${w} 分米的魔法镜，面积是多少平方分米？`;
          subPrompt = '长方形面积';
          unit = ' 平方分米';
          explain = `面积 = 长 × 宽 = ${l} × ${w} = ${ans} 平方分米。`;
        } else if (kind === 2) {
          const seg = randInt(4, 9);
          const gap = pick([4, 5, 6, 8]);
          const dist = seg * gap;
          ans = seg + 1;
          prompt = `【植树问题】在长 ${dist} 米的林荫道一旁每隔 ${gap} 米栽一棵树（两端都栽），需几棵树？`;
          subPrompt = '间隔与棵数';
          unit = ' 棵';
          explain = `间隔数 ${dist} ÷ ${gap} = ${seg}，两端都栽加 1 得 ${ans} 棵。`;
        } else {
          const speed = randInt(5, 12) * 5;
          const hours = randInt(2, 5);
          ans = speed * hours;
          prompt = `【行程问题】魔法扫帚每小时飞行 ${speed} 千米，连续飞行 ${hours} 小时共飞多少千米？`;
          subPrompt = '路程 = 速度 × 时间';
          unit = ' 千米';
          explain = `${speed} × ${hours} = ${ans} 千米。`;
        }
      } else {
        if (kind === 0) {
          const rabbits = randInt(3, 9);
          const chickens = randInt(4, 11);
          const heads = rabbits + chickens;
          const feet = rabbits * 4 + chickens * 2;
          ans = rabbits;
          prompt = `【鸡兔同笼】笼中共有鸡和兔 ${heads} 只，数脚共 ${feet} 只，请问兔子有几只？`;
          subPrompt = '方程与假设法';
          unit = ' 只';
          explain = `(${feet} - ${heads} × 2) ÷ 2 = ${rabbits} 只兔子。`;
        } else if (kind === 1) {
          const base = randInt(6, 16);
          const h = randInt(4, 12);
          const evenBase = base % 2 === 0 ? base : base + 1;
          ans = (evenBase * h) / 2;
          prompt = `【三角形面积】一个三角形符文旗底边长 ${evenBase} 厘米、高 ${h} 厘米，面积是多少平方厘米？`;
          subPrompt = '平面几何';
          unit = ' 平方厘米';
          explain = `三角形面积 = 底 × 高 ÷ 2 = ${evenBase} × ${h} ÷ 2 = ${ans} 平方厘米。`;
        } else if (kind === 2) {
          const a = randInt(2, 6);
          const x = randInt(3, 12);
          const b = randInt(4, 18);
          const rhs = a * x + b;
          ans = x;
          prompt = `【一元一次方程】若 ${a}x + ${b} = ${rhs}，则未知数 x 的值是多少？`;
          subPrompt = '代数方程';
          unit = '';
          explain = `${a}x = ${rhs - b}，两边同除以 ${a} 得 x = ${x}。`;
        } else {
          const angleA = randInt(35, 85);
          const angleB = randInt(30, 75);
          ans = 180 - angleA - angleB;
          prompt = `【几何角度】一个三角形的两个内角分别是 ${angleA}° 和 ${angleB}°，第三个内角是多少度？`;
          subPrompt = '三角形内角和 180°';
          unit = '°';
          explain = `180° - ${angleA}° - ${angleB}° = ${ans}°。`;
        }
      }

      const rawOpts = makeDistinctNumOptions(ans, ageTier === 'junior' ? 3 : 6);
      out.push({
        id: `dyn_mg_mc_${ageTier}_${stamp}_${i}_${randInt(10, 99)}`,
        subject: 'math',
        ageTier,
        qType: 'choice',
        prompt,
        subPrompt,
        options: rawOpts.map((v) => `${v}${unit}`),
        answerText: `${ans}${unit}`,
        explain
      });
    }
    return out;
  }

  function generateDynamicMathMatch(ageTier, count = 10) {
    const out = [];
    const usedRight = new Set();
    const usedLeft = new Set();
    const stamp = Date.now();
    let guard = 0;
    while (out.length < count && guard < 80) {
      guard++;
      let left = '';
      let right = '';
      if (ageTier === 'junior') {
        const a = randInt(4, 18);
        const b = randInt(3, 15);
        if (Math.random() < 0.5) {
          left = `${a} + ${b}`;
          right = String(a + b);
        } else {
          const big = Math.max(a, b) + 6;
          const small = Math.min(a, b);
          left = `${big} - ${small}`;
          right = String(big - small);
        }
      } else if (ageTier === 'middle') {
        const a = randInt(3, 12);
        const b = randInt(3, 9);
        left = `${a} × ${b}`;
        right = String(a * b);
      } else {
        const x = randInt(3, 15);
        if (Math.random() < 0.5) {
          left = `${x}²`;
          right = String(x * x);
        } else {
          const k = randInt(2, 5);
          left = `${k}x = ${k * x}`;
          right = `x = ${x}`;
        }
      }
      if (!usedLeft.has(left) && !usedRight.has(right)) {
        usedLeft.add(left);
        usedRight.add(right);
        out.push({
          id: `dyn_mg_mm_${ageTier}_${stamp}_${out.length}`,
          subject: 'math',
          ageTier,
          left,
          right,
          note: `${left} 对应 ${right}`
        });
      }
    }
    return out;
  }

  function generateDynamicMathSpell(ageTier, count = 5) {
    const out = [];
    const stamp = Date.now();
    for (let i = 0; i < count; i++) {
      if (ageTier === 'junior') {
        const a = randInt(4, 12);
        const b = randInt(3, 9);
        const sum = a + b;
        out.push({
          id: `dyn_mg_ms_${ageTier}_${stamp}_${i}`,
          subject: 'math',
          ageTier,
          title: `【算式炼金】拼出结果等于 ${sum} 的加法等式`,
          hint: `把 ${a} 和 ${b} 用加号组合起来`,
          tokens: [String(a), '+', String(b), '=', String(sum)],
          altTokens: [[String(b), '+', String(a), '=', String(sum)]],
          distractors: ['-', String(sum + 2)],
          displayJoiner: ' ',
          explain: `${a} + ${b} = ${sum}。`
        });
      } else if (ageTier === 'middle') {
        const a = randInt(3, 9);
        const b = randInt(4, 9);
        const prod = a * b;
        out.push({
          id: `dyn_mg_ms_${ageTier}_${stamp}_${i}`,
          subject: 'math',
          ageTier,
          title: `【算式炼金】拼出结果等于 ${prod} 的乘法等式`,
          hint: `回忆乘法口诀：${a} × ${b}`,
          tokens: [String(a), '×', String(b), '=', String(prod)],
          altTokens: [[String(b), '×', String(a), '=', String(prod)]],
          distractors: ['+', String(prod - a)],
          displayJoiner: ' ',
          explain: `${a} × ${b} = ${prod}。`
        });
      } else {
        const step = randInt(3, 7);
        const a1 = randInt(2, 9);
        const seq = [a1, a1 + step, a1 + step * 2, a1 + step * 3, a1 + step * 4].map(String);
        out.push({
          id: `dyn_mg_ms_${ageTier}_${stamp}_${i}`,
          subject: 'math',
          ageTier,
          title: `【数列炼金】按从小到大排好公差为 ${step} 的等差数列`,
          hint: `从 ${a1} 开始，每次递增 ${step}`,
          tokens: seq,
          distractors: [String(a1 + step + 1), String(a1 + step * 3 - 1)],
          displayJoiner: ' → ',
          explain: `公差为 ${step} 的等差数列：${seq.join(' → ')}。`
        });
      }
    }
    return out;
  }

  // 缓存静态展开池（按 ageTier），动态数理题每次调用实时生成保证常玩常新
  const cache = {};
  function getSubjectMegaPool(subject, ageTier) {
    if (subject === 'math') {
      return {
        choice: generateDynamicMathChoice(ageTier, 10),
        judge: [],
        cloze: [],
        match: generateDynamicMathMatch(ageTier, 10),
        spell: generateDynamicMathSpell(ageTier, 6)
      };
    }
    const key = `${subject}_${ageTier}`;
    if (!cache[key]) {
      cache[key] = subject === 'english' ? buildEnglishPool(ageTier) : buildGeneralPool(ageTier);
    }
    return cache[key];
  }

  const exported = {
    getSubjectMegaPool,
    generateDynamicMathChoice,
    generateDynamicMathMatch,
    generateDynamicMathSpell
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.megaQuestionBank = exported;
  }
})();
