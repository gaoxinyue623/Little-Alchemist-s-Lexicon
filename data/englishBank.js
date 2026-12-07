/**
 * 趣味英语分级题库
 * junior: 6-8岁（启蒙词汇、自然拼读入门）
 * middle: 9-11岁（核心短语、日常句型与基础语法）
 * senior: 12-15岁（进阶词汇辨析、时态语法与阅读语境）
 */

(function () {
const QUIZ = [
  // === 6-8岁 (junior) ===
  {
    id:'en_j_q1',
    subject:'english',
    ageTier:'junior',
    prompt:'单词"apple"的中文意思是？',
    subPrompt:'水果词汇 · 启蒙必背',
    options: ['苹果','香蕉','草莓','西瓜'],
    answerText:'苹果',
    explain:'apple [ˈæpl] 意为“苹果”，以元音音素开头，前面用 an：an apple。'},
  {
    id:'en_j_q2',
    subject:'english',
    ageTier:'junior',
    prompt:'看到可爱的小猫，用英语怎么说？',
    subPrompt:'动物伙伴 · 基础听说',
    options: ['cat','dog','bird','fish'],
    answerText:'cat',
    explain:'cat 是“猫”，dog 是“狗”，bird 是“鸟”，fish 是“鱼”。'},
  {
    id:'en_j_q3',
    subject:'english',
    ageTier:'junior',
    prompt:'早上见到老师，应该礼貌地说哪一句？',
    subPrompt:'日常交际 · 礼貌用语',
    options: ['Good morning!','Good night!','Goodbye!','I am hungry.'],
    answerText:'Good morning!',
    explain:'Good morning! 用于早晨问好；Good night! 是睡前道晚安。'},
  {
    id:'en_j_q4',
    subject:'english',
    ageTier:'junior',
    prompt:'晴朗天空的颜色"蓝色"对应哪个单词？',
    subPrompt:'缤纷色彩 · 视觉联想',
    options: ['blue','red','green','yellow'],
    answerText:'blue',
    explain:'blue 蓝色；red 红色；green 绿色；yellow 黄色。'},
  {
    id:'en_j_q5',
    subject:'english',
    ageTier:'junior',
    prompt:'一只手有 5 根手指，数字"5"的英文是？',
    subPrompt:'数字英文 · 基础计数',
    options: ['five','four','six','three'],
    answerText:'five',
    explain:'1~6 依次是：one, two, three, four, five, six。'},
  {
    id:'en_j_q6',
    subject:'english',
    ageTier:'junior',
    prompt:'鼻子长长的大象，英文单词是？',
    subPrompt:'动物世界 · 趣味词汇',
    options: ['elephant','monkey','tiger','rabbit'],
    answerText:'elephant',
    explain:'elephant 大象；monkey 猴子；tiger 老虎；rabbit 兔子。'},

  // === 9-11岁 (middle) ===
  {
    id:'en_m_q1',
    subject:'english',
    ageTier:'middle',
    prompt:'She ______ books in the library every Sunday.',
    subPrompt:'一般现在时 · 第三人称单数',
    options: ['reads','read','reading','to read'],
    answerText:'reads',
    explain:'every Sunday 表示经常性动作，主语 She 是第三人称单数，动词用 reads。'},
  {
    id:'en_m_q2',
    subject:'english',
    ageTier:'middle',
    prompt:'"library"指的是学校的哪个场所？',
    subPrompt:'校园场景 · 核心名词',
    options: ['图书馆','体育馆','食堂','实验室'],
    answerText:'图书馆',
    explain:'library 是图书馆；体育馆是 gym，食堂常说 dining hall / canteen。'},
  {
    id:'en_m_q3',
    subject:'english',
    ageTier:'middle',
    prompt:'— How ______ are these pencils?\n— Twelve yuan.',
    subPrompt:'疑问词辨析 · 购物问答',
    options: ['much','many','old','tall'],
    answerText:'much',
    explain:'回答是价格 Twelve yuan，询问价钱固定使用 How much。'},
  {
    id:'en_m_q4',
    subject:'english',
    ageTier:'middle',
    prompt:'一年中最寒冷的季节"冬天"用英语怎么说？',
    subPrompt:'四季与天气 · 常用词汇',
    options: ['winter','summer','autumn','spring'],
    answerText:'winter',
    explain:'四季：spring 春、summer 夏、autumn/fall 秋、winter 冬。'},
  {
    id:'en_m_q5',
    subject:'english',
    ageTier:'middle',
    prompt:'We went to the museum ______.',
    subPrompt:'一般过去时 · 时间标志词',
    options: ['yesterday','tomorrow','next week','every day'],
    answerText:'yesterday',
    explain:'went 是 go 的过去式，搭配过去时间状语 yesterday（昨天）。'},
  {
    id:'en_m_q6',
    subject:'english',
    ageTier:'middle',
    prompt:'"take care of"最贴近下列哪个短语的意思？',
    subPrompt:'高频动词短语 · 同义替换',
    options: ['look after（照顾）','look for（寻找）','look at（看）','put on（穿上）'],
    answerText:'look after（照顾）',
    explain:'take care of 与 look after 都表示“照顾、照料”。'},

  // === 12-15岁 (senior) ===
  {
    id:'en_s_q1',
    subject:'english',
    ageTier:'senior',
    prompt:'Although it rained heavily, ______ nobody was late for the match.',
    subPrompt:'让步状语从句 · 连词陷阱',
    options: ['（不填）','but','however','so'],
    answerText:'（不填）',
    explain:'英语中 although / though 不能与 but 在同一句中连用，因此主句前不加 but。'},
  {
    id:'en_s_q2',
    subject:'english',
    ageTier:'senior',
    prompt:'The scientist made an important ______ in clean energy.',
    subPrompt:'词形与词义 · 科技语境',
    options: ['discovery','invent','discover','invents'],
    answerText:'discovery',
    explain:'形容词 important 后接名词，make a discovery 意为“做出重要发现”。'},
  {
    id:'en_s_q3',
    subject:'english',
    ageTier:'senior',
    prompt:'This documentary is well worth ______ twice.',
    subPrompt:'非谓语固定搭配 · 核心考点',
    options: ['watching','to watch','watched','watch'],
    answerText:'watching',
    explain:'be worth doing sth. 是固定用法，主动形式表被动含义，“值得被看”。'},
  {
    id:'en_s_q4',
    subject:'english',
    ageTier:'senior',
    prompt:'单词"environment"的准确含义是？',
    subPrompt:'高频学术词 · 环保主题',
    options: ['环境','实验','设备','娱乐'],
    answerText:'环境',
    explain:'environment 环境；experiment 实验；equipment 设备；entertainment 娱乐。'},
  {
    id:'en_s_q5',
    subject:'english',
    ageTier:'senior',
    prompt:'Neither Tom nor his classmates ______ seen this movie yet.',
    subPrompt:'主谓一致 · 就近原则',
    options: ['have','has','is','was'],
    answerText:'have',
    explain:'neither...nor... 遵循“就近原则”，靠近谓语的 his classmates 为复数，且有 yet 用现在完成时 have。'},
  {
    id:'en_s_q6',
    subject:'english',
    ageTier:'senior',
    prompt:'To protect our eyes, we should avoid ______ in dim light.',
    subPrompt:'动词搭配 · 动名词作宾语',
    options: ['reading','to read','read','reads'],
    answerText:'reading',
    explain:'avoid doing sth. 表示“避免做某事”，后接动名词 reading。'}
];

const MATCH = [
  // junior
  { id:'en_j_m1', subject:'english', ageTier:'junior', left:'dog', right:'小狗', note:'dog 小狗'},
  { id:'en_j_m2', subject:'english', ageTier:'junior', left:'banana', right:'香蕉', note:'banana 香蕉'},
  { id:'en_j_m3', subject:'english', ageTier:'junior', left:'sun', right:'太阳', note:'sun 太阳'},
  { id:'en_j_m4', subject:'english', ageTier:'junior', left:'book', right:'书本', note:'book 书本'},
  { id:'en_j_m5', subject:'english', ageTier:'junior', left:'milk', right:'牛奶', note:'milk 牛奶'},
  { id:'en_j_m6', subject:'english', ageTier:'junior', left:'bird', right:'小鸟', note:'bird 小鸟'},
  { id:'en_j_m7', subject:'english', ageTier:'junior', left:'tree', right:'大树', note:'tree 大树'},
  { id:'en_j_m8', subject:'english', ageTier:'junior', left:'star', right:'星星', note:'star 星星'},

  // middle
  { id:'en_m_m1', subject:'english', ageTier:'middle', left:'delicious', right:'美味的', note:'delicious 美味的'},
  { id:'en_m_m2', subject:'english', ageTier:'middle', left:'hospital', right:'医院', note:'hospital 医院'},
  { id:'en_m_m3', subject:'english', ageTier:'middle', left:'umbrella', right:'雨伞', note:'umbrella 雨伞'},
  { id:'en_m_m4', subject:'english', ageTier:'middle', left:'mountain', right:'高山', note:'mountain 高山'},
  { id:'en_m_m5', subject:'english', ageTier:'middle', left:'give up', right:'放弃', note:'give up 放弃'},
  { id:'en_m_m6', subject:'english', ageTier:'middle', left:'on time', right:'准时', note:'on time 准时'},
  { id:'en_m_m7', subject:'english', ageTier:'middle', left:'festival', right:'节日', note:'festival 节日'},
  { id:'en_m_m8', subject:'english', ageTier:'middle', left:'exercise', right:'锻炼', note:'exercise 锻炼/练习'},

  // senior
  { id:'en_s_m1', subject:'english', ageTier:'senior', left:'courage', right:'勇气', note:'courage 勇气'},
  { id:'en_s_m2', subject:'english', ageTier:'senior', left:'knowledge', right:'知识', note:'knowledge 知识'},
  { id:'en_s_m3', subject:'english', ageTier:'senior', left:'depend on', right:'依靠/取决于', note:'depend on 依靠'},
  { id:'en_s_m4', subject:'english', ageTier:'senior', left:'patient', right:'耐心的/病人', note:'patient 耐心的；病人'},
  { id:'en_s_m5', subject:'english', ageTier:'senior', left:'confident', right:'自信的', note:'confident 自信的'},
  { id:'en_s_m6', subject:'english', ageTier:'senior', left:'achieve', right:'实现/取得', note:'achieve 实现目标'},
  { id:'en_s_m7', subject:'english', ageTier:'senior', left:'traditional', right:'传统的', note:'traditional 传统的'},
  { id:'en_s_m8', subject:'english', ageTier:'senior', left:'volunteer', right:'志愿者', note:'volunteer 志愿者'}
];

const SPELL = [
  // junior
  {
    id:'en_j_s1',
    subject:'english',
    ageTier:'junior',
    title:'拼出单词：小猫',
    hint:'3 个字母，喵喵叫的宠物',
    tokens: ['C','A','T'],
    distractors: ['O','D'],
    explain:'C-A-T → cat（小猫），元音字母 a 发 /æ/ 音。'},
  {
    id:'en_j_s2',
    subject:'english',
    ageTier:'junior',
    title:'拼出单词：太阳',
    hint:'3 个字母，白天在天上发光发热',
    tokens: ['S','U','N'],
    distractors: ['A','M'],
    explain:'S-U-N → sun（太阳），sunny 就是“晴朗的”。'},
  {
    id:'en_j_s3',
    subject:'english',
    ageTier:'junior',
    title:'拼出单词：鱼',
    hint:'4 个字母，在水里游来游去',
    tokens: ['F','I','S','H'],
    distractors: ['E','T'],
    explain:'F-I-S-H → fish（鱼），字母组合 sh 发 /ʃ/ 音。'},
  {
    id:'en_j_s4',
    subject:'english',
    ageTier:'junior',
    title:'拼出单词：书本',
    hint:'4 个字母，中间有两个相同的字母 O',
    tokens: ['B','O','O','K'],
    distractors: ['L','E'],
    explain:'B-O-O-K → book（书本），oo 组合发短音 /ʊ/。'},

  // middle
  {
    id:'en_m_s1',
    subject:'english',
    ageTier:'middle',
    title:'拼出单词：学校',
    hint:'6 个字母，以 S-C-H 开头',
    tokens: ['S','C','H','O','O','L'],
    distractors: ['K','E'],
    explain:'S-C-H-O-O-L → school（学校），ch 在这里发 /k/ 音。'},
  {
    id:'en_m_s2',
    subject:'english',
    ageTier:'middle',
    title:'拼出单词：朋友',
    hint:'6 个字母，记住口诀"i 在 e 前面"',
    tokens: ['F','R','I','E','N','D'],
    distractors: ['A','T'],
    explain:'F-R-I-E-N-D → friend（朋友），注意 ie 的顺序不要颠倒。'},
  {
    id:'en_m_s3',
    subject:'english',
    ageTier:'middle',
    title:'拼出英文句子：我喜欢读书',
    hint:'按英语语序点击词块组成句子',
    tokens: ['I','like','reading','books'],
    distractors: ['likes','am'],
    displayJoiner:'',
    explain:'like doing sth. 表示喜爱做某事：I like reading books.'},
  {
    id:'en_m_s4',
    subject:'english',
    ageTier:'middle',
    title:'拼出单词：水',
    hint:'5 个字母，生命之源，以 W 开头',
    tokens: ['W','A','T','E','R'],
    distractors: ['O','L'],
    explain:'W-A-T-E-R → water（水），不可数名词。'},

  // senior
  {
    id:'en_s_s1',
    subject:'english',
    ageTier:'senior',
    title:'拼出单词：未来',
    hint:'6 个字母，in the ______（在未来）',
    tokens: ['F','U','T','U','R','E'],
    distractors: ['A','E','N'],
    explain:'F-U-T-U-R-E → future（未来、将来），后缀 -ture 发 /tʃə(r)/。'},
  {
    id:'en_s_s2',
    subject:'english',
    ageTier:'senior',
    title:'拼出单词：科学',
    hint:'7 个字母，scientist 的词根名词',
    tokens: ['S','C','I','E','N','C','E'],
    distractors: ['S','A','T'],
    explain:'S-C-I-E-N-C-E → science（科学），注意开头是 sci-。'},
  {
    id:'en_s_s3',
    subject:'english',
    ageTier:'senior',
    title:'组句挑战：熟能生巧（英语谚语）',
    hint:'3 个词的经典谚语',
    tokens: ['Practice','makes','perfect'],
    distractors: ['make','good','doing'],
    displayJoiner:'',
    explain:'Practice makes perfect. 意为“熟能生巧”，动名词/不可数名词作主语谓语用单数 makes。'},
  {
    id:'en_s_s4',
    subject:'english',
    ageTier:'senior',
    title:'拼出单词：相信 / 信任',
    hint:'7 个字母，be- 开头，中间含 lie',
    tokens: ['B','E','L','I','E','V','E'],
    distractors: ['E','I','F'],
    explain:'B-E-L-I-E-V-E → believe（相信），巧记：中间藏着一个 lie！'}
];

const englishBankExport = {
  QUIZ,
  MATCH,
  SPELL
};

if (typeof module !=='undefined'&& module.exports) {
  module.exports = englishBankExport;
}
if (typeof globalThis !=='undefined') {
  globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
  globalThis.FLA_MODULES.englishBank = englishBankExport;
}
})();
