/**
 * 数学与逻辑思维四档年级题库（静态精选逻辑题 + 动态随机口算生成器）
 * junior: 一二年级（20~100以内加减、钟表图形与简单找规律）
 * middle: 三四年级（两位数乘除、四则混合顺序、长方形周长面积与有余数除法）
 * upper : 五六年级（小数分数百分数、因数质数、简易方程、多边形与圆面积、植树/鸡兔同笼）
 * senior: 初中（有理数与乘方根式、整式乘法公式、勾股定理、一次函数与古典概率）
 */

(function () {
const QUIZ = [
  // === 一二年级 (junior) ===
  {
    id:'ma_j_q1',
    subject:'math',
    ageTier:'junior',
    prompt:'小兔拔了 8 根胡萝卜，又拔了 7 根，一共有几根？',
    subPrompt:'20以内进位加法 · 凑十法',
    options: ['15','14','16','13'],
    answerText:'15',
    explain:'用“凑十法”：把 7 分成 2 和 5，8 + 2 = 10，10 + 5 = 15。'},
  {
    id:'ma_j_q2',
    subject:'math',
    ageTier:'junior',
    prompt:'找规律填数：2，4，6，8，（  ）',
    subPrompt:'数列启蒙 · 双数规律',
    options: ['10','9','11','12'],
    answerText:'10',
    explain:'相邻两个数每次加 2（偶数列），8 + 2 = 10。'},
  {
    id:'ma_j_q3',
    subject:'math',
    ageTier:'junior',
    prompt:'正方形有 4 条边，两个独立的正方形一共有几条边？',
    subPrompt:'几何图形认知 · 基础计数',
    options: ['8 条','6 条','7 条','9 条'],
    answerText:'8 条',
    explain:'一个正方形 4 条边，两个独立正方形是 4 + 4 = 8 条边。'},
  {
    id:'ma_j_q4',
    subject:'math',
    ageTier:'junior',
    prompt:'盒子里有 16 颗糖，吃掉 9 颗后还剩几颗？',
    subPrompt:'20以内退位减法 · 破十法',
    options: ['7','6','8','9'],
    answerText:'7',
    explain:'用“破十法”：10 - 9 = 1，1 + 6 = 7，所以 16 - 9 = 7。'},
  {
    id:'ma_j_q5',
    subject:'math',
    ageTier:'junior',
    prompt:'排队做操时，小明前面有 4 人，后面有 3 人，这一队共有几人？',
    subPrompt:'排队逻辑 · 别忘算自己',
    options: ['8 人','7 人','6 人','9 人'],
    answerText:'8 人',
    explain:'前面 4 人 + 后面 3 人 + 小明自己 1 人 = 8 人！'},

  // === 三四年级 (middle) ===
  {
    id:'ma_m_q1',
    subject:'math',
    ageTier:'middle',
    prompt:'一个长方形长 8 厘米、宽 5 厘米，它的周长是多少厘米？',
    subPrompt:'平面几何 · 长方形周长',
    options: ['26 厘米','40 厘米','13 厘米','24 厘米'],
    answerText:'26 厘米',
    explain:'长方形周长 = (长 + 宽) × 2 = (8 + 5) × 2 = 26（厘米）；40 是面积哦！'},
  {
    id:'ma_m_q2',
    subject:'math',
    ageTier:'middle',
    prompt:'计算：24 + 16 ÷ 4 = ？',
    subPrompt:'四则运算顺序 · 先乘除后加减',
    options: ['28','10','30','20'],
    answerText:'28',
    explain:'先算除法 16 ÷ 4 = 4，再算加法 24 + 4 = 28，不能先加后除。'},
  {
    id:'ma_m_q5',
    subject:'math',
    ageTier:'middle',
    prompt:'巧算：25 × 12 的结果是多少？',
    subPrompt:'乘法巧算 · 黄金搭档 25×4',
    options: ['300','250','320','280'],
    answerText:'300',
    explain:'把 12 拆成 4 × 3，利用 25 × 4 = 100，再乘 3 立得 300！'},
  {
    id:'ma_m_q6',
    subject:'math',
    ageTier:'middle',
    prompt:'一块长方形桌面长 9 分米、宽 6 分米，它的面积是多少平方分米？',
    subPrompt:'平面几何 · 长方形面积',
    options: ['54 平方分米','30 平方分米','45 平方分米','63 平方分米'],
    answerText:'54 平方分米',
    explain:'长方形面积 = 长 × 宽 = 9 × 6 = 54（平方分米）。'},
  {
    id:'ma_m_q7',
    subject:'math',
    ageTier:'middle',
    prompt:'有 26 颗魔力豆，每 4 颗装一小袋，最多装满几袋还剩几颗？',
    subPrompt:'有余数的除法 · 余数小于除数',
    options: ['6 袋余 2 颗','5 袋余 6 颗','6 袋余 4 颗','7 袋余 2 颗'],
    answerText:'6 袋余 2 颗',
    explain:'26 ÷ 4 = 6（袋）……2（颗），余数必须小于除数 4。'},

  // === 五六年级 (upper) ===
  {
    id:'ma_m_q3',
    subject:'math',
    ageTier:'upper',
    prompt:'找规律：1，1，2，3，5，8，（  ）',
    subPrompt:'经典思维 · 斐波那契数列',
    options: ['13','11','12','15'],
    answerText:'13',
    explain:'从第 3 项起，每个数等于前两个数之和：5 + 8 = 13。'},
  {
    id:'ma_m_q4',
    subject:'math',
    ageTier:'upper',
    prompt:'在 20 米长的小路一侧每隔 5 米栽一棵树（两端都栽），一共要栽几棵？',
    subPrompt:'五年级数学广角 · 植树问题',
    options: ['5 棵','4 棵','6 棵','3 棵'],
    answerText:'5 棵',
    explain:'间隔数 = 20 ÷ 5 = 4（段），两端都栽时棵数 = 间隔数 + 1 = 5（棵）。'},
  {
    id:'ma_s_q1',
    subject:'math',
    ageTier:'upper',
    prompt:'解简易方程：若 3x - 7 = 14，则 x 的值是多少？',
    subPrompt:'五年级简易方程 · 等式性质',
    options: ['7','5','9','21'],
    answerText:'7',
    explain:'两边同时加 7 得 3x = 21，再同时除以 3 得 x = 7。'},
  {
    id:'ma_s_q4',
    subject:'math',
    ageTier:'upper',
    prompt:'鸡兔同笼共 10 个头、28 条腿，请问兔子有几只？',
    subPrompt:'高年级经典应用 · 假设法',
    options: ['4 只','6 只','5 只','3 只'],
    answerText:'4 只',
    explain:'假设全是鸡则有 20 条腿，少算的 8 条腿来自兔子（每只多 2 条），8 ÷ 2 = 4 只兔。'},
  {
    id:'ma_u_q1',
    subject:'math',
    ageTier:'upper',
    prompt:'12 和 18 的最大公因数是多少？',
    subPrompt:'因数与倍数 · 短除法',
    options: ['6','3','9','36'],
    answerText:'6',
    explain:'12 = 2×6，18 = 3×6，它们公有的最大因数是 6（36 是最小公倍数）。'},
  {
    id:'ma_u_q2',
    subject:'math',
    ageTier:'upper',
    prompt:'一个圆的半径扩大到原来的 2 倍，它的面积会扩大到原来的几倍？',
    subPrompt:'六年级圆的面积 · S = πr²',
    options: ['4 倍','2 倍','6 倍','8 倍'],
    answerText:'4 倍',
    explain:'圆面积与半径平方成正比，半径乘 2，面积扩大为 2 × 2 = 4 倍。'},

  // === 初中 (senior) ===
  {
    id:'ma_s_q2',
    subject:'math',
    ageTier:'senior',
    prompt:'直角三角形的两条直角边分别为 6 和 8，斜边长是多少？',
    subPrompt:'勾股定理 · 经典勾股数',
    options: ['10','12','14','9'],
    answerText:'10',
    explain:'由勾股定理 c² = 6² + 8² = 36 + 64 = 100，故斜边 c = 10。'},
  {
    id:'ma_s_q3',
    subject:'math',
    ageTier:'senior',
    prompt:'同时抛掷两枚质地均匀的硬币，“一正一反”的概率是多少？',
    subPrompt:'古典概型 · 等可能结果列举',
    options: ['1/2','1/3','1/4','3/4'],
    answerText:'1/2',
    explain:'共有（正正、正反、反正、反反）4 种等可能结果，一正一反占 2 种，即 2/4 = 1/2。'},
  {
    id:'ma_s_q5',
    subject:'math',
    ageTier:'senior',
    prompt:'利用平方差公式速算：52² - 48² = ？',
    subPrompt:'整式乘法公式 · a² - b²',
    options: ['400','200','16','480'],
    answerText:'400',
    explain:'52² - 48² = (52 + 48) × (52 - 48) = 100 × 4 = 400。'},
  {
    id:'ma_s_q6',
    subject:'math',
    ageTier:'senior',
    prompt:'计算有理数算式：(-3)² - (-5) 的结果是？',
    subPrompt:'有理数乘方与加减 · 符号法则',
    options: ['14','-4','4','-14'],
    answerText:'14',
    explain:'(-3)² = 9，减去 (-5) 等于加上 5，9 + 5 = 14。'},
  {
    id:'ma_s_q7',
    subject:'math',
    ageTier:'senior',
    prompt:'一次函数 y = 2x - 4 的图象与 y 轴的交点坐标是？',
    subPrompt:'一次函数 · 坐标轴交点',
    options: ['(0, -4)','(2, 0)','(0, 4)','(-2, 0)'],
    answerText:'(0, -4)',
    explain:'与 y 轴相交时横坐标 x = 0，代入得 y = -4，故交点为 (0, -4)。'}
];

/**
 * 动态生成每次不重样的分龄口算快答题，让题库无限新鲜
 */
function generateDynamicMathQuiz(ageTier, count) {
  const list = [];
  for (let i = 0; i < count; i++) {
    if (ageTier ==='junior') {
      const isAdd = Math.random() > 0.45;
      const a = 4 + Math.floor(Math.random() * 9);
      const b = 3 + Math.floor(Math.random() * 8);
      const ans = isAdd ? a + b : (a + b) - a;
      const expr = isAdd ?`${a} + ${b}`:`${a + b} - ${a}`;
      const wrongs = [ans + 1, Math.max(1, ans - 1), ans + 2];
      list.push({
        id:`ma_dyn_j_${Date.now()}_${i}`,
        subject:'math',
        ageTier:'junior',
        isDynamic: true,
        prompt:`快速口算：${expr} = ？`,
        subPrompt:'心算冲刺 · 20以内加减',
        options: [String(ans), ...wrongs.map(String)],
        answerText: String(ans),
        explain:`算式 ${expr} 的正确答案是 ${ans}。`});
    } else if (ageTier ==='middle') {
      const a = 4 + Math.floor(Math.random() * 9);
      const b = 3 + Math.floor(Math.random() * 9);
      const c = 2 + Math.floor(Math.random() * 15);
      const ans = a * b + c;
      const wrongs = [ans + a, Math.max(1, ans - b), (a + c) * 2 === ans ? ans + 3 : ans + 4];
      list.push({
        id:`ma_dyn_m_${Date.now()}_${i}`,
        subject:'math',
        ageTier:'middle',
        isDynamic: true,
        prompt:`混合速算：${a} × ${b} + ${c} = ？`,
        subPrompt:'心算冲刺 · 乘加混合',
        options: [String(ans), ...wrongs.map(String)],
        answerText: String(ans),
        explain:`先算 ${a} × ${b} = ${a * b}，再加 ${c} 得到 ${ans}。`});
    } else if (ageTier ==='upper') {
      const k = 2 + Math.floor(Math.random() * 7);
      const dec = (k * 0.5).toFixed(1);
      const mult = (2 + Math.floor(Math.random() * 5)) * 2;
      const add = 3 + Math.floor(Math.random() * 12);
      const prod = Math.round(k * 0.5 * mult);
      const ans = prod + add;
      const wrongs = [ans + 2, Math.max(1, ans - 2), ans + 5];
      list.push({
        id:`ma_dyn_u_${Date.now()}_${i}`,
        subject:'math',
        ageTier:'upper',
        isDynamic: true,
        prompt:`小数巧算：${dec} × ${mult} + ${add} = ？`,
        subPrompt:'五六年级心算 · 小数乘加',
        options: [String(ans), ...wrongs.map(String)],
        answerText: String(ans),
        explain:`先算 ${dec} × ${mult} = ${prod}，再加 ${add} 得 ${ans}。`});
    } else {
      const x = 3 + Math.floor(Math.random() * 10);
      const k = 2 + Math.floor(Math.random() * 4);
      const b = 3 + Math.floor(Math.random() * 11);
      const rhs = k * x + b;
      const wrongs = [x + 1, Math.max(1, x - 1), x + 2];
      list.push({
        id:`ma_dyn_s_${Date.now()}_${i}`,
        subject:'math',
        ageTier:'senior',
        isDynamic: true,
        prompt:`心算解方程：${k}x + ${b} = ${rhs}，则 x = ？`,
        subPrompt:'代数心算 · 逆向思维',
        options: [String(x), ...wrongs.map(String)],
        answerText: String(x),
        explain:`${k}x = ${rhs} - ${b} = ${k * x}，两边除以 ${k} 得 x = ${x}。`});
    }
  }
  return list;
}

const MATCH = [
  // junior (每个 right 值互不相同，避免配对歧义)
  { id:'ma_j_m1', subject:'math', ageTier:'junior', left:'6 + 5', right:'11', note:'6 + 5 = 11'},
  { id:'ma_j_m2', subject:'math', ageTier:'junior', left:'9 + 4', right:'13', note:'9 + 4 = 13'},
  { id:'ma_j_m3', subject:'math', ageTier:'junior', left:'15 - 7', right:'8', note:'15 - 7 = 8'},
  { id:'ma_j_m4', subject:'math', ageTier:'junior', left:'8 + 8', right:'16', note:'8 + 8 = 16'},
  { id:'ma_j_m5', subject:'math', ageTier:'junior', left:'14 - 5', right:'9', note:'14 - 5 = 9'},
  { id:'ma_j_m6', subject:'math', ageTier:'junior', left:'7 + 7', right:'14', note:'7 + 7 = 14'},
  { id:'ma_j_m7', subject:'math', ageTier:'junior', left:'18 - 6', right:'12', note:'18 - 6 = 12'},

  // middle
  { id:'ma_m_m1', subject:'math', ageTier:'middle', left:'7 × 8', right:'56', note:'七八五十六'},
  { id:'ma_m_m2', subject:'math', ageTier:'middle', left:'9 × 6', right:'54', note:'六九五十四'},
  { id:'ma_m_m3', subject:'math', ageTier:'middle', left:'72 ÷ 8', right:'9', note:'72 ÷ 8 = 9'},
  { id:'ma_m_m4', subject:'math', ageTier:'middle', left:'15 × 4', right:'60', note:'15 × 4 = 60'},
  { id:'ma_m_m5', subject:'math', ageTier:'middle', left:'12 × 6', right:'72', note:'12 × 6 = 72'},
  { id:'ma_m_m6', subject:'math', ageTier:'middle', left:'100 - 37', right:'63', note:'100 - 37 = 63'},
  { id:'ma_m_m7', subject:'math', ageTier:'middle', left:'45 ÷ 5 + 7', right:'16', note:'9 + 7 = 16'},

  // upper (五六年级)
  { id:'ma_s_m4', subject:'math', ageTier:'upper', left:'三角形内角和', right:'180°', note:'任意三角形内角和 180°'},
  { id:'ma_s_m5', subject:'math', ageTier:'upper', left:'1+2+3+…+10', right:'55', note:'高斯求和：(1+10)×10÷2=55'},
  { id:'ma_s_m7', subject:'math', ageTier:'upper', left:'25% 化为最简分数', right:'1/4', note:'25/100 = 1/4'},
  { id:'ma_u_m1', subject:'math', ageTier:'upper', left:'1.25 × 8', right:'10', note:'1.25 × 8 = 10'},
  { id:'ma_u_m2', subject:'math', ageTier:'upper', left:'12与18的最大公因数', right:'6', note:'公有最大因数为 6'},
  { id:'ma_u_m3', subject:'math', ageTier:'upper', left:'4和6的最小公倍数', right:'12', note:'最小公倍数为 12'},
  { id:'ma_u_m4', subject:'math', ageTier:'upper', left:'0.75 化为百分数', right:'75%', note:'0.75 = 75%'},

  // senior (初中)
  { id:'ma_s_m1', subject:'math', ageTier:'senior', left:'2⁵（2的5次方）', right:'32', note:'2⁵ = 32'},
  { id:'ma_s_m2', subject:'math', ageTier:'senior', left:'√144', right:'12', note:'12² = 144'},
  { id:'ma_s_m3', subject:'math', ageTier:'senior', left:'(-6) × (-7)', right:'42', note:'负负得正：42'},
  { id:'ma_s_m6', subject:'math', ageTier:'senior', left:'3² + 4²', right:'25', note:'9 + 16 = 25 (5²)'},
  { id:'ma_s_m8', subject:'math', ageTier:'senior', left:'|-15|（绝对值）', right:'15', note:'负数的绝对值是它的相反数'},
  { id:'ma_s_m9', subject:'math', ageTier:'senior', left:'(a+b)(a-b)', right:'a² - b²', note:'平方差公式'},
  { id:'ma_s_m10', subject:'math', ageTier:'senior', left:'正六边形内角和', right:'720°', note:'(6-2)×180° = 720°'}
];

const SPELL = [
  // junior
  {
    id:'ma_j_s1',
    subject:'math',
    ageTier:'junior',
    title:'拼出减法等式：13 减 5 等于 8',
    hint:'按算式从左到右依次点击数字与符号',
    tokens: ['13','-','5','=','8'],
    distractors: ['+','7'],
    displayJoiner: ' ',
    explain:'被减数 13 - 减数 5 = 差 8。'},
  {
    id:'ma_j_s2',
    subject:'math',
    ageTier:'junior',
    title:'拼出凑十等式：两个数相加等于 10',
    hint:'使用数字 6 和 4 拼出加法等式',
    tokens: ['6','+','4','=','10'],
    altTokens: [['4','+','6','=','10']],
    distractors: ['-','8'],
    displayJoiner: ' ',
    explain:'6 和 4 是一对凑十好朋友：6 + 4 = 10（4 + 6 = 10 也正确）。'},
  {
    id:'ma_j_s3',
    subject:'math',
    ageTier:'junior',
    title:'按从小到大排列这四个数字',
    hint:'最小的数排在最前面',
    tokens: ['3','7','12','19'],
    distractors: ['25'],
    displayJoiner: ' < ',
    explain:'从小到大排列：3 < 7 < 12 < 19。'},

  // middle
  {
    id:'ma_m_s1',
    subject:'math',
    ageTier:'middle',
    title:'拼出除法等式：56 除以 7 等于 8',
    hint:'回想乘法口诀“七八五十六”',
    tokens: ['56','÷','7','=','8'],
    altTokens: [['56','÷','8','=','7']],
    distractors: ['×','6','9'],
    displayJoiner: ' ',
    explain:'因为 7 × 8 = 56，所以 56 ÷ 7 = 8。'},
  {
    id:'ma_m_s2',
    subject:'math',
    ageTier:'middle',
    title:'拼出运算式，使结果等于 20',
    hint:'先算 3 × 5 = 15，再加上 5',
    tokens: ['3','×','5','+','5'],
    altTokens: [['5','×','3','+','5'], ['5','+','3','×','5'], ['5','+','5','×','3']],
    distractors: ['-','2'],
    displayJoiner: ' ',
    explain:'先乘后加：3 × 5 + 5 = 15 + 5 = 20。'},
  {
    id:'ma_m_s3',
    subject:'math',
    ageTier:'middle',
    title:'按倍增规律排好数列（每次 ×2）',
    hint:'从 3 开始，后一个数是前一个数的 2 倍',
    tokens: ['3','6','12','24','48'],
    distractors: ['18','36'],
    displayJoiner: ' → ',
    explain:'等比倍增：3 → 6 → 12 → 24 → 48。'},

  // upper (五六年级)
  {
    id:'ma_s_s3',
    subject:'math',
    ageTier:'upper',
    title:'按从小到大排列前 5 个质数（素数）',
    hint:'注意：1 不是质数，最小的偶质数是 2',
    tokens: ['2','3','5','7','11'],
    distractors: ['1','9'],
    displayJoiner: ' , ',
    explain:'1 既不是质数也不是合数，9 = 3×3 是合数；前 5 个质数为 2, 3, 5, 7, 11。'},
  {
    id:'ma_u_s1',
    subject:'math',
    ageTier:'upper',
    title:'拼出梯形的面积计算公式',
    hint:'上底加下底的和，乘高再除以 2',
    tokens: ['(上底+下底)','×','高','÷','2'],
    distractors: ['+','4'],
    displayJoiner: ' ',
    explain:'梯形面积 = (上底 + 下底) × 高 ÷ 2。'},
  {
    id:'ma_u_s2',
    subject:'math',
    ageTier:'upper',
    title:'拼出异分母分数加法等式',
    hint:'1/2 通分为 2/4，加上 1/4 等于 3/4',
    tokens: ['1/2','+','1/4','=','3/4'],
    altTokens: [['1/4','+','1/2','=','3/4']],
    distractors: ['2/6','-'],
    displayJoiner: ' ',
    explain:'1/2 + 1/4 = 2/4 + 1/4 = 3/4。'},

  // senior (初中)
  {
    id:'ma_s_s1',
    subject:'math',
    ageTier:'senior',
    title:'拼出平方差因式分解公式：a² - b² =',
    hint:'两数之和乘以两数之差',
    tokens: ['(a + b)','×','(a - b)'],
    altTokens: [['(a - b)','×','(a + b)']],
    distractors: ['(a - b)²','+'],
    displayJoiner: ' ',
    explain:'平方差公式：a² - b² = (a + b)(a - b)。'},
  {
    id:'ma_s_s2',
    subject:'math',
    ageTier:'senior',
    title:'拼出勾股定理关系式（直角边 a, b，斜边 c）',
    hint:'两直角边的平方和等于斜边的平方',
    tokens: ['a²','+','b²','=','c²'],
    altTokens: [['b²','+','a²','=','c²']],
    distractors: ['-','2ab'],
    displayJoiner: ' ',
    explain:'勾股定理：直角三角形两直角边平方和等于斜边平方 a² + b² = c²。'},
  {
    id:'ma_s_s4',
    subject:'math',
    ageTier:'senior',
    title:'拼出一元二次方程根的判别式 Δ =',
    hint:'一次项系数的平方减去 4 倍二次项系数与常数项之积',
    tokens: ['b²','-','4ac'],
    distractors: ['+','2ab'],
    displayJoiner: ' ',
    explain:'一元二次方程 ax² + bx + c = 0 (a≠0) 的判别式为 Δ = b² - 4ac。'}
];

const mathBankExport = {
  QUIZ,
  MATCH,
  SPELL,
  generateDynamicMathQuiz
};

if (typeof module !=='undefined'&& module.exports) {
  module.exports = mathBankExport;
}
if (typeof globalThis !=='undefined') {
  globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
  globalThis.FLA_MODULES.mathBank = mathBankExport;
}
})();
