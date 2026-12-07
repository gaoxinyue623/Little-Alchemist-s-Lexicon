/**
 * 语文诗词与科学百科通识分级题库
 * junior: 6-8岁（启蒙古诗、生活安全常识、大自然观察）
 * middle: 9-11岁（唐诗宋词、四字成语、地理天文与科学现象）
 * senior: 12-15岁（古文名篇、历史典故、物理化学与人文百科）
 */

(function () {
const QUIZ = [
  // === 6-8岁 (junior) ===
  {
    id:'ge_j_q1',
    subject:'general',
    ageTier:'junior',
    prompt:'“春眠不觉晓”的下一句古诗是什么？',
    subPrompt:'孟浩然《春晓》 · 启蒙必背古诗',
    options: ['处处闻啼鸟','夜来风雨声','花落知多少','低头思故乡'],
    answerText:'处处闻啼鸟',
    explain:'《春晓》全诗：春眠不觉晓，处处闻啼鸟。夜来风雨声，花落知多少。'},
  {
    id:'ge_j_q2',
    subject:'general',
    ageTier:'junior',
    prompt:'被称为中国“国宝”、最爱吃竹子的动物是？',
    subPrompt:'动物小百科 · 自然常识',
    options: ['大熊猫','长颈鹿','企鹅','袋鼠'],
    answerText:'大熊猫',
    explain:'大熊猫是中国特有的珍稀动物，黑白相间，主要以竹子为食。'},
  {
    id:'ge_j_q3',
    subject:'general',
    ageTier:'junior',
    prompt:'遇到火灾危险时，应该拨打哪个紧急求助电话？',
    subPrompt:'安全小卫士 · 生活常识',
    options: ['119','120','110','122'],
    answerText:'119',
    explain:'火警 119；急救 120；匪警 110；交通事故 122。'},
  {
    id:'ge_j_q4',
    subject:'general',
    ageTier:'junior',
    prompt:'植物进行生长，通常最离不开下面哪组条件？',
    subPrompt:'自然探索 · 植物生长',
    options: ['阳光、水和空气','糖果和玩具','冰块和黑暗','塑料和铁块'],
    answerText:'阳光、水和空气',
    explain:'绝大多数绿色植物需要阳光、水分、空气和适宜温度才能健康生长。'},
  {
    id:'ge_j_q5',
    subject:'general',
    ageTier:'junior',
    prompt:'“谁知盘中餐，粒粒皆辛苦”告诉我们要怎么做？',
    subPrompt:'李绅《悯农》 · 传统美德',
    options: ['爱惜粮食，不浪费','多吃零食少吃饭','每天只睡懒觉','把米饭倒掉'],
    answerText:'爱惜粮食，不浪费',
    explain:'《悯农》描绘了农民耕作的辛劳，提醒我们珍惜每一粒粮食。'},

  // === 9-11岁 (middle) ===
  {
    id:'ge_m_q1',
    subject:'general',
    ageTier:'middle',
    prompt:'“飞流直下三千尺，疑是银河落九天”描写的是哪里的瀑布？',
    subPrompt:'李白《望庐山瀑布》 · 名胜诗词',
    options: ['庐山','黄山','泰山','华山'],
    answerText:'庐山',
    explain:'出自唐代李白《望庐山瀑布》，用夸张手法描绘江西庐山瀑布的壮观景象。'},
  {
    id:'ge_m_q2',
    subject:'general',
    ageTier:'middle',
    prompt:'太阳系八大行星中，体积最大的是哪一颗行星？',
    subPrompt:'天文百科 · 太阳系家族',
    options: ['木星','火星','地球','水星'],
    answerText:'木星',
    explain:'木星是太阳系中体积和质量最大的气态巨行星，体积可容纳约 1300 个地球。'},
  {
    id:'ge_m_q3',
    subject:'general',
    ageTier:'middle',
    prompt:'成语“温故知新”的意思最接近下列哪一项？',
    subPrompt:'成语积累 · 论语名言',
    options: ['复习旧知识从而获得新体会','喜欢温暖的旧衣服','知道今天天气变化','只学新课不看旧书'],
    answerText:'复习旧知识从而获得新体会',
    explain:'出自《论语》“温故而知新，可以为师矣”，“故”指学过的旧知识。'},
  {
    id:'ge_m_q4',
    subject:'general',
    ageTier:'middle',
    prompt:'中国古代“四大发明”不包括下面哪一项？',
    subPrompt:'中华历史文化 · 科技发明',
    options: ['地动仪','造纸术','指南针','活字印刷术'],
    answerText:'地动仪',
    explain:'四大发明是造纸术、指南针、火药、印刷术；地动仪是东汉张衡发明的测震仪器。'},
  {
    id:'ge_m_q5',
    subject:'general',
    ageTier:'middle',
    prompt:'水在标准大气压下结冰时的温度（冰点）是多少摄氏度？',
    subPrompt:'趣味物理 · 物态变化',
    options: ['0℃','100℃','-10℃','37℃'],
    answerText:'0℃',
    explain:'标准大气压下，水的冰点为 0℃，沸点为 100℃，人体正常体温约 37℃。'},

  // === 12-15岁 (senior) ===
  {
    id:'ge_s_q1',
    subject:'general',
    ageTier:'senior',
    prompt:'“先天下之忧而忧，后天下之乐而乐”出自哪篇千古名文？',
    subPrompt:'古文经典 · 宋代文学',
    options: ['范仲淹《岳阳楼记》','欧阳修《醉翁亭记》','王勃《滕王阁序》','柳宗元《小石潭记》'],
    answerText:'范仲淹《岳阳楼记》',
    explain:'出自北宋范仲淹《岳阳楼记》，体现了心系天下的家国情怀。'},
  {
    id:'ge_s_q2',
    subject:'general',
    ageTier:'senior',
    prompt:'雷雨天我们总是“先看到闪电，后听到雷声”，这是因为？',
    subPrompt:'物理通识 · 光速与声速',
    options: ['光速远大于声速','闪电发生得比打雷早很多','人眼比耳朵离云层更近','声波不会在空气中传播'],
    answerText:'光速远大于声速',
    explain:'闪电和雷声同时产生，但光速约 3×10⁸ m/s，远快于空气中约 340 m/s 的声速。'},
  {
    id:'ge_s_q3',
    subject:'general',
    ageTier:'senior',
    prompt:'开辟了陆上“丝绸之路”、出使西域的西汉使者是谁？',
    subPrompt:'中国古代史 · 中外交流',
    options: ['张骞','郑和','玄奘','鉴真'],
    answerText:'张骞',
    explain:'汉武帝时期张骞出使西域，促进了汉朝与西域各国的往来，奠定了丝绸之路基础。'},
  {
    id:'ge_s_q4',
    subject:'general',
    ageTier:'senior',
    prompt:'绿色植物通过光合作用吸收二氧化碳，并释放出哪种气体？',
    subPrompt:'生物与化学 · 光合作用',
    options: ['氧气','氮气','氢气','氦气'],
    answerText:'氧气',
    explain:'光合作用利用光能将二氧化碳和水转化为有机物，并释放氧气维持碳氧平衡。'},
  {
    id:'ge_s_q5',
    subject:'general',
    ageTier:'senior',
    prompt:'成语“破釜沉舟”与历史上哪位人物的巨鹿之战有关？',
    subPrompt:'历史典故 · 成语溯源',
    options: ['项羽','刘邦','韩信','勾践'],
    answerText:'项羽',
    explain:'巨鹿之战中项羽下令砸破做饭的锅（釜）、凿沉渡船，以示必胜决心。'}
];

const MATCH = [
  // junior
  { id:'ge_j_m1', subject:'general', ageTier:'junior', left:'举头望明月', right:'低头思故乡', note:'李白《静夜思》'},
  { id:'ge_j_m2', subject:'general', ageTier:'junior', left:'白毛浮绿水', right:'红掌拨清波', note:'骆宾王《咏鹅》'},
  { id:'ge_j_m3', subject:'general', ageTier:'junior', left:'小蜜蜂采花蜜', right:'酿造香甜蜂蜜', note:'昆虫常识'},
  { id:'ge_j_m4', subject:'general', ageTier:'junior', left:'过马路看信号', right:'红灯停绿灯行', note:'交通安全规则'},
  { id:'ge_j_m5', subject:'general', ageTier:'junior', left:'欲穷千里目', right:'更上一层楼', note:'王之涣《登鹳雀楼》'},
  { id:'ge_j_m6', subject:'general', ageTier:'junior', left:'蝌蚪长大后', right:'变成小青蛙', note:'两栖动物变态发育'},

  // middle
  { id:'ge_m_m1', subject:'general', ageTier:'middle', left:'两个黄鹂鸣翠柳', right:'一行白鹭上青天', note:'杜甫《绝句》'},
  { id:'ge_m_m2', subject:'general', ageTier:'middle', left:'不识庐山真面目', right:'只缘身在此山中', note:'苏轼《题西林壁》'},
  { id:'ge_m_m3', subject:'general', ageTier:'middle', left:'李白', right:'诗仙', note:'浪漫主义诗人李白'},
  { id:'ge_m_m4', subject:'general', ageTier:'middle', left:'杜甫', right:'诗圣', note:'现实主义诗人杜甫'},
  { id:'ge_m_m5', subject:'general', ageTier:'middle', left:'守株待兔', right:'死守狭隘经验不知变通', note:'寓言成语'},
  { id:'ge_m_m6', subject:'general', ageTier:'middle', left:'地球自转一圈', right:'约 24 小时（一天）', note:'地理常识'},
  { id:'ge_m_m7', subject:'general', ageTier:'middle', left:'造纸术改进者', right:'东汉蔡伦', note:'历史科技人物'},

  // senior
  { id:'ge_s_m1', subject:'general', ageTier:'senior', left:'会当凌绝顶', right:'一览众山小', note:'杜甫《望岳》'},
  { id:'ge_s_m2', subject:'general', ageTier:'senior', left:'海内存知己', right:'天涯若比邻', note:'王勃《送杜少府之任蜀州》'},
  { id:'ge_s_m3', subject:'general', ageTier:'senior', left:'长风破浪会有时', right:'直挂云帆济沧海', note:'李白《行路难》'},
  { id:'ge_s_m4', subject:'general', ageTier:'senior', left:'化学符号 O₂', right:'氧气', note:'常见气体化学式'},
  { id:'ge_s_m5', subject:'general', ageTier:'senior', left:'化学符号 CO₂', right:'二氧化碳', note:'温室气体与光合原料'},
  { id:'ge_s_m6', subject:'general', ageTier:'senior', left:'卧薪尝胆', right:'越王勾践发愤图强', note:'春秋历史典故'},
  { id:'ge_s_m7', subject:'general', ageTier:'senior', left:'牛顿第一定律', right:'惯性定律', note:'经典力学基础'}
];

const SPELL = [
  // junior
  {
    id:'ge_j_s1',
    subject:'general',
    ageTier:'junior',
    title:'拼出李白名句（《静夜思》第一句）',
    hint:'5 个字，描写夜晚看到月光洒在床前',
    tokens: ['床','前','明','月','光'],
    distractors: ['地上','霜'],
    explain:'“床前明月光，疑是地上霜。”——唐·李白《静夜思》。'},
  {
    id:'ge_j_s2',
    subject:'general',
    ageTier:'junior',
    title:'按一年四季顺序排好季节卡片',
    hint:'从万物复苏的春天开始',
    tokens: ['春','夏','秋','冬'],
    distractors: ['雨'],
    displayJoiner: ' → ',
    explain:'一年四季依次更替：春 → 夏 → 秋 → 冬。'},
  {
    id:'ge_j_s3',
    subject:'general',
    ageTier:'junior',
    title:'拼出《登鹳雀楼》励志诗句',
    hint:'5 个字，“欲穷千里目”的下一句',
    tokens: ['更','上','一','层','楼'],
    distractors: ['高','山'],
    explain:'“欲穷千里目，更上一层楼”鼓励我们不断进步、站得更高看得更远。'},

  // middle
  {
    id:'ge_m_s1',
    subject:'general',
    ageTier:'middle',
    title:'拼出四字成语：比喻在关键处加上一笔使作品传神',
    hint:'传说张僧繇给画上的龙点上眼睛，龙便飞走了',
    tokens: ['画','龙','点','睛'],
    distractors: ['蛇','添'],
    explain:'画龙点睛：比喻作文或说话时在关键处加上精辟语句，使内容更加生动传神。'},
  {
    id:'ge_m_s2',
    subject:'general',
    ageTier:'middle',
    title:'按距离太阳由近到远排列前 4 颗行星',
    hint:'水、金、地、火……',
    tokens: ['水星','金星','地球','火星'],
    distractors: ['木星','海王星'],
    displayJoiner: ' → ',
    explain:'太阳系行星由近及远：水星、金星、地球、火星、木星、土星、天王星、海王星。'},
  {
    id:'ge_m_s3',
    subject:'general',
    ageTier:'middle',
    title:'拼出王安石《泊船瓜洲》名句',
    hint:'7 个字：春风又绿______',
    tokens: ['春','风','又','绿','江','南','岸'],
    distractors: ['吹','北'],
    explain:'“春风又绿江南岸，明月何时照我还”中的“绿”字是千古锤炼字眼的典范。'},

  // senior
  {
    id:'ge_s_s1',
    subject:'general',
    ageTier:'senior',
    title:'按朝代先后顺序排列以下四个历史时期',
    hint:'唐宋元明清之前的脉络：秦汉 → 唐 → 宋 → 明',
    tokens: ['秦朝','唐朝','宋朝','明朝'],
    distractors: ['清朝'],
    displayJoiner: ' → ',
    explain:'主要朝代顺序：夏商与西周，东周分两段，春秋和战国，一统秦两汉，三分魏蜀吴，二晋前后延，南北朝并立，隋唐五代传，宋元明清后。'},
  {
    id:'ge_s_s2',
    subject:'general',
    ageTier:'senior',
    title:'拼出苏轼《水调歌头》中秋祝福名句',
    hint:'5 个字，“但愿人长久”的下一句',
    tokens: ['千','里','共','婵','娟'],
    distractors: ['明','月'],
    explain:'“但愿人长久，千里共婵娟”中“婵娟”指代美好的明月，表达对亲人的思念与祝愿。'},
  {
    id:'ge_s_s3',
    subject:'general',
    ageTier:'senior',
    title:'拼出《论语》治学名句：学而不思则罔',
    hint:'6 个字，写出它的对称下句',
    tokens: ['思','而','不','学','则','殆'],
    distractors: ['罔','知'],
    explain:'“学而不思则罔，思而不学则殆”阐明了学习与思考必须相辅相成。'}
];

const generalBankExport = {
  QUIZ,
  MATCH,
  SPELL
};

if (typeof module !=='undefined'&& module.exports) {
  module.exports = generalBankExport;
}
if (typeof globalThis !=='undefined') {
  globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
  globalThis.FLA_MODULES.generalBank = generalBankExport;
}
})();
