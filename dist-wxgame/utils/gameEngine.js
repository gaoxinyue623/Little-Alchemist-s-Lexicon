/**
 * 游戏题目调度与多元关卡组装引擎 (gameEngine.js)
 * 支持 6 种题型与关卡风格：
 *   - choice        : 四选一破障吟唱（融合经典题库 + 谜语/情景对话/应用题/动态算术）
 *   - judge         : 闪电真伪辨识（真言印 / 伪咒破，两选项极速判定）
 *   - cloze         : 情景秘卷填空（带 [ ___ ] 发光空位）
 *   - boss_gauntlet : 守关 Boss 多阶段混合试炼（choice + judge + cloze 交错出题！）
 *   - match         : 星盘共鸣配对
 *   - spell         : 坩埚炼金（拼词 / 英语连词成句 / 算式构造 / 古诗排序）
 */

(function () {
  const flaMods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const englishBank = flaMods.englishBank || require('../data/englishBank');
  const mathBank = flaMods.mathBank || require('../data/mathBank');
  const generalBank = flaMods.generalBank || require('../data/generalBank');
  const richExp = flaMods.richQuestionExpansion || require('../data/richQuestionExpansion');
  const megaBank = flaMods.megaQuestionBank || require('../data/megaQuestionBank');
  const lifeSciBank = flaMods.lifeAndScienceBank || require('../data/lifeAndScienceBank');
  const importedBank = flaMods.importedCuratedBank || require('../data/importedCuratedBank');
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
      return ['english', 'math', 'general', 'life', 'science'];
    }
    return [subject];
  }

  function prepareQuizQuestion(raw) {
    const qType = raw.qType || (Array.isArray(raw.options) && raw.options.length === 2 ? 'judge' : 'choice');
    // 真伪辨识固定左真右伪顺序，便于玩家肌肉记忆极速判定；其余题型打乱选项
    const finalOptions = qType === 'judge' ? raw.options.slice() : shuffle(raw.options || []);
    const answerIndex = finalOptions.indexOf(raw.answerText);
    const stemText = raw.prompt || raw.stem || '';
    const explainText = raw.explain || raw.explanation || '';
    return {
      ...raw,
      qType,
      prompt: stemText,
      stem: stemText,
      explain: explainText,
      explanation: explainText,
      options: finalOptions,
      answerIndex: answerIndex >= 0 ? answerIndex : 0
    };
  }

  function collectChoicePool(subjects, ageTier) {
    let pool = [];
    if (subjects.indexOf('english') !== -1) {
      pool = pool
        .concat(englishBank.QUIZ.filter((q) => q.ageTier === ageTier))
        .concat(richExp.ENGLISH_EXTRA_CHOICE.filter((q) => q.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).choice);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(mathBank.QUIZ.filter((q) => q.ageTier === ageTier))
        .concat(richExp.MATH_EXTRA_CHOICE.filter((q) => q.ageTier === ageTier))
        .concat(mathBank.generateDynamicMathQuiz(ageTier, 4))
        .concat(megaBank.getSubjectMegaPool('math', ageTier).choice);
    }
    if (subjects.indexOf('general') !== -1) {
      pool = pool
        .concat(generalBank.QUIZ.filter((q) => q.ageTier === ageTier))
        .concat(richExp.GENERAL_EXTRA_CHOICE.filter((q) => q.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('general', ageTier).choice)
        .concat(importedBank.getImportedBySubjectAndTier('general', ageTier));
    }
    if (subjects.indexOf('life') !== -1) {
      pool = pool
        .concat(lifeSciBank.getLifeOrSciencePool('life', ageTier).choice)
        .concat(importedBank.getImportedBySubjectAndTier('life', ageTier));
    }
    if (subjects.indexOf('science') !== -1) {
      pool = pool
        .concat(lifeSciBank.getLifeOrSciencePool('science', ageTier).choice)
        .concat(importedBank.getImportedBySubjectAndTier('science', ageTier));
    }
    return pool;
  }

  function collectJudgePool(subjects, ageTier) {
    let pool = [];
    if (subjects.indexOf('english') !== -1) {
      pool = pool
        .concat(richExp.ENGLISH_JUDGE.filter((q) => q.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).judge);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(richExp.MATH_JUDGE.filter((q) => q.ageTier === ageTier))
        .concat(richExp.generateDynamicMathJudge(ageTier, 6));
    }
    if (subjects.indexOf('general') !== -1) {
      pool = pool
        .concat(richExp.GENERAL_JUDGE.filter((q) => q.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('general', ageTier).judge);
    }
    if (subjects.indexOf('life') !== -1) {
      pool = pool.concat(lifeSciBank.getLifeOrSciencePool('life', ageTier).judge);
    }
    if (subjects.indexOf('science') !== -1) {
      pool = pool.concat(lifeSciBank.getLifeOrSciencePool('science', ageTier).judge);
    }
    return pool;
  }

  function collectClozePool(subjects, ageTier) {
    let pool = [];
    if (subjects.indexOf('english') !== -1) {
      pool = pool
        .concat(richExp.ENGLISH_CLOZE.filter((q) => q.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).cloze);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(richExp.MATH_CLOZE.filter((q) => q.ageTier === ageTier))
        .concat(richExp.generateDynamicMathCloze(ageTier, 6));
    }
    if (subjects.indexOf('general') !== -1) {
      pool = pool
        .concat(richExp.GENERAL_CLOZE.filter((q) => q.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('general', ageTier).cloze);
    }
    if (subjects.indexOf('life') !== -1) {
      pool = pool.concat(lifeSciBank.getLifeOrSciencePool('life', ageTier).cloze);
    }
    if (subjects.indexOf('science') !== -1) {
      pool = pool.concat(lifeSciBank.getLifeOrSciencePool('science', ageTier).cloze);
    }
    return pool;
  }

  function pickUnique(pool, limit, usedIds, recentSet) {
    const out = [];
    const fresh = [];
    const stale = [];
    for (const item of pool) {
      if (recentSet && recentSet.has(item.id)) stale.push(item);
      else fresh.push(item);
    }
    // 严格优先抽选玩家近期未做过的全新题目，确保每次进入内容不重样
    const ordered = shuffle(fresh).concat(shuffle(stale));
    for (const item of ordered) {
      if (out.length >= limit) break;
      if (!usedIds.has(item.id)) {
        usedIds.add(item.id);
        out.push(item);
      }
    }
    return out;
  }

  /**
   * 生成【水墨吟唱 / 真伪辨识 / 情景填空 / Boss 混合试炼】题目队列
   */
  function getQuizRound({
    subject = 'all',
    ageTier = 'junior',
    count = 6,
    reviewOnly = false,
    questionStyle = 'choice'
  }) {
    const profile = storage.loadProfile();
    const subjects = getActiveSubjects(subject);

    if (reviewOnly) {
      const reviewPool = profile.mistakes.filter(
        (m) => Array.isArray(m.options) && m.options.length >= 2 && subjects.indexOf(m.subject) !== -1
      );
      const picked = shuffle(reviewPool).slice(0, Math.max(1, Math.min(count, reviewPool.length)));
      return picked.map(prepareQuizQuestion);
    }

    const usedIds = new Set();
    const recentSet = new Set(Array.isArray(profile.recentQuestionIds) ? profile.recentQuestionIds : []);
    let selected = [];

    if (questionStyle === 'judge') {
      const judgePool = collectJudgePool(subjects, ageTier);
      selected = pickUnique(judgePool, count, usedIds, recentSet);
      if (selected.length < count) {
        selected = selected.concat(pickUnique(collectChoicePool(subjects, ageTier), count - selected.length, usedIds, recentSet));
      }
    } else if (questionStyle === 'cloze') {
      const clozePool = collectClozePool(subjects, ageTier);
      selected = pickUnique(clozePool, count, usedIds, recentSet);
      if (selected.length < count) {
        selected = selected.concat(pickUnique(collectChoicePool(subjects, ageTier), count - selected.length, usedIds, recentSet));
      }
    } else if (questionStyle === 'boss_gauntlet') {
      // 守关 Boss 多阶段混合试炼：四选一 + 真伪辨识 + 情景填空交错编排！
      const nChoice = Math.max(2, Math.ceil(count * 0.4));
      const nJudge = Math.max(2, Math.floor(count * 0.3));
      const nCloze = Math.max(1, count - nChoice - nJudge);
      const partChoice = pickUnique(collectChoicePool(subjects, ageTier), nChoice, usedIds, recentSet);
      const partJudge = pickUnique(collectJudgePool(subjects, ageTier), nJudge, usedIds, recentSet);
      const partCloze = pickUnique(collectClozePool(subjects, ageTier), nCloze, usedIds, recentSet);
      selected = shuffle(partChoice.concat(partJudge, partCloze));
      if (selected.length < count) {
        selected = selected.concat(pickUnique(collectChoicePool(subjects, ageTier), count - selected.length, usedIds, recentSet));
      }
    } else {
      // 默认 choice 关卡：温故知新错题 + 四选一主池 + 穿插 1 道填空或真伪增加新鲜感
      const dueMistakes = profile.mistakes.filter(
        (m) =>
          Array.isArray(m.options) &&
          m.options.length >= 2 &&
          subjects.indexOf(m.subject) !== -1 &&
          (!m.ageTier || m.ageTier === ageTier)
      );
      if (dueMistakes.length > 0) {
        const reviewItem = { ...dueMistakes[0], isReviewInsert: true };
        selected.push(reviewItem);
        usedIds.add(reviewItem.id);
      }

      const mainChoices = pickUnique(collectChoicePool(subjects, ageTier), Math.max(1, count - selected.length - 1), usedIds, recentSet);
      selected = selected.concat(mainChoices);

      // 穿插 1 道情景填空或真伪题让每关都有变化感
      if (selected.length < count) {
        const spicePool = collectClozePool(subjects, ageTier).concat(collectJudgePool(subjects, ageTier));
        selected = selected.concat(pickUnique(spicePool, count - selected.length, usedIds, recentSet));
      }
      if (selected.length < count) {
        selected = selected.concat(pickUnique(collectChoicePool(subjects, ageTier), count - selected.length, usedIds, recentSet));
      }
      selected = shuffle(selected);
    }

    if (typeof storage.markQuestionsSeen === 'function') {
      storage.markQuestionsSeen(selected.map((q) => q.id));
    }
    return selected.map(prepareQuizQuestion);
  }

  /**
   * 生成【星盘共鸣配对】卡牌面板（自动去重避免答案冲突）
   */
  function getMatchBoard({ subject = 'all', ageTier = 'junior' }) {
    const profile = storage.loadProfile();
    const recentSet = new Set(Array.isArray(profile.recentQuestionIds) ? profile.recentQuestionIds : []);
    const tierMeta = storage.getAgeTierMeta(ageTier);
    const subjects = getActiveSubjects(subject);
    const targetPairs = tierMeta.matchPairs;

    let pool = [];
    if (subjects.indexOf('english') !== -1) {
      pool = pool
        .concat(englishBank.MATCH.filter((m) => m.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).match);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(mathBank.MATCH.filter((m) => m.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('math', ageTier).match);
    }
    if (subjects.indexOf('general') !== -1) {
      pool = pool
        .concat(generalBank.MATCH.filter((m) => m.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('general', ageTier).match);
    }
    if (subjects.indexOf('life') !== -1) {
      pool = pool.concat(lifeSciBank.getLifeOrSciencePool('life', ageTier).match);
    }
    if (subjects.indexOf('science') !== -1) {
      pool = pool.concat(lifeSciBank.getLifeOrSciencePool('science', ageTier).match);
    }

    const fresh = pool.filter((p) => !recentSet.has(p.id));
    const stale = pool.filter((p) => recentSet.has(p.id));
    const orderedPool = shuffle(fresh).concat(shuffle(stale));

    const chosenPairs = [];
    const usedTexts = new Set();

    for (const item of orderedPool) {
      if (chosenPairs.length >= targetPairs) break;
      const leftKey = String(item.left).trim();
      const rightKey = String(item.right).trim();
      if (!usedTexts.has(leftKey) && !usedTexts.has(rightKey)) {
        usedTexts.add(leftKey);
        usedTexts.add(rightKey);
        chosenPairs.push(item);
      }
    }

    if (typeof storage.markQuestionsSeen === 'function') {
      storage.markQuestionsSeen(chosenPairs.map((p) => p.id));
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
   * 生成【树屋坩埚炼金】关卡列表（融合单词拼写 + 连词成句 + 算式构造 + 古诗排序）
   */
  function getSpellRound({ subject = 'all', ageTier = 'junior', count = 4 }) {
    const profile = storage.loadProfile();
    const recentSet = new Set(Array.isArray(profile.recentQuestionIds) ? profile.recentQuestionIds : []);
    const subjects = getActiveSubjects(subject);
    let pool = [];
    if (subjects.indexOf('english') !== -1) {
      pool = pool
        .concat(englishBank.SPELL.filter((s) => s.ageTier === ageTier))
        .concat(richExp.ENGLISH_EXTRA_SPELL.filter((s) => s.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).spell);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(mathBank.SPELL.filter((s) => s.ageTier === ageTier))
        .concat(richExp.MATH_EXTRA_SPELL.filter((s) => s.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('math', ageTier).spell);
    }
    if (subjects.indexOf('general') !== -1) {
      pool = pool
        .concat(generalBank.SPELL.filter((s) => s.ageTier === ageTier))
        .concat(richExp.GENERAL_EXTRA_SPELL.filter((s) => s.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('general', ageTier).spell);
    }
    if (subjects.indexOf('life') !== -1) {
      pool = pool.concat(lifeSciBank.getLifeOrSciencePool('life', ageTier).spell);
    }
    if (subjects.indexOf('science') !== -1) {
      pool = pool.concat(lifeSciBank.getLifeOrSciencePool('science', ageTier).spell);
    }

    if (pool.length < count) {
      const backup = []
        .concat(subjects.indexOf('english') !== -1 ? englishBank.SPELL.concat(richExp.ENGLISH_EXTRA_SPELL) : [])
        .concat(subjects.indexOf('math') !== -1 ? mathBank.SPELL.concat(richExp.MATH_EXTRA_SPELL) : [])
        .concat(subjects.indexOf('general') !== -1 ? generalBank.SPELL.concat(richExp.GENERAL_EXTRA_SPELL) : []);
      const existingIds = new Set(pool.map((p) => p.id));
      for (const item of shuffle(backup)) {
        if (pool.length >= count) break;
        if (!existingIds.has(item.id)) {
          pool.push(item);
          existingIds.add(item.id);
        }
      }
    }

    const picked = pickUnique(pool, count, new Set(), recentSet);
    if (typeof storage.markQuestionsSeen === 'function') {
      storage.markQuestionsSeen(picked.map((p) => p.id));
    }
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
