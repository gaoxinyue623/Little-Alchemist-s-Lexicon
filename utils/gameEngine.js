/**
 * 游戏题目调度与关卡组装引擎
 * 根据玩家选择的【年龄段】与【学科】智能生成对应难度的快问快答、配对消除、拼字工坊关卡
 */

(function () {
const flaMods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
const englishBank = flaMods.englishBank || require('../data/englishBank');
const mathBank = flaMods.mathBank || require('../data/mathBank');
const generalBank = flaMods.generalBank || require('../data/generalBank');
const storage = flaMods.storage || require('./storage');

function shuffle(list) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function getActiveSubjects(subject) {
  if (!subject || subject === 'all') {
    return ['english', 'math', 'general'];
  }
  return [subject];
}

function prepareQuizQuestion(raw) {
  const shuffledOptions = shuffle(raw.options);
  const answerIndex = shuffledOptions.indexOf(raw.answerText);
  return {
    ...raw,
    options: shuffledOptions,
    answerIndex: answerIndex >= 0 ? answerIndex : 0
  };
}

/**
 * 生成【闪电快问快答】题目队列（支持错题特训模式与温故知新插入）
 */
function getQuizRound({ subject = 'all', ageTier = 'junior', count = 6, reviewOnly = false }) {
  const profile = storage.loadProfile();
  const subjects = getActiveSubjects(subject);

  if (reviewOnly) {
    const reviewPool = profile.mistakes.filter(
      (m) => Array.isArray(m.options) && m.options.length >= 2 && subjects.indexOf(m.subject) !== -1
    );
    const picked = shuffle(reviewPool).slice(0, Math.max(1, Math.min(count, reviewPool.length)));
    return picked.map(prepareQuizQuestion);
  }

  let pool = [];
  if (subjects.indexOf('english') !== -1) {
    pool = pool.concat(englishBank.QUIZ.filter((q) => q.ageTier === ageTier));
  }
  if (subjects.indexOf('math') !== -1) {
    pool = pool.concat(mathBank.QUIZ.filter((q) => q.ageTier === ageTier));
    pool = pool.concat(mathBank.generateDynamicMathQuiz(ageTier, 3));
  }
  if (subjects.indexOf('general') !== -1) {
    pool = pool.concat(generalBank.QUIZ.filter((q) => q.ageTier === ageTier));
  }

  // 温故知新：若错题本有同龄同学科选择题，优先混入 1 题帮助巩固
  const dueMistakes = profile.mistakes.filter(
    (m) =>
      Array.isArray(m.options) &&
      m.options.length >= 2 &&
      subjects.indexOf(m.subject) !== -1 &&
      (!m.ageTier || m.ageTier === ageTier)
  );

  const selected = [];
  const usedIds = new Set();

  if (dueMistakes.length > 0) {
    const reviewItem = { ...dueMistakes[0], isReviewInsert: true };
    selected.push(reviewItem);
    usedIds.add(reviewItem.id);
  }

  for (const item of shuffle(pool)) {
    if (selected.length >= count) break;
    if (!usedIds.has(item.id)) {
      selected.push(item);
      usedIds.add(item.id);
    }
  }

  return shuffle(selected).map(prepareQuizQuestion);
}

/**
 * 生成【记忆配对消消乐】卡牌面板（自动去重避免答案冲突）
 */
function getMatchBoard({ subject = 'all', ageTier = 'junior' }) {
  const tierMeta = storage.getAgeTierMeta(ageTier);
  const subjects = getActiveSubjects(subject);
  const targetPairs = tierMeta.matchPairs;

  let pool = [];
  if (subjects.indexOf('english') !== -1) {
    pool = pool.concat(englishBank.MATCH.filter((m) => m.ageTier === ageTier));
  }
  if (subjects.indexOf('math') !== -1) {
    pool = pool.concat(mathBank.MATCH.filter((m) => m.ageTier === ageTier));
  }
  if (subjects.indexOf('general') !== -1) {
    pool = pool.concat(generalBank.MATCH.filter((m) => m.ageTier === ageTier));
  }

  const chosenPairs = [];
  const usedTexts = new Set();

  for (const item of shuffle(pool)) {
    if (chosenPairs.length >= targetPairs) break;
    const leftKey = String(item.left).trim();
    const rightKey = String(item.right).trim();
    if (!usedTexts.has(leftKey) && !usedTexts.has(rightKey)) {
      usedTexts.add(leftKey);
      usedTexts.add(rightKey);
      chosenPairs.push(item);
    }
  }

  const cards = [];
  chosenPairs.forEach((pair) => {
    cards.push({
      uid: `${pair.id}_L`,
      pairId: pair.id,
      side: 'left',
      text: pair.left,
      subject: pair.subject,
      note: pair.note,
      matched: false,
      selected: false,
      wrongFlash: false
    });
    cards.push({
      uid: `${pair.id}_R`,
      pairId: pair.id,
      side: 'right',
      text: pair.right,
      subject: pair.subject,
      note: pair.note,
      matched: false,
      selected: false,
      wrongFlash: false
    });
  });

  return {
    pairs: chosenPairs,
    cards: shuffle(cards),
    pairCount: chosenPairs.length,
    timeLimitSeconds: tierMeta.matchSeconds
  };
}

/**
 * 生成【灵感拼字工坊】关卡列表
 */
function getSpellRound({ subject = 'all', ageTier = 'junior', count = 4 }) {
  const subjects = getActiveSubjects(subject);
  let pool = [];
  if (subjects.indexOf('english') !== -1) {
    pool = pool.concat(englishBank.SPELL.filter((s) => s.ageTier === ageTier));
  }
  if (subjects.indexOf('math') !== -1) {
    pool = pool.concat(mathBank.SPELL.filter((s) => s.ageTier === ageTier));
  }
  if (subjects.indexOf('general') !== -1) {
    pool = pool.concat(generalBank.SPELL.filter((s) => s.ageTier === ageTier));
  }

  // 若单学科当前年龄段题量不足 count，从相邻年龄段补足保证完整体验
  if (pool.length < count) {
    const backup = []
      .concat(subjects.indexOf('english') !== -1 ? englishBank.SPELL : [])
      .concat(subjects.indexOf('math') !== -1 ? mathBank.SPELL : [])
      .concat(subjects.indexOf('general') !== -1 ? generalBank.SPELL : []);
    const existingIds = new Set(pool.map((p) => p.id));
    for (const item of shuffle(backup)) {
      if (pool.length >= count) break;
      if (!existingIds.has(item.id)) {
        pool.push(item);
        existingIds.add(item.id);
      }
    }
  }

  const picked = shuffle(pool).slice(0, count);
  return picked.map((puzzle) => {
    const distractors = Array.isArray(puzzle.distractors) ? puzzle.distractors : [];
    const allTokens = puzzle.tokens.concat(distractors);
    const tilePool = shuffle(
      allTokens.map((text, idx) => ({
        tileId: `${puzzle.id}_t_${idx}`,
        text,
        used: false
      }))
    );
    return {
      ...puzzle,
      displayJoiner: typeof puzzle.displayJoiner === 'string' ? puzzle.displayJoiner : '',
      tilePool
    };
  });
}

function checkSpellAnswer(puzzle, userTokens) {
  if (!puzzle || !Array.isArray(userTokens)) return false;
  const candidates = [puzzle.tokens].concat(Array.isArray(puzzle.altTokens) ? puzzle.altTokens : []);
  return candidates.some(
    (seq) =>
      Array.isArray(seq) &&
      seq.length === userTokens.length &&
      seq.every((val, idx) => val === userTokens[idx])
  );
}

const gameEngineExport = {
  shuffle,
  getQuizRound,
  getMatchBoard,
  getSpellRound,
  checkSpellAnswer
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = gameEngineExport;
}
if (typeof globalThis !== 'undefined') {
  globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
  globalThis.FLA_MODULES.gameEngine = gameEngineExport;
}
})();
