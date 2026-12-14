/**
 * 多元题型扩展题库与动态出题器 (richQuestionExpansion.js)
 * 覆盖三大秘境（english / math / general）× 四档年级（junior / middle / upper / senior）
 * 新增多元交互题型：
 *   - choice: 谜语猜词 / 情景对话 / 生活应用题 / 成语典故 / 科学探索
 *   - judge : 闪电真伪辨识（真言印 / 伪咒破，两选项极速判定）
 *   - cloze : 情景秘卷填空（题干含 [ ___ ] 发光空位，施法后填入补全）
 *   - spell : 单词拼写 / 英语连词成句 / 算式构造 / 古诗飞花排序
 *   - match : 拓展跨维度配对（反义词、公式、诗人名句、朝代发明）
 */
(function () {
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickOne(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // ==================== 1. 语灵溪谷 (英语) 多元题库 ====================
  const ENGLISH_EXTRA_CHOICE = [
    // junior (6-8)
    { id: 'enx_j_c1', subject: 'english', ageTier: 'junior', qType: 'choice', prompt: '【谜语猜词】I am yellow and long. Monkeys love to eat me. 我是谁？', subPrompt: '趣味谜语 · 水果', options: ['banana', 'apple', 'pear', 'grape'], answerText: 'banana', explain: 'banana 是“香蕉”，黄色弯弯长长的，小猴子最爱吃。' },
    { id: 'enx_j_c2', subject: 'english', ageTier: 'junior', qType: 'choice', prompt: '【情景对话】别人对你说 "Thank you!" 时，最礼貌的回答是？', subPrompt: '日常交际 · 礼貌回应', options: ["You're welcome!", 'Good morning!', 'I am fine.', 'See you!'], answerText: "You're welcome!", explain: '听到 Thank you! 回答 You are welcome!（不客气）。' },
    { id: 'enx_j_c3', subject: 'english', ageTier: 'junior', qType: 'choice', prompt: '【反义词】"big"（大的）的反义词是哪一个？', subPrompt: '词汇联想 · 反义词', options: ['small', 'tall', 'long', 'red'], answerText: 'small', explain: 'big 大的 <-> small 小的。' },
    { id: 'enx_j_c4', subject: 'english', ageTier: 'junior', qType: 'choice', prompt: '【自然拼读】下面哪个单词和 "cat" 的末尾读音押韵？', subPrompt: '自然拼读 · 押韵词', options: ['hat', 'dog', 'pen', 'cup'], answerText: 'hat', explain: 'cat 和 hat 都以 -at 结尾，押韵且容易一起记住！' },
    { id: 'enx_j_c5', subject: 'english', ageTier: 'junior', qType: 'choice', prompt: '【分类辨析】下面哪一个单词不属于“学习用品”？', subPrompt: '词汇分类 · 找不同', options: ['rabbit', 'pencil', 'ruler', 'eraser'], answerText: 'rabbit', explain: 'pencil(铅笔)、ruler(尺子)、eraser(橡皮)都是文具，rabbit 是兔子。' },
    // middle (三四年级)
    { id: 'enx_m_c1', subject: 'english', ageTier: 'middle', qType: 'choice', prompt: '【情景对话】想问对方“现在几点了？”，应该怎么说？', subPrompt: '情景交际 · 询问时间', options: ['What time is it?', 'What color is it?', 'Where is the clock?', 'How old are you?'], answerText: 'What time is it?', explain: '询问时间常用 What time is it? 或 What is the time?' },
    { id: 'enx_m_c2', subject: 'english', ageTier: 'middle', qType: 'choice', prompt: '【谜语猜词】I have hands, but I cannot clap. I tell you the time. 我是？', subPrompt: '英语脑筋急转弯', options: ['a clock', 'a book', 'a river', 'a tree'], answerText: 'a clock', explain: 'clock(时钟)有指针(hands)，能报时但不会鼓掌！' },
    { id: 'enx_m_c3', subject: 'english', ageTier: 'middle', qType: 'choice', prompt: '【分类辨析】下面哪一个词与其他三个类别不同？', subPrompt: '逻辑分类 · 季节与物品', options: ['umbrella', 'spring', 'autumn', 'winter'], answerText: 'umbrella', explain: 'spring/autumn/winter 都是季节，umbrella 是雨伞。' },
    { id: 'enx_m_c5', subject: 'english', ageTier: 'middle', qType: 'choice', prompt: '【情景对话】在餐厅想点一杯水，礼貌的表达是？', subPrompt: '礼貌点单 · 句型', options: ['May I have some water, please?', 'Give water now!', 'Water is mine.', 'Where are you?'], answerText: 'May I have some water, please?', explain: 'May I have ..., please? 是最礼貌的请求句型。' },
    // upper (五六年级)
    { id: 'enx_m_c4', subject: 'english', ageTier: 'upper', qType: 'choice', prompt: '【词义辨析】"library" 和 "bookstore" 的主要区别是？', subPrompt: '生活场景 · 场所区分', options: ['前者借书阅读，后者买书', '前者卖食物，后者看电影', '两者都是公园', '前者是学校，后者是医院'], answerText: '前者借书阅读，后者买书', explain: 'library 是图书馆（借阅），bookstore 是书店（购买）。' },
    { id: 'enx_s_c1', subject: 'english', ageTier: 'upper', qType: 'choice', prompt: '【习语探秘】英语习语 "a piece of cake" 在口语中通常表示？', subPrompt: '地道习语 · 文化理解', options: ['轻而易举的小事', '非常昂贵的甜点', '难以解决的难题', '分享秘密的人'], answerText: '轻而易举的小事', explain: 'a piece of cake 字面是“一块蛋糕”，比喻“小菜一碟、非常简单”。' },
    { id: 'enx_u_c1', subject: 'english', ageTier: 'upper', qType: 'choice', prompt: '【时态辨析】— What did you do last night? — I ______ a storybook.', subPrompt: '一般过去时 · 不规则动词', options: ['read（读作/red/）', 'reads', 'reading', 'am reading'], answerText: 'read（读作/red/）', explain: '问句 did + last night 为一般过去时，read 的过去式拼写不变但读作 /red/。' },
    { id: 'enx_u_c2', subject: 'english', ageTier: 'upper', qType: 'choice', prompt: '【最高级】Which season do you like ______, spring, summer or autumn?', subPrompt: '三者比较 · 最高级', options: ['best', 'better', 'good', 'well'], answerText: 'best', explain: '三者及以上之中“最喜欢”用最高级 like ... best。' },
    // senior (初中)
    { id: 'enx_s_c2', subject: 'english', ageTier: 'senior', qType: 'choice', prompt: '【词根词缀】词根 "tele-" 表示“远距离”，那么 "telescope" 的意思是？', subPrompt: '词根记忆 · 构词法', options: ['望远镜', '显微镜', '听诊器', '温度计'], answerText: '望远镜', explain: 'tele(远) + scope(观察仪器) = telescope（望远镜）。' },
    { id: 'enx_s_c3', subject: 'english', ageTier: 'senior', qType: 'choice', prompt: '【情景推理】"Break a leg!" 在舞台演出前对演员说，真实含义是？', subPrompt: '英美文化 · 祝福语', options: ['祝你演出大获成功！', '小心别摔倒受伤', '立刻停止排练', '换一双新鞋子'], answerText: '祝你演出大获成功！', explain: 'Break a leg! 是西方戏剧界著名的反话祝福，意为“祝你好运”。' },
    { id: 'enx_s_c4', subject: 'english', ageTier: 'senior', qType: 'choice', prompt: '【近义辨析】以下哪组词互为反义词？', subPrompt: '词汇网络 · 反义辨析', options: ['ancient / modern', 'quick / fast', 'huge / enormous', 'clever / smart'], answerText: 'ancient / modern', explain: 'ancient(古老的)与 modern(现代的)互为反义词，其余三组均为近义词。' },
    { id: 'enx_s_c5', subject: 'english', ageTier: 'senior', qType: 'choice', prompt: '【阅读推理】"Practice makes perfect." 最贴近哪句中文格言？', subPrompt: '谚语互译 · 思维转换', options: ['熟能生巧', '滴水穿石', '一寸光阴一寸金', '独木不成林'], answerText: '熟能生巧', explain: 'Practice makes perfect 直译“练习造就完美”，对应中文“熟能生巧”。' }
  ];

  const ENGLISH_JUDGE = [
    // junior
    { id: 'en_j_jd1', subject: 'english', ageTier: 'junior', qType: 'judge', prompt: '【真伪辨咒】"an apple" 的写法是正确的。', subPrompt: '冠词小判官', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: 'apple 以元音音素 /æ/ 开头，前面必须用 an，写法正确！' },
    { id: 'en_j_jd2', subject: 'english', ageTier: 'junior', qType: 'judge', prompt: '【真伪辨咒】单词 "green" 的意思是“红色”。', subPrompt: '色彩辨识', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: 'green 是“绿色”，“红色”是 red，这是一道伪咒！' },
    { id: 'en_j_jd3', subject: 'english', ageTier: 'junior', qType: 'judge', prompt: '【真伪辨咒】"I am a student." 的意思是“我是一名学生”。', subPrompt: '基础句型', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: 'I am a student. 意为“我是一名学生”，完全正确。' },
    { id: 'en_j_jd4', subject: 'english', ageTier: 'junior', qType: 'judge', prompt: '【真伪辨咒】数字 "eight" 表示 9。', subPrompt: '数字辨伪', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: 'eight 是 8，nine 才是 9。' },
    { id: 'en_j_jd5', subject: 'english', ageTier: 'junior', qType: 'judge', prompt: '【真伪辨咒】"Good night!" 通常在晚上睡觉前说。', subPrompt: '礼貌情景', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: 'Good night! 用于睡前互道晚安。' },
    { id: 'en_j_jd6', subject: 'english', ageTier: 'junior', qType: 'judge', prompt: '【真伪辨咒】"two dog" 是正确的复数表达。', subPrompt: '名词复数', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '两只狗要用复数，应该写成 two dogs！' },
    // middle (三四年级)
    { id: 'en_m_jd1', subject: 'english', ageTier: 'middle', qType: 'judge', prompt: '【真伪辨咒】"She go to school every day." 没有语法错误。', subPrompt: '第三人称单数', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '主语 She 是第三人称单数，一般现在时动词要变成 goes。' },
    { id: 'en_m_jd3', subject: 'english', ageTier: 'middle', qType: 'judge', prompt: '【真伪辨咒】"There is three books on the desk." 语法正确。', subPrompt: 'There be 句型', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: 'three books 是复数，应该用 There are three books。' },
    { id: 'en_m_jd4', subject: 'english', ageTier: 'middle', qType: 'judge', prompt: '【真伪辨咒】"Wednesday" 指的是星期三。', subPrompt: '星期拼写', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: 'Monday(一)、Tuesday(二)、Wednesday(三)，正确！' },
    { id: 'en_m_jd5', subject: 'english', ageTier: 'middle', qType: 'judge', prompt: '【真伪辨咒】"I like swiming." 拼写完全正确。', subPrompt: '动名词拼写', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: 'swim 是重读闭音节，要双写 m 再加 ing，正确拼写为 swimming。' },
    // upper (五六年级)
    { id: 'en_m_jd2', subject: 'english', ageTier: 'upper', qType: 'judge', prompt: '【真伪辨咒】"child" 的复数形式是 "children"。', subPrompt: '不规则复数', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: 'child 的复数是不规则变化 children，不是 childs。' },
    { id: 'en_m_jd6', subject: 'english', ageTier: 'upper', qType: 'judge', prompt: '【真伪辨咒】"be good at" 的意思是“擅长做某事”。', subPrompt: '核心短语', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: 'be good at + 名词/动名词，表示“擅长……”。' },
    { id: 'en_s_jd2', subject: 'english', ageTier: 'upper', qType: 'judge', prompt: '【真伪辨咒】"an hour" 使用 an 是因为字母 h 在此不发音。', subPrompt: '语音与冠词', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: 'hour 读作 /ˈaʊə(r)/，以元音音素开头，因此用 an hour。' },
    { id: 'en_u_jd1', subject: 'english', ageTier: 'upper', qType: 'judge', prompt: '【真伪辨咒】"buy" 的过去式是 "buyed"。', subPrompt: '不规则动词过去式', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: 'buy 是不规则动词，它的过去式是 bought，不是 buyed！' },
    // senior (初中)
    { id: 'en_s_jd1', subject: 'english', ageTier: 'senior', qType: 'judge', prompt: '【真伪辨咒】"Although it rained, but we went out." 是规范的英语复句。', subPrompt: '连词陷阱', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '英语中 although 和 but 不能同时出现在同一个句子里！' },
    { id: 'en_s_jd3', subject: 'english', ageTier: 'senior', qType: 'judge', prompt: '【真伪辨咒】"used to do" 表示“过去常常做某事（现在不了）”。', subPrompt: '短语辨析', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: 'used to do 表“过去习惯”；be used to doing 才表示“习惯于”。' },
    { id: 'en_s_jd4', subject: 'english', ageTier: 'senior', qType: 'judge', prompt: '【真伪辨咒】"Neither he nor I are wrong." 符合就近原则。', subPrompt: '主谓一致', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: 'neither...nor... 遵循就近原则，靠近动词的是 I，应为 am！' },
    { id: 'en_s_jd5', subject: 'english', ageTier: 'senior', qType: 'judge', prompt: '【真伪辨咒】"information" 是不可数名词，不能说 "an information"。', subPrompt: '名词可数性', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: 'information 不可数，一条信息要说 a piece of information。' },
    { id: 'en_s_jd6', subject: 'english', ageTier: 'senior', qType: 'judge', prompt: '【真伪辨咒】"If it will rain tomorrow, we will stay home." 符合主将从现。', subPrompt: '条件状语从句', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: 'if 条件状语从句用一般现在时表将来，应为 If it rains tomorrow。' }
  ];

  const ENGLISH_CLOZE = [
    // junior
    { id: 'en_j_cl1', subject: 'english', ageTier: 'junior', qType: 'cloze', prompt: '补全句子：I have [ ___ ] orange in my bag.', subPrompt: '语境填空 · 冠词', options: ['an', 'a', 'two', 'are'], answerText: 'an', explain: 'orange 以元音音素开头且是单数，所以填 an。' },
    { id: 'en_j_cl2', subject: 'english', ageTier: 'junior', qType: 'cloze', prompt: '补全句子：The sun rises in the [ ___ ].', subPrompt: '语境填空 · 自然常识', options: ['morning', 'night', 'bed', 'book'], answerText: 'morning', explain: '太阳在早晨(morning)升起。' },
    { id: 'en_j_cl3', subject: 'english', ageTier: 'junior', qType: 'cloze', prompt: '补全对话：— How are you? — I am [ ___ ], thank you!', subPrompt: '情景填空 · 问候', options: ['fine', 'five', 'fish', 'foot'], answerText: 'fine', explain: '回答 How are you? 常用 I am fine, thank you!' },
    { id: 'en_j_cl4', subject: 'english', ageTier: 'junior', qType: 'cloze', prompt: '补全句子：Birds can [ ___ ] in the blue sky.', subPrompt: '语境填空 · 动词', options: ['fly', 'swim', 'read', 'cook'], answerText: 'fly', explain: '小鸟能在蓝天中飞翔(fly)。' },
    { id: 'en_j_cl5', subject: 'english', ageTier: 'junior', qType: 'cloze', prompt: '补全句子：We use our [ ___ ] to listen to music.', subPrompt: '语境填空 · 身体部位', options: ['ears', 'eyes', 'nose', 'hands'], answerText: 'ears', explain: 'listen to music(听音乐)要用耳朵(ears)。' },
    // middle (三四年级)
    { id: 'en_m_cl1', subject: 'english', ageTier: 'middle', qType: 'cloze', prompt: '补全句子：Look! The little mage is [ ___ ] a glowing lantern.', subPrompt: '语境填空 · 现在进行时', options: ['holding', 'hold', 'holds', 'held'], answerText: 'holding', explain: '句首有 Look! 提示动作正在进行，be + V-ing 选 holding。' },
    { id: 'en_m_cl3', subject: 'english', ageTier: 'middle', qType: 'cloze', prompt: '补全句子：Turn [ ___ ] the light when you leave the room.', subPrompt: '语境填空 · 动词短语', options: ['off', 'in', 'at', 'with'], answerText: 'off', explain: '离开房间要关灯，turn off 表示“关闭（电器/灯光）”。' },
    { id: 'en_m_cl5', subject: 'english', ageTier: 'middle', qType: 'cloze', prompt: '补全句子：— [ ___ ] do you go to school? — By bike.', subPrompt: '情景填空 · 疑问词', options: ['How', 'Who', 'Where', 'Whose'], answerText: 'How', explain: '答句 By bike(骑自行车)表示方式，所以用 How 提问。' },
    { id: 'en_m_cl6', subject: 'english', ageTier: 'middle', qType: 'cloze', prompt: '补全句子：There [ ___ ] four seasons in a year.', subPrompt: '语境填空 · There be 复数', options: ['are', 'is', 'am', 'be'], answerText: 'are', explain: 'four seasons 是复数名词，因此用 There are。' },
    // upper (五六年级)
    { id: 'en_m_cl2', subject: 'english', ageTier: 'upper', qType: 'cloze', prompt: '补全句子：My sister [ ___ ] to the library yesterday.', subPrompt: '语境填空 · 一般过去时', options: ['went', 'go', 'goes', 'going'], answerText: 'went', explain: 'yesterday(昨天)表示过去时间，go 的过去式是 went。' },
    { id: 'en_m_cl4', subject: 'english', ageTier: 'upper', qType: 'cloze', prompt: '补全句子：An elephant is much [ ___ ] than a rabbit.', subPrompt: '语境填空 · 形容词比较级', options: ['heavier', 'heavy', 'heaviest', 'more heavy'], answerText: 'heavier', explain: '句中有 than 表示比较级，heavy 变 y 为 i 加 er -> heavier。' },
    { id: 'en_u_cl1', subject: 'english', ageTier: 'upper', qType: 'cloze', prompt: '补全句子：We are going to [ ___ ] grandparents tomorrow.', subPrompt: '语境填空 · 一般将来时', options: ['visit', 'visited', 'visiting', 'visits'], answerText: 'visit', explain: 'be going to 后接动词原形 visit 表示明天的计划。' },
    { id: 'en_u_cl2', subject: 'english', ageTier: 'upper', qType: 'cloze', prompt: '补全感叹句：[ ___ ] a clever little alchemist she is!', subPrompt: '语境填空 · 感叹句', options: ['What', 'How', 'Where', 'When'], answerText: 'What', explain: '感叹中心词是可数名词单数 a clever little alchemist，用 What 引导！' },
    // senior (初中)
    { id: 'en_s_cl1', subject: 'english', ageTier: 'senior', qType: 'cloze', prompt: '补全句子：I have lived in this town [ ___ ] five years.', subPrompt: '语境填空 · 现在完成时', options: ['for', 'since', 'at', 'in'], answerText: 'for', explain: 'for + 一段时间(five years)；since + 过去时间点。' },
    { id: 'en_s_cl2', subject: 'english', ageTier: 'senior', qType: 'cloze', prompt: '补全句子：The book [ ___ ] was written by her became a bestseller.', subPrompt: '语境填空 · 定语从句', options: ['which', 'who', 'where', 'whom'], answerText: 'which', explain: '先行词 The book 是物且在从句中作主语，关系代词选 which。' },
    { id: 'en_s_cl3', subject: 'english', ageTier: 'senior', qType: 'cloze', prompt: '补全句子：She is looking forward to [ ___ ] the starlight festival.', subPrompt: '语境填空 · 固定搭配', options: ['visiting', 'visit', 'visited', 'visits'], answerText: 'visiting', explain: 'look forward to 中 to 是介词，后接动词 -ing 形式 visiting。' },
    { id: 'en_s_cl4', subject: 'english', ageTier: 'senior', qType: 'cloze', prompt: '补全句子：Not only Tom but also his friends [ ___ ] excited about the trip.', subPrompt: '语境填空 · 就近原则', options: ['are', 'is', 'was', 'be'], answerText: 'are', explain: 'not only...but also... 遵循就近原则，his friends 为复数故填 are。' },
    { id: 'en_s_cl5', subject: 'english', ageTier: 'senior', qType: 'cloze', prompt: '补全句子：The secret map was [ ___ ] inside an ancient hollow tree.', subPrompt: '语境填空 · 被动语态', options: ['hidden', 'hide', 'hiding', 'hid'], answerText: 'hidden', explain: '地图是“被藏起来”，被动语态 be + 过去分词，hide 的过去分词为 hidden。' }
  ];

  const ENGLISH_EXTRA_SPELL = [
    { id: 'enx_j_s1', subject: 'english', ageTier: 'junior', title: '【连词成句】拼出“我喜欢苹果”', hint: '主语 I + 动词 like + 复数 apples', tokens: ['I', 'like', 'apples'], distractors: ['am', 'blue'], displayJoiner: ' ', explain: 'I like apples. 意为“我喜欢苹果”。' },
    { id: 'enx_j_s2', subject: 'english', ageTier: 'junior', title: '【单词炼金】拼出“星星”的英文单词', hint: '以 s 开头，夜晚在天空闪烁', tokens: ['s', 't', 'a', 'r'], distractors: ['e', 'n'], displayJoiner: '', explain: 'star 意为“星星”。' },
    { id: 'enx_m_s1', subject: 'english', ageTier: 'middle', title: '【连词成句】拼出“现在几点了？”', hint: 'What 开头，询问时间的经典句型', tokens: ['What', 'time', 'is', 'it?'], distractors: ['are', 'where'], displayJoiner: ' ', explain: 'What time is it? 用于询问当前时间。' },
    { id: 'enx_m_s2', subject: 'english', ageTier: 'middle', title: '【连词成句】拼出“祝你今天愉快！”', hint: '祈使句 Have 开头', tokens: ['Have', 'a', 'nice', 'day!'], distractors: ['an', 'night'], displayJoiner: ' ', explain: 'Have a nice day! 是非常友好的日常告别祝福语。' },
    { id: 'enx_u_s1', subject: 'english', ageTier: 'upper', title: '【连词成句】拼出“昨天我去了公园”', hint: '一般过去时 went，时间 yesterday 放句末', tokens: ['I', 'went', 'to', 'the', 'park', 'yesterday.'], distractors: ['go', 'tomorrow.'], displayJoiner: ' ', explain: 'I went to the park yesterday.（一般过去时陈述句）。' },
    { id: 'enx_s_s1', subject: 'english', ageTier: 'upper', title: '【连词成句】拼出谚语“知识就是力量”', hint: 'Knowledge 作主语', tokens: ['Knowledge', 'is', 'power.'], distractors: ['are', 'magic'], displayJoiner: ' ', explain: 'Knowledge is power. ——培根名言“知识就是力量”。' },
    { id: 'enx_s_s2', subject: 'english', ageTier: 'senior', title: '【连词成句】拼出“有志者事竟成”前半句', hint: 'Where there is a will...', tokens: ['Where', 'there', 'is', 'a', 'will'], distractors: ['are', 'was'], displayJoiner: ' ', explain: 'Where there is a will, there is a way.（有志者事竟成）。' },
    { id: 'enx_s_s3', subject: 'english', ageTier: 'senior', title: '【连词成句】拼出“他已经住在这里十年了”', hint: '现在完成时 has lived + for ten years', tokens: ['He', 'has', 'lived', 'here', 'for', 'ten', 'years.'], distractors: ['since', 'live'], displayJoiner: ' ', explain: '现在完成时搭配 for + 时间段：He has lived here for ten years.' }
  ];

  // ==================== 2. 数理浮岛 (数学) 多元题库 ====================
  const MATH_EXTRA_CHOICE = [
    // junior
    { id: 'max_j_c1', subject: 'math', ageTier: 'junior', qType: 'choice', prompt: '【生活应用】小法师有 12 颗星辉糖，分给 3 位小伙伴每人一样多，每人得几颗？', subPrompt: '平均分 · 思维启蒙', options: ['4 颗', '3 颗', '5 颗', '6 颗'], answerText: '4 颗', explain: '12 ÷ 3 = 4，平均分给 3 人，每人正好 4 颗。' },
    { id: 'max_j_c2', subject: 'math', ageTier: 'junior', qType: 'choice', prompt: '【钟表探秘】时钟上时针指向 3，分针指向 12，现在是几点钟？', subPrompt: '认识时间 · 钟面', options: ['3 点整', '12 点整', '3 点半', '6 点整'], answerText: '3 点整', explain: '分针指 12 表示整点，时针指 3 就是 3 点整。' },
    { id: 'max_j_c3', subject: 'math', ageTier: 'junior', qType: 'choice', prompt: '【图形世界】一块正方形手帕，剪掉一个角后，最多还剩几个角？', subPrompt: '空间想象 · 巧思维', options: ['5 个角', '3 个角', '2 个角', '6 个角'], answerText: '5 个角', explain: '斜着剪去一个角会多出一条边，4 - 1 + 2 = 5 个角！' },
    { id: 'max_j_c4', subject: 'math', ageTier: 'junior', qType: 'choice', prompt: '【排队问题】小朋友排成一队，小红前面有 4 人，后面有 3 人，这队共有几人？', subPrompt: '趣味应用题 · 别忘自己', options: ['8 人', '7 人', '6 人', '9 人'], answerText: '8 人', explain: '前面 4 人 + 小红自己 1 人 + 后面 3 人 = 8 人。' },
    // middle (三四年级)
    { id: 'max_m_c2', subject: 'math', ageTier: 'middle', qType: 'choice', prompt: '【单位换算】一块魔法石重 2 千克 500 克，合多少克？', subPrompt: '质量单位换算', options: ['2500 克', '2050 克', '250 克', '2005 克'], answerText: '2500 克', explain: '1 千克 = 1000 克，所以 2 千克 500 克 = 2500 克。' },
    { id: 'max_m_c3', subject: 'math', ageTier: 'middle', qType: 'choice', prompt: '【几何周长】一个长方形花园长 8 米、宽 5 米，绕它走一圈是多少米？', subPrompt: '图形周长 · 实战', options: ['26 米', '40 米', '13 米', '21 米'], answerText: '26 米', explain: '周长 = (长 + 宽) × 2 = (8 + 5) × 2 = 26 米。' },
    { id: 'max_m_c4', subject: 'math', ageTier: 'middle', qType: 'choice', prompt: '【逻辑推理】甲、乙、丙三人比身高：甲比乙高，丙比乙矮。谁最高？', subPrompt: '逻辑排序', options: ['甲', '乙', '丙', '一样高'], answerText: '甲', explain: '甲 > 乙 > 丙，因此甲最高。' },
    { id: 'max_m_c5', subject: 'math', ageTier: 'middle', qType: 'choice', prompt: '【时间推算】魔法课从上午 9:15 开始，上 40 分钟，下课时间是？', subPrompt: '时刻与经过时间', options: ['9:55', '9:45', '10:05', '10:15'], answerText: '9:55', explain: '15 分 + 40 分 = 55 分，所以下课时间是 9:55。' },
    // upper (五六年级)
    { id: 'max_m_c1', subject: 'math', ageTier: 'upper', qType: 'choice', prompt: '【植树问题】在长 20 米的小路一旁每隔 5 米栽一棵树（两端都栽），共需几棵树？', subPrompt: '五年级经典模型 · 间隔加一', options: ['5 棵', '4 棵', '6 棵', '3 棵'], answerText: '5 棵', explain: '间隔数 = 20 ÷ 5 = 4，两端都栽则棵数 = 间隔数 + 1 = 5 棵！' },
    { id: 'max_s_c1', subject: 'math', ageTier: 'upper', qType: 'choice', prompt: '【鸡兔同笼】笼中共有鸡兔 10 只，数脚共 28 只，请问兔子有几只？', subPrompt: '古代名题 · 假设与方程', options: ['4 只', '6 只', '5 只', '3 只'], answerText: '4 只', explain: '假设全是鸡有 20 只脚，多出的 8 只脚每只兔子贡献 2 只，8 ÷ 2 = 4 只兔！' },
    { id: 'max_s_c3', subject: 'math', ageTier: 'upper', qType: 'choice', prompt: '【几何角度】任意一个四边形的四个内角之和等于多少度？', subPrompt: '多边形内角和', options: ['360°', '180°', '270°', '540°'], answerText: '360°', explain: '四边形可分成 2 个三角形，内角和 = 2 × 180° = 360°。' },
    { id: 'max_s_c4', subject: 'math', ageTier: 'upper', qType: 'choice', prompt: '【行程问题】飞舟顺流航行速度 18 km/h，水速 3 km/h，那么静水船速是多少？', subPrompt: '流水行船', options: ['15 km/h', '21 km/h', '12 km/h', '6 km/h'], answerText: '15 km/h', explain: '顺水速度 = 静水船速 + 水速，故静水船速 = 18 - 3 = 15 km/h。' },
    // senior (初中)
    { id: 'max_s_c2', subject: 'math', ageTier: 'senior', qType: 'choice', prompt: '【概率初步】掷一枚均匀的六面骰子，朝上一面是偶数的概率是？', subPrompt: '古典概型与统计', options: ['1/2', '1/3', '1/6', '2/3'], answerText: '1/2', explain: '偶数有 2, 4, 6 共 3 种，占 6 种等可能结果的 3/6 = 1/2。' },
    { id: 'max_s_c5', subject: 'math', ageTier: 'senior', qType: 'choice', prompt: '【多边形内角】一个正五边形的内角和等于多少度？', subPrompt: '(n - 2) × 180° 公式', options: ['540°', '360°', '720°', '450°'], answerText: '540°', explain: 'n 边形内角和公式为 (n - 2) × 180°，当 n = 5 时为 3 × 180° = 540°。' },
    { id: 'max_s_c6', subject: 'math', ageTier: 'senior', qType: 'choice', prompt: '【二元一次方程组】已知 x + y = 10，x - y = 4，则 x 的值是？', subPrompt: '加减消元法', options: ['7', '6', '3', '8'], answerText: '7', explain: '两式相加消去 y 得 2x = 14，解得 x = 7（y = 3）。' },
    { id: 'max_s_c7', subject: 'math', ageTier: 'senior', qType: 'choice', prompt: '【二次根式】化简 √18 的正确最简结果是？', subPrompt: '二次根式化简', options: ['3√2', '2√3', '9', '6√3'], answerText: '3√2', explain: '√18 = √(9 × 2) = 3√2。' }
  ];

  const MATH_JUDGE = [
    // junior
    { id: 'ma_j_jd1', subject: 'math', ageTier: 'junior', qType: 'judge', prompt: '【算理辨伪】任何数加上 0，结果还是它自己。', subPrompt: '数字 0 的奥秘', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: 'a + 0 = a，0 是加法的单位元，完全正确！' },
    { id: 'ma_j_jd2', subject: 'math', ageTier: 'junior', qType: 'judge', prompt: '【算理辨伪】三角形有 4 条边和 3 个角。', subPrompt: '图形特征', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '三角形有 3 条边和 3 个角！' },
    { id: 'ma_j_jd3', subject: 'math', ageTier: 'junior', qType: 'judge', prompt: '【算理辨伪】数字 15 是一个单数（奇数）。', subPrompt: '奇偶判断', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '个位是 1, 3, 5, 7, 9 的整数都是奇数，15 是奇数。' },
    { id: 'ma_j_jd4', subject: 'math', ageTier: 'junior', qType: 'judge', prompt: '【算理辨伪】1 米比 90 厘米短。', subPrompt: '长度比较', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '1 米 = 100 厘米，比 90 厘米更长！' },
    // middle
    { id: 'ma_m_jd1', subject: 'math', ageTier: 'middle', qType: 'judge', prompt: '【算理辨伪】所有的偶数（双数）乘以任意整数，积一定还是偶数。', subPrompt: '数论规律', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '偶数含因数 2，乘以任何整数仍含因数 2，所以积必为偶数。' },
    { id: 'ma_m_jd2', subject: 'math', ageTier: 'middle', qType: 'judge', prompt: '【算理辨伪】算式 4 + 6 × 2 的结果等于 20。', subPrompt: '运算顺序陷阱', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '先乘除后加减！应先算 6 × 2 = 12，再加 4 得 16。' },
    { id: 'ma_m_jd3', subject: 'math', ageTier: 'middle', qType: 'judge', prompt: '【算理辨伪】正方形是特殊的长方形。', subPrompt: '几何包含关系', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '正方形满足四个角都是直角且对边相等，是四边相等的特殊长方形。' },
    { id: 'ma_m_jd4', subject: 'math', ageTier: 'middle', qType: 'judge', prompt: '【算理辨伪】1/3 比 1/2 大，因为 3 比 2 大。', subPrompt: '分数大小比较', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '分子同为 1 时，分母越大分成的份数越多，每一份反而越小：1/3 < 1/2。' },
    // upper (五六年级)
    { id: 'ma_s_jd1', subject: 'math', ageTier: 'upper', qType: 'judge', prompt: '【算理辨伪】数字 2 是唯一一个既是偶数又是质数的自然数。', subPrompt: '质数与合数', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '大于 2 的偶数都能被 2 整除必为合数，因此 2 是唯一的偶质数。' },
    { id: 'ma_s_jd3', subject: 'math', ageTier: 'upper', qType: 'judge', prompt: '【算理辨伪】长度分别为 3、4、8 的三条线段可以围成一个三角形。', subPrompt: '三角形三边关系', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '三角形两边之和必须大于第三边，而 3 + 4 = 7 < 8，无法围成。' },
    { id: 'ma_u_jd1', subject: 'math', ageTier: 'upper', qType: 'judge', prompt: '【算理辨伪】小数点后面添上“0”或去掉“0”，小数的大小永远不变。', subPrompt: '小数基本性质陷阱', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '必须是小数的“末尾”添上 0 或去掉 0 大小才不变（例如 2.05 去掉 0 变成 2.5 就变了）！' },
    { id: 'ma_u_jd2', subject: 'math', ageTier: 'upper', qType: 'judge', prompt: '【算理辨伪】合格率最多只能达到 100%，不可能出现 105% 的合格率。', subPrompt: '百分数生活意义', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '全部产品都合格时合格率就是 100%，合格数不可能超过被检总数。' },
    // senior (初中)
    { id: 'ma_s_jd2', subject: 'math', ageTier: 'senior', qType: 'judge', prompt: '【算理辨伪】任意两个负数的乘积仍然是负数。', subPrompt: '有理数乘法', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '负负得正！两个负数相乘结果为正数。' },
    { id: 'ma_s_jd4', subject: 'math', ageTier: 'senior', qType: 'judge', prompt: '【算理辨伪】在平面内，平行于同一条直线的两条直线互相平行。', subPrompt: '平行公理推论', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '平行具有传递性，这是欧几里得几何的基本推论。' },
    { id: 'ma_s_jd5', subject: 'math', ageTier: 'senior', qType: 'judge', prompt: '【算理辨伪】任何实数的绝对值都是正数。', subPrompt: '绝对值非负性陷阱', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '小心 0！0 的绝对值是 0（既不是正数也不是负数），应说“非负数”。' },
    { id: 'ma_s_jd6', subject: 'math', ageTier: 'senior', qType: 'judge', prompt: '【算理辨伪】圆周率 π 是一个无限不循环小数（无理数）。', subPrompt: '实数与无理数', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: 'π 无法写成分数形式，属于典型的无理数。' }
  ];

  const MATH_CLOZE = [
    // junior
    { id: 'ma_j_cl1', subject: 'math', ageTier: 'junior', qType: 'cloze', prompt: '找规律填空：2 , 4 , 6 , [ ___ ] , 10', subPrompt: '数列秘卷 · 双数递增', options: ['8', '7', '9', '12'], answerText: '8', explain: '每次加 2：6 + 2 = 8。' },
    { id: 'ma_j_cl2', subject: 'math', ageTier: 'junior', qType: 'cloze', prompt: '补全等式：[ ___ ] + 7 = 15', subPrompt: '逆向算式填空', options: ['8', '7', '9', '6'], answerText: '8', explain: '15 - 7 = 8，所以空位填 8。' },
    { id: 'ma_j_cl3', subject: 'math', ageTier: 'junior', qType: 'cloze', prompt: '找规律填空：5 , 10 , 15 , [ ___ ] , 25', subPrompt: '数列秘卷 · 五连跳', options: ['20', '18', '22', '16'], answerText: '20', explain: '每次加 5：15 + 5 = 20。' },
    // middle (三四年级)
    { id: 'ma_m_cl4', subject: 'math', ageTier: 'middle', qType: 'cloze', prompt: '单位换算：3 千米 = [ ___ ] 米', subPrompt: '长度单位进率', options: ['3000', '300', '30', '30000'], answerText: '3000', explain: '1 千米 = 1000 米，所以 3 千米 = 3000 米。' },
    { id: 'ma_m_cl5', subject: 'math', ageTier: 'middle', qType: 'cloze', prompt: '补全等式：72 ÷ [ ___ ] = 9', subPrompt: '表内乘除逆推', options: ['8', '7', '9', '6'], answerText: '8', explain: '八九七十二：72 ÷ 8 = 9。' },
    { id: 'ma_m_cl6', subject: 'math', ageTier: 'middle', qType: 'cloze', prompt: '倍增规律：2 , 4 , 8 , 16 , [ ___ ]', subPrompt: '每次乘 2', options: ['32', '24', '20', '36'], answerText: '32', explain: '后一项是前一项的 2 倍：16 × 2 = 32。' },
    // upper (五六年级)
    { id: 'ma_m_cl1', subject: 'math', ageTier: 'upper', qType: 'cloze', prompt: '找规律填空：1 , 4 , 9 , 16 , [ ___ ]', subPrompt: '平方数列推理', options: ['25', '20', '24', '32'], answerText: '25', explain: '依次是 1×1, 2×2, 3×3, 4×4, 5×5 = 25！' },
    { id: 'ma_m_cl2', subject: 'math', ageTier: 'upper', qType: 'cloze', prompt: '补全等式：8 × [ ___ ] - 6 = 50', subPrompt: '逆推简易方程', options: ['7', '6', '8', '9'], answerText: '7', explain: '先加回 6 得 56，56 ÷ 8 = 7。' },
    { id: 'ma_m_cl3', subject: 'math', ageTier: 'upper', qType: 'cloze', prompt: '斐波那契秘卷：1 , 1 , 2 , 3 , 5 , [ ___ ] , 13', subPrompt: '经典递推数列', options: ['8', '7', '9', '10'], answerText: '8', explain: '从第三项起每项等于前两项之和：3 + 5 = 8。' },
    // senior (初中)
    { id: 'ma_s_cl1', subject: 'math', ageTier: 'senior', qType: 'cloze', prompt: '补全完全平方公式：(a + b)² = a² + [ ___ ] + b²', subPrompt: '代数恒等式', options: ['2ab', 'ab', '4ab', '-2ab'], answerText: '2ab', explain: '完全平方公式中间项为 2ab。' },
    { id: 'ma_s_cl2', subject: 'math', ageTier: 'senior', qType: 'cloze', prompt: '若等腰三角形顶角为 80°，则它的每个底角是 [ ___ ]°', subPrompt: '等腰三角形性质', options: ['50', '40', '80', '60'], answerText: '50', explain: '(180° - 80°) ÷ 2 = 50°。' },
    { id: 'ma_s_cl3', subject: 'math', ageTier: 'senior', qType: 'cloze', prompt: '解方程：5x - 3 = 2x + 12，则 x = [ ___ ]', subPrompt: '移项合并同类项', options: ['5', '3', '4', '6'], answerText: '5', explain: '移项得 5x - 2x = 12 + 3，即 3x = 15，x = 5。' }
  ];

  const MATH_EXTRA_SPELL = [
    { id: 'max_j_s1', subject: 'math', ageTier: 'junior', title: '【算式炼金】拼出结果等于 12 的加法式', hint: '先找哪两个数加起来是 12', tokens: ['7', '+', '5', '=', '12'], altTokens: [['5', '+', '7', '=', '12']], distractors: ['-', '9'], displayJoiner: ' ', explain: '7 + 5 = 12。' },
    { id: 'max_m_s1', subject: 'math', ageTier: 'middle', title: '【算式炼金】拼出 24 点乘法等式', hint: '6 乘以几等于 24？', tokens: ['6', '×', '4', '=', '24'], altTokens: [['4', '×', '6', '=', '24']], distractors: ['+', '8'], displayJoiner: ' ', explain: '六四二十四：6 × 4 = 24。' },
    { id: 'max_s_s1', subject: 'math', ageTier: 'upper', title: '【公式炼金】拼出圆的面积公式（半径 r）', hint: '圆周率乘以半径的平方（六年级核心公式）', tokens: ['S', '=', 'π', '×', 'r²'], altTokens: [['S', '=', 'r²', '×', 'π']], distractors: ['2r', '+'], displayJoiner: ' ', explain: '圆的面积公式为 S = π × r²。' },
    { id: 'max_s_s2', subject: 'math', ageTier: 'senior', title: '【公式炼金】拼出完全平方展开式 (a + b)² =', hint: '首平方，尾平方，二倍乘积放中央', tokens: ['a²', '+', '2ab', '+', 'b²'], altTokens: [['a²', '+', 'b²', '+', '2ab']], distractors: ['-2ab', 'ab'], displayJoiner: ' ', explain: '(a + b)² = a² + 2ab + b²。' }
  ];

  // ==================== 3. 云梦竹林 (语文与博物百科) 多元题库 ====================
  const GENERAL_EXTRA_CHOICE = [
    // junior (一二年级)
    { id: 'gex_j_c1', subject: 'general', ageTier: 'junior', qType: 'choice', prompt: '【趣味字谜】“一口咬掉牛尾巴”打一个汉字，它是？', subPrompt: '传统猜字谜', options: ['告', '午', '生', '先'], answerText: '告', explain: '“牛”去掉下面的尾巴再加“口”，就是“告”字！' },
    { id: 'gex_j_c2', subject: 'general', ageTier: 'junior', qType: 'choice', prompt: '【自然百科】毛毛虫经过结茧蜕变，最终会变成什么？', subPrompt: '生命科学 · 变态发育', options: ['蝴蝶或蛾', '小青蛙', '蜻蜓', '瓢虫'], answerText: '蝴蝶或蛾', explain: '蝴蝶的一生经历卵 -> 幼虫(毛毛虫) -> 蛹 -> 成虫(蝴蝶)。' },
    { id: 'gex_j_c5', subject: 'general', ageTier: 'junior', qType: 'choice', prompt: '【惜时俗语】“一年之计在于春”的下一句是？', subPrompt: '一年级日积月累', options: ['一日之计在于晨', '寸金难买寸光阴', '花落知多少', '更上一层楼'], answerText: '一日之计在于晨', explain: '“一年之计在于春，一日之计在于晨”提醒我们珍惜春光与清晨。' },
    { id: 'gex_j_c6', subject: 'general', ageTier: 'junior', qType: 'choice', prompt: '【汉字加一笔】给汉字“日”里面加一横，会变成哪个字？', subPrompt: '趣味识字', options: ['目', '月', '口', '木'], answerText: '目', explain: '“日”字中间再加一横就变成了眼睛的“目”字。' },
    // middle (三四年级)
    { id: 'gex_j_c3', subject: 'general', ageTier: 'middle', qType: 'choice', prompt: '【传统节日】赛龙舟、吃粽子、挂艾草是为了纪念哪位古代诗人？', subPrompt: '中华民俗 · 端午节', options: ['屈原', '李白', '杜甫', '苏轼'], answerText: '屈原', explain: '农历五月初五端午节，流传着纪念爱国诗人屈原的习俗。' },
    { id: 'gex_j_c4', subject: 'general', ageTier: 'middle', qType: 'choice', prompt: '【成语故事】“画蛇添足”这个成语提醒我们做事不要？', subPrompt: '寓言成语智慧', options: ['多此一举反而弄巧成拙', '画画要认真细致', '走路要看清方向', '早起锻炼身体'], answerText: '多此一举反而弄巧成拙', explain: '给画好的蛇多添上脚，反而失去原本的奖赏，比喻多此一举。' },
    { id: 'gex_m_c1', subject: 'general', ageTier: 'middle', qType: 'choice', prompt: '【古诗意象】“不知细叶谁裁出，二月春风似剪刀”描写的是哪种树？', subPrompt: '唐诗鉴赏 · 咏柳', options: ['柳树', '松树', '枫树', '竹子'], answerText: '柳树', explain: '出自贺知章《咏柳》，把二月春风比作灵巧的剪刀裁剪柳叶。' },
    { id: 'gex_m_c4', subject: 'general', ageTier: 'middle', qType: 'choice', prompt: '【物理常识】彩虹通常出现在雨后天晴、且观察者处于什么位置时？', subPrompt: '光学现象 · 彩虹', options: ['背对太阳看水雾', '面对太阳看地面', '深夜仰望月亮', '闭上眼睛听雷声'], answerText: '背对太阳看水雾', explain: '阳光射入水滴折射反射色散，背对太阳才能看到七色彩虹。' },
    // upper (五六年级)
    { id: 'gex_m_c2', subject: 'general', ageTier: 'upper', qType: 'choice', prompt: '【天文博物】太阳系八大行星中，体积最大的一颗行星是？', subPrompt: '宇宙探索 · 行星', options: ['木星', '地球', '火星', '水星'], answerText: '木星', explain: '木星是太阳系最大的气态巨行星，体积超过地球的 1300 倍。' },
    { id: 'gex_m_c3', subject: 'general', ageTier: 'upper', qType: 'choice', prompt: '【历史名典】“草船借箭”的故事出自我国哪部古典四大名著？', subPrompt: '五年级名著 · 四大名著', options: ['《三国演义》', '《西游记》', '《水浒传》', '《红楼梦》'], answerText: '《三国演义》', explain: '诸葛亮利用大雾天气草船借箭，是五年级必读《三国演义》经典选篇。' },
    { id: 'gex_s_c3', subject: 'general', ageTier: 'upper', qType: 'choice', prompt: '【科技史话】我国北宋时期毕昇发明了哪项推动世界文明的伟大技术？', subPrompt: '古代四大发明', options: ['活字印刷术', '造纸术', '指南针', '火药'], answerText: '活字印刷术', explain: '北宋庆历年间毕昇发明泥活字印刷术，极大提高了书籍传播效率。' },
    { id: 'gex_s_c4', subject: 'general', ageTier: 'upper', qType: 'choice', prompt: '【地理博物】被称为“世界屋脊”、平均海拔超过 4000 米的高原是？', subPrompt: '中国地理 · 山河', options: ['青藏高原', '黄土高原', '云贵高原', '内蒙古高原'], answerText: '青藏高原', explain: '青藏高原是世界海拔最高的大高原，被誉为“世界屋脊”。' },
    // senior (初中)
    { id: 'gex_s_c1', subject: 'general', ageTier: 'senior', qType: 'choice', prompt: '【文史雅称】古代诗文中常用“桑梓”来代指什么？', subPrompt: '古诗文文化常识', options: ['故乡', '书信', '月亮', '岁月'], answerText: '故乡', explain: '古人常在住宅旁种植桑树和梓树，故以“桑梓”代指故乡。' },
    { id: 'gex_s_c2', subject: 'general', ageTier: 'senior', qType: 'choice', prompt: '【生物科学】绿色植物进行光合作用时，吸收二氧化碳并释放的主要气体是？', subPrompt: '生态循环 · 光合作用', options: ['氧气', '氮气', '氢气', '甲烷'], answerText: '氧气', explain: '植物在光照下将二氧化碳和水转化为有机物，并释放氧气。' },
    { id: 'gex_s_c5', subject: 'general', ageTier: 'senior', qType: 'choice', prompt: '【文言年龄称谓】古人称男子二十岁行冠礼之年为什么？', subPrompt: '古代礼仪年龄雅称', options: ['弱冠', '豆蔻', '而立', '不惑'], answerText: '弱冠', explain: '男子二十岁称“弱冠”；女子十三四岁称“豆蔻”；三十而立、四十不惑。' },
    { id: 'gex_s_c6', subject: 'general', ageTier: 'senior', qType: 'choice', prompt: '【史学双璧】北宋司马光主持编纂的我国第一部编年体通史巨著是？', subPrompt: '初中文史 · 史书体裁', options: ['《资治通鉴》', '《史记》', '《战国策》', '《春秋》'], answerText: '《资治通鉴》', explain: '司马光《资治通鉴》为编年体通史，与司马迁纪传体《史记》并称“史学双璧”。' }
  ];

  const GENERAL_JUDGE = [
    // junior (一二年级)
    { id: 'ge_j_jd1', subject: 'general', ageTier: 'junior', qType: 'judge', prompt: '【科普辨真】企鹅虽然是鸟类，但它们不会飞，却非常擅长游泳。', subPrompt: '动物百科', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '企鹅的翅膀演化成了流线型鳍状肢，是天生的游泳健将！' },
    { id: 'ge_j_jd2', subject: 'general', ageTier: 'junior', qType: 'judge', prompt: '【科普辨真】月亮本身像太阳一样会自己发光。', subPrompt: '天文小常识', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '月球自身不发光，我们看到的月光是它反射的太阳光。' },
    { id: 'ge_j_jd3', subject: 'general', ageTier: 'junior', qType: 'judge', prompt: '【诗词辨真】《静夜思》是唐代诗人李白写的。', subPrompt: '经典唐诗', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '“床前明月光”正是诗仙李白的千古名篇《静夜思》。' },
    { id: 'ge_j_jd4', subject: 'general', ageTier: 'junior', qType: 'judge', prompt: '【科普辨真】蜘蛛属于昆虫，因为它有 6 条腿。', subPrompt: '自然观察', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '蜘蛛有 8 条腿，属于节肢动物蛛形纲，不是 6 条腿的昆虫！' },
    // middle (三四年级)
    { id: 'ge_m_jd1', subject: 'general', ageTier: 'middle', qType: 'judge', prompt: '【科普辨真】鲸鱼生活在海里，但它不是鱼类，而是哺乳动物。', subPrompt: '海洋生物', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '鲸鱼用肺呼吸、胎生哺乳，属于海洋哺乳动物。' },
    { id: 'ge_m_jd4', subject: 'general', ageTier: 'middle', qType: 'judge', prompt: '【地理辨真】地球绕太阳公转一周大约需要 24 小时。', subPrompt: '地球运动', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '地球自转一周约 24 小时（一天），绕太阳公转一周约 365 天（一年）。' },
    { id: 'ge_m_jd5', subject: 'general', ageTier: 'middle', qType: 'judge', prompt: '【诗词辨真】“两个黄鹂鸣翠柳，一行白鹭上青天”是唐代杜甫的名句。', subPrompt: '三年级古诗', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '出自“诗圣”杜甫的《绝句》，色彩明丽清新。' },
    { id: 'ge_m_jd6', subject: 'general', ageTier: 'middle', qType: 'judge', prompt: '【成语辨真】“掩耳盗铃”比喻勤奋好学、虚心请教。', subPrompt: '寓言成语辨析', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '掩耳盗铃是捂住自己耳朵偷铃铛，比喻自欺欺人！' },
    // upper (五六年级)
    { id: 'ge_m_jd2', subject: 'general', ageTier: 'upper', qType: 'judge', prompt: '【科普辨真】声音在真空的外太空中可以传播得特别快。', subPrompt: '声学原理', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '声音传播需要介质（空气/水/固体），真空中无法传声！' },
    { id: 'ge_m_jd3', subject: 'general', ageTier: 'upper', qType: 'judge', prompt: '【典故辨真】“岁寒三友”指的是松、竹、梅三种植物。', subPrompt: '国风文化', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '松竹经冬不凋、梅花凌寒独放，合称“岁寒三友”。' },
    { id: 'ge_s_jd3', subject: 'general', ageTier: 'upper', qType: 'judge', prompt: '【科学辨真】水结冰后体积会变大，所以冰块能浮在水面上。', subPrompt: '水的反常膨胀', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '水结冰体积略微膨胀、密度变小，因此冰会浮在水面。' },
    { id: 'ge_u_jd1', subject: 'general', ageTier: 'upper', qType: 'judge', prompt: '【名著辨真】古典名著《西游记》的作者是明代小说家吴承恩。', subPrompt: '五年级名著阅读', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '吴承恩创作了家喻户晓的《西游记》；罗贯中著《三国演义》。' },
    // senior (初中)
    { id: 'ge_s_jd1', subject: 'general', ageTier: 'senior', qType: 'judge', prompt: '【科学辨真】光在真空中的传播速度约为每秒 30 万千米。', subPrompt: '物理常数', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '光速 c ≈ 299,792 km/s，通常记作每秒 30 万千米。' },
    { id: 'ge_s_jd2', subject: 'general', ageTier: 'senior', qType: 'judge', prompt: '【文史辨真】《史记》是我国第一部编年体通史。', subPrompt: '史学体裁陷阱', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '司马迁《史记》是第一部“纪传体”通史；《资治通鉴》才是编年体通史！' },
    { id: 'ge_s_jd4', subject: 'general', ageTier: 'senior', qType: 'judge', prompt: '【文史辨真】唐宋八大家中，苏洵、苏轼、苏辙合称“三苏”。', subPrompt: '文学史常识', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '真言印 · 正确', explain: '北宋眉山苏氏父子三人皆名列唐宋八大家，合称“三苏”。' },
    { id: 'ge_s_jd5', subject: 'general', ageTier: 'senior', qType: 'judge', prompt: '【古文辨真】《桃花源记》的作者是唐代诗人王维。', subPrompt: '初中古文名篇', options: ['真言印 · 正确', '伪咒破 · 错误'], answerText: '伪咒破 · 错误', explain: '《桃花源记》是东晋田园诗人陶渊明的代表作！' }
  ];

  const GENERAL_CLOZE = [
    // junior (一二年级)
    { id: 'ge_j_cl1', subject: 'general', ageTier: 'junior', qType: 'cloze', prompt: '【飞花令填空】春眠不觉晓，处处闻[ ___ ]鸟。', subPrompt: '孟浩然《春晓》', options: ['啼', '飞', '鸣', '歌'], answerText: '啼', explain: '“处处闻啼鸟”，啼鸟指欢快鸣叫的春鸟。' },
    { id: 'ge_j_cl2', subject: 'general', ageTier: 'junior', qType: 'cloze', prompt: '【飞花令填空】白日依山尽，[ ___ ]入海流。', subPrompt: '王之涣《登鹳雀楼》', options: ['黄河', '长江', '清溪', '大江'], answerText: '黄河', explain: '“白日依山尽，黄河入海流。”气势雄浑壮阔。' },
    { id: 'ge_j_cl3', subject: 'general', ageTier: 'junior', qType: 'cloze', prompt: '【自然填空】一年有四个季节，百花盛开的季节是[ ___ ]天。', subPrompt: '四季常识', options: ['春', '夏', '秋', '冬'], answerText: '春', explain: '春暖花开，百花争艳。' },
    { id: 'ge_m_cl1', subject: 'general', ageTier: 'junior', qType: 'cloze', prompt: '【飞花令填空】举头望明月，低头思[ ___ ]。', subPrompt: '李白《静夜思》', options: ['故乡', '朋友', '江山', '星河'], answerText: '故乡', explain: '一年级必背《静夜思》：举头望明月，低头思故乡。' },
    // middle (三四年级)
    { id: 'ge_m_cl4', subject: 'general', ageTier: 'middle', qType: 'cloze', prompt: '【飞花令填空】不知细叶谁裁出，二月春风似[ ___ ]。', subPrompt: '贺知章《咏柳》', options: ['剪刀', '画笔', '丝带', '明镜'], answerText: '剪刀', explain: '把二月春风比作裁剪柳叶的灵巧剪刀。' },
    { id: 'ge_m_cl2', subject: 'general', ageTier: 'middle', qType: 'cloze', prompt: '【飞花令填空】飞流直下三千尺，疑是[ ___ ]落九天。', subPrompt: '李白《望庐山瀑布》', options: ['银河', '白雪', '彩云', '星雨'], answerText: '银河', explain: '诗人把壮观的庐山瀑布比喻为从九天倾泻而下的银河。' },
    { id: 'ge_m_cl3', subject: 'general', ageTier: 'middle', qType: 'cloze', prompt: '【成语填空】守株待[ ___ ]，比喻不努力却妄想坐享侥幸。', subPrompt: '三年级寓言成语', options: ['兔', '鹿', '虎', '雁'], answerText: '兔', explain: '守株待兔出自《韩非子》，告诫我们不可心存侥幸。' },
    // upper (五六年级)
    { id: 'ge_u_cl1', subject: 'general', ageTier: 'upper', qType: 'cloze', prompt: '【飞花令填空】王师北定中原日，家祭无忘告[ ___ ]。', subPrompt: '陆游《示儿》 · 五年级古诗', options: ['乃翁', '故人', '苍天', '乡邻'], answerText: '乃翁', explain: '“乃翁”即你们的父亲，饱含爱国诗人陆游临终牵挂家国统一之情。' },
    { id: 'ge_u_cl2', subject: 'general', ageTier: 'upper', qType: 'cloze', prompt: '【飞花令填空】等闲识得东风面，万紫千红总是[ ___ ]。', subPrompt: '朱熹《春日》', options: ['春', '花', '新', '锦'], answerText: '春', explain: '出自宋代朱熹《春日》，描绘春回大地万紫千红的蓬勃生机。' },
    { id: 'ge_u_cl3', subject: 'general', ageTier: 'upper', qType: 'cloze', prompt: '【成语填空】负[ ___ ]请罪，讲述廉颇向蔺相如诚恳认错的典故。', subPrompt: '五年级《将相和》', options: ['荆', '薪', '剑', '弓'], answerText: '荆', explain: '出自《史记·廉颇蔺相如列传》（五年级课文《将相和》），廉颇背着荆条请罪。' },
    // senior (初中)
    { id: 'ge_s_cl1', subject: 'general', ageTier: 'senior', qType: 'cloze', prompt: '【飞花令填空】长风破浪会有时，直挂[ ___ ]济沧海。', subPrompt: '李白《行路难》', options: ['云帆', '孤舟', '白帆', '星帆'], answerText: '云帆', explain: '“直挂云帆济沧海”抒发了乘风破浪的豪情壮志。' },
    { id: 'ge_s_cl2', subject: 'general', ageTier: 'senior', qType: 'cloze', prompt: '【飞花令填空】落霞与孤鹜齐飞，秋水共[ ___ ]一色。', subPrompt: '王勃《滕王阁序》', options: ['长天', '碧空', '明月', '远山'], answerText: '长天', explain: '王勃笔下描绘鄱阳湖秋日黄昏水天相接的绝美画卷。' },
    { id: 'ge_s_cl3', subject: 'general', ageTier: 'senior', qType: 'cloze', prompt: '【科学填空】地球大气层中含量最多的气体是[ ___ ]气，约占 78%。', subPrompt: '空气化学组成', options: ['氮', '氧', '氢', '氩'], answerText: '氮', explain: '空气中氮气约占 78%，氧气约占 21%。' }
  ];

  const GENERAL_EXTRA_SPELL = [
    { id: 'gex_j_s1', subject: 'general', ageTier: 'junior', title: '【古诗炼字】按正确顺序拼出《春晓》第一句', hint: '春天睡得香，不知不觉天亮了', tokens: ['春', '眠', '不', '觉', '晓'], distractors: ['月', '风'], displayJoiner: '', explain: '孟浩然《春晓》首句：春眠不觉晓。' },
    { id: 'gex_m_s1', subject: 'general', ageTier: 'middle', title: '【成语炼金】拼出形容“非常专注”的成语', hint: '全神什么注？', tokens: ['全', '神', '贯', '注'], distractors: ['心', '意'], displayJoiner: '', explain: '全神贯注：全部精神集中在一点上，形容高度专注。' },
    { id: 'gex_s_s1', subject: 'general', ageTier: 'upper', title: '【名句炼字】拼出“海内存知己”的下一句', hint: '哪怕相隔天涯，也像近邻一样', tokens: ['天', '涯', '若', '比', '邻'], distractors: ['远', '乡'], displayJoiner: '', explain: '王勃《送杜少府之任蜀州》：海内存知己，天涯若比邻。' },
    { id: 'gex_s_s2', subject: 'general', ageTier: 'senior', title: '【古文炼字】拼出《爱莲说》赞美莲花高洁名句', hint: '出淤泥而______', tokens: ['出', '淤', '泥', '而', '不', '染'], distractors: ['濯', '清'], displayJoiner: '', explain: '周敦颐《爱莲说》：“出淤泥而不染，濯清涟而不妖。”' }
  ];

  // ==================== 4. 动态程序化出题器（永不枯竭！） ====================
  function generateDynamicMathJudge(ageTier, count = 3) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const isTrue = Math.random() < 0.5;
      let expr = '';
      let shown = 0;
      let real = 0;
      if (ageTier === 'junior') {
        const a = randInt(4, 15);
        const b = randInt(3, 12);
        real = a + b;
        shown = isTrue ? real : real + pickOne([-2, -1, 1, 2]);
        expr = `${a} + ${b} = ${shown}`;
      } else if (ageTier === 'middle') {
        const a = randInt(3, 9);
        const b = randInt(4, 9);
        const c = randInt(2, 10);
        real = a * b + c;
        shown = isTrue ? real : real + pickOne([-3, -2, 2, 4]);
        expr = `${a} × ${b} + ${c} = ${shown}`;
      } else if (ageTier === 'upper') {
        const a = randInt(3, 8);
        const b = randInt(4, 9);
        const k = randInt(3, 6);
        real = (a + b) * k;
        shown = isTrue ? real : a + b * k;
        expr = `(${a} + ${b}) × ${k} = ${shown}`;
      } else {
        const x = randInt(3, 11);
        const k = randInt(2, 5);
        const add = randInt(3, 12);
        const rhs = k * x + add;
        const fakeX = isTrue ? x : x + pickOne([-2, -1, 1, 2]);
        expr = `方程 ${k}x + ${add} = ${rhs} 的解是 x = ${fakeX}`;
        real = x;
        shown = fakeX;
      }
      out.push({
        id: `dyn_ma_jd_${ageTier}_${Date.now()}_${i}_${randInt(10, 99)}`,
        subject: 'math',
        ageTier,
        qType: 'judge',
        prompt: `【闪电判算】${expr}，这个结论正确吗？`,
        subPrompt: '动态真伪演算',
        options: ['真言印 · 正确', '伪咒破 · 错误'],
        answerText: isTrue ? '真言印 · 正确' : '伪咒破 · 错误',
        explain: isTrue
          ? `演算完全准确，答案确实是 ${real}！`
          : `这是一道伪算！正确结果应为 ${real}，而不是 ${shown}。`
      });
    }
    return out;
  }

  function generateDynamicMathCloze(ageTier, count = 2) {
    const out = [];
    for (let i = 0; i < count; i++) {
      let prompt = '';
      let ans = 0;
      let explain = '';
      if (ageTier === 'junior') {
        const step = pickOne([2, 3, 5]);
        const start = randInt(1, 6) * step;
        const seq = [start, start + step, start + step * 2, start + step * 3, start + step * 4];
        ans = seq[3];
        prompt = `找规律补全秘卷：${seq[0]} , ${seq[1]} , ${seq[2]} , [ ___ ] , ${seq[4]}`;
        explain = `相邻两数相差 ${step}，所以 ${seq[2]} + ${step} = ${ans}。`;
      } else if (ageTier === 'middle') {
        const a = randInt(4, 9);
        const b = randInt(3, 9);
        const prod = a * b;
        ans = b;
        prompt = `补全乘法秘卷：${a} × [ ___ ] = ${prod}`;
        explain = `${prod} ÷ ${a} = ${b}。`;
      } else if (ageTier === 'upper') {
        const k = randInt(2, 5);
        const x = randInt(4, 12);
        const add = randInt(3, 11);
        const rhs = k * x + add;
        ans = x;
        prompt = `简易方程秘卷：${k} × [ ___ ] + ${add} = ${rhs}`;
        explain = `先算 ${rhs} - ${add} = ${k * x}，再除以 ${k} 得到 ${x}。`;
      } else {
        const d = randInt(3, 7);
        const a1 = randInt(2, 9);
        const seq = [a1, a1 + d, a1 + d * 2, a1 + d * 3, a1 + d * 4];
        ans = seq[4];
        prompt = `等差数列秘卷：${seq[0]} , ${seq[1]} , ${seq[2]} , ${seq[3]} , [ ___ ]`;
        explain = `公差为 ${d}，第 5 项为 ${seq[3]} + ${d} = ${ans}。`;
      }
      const wrongSet = new Set([ans]);
      const opts = [String(ans)];
      while (opts.length < 4) {
        const cand = Math.max(1, ans + pickOne([-4, -3, -2, -1, 1, 2, 3, 4, 5]));
        if (!wrongSet.has(cand)) {
          wrongSet.add(cand);
          opts.push(String(cand));
        }
      }
      out.push({
        id: `dyn_ma_cl_${ageTier}_${Date.now()}_${i}_${randInt(10, 99)}`,
        subject: 'math',
        ageTier,
        qType: 'cloze',
        prompt,
        subPrompt: '动态数列填空',
        options: opts,
        answerText: String(ans),
        explain
      });
    }
    return out;
  }

  const exported = {
    ENGLISH_EXTRA_CHOICE,
    ENGLISH_JUDGE,
    ENGLISH_CLOZE,
    ENGLISH_EXTRA_SPELL,
    MATH_EXTRA_CHOICE,
    MATH_JUDGE,
    MATH_CLOZE,
    MATH_EXTRA_SPELL,
    GENERAL_EXTRA_CHOICE,
    GENERAL_JUDGE,
    GENERAL_CLOZE,
    GENERAL_EXTRA_SPELL,
    generateDynamicMathJudge,
    generateDynamicMathCloze
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.richQuestionExpansion = exported;
  }
})();
