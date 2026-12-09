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
  const omniBank = flaMods.omniverseExpansionBank || require('../data/omniverseExpansionBank');
  const bossPhaseCfg = flaMods.bossPhaseConfig || require('../data/bossPhaseConfig');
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
      return ['english', 'math', 'general', 'life', 'science', 'logic', 'art'];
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

  // 精准学科归类纠偏：将历史遗留在 general 中属于自然/天文/地理/物理/动物的题目统一归位到 science（星海博物湾），
  // 确保云梦竹林(general) 100% 专注诗词文学、历史典故、成语与传统文化！
  const SCIENCE_KEYWORD_RE = /(行星|木星|太阳系|月球|月亮|地球|公转|自转|光合作用|氧气|氮气|水蒸气|结冰|彩虹|企鹅|鲸鱼|蜘蛛|毛毛虫|蝴蝶|大熊猫|蜜蜂|变色龙|向日葵|啄木鸟|声音|真空|光速|青藏高原|地震|臭氧|惯性|反常膨胀|化学|物理|天文|海洋|生物)/;
  function classifySubject(q) {
    if (!q) return 'general';
    if (q.subject !== 'general') return q.subject;
    const text = `${q.prompt || q.title || q.left || ''} ${q.subPrompt || ''} ${q.explain || ''}`;
    return SCIENCE_KEYWORD_RE.test(text) ? 'science' : 'general';
  }

  // 生成去重语义指纹（屏蔽题库不同文件中同题不同 ID 的重复题！）
  function makePromptKey(q) {
    const raw = String(q.prompt || q.stem || q.title || `${q.left || ''}=${q.right || ''}`);
    const clean = raw
      .replace(/【[^】]*】/g, '')
      .replace(/[？?！!。，,、：“”"'《》\s()（）\[\]_]/g, '')
      .toLowerCase();
    const ans = String(q.answerText || q.right || (Array.isArray(q.tokens) ? q.tokens.join('') : ''))
      .replace(/\s+/g, '')
      .toLowerCase();
    return `${clean.slice(0, 26)}|${ans.slice(0, 12)}`;
  }

  function filterByExactSubject(list, wantedSubject) {
    return list
      .map((q) => {
        const realSubj = classifySubject(q);
        return realSubj === q.subject ? q : { ...q, subject: realSubj };
      })
      .filter((q) => q.subject === wantedSubject);
  }

  function collectChoicePool(subjects, ageTier) {
    let pool = [];
    const rawGeneralAndSci = generalBank.QUIZ.filter((q) => q.ageTier === ageTier)
      .concat(richExp.GENERAL_EXTRA_CHOICE.filter((q) => q.ageTier === ageTier))
      .concat(megaBank.getSubjectMegaPool('general', ageTier).choice);

    if (subjects.indexOf('english') !== -1) {
      pool = pool
        .concat(englishBank.QUIZ.filter((q) => q.ageTier === ageTier))
        .concat(richExp.ENGLISH_EXTRA_CHOICE.filter((q) => q.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).choice)
        .concat(omniBank.getOmniversePool('english', ageTier).choice);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(mathBank.QUIZ.filter((q) => q.ageTier === ageTier))
        .concat(richExp.MATH_EXTRA_CHOICE.filter((q) => q.ageTier === ageTier))
        .concat(mathBank.generateDynamicMathQuiz(ageTier, 5))
        .concat(megaBank.getSubjectMegaPool('math', ageTier).choice)
        .concat(omniBank.getOmniversePool('math', ageTier).choice);
    }
    if (subjects.indexOf('general') !== -1) {
      pool = pool
        .concat(filterByExactSubject(rawGeneralAndSci, 'general'))
        .concat(importedBank.getImportedBySubjectAndTier('general', ageTier))
        .concat(omniBank.getOmniversePool('general', ageTier).choice);
    }
    if (subjects.indexOf('life') !== -1) {
      pool = pool
        .concat(lifeSciBank.getLifeOrSciencePool('life', ageTier).choice)
        .concat(importedBank.getImportedBySubjectAndTier('life', ageTier))
        .concat(omniBank.getOmniversePool('life', ageTier).choice);
    }
    if (subjects.indexOf('science') !== -1) {
      pool = pool
        .concat(filterByExactSubject(rawGeneralAndSci, 'science'))
        .concat(lifeSciBank.getLifeOrSciencePool('science', ageTier).choice)
        .concat(importedBank.getImportedBySubjectAndTier('science', ageTier))
        .concat(omniBank.getOmniversePool('science', ageTier).choice);
    }
    if (subjects.indexOf('logic') !== -1) {
      pool = pool.concat(omniBank.getOmniversePool('logic', ageTier).choice);
    }
    if (subjects.indexOf('art') !== -1) {
      pool = pool.concat(omniBank.getOmniversePool('art', ageTier).choice);
    }
    return pool;
  }

  function collectJudgePool(subjects, ageTier) {
    let pool = [];
    const rawGeneralAndSci = richExp.GENERAL_JUDGE.filter((q) => q.ageTier === ageTier)
      .concat(megaBank.getSubjectMegaPool('general', ageTier).judge);

    if (subjects.indexOf('english') !== -1) {
      pool = pool
        .concat(richExp.ENGLISH_JUDGE.filter((q) => q.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).judge)
        .concat(omniBank.getOmniversePool('english', ageTier).judge);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(richExp.MATH_JUDGE.filter((q) => q.ageTier === ageTier))
        .concat(richExp.generateDynamicMathJudge(ageTier, 8));
    }
    if (subjects.indexOf('general') !== -1) {
      pool = pool
        .concat(filterByExactSubject(rawGeneralAndSci, 'general'))
        .concat(omniBank.getOmniversePool('general', ageTier).judge);
    }
    if (subjects.indexOf('life') !== -1) {
      pool = pool
        .concat(lifeSciBank.getLifeOrSciencePool('life', ageTier).judge)
        .concat(omniBank.getOmniversePool('life', ageTier).judge);
    }
    if (subjects.indexOf('science') !== -1) {
      pool = pool
        .concat(filterByExactSubject(rawGeneralAndSci, 'science'))
        .concat(lifeSciBank.getLifeOrSciencePool('science', ageTier).judge)
        .concat(omniBank.getOmniversePool('science', ageTier).judge);
    }
    if (subjects.indexOf('logic') !== -1) {
      pool = pool.concat(omniBank.getOmniversePool('logic', ageTier).judge);
    }
    if (subjects.indexOf('art') !== -1) {
      pool = pool.concat(omniBank.getOmniversePool('art', ageTier).judge);
    }
    return pool;
  }

  function collectClozePool(subjects, ageTier) {
    let pool = [];
    const rawGeneralAndSci = richExp.GENERAL_CLOZE.filter((q) => q.ageTier === ageTier)
      .concat(megaBank.getSubjectMegaPool('general', ageTier).cloze);

    if (subjects.indexOf('english') !== -1) {
      pool = pool
        .concat(richExp.ENGLISH_CLOZE.filter((q) => q.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).cloze)
        .concat(omniBank.getOmniversePool('english', ageTier).cloze);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(richExp.MATH_CLOZE.filter((q) => q.ageTier === ageTier))
        .concat(richExp.generateDynamicMathCloze(ageTier, 8))
        .concat(omniBank.getOmniversePool('math', ageTier).cloze);
    }
    if (subjects.indexOf('general') !== -1) {
      pool = pool
        .concat(filterByExactSubject(rawGeneralAndSci, 'general'))
        .concat(omniBank.getOmniversePool('general', ageTier).cloze);
    }
    if (subjects.indexOf('life') !== -1) {
      pool = pool
        .concat(lifeSciBank.getLifeOrSciencePool('life', ageTier).cloze)
        .concat(omniBank.getOmniversePool('life', ageTier).cloze);
    }
    if (subjects.indexOf('science') !== -1) {
      pool = pool
        .concat(filterByExactSubject(rawGeneralAndSci, 'science'))
        .concat(lifeSciBank.getLifeOrSciencePool('science', ageTier).cloze)
        .concat(omniBank.getOmniversePool('science', ageTier).cloze);
    }
    if (subjects.indexOf('logic') !== -1) {
      pool = pool.concat(omniBank.getOmniversePool('logic', ageTier).cloze);
    }
    if (subjects.indexOf('art') !== -1) {
      pool = pool.concat(omniBank.getOmniversePool('art', ageTier).cloze);
    }
    return pool;
  }

  function pickUnique(pool, limit, usedIds, recentSet, usedKeys, recentKeySet) {
    const out = [];
    const fresh = [];
    const stale = [];
    const localKeys = usedKeys || new Set();
    for (const item of pool) {
      const pk = makePromptKey(item);
      if ((recentSet && recentSet.has(item.id)) || (recentKeySet && recentKeySet.has(pk))) {
        stale.push(item);
      } else {
        fresh.push(item);
      }
    }
    // 严格优先抽选玩家近期未做过的全新题目，同时按语义指纹去重杜绝同义重复题！
    const ordered = shuffle(fresh).concat(shuffle(stale));
    for (const item of ordered) {
      if (out.length >= limit) break;
      const pk = makePromptKey(item);
      if (!usedIds.has(item.id) && !localKeys.has(pk)) {
        usedIds.add(item.id);
        localKeys.add(pk);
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
    const usedKeys = new Set();
    const recentSet = new Set(Array.isArray(profile.recentQuestionIds) ? profile.recentQuestionIds : []);
    const recentKeySet = new Set(Array.isArray(profile.recentPromptKeys) ? profile.recentPromptKeys : []);
    let selected = [];

    if (questionStyle === 'judge') {
      const judgePool = collectJudgePool(subjects, ageTier);
      selected = pickUnique(judgePool, count, usedIds, recentSet, usedKeys, recentKeySet);
      if (selected.length < count) {
        selected = selected.concat(pickUnique(collectChoicePool(subjects, ageTier), count - selected.length, usedIds, recentSet, usedKeys, recentKeySet));
      }
    } else if (questionStyle === 'cloze') {
      const clozePool = collectClozePool(subjects, ageTier);
      selected = pickUnique(clozePool, count, usedIds, recentSet, usedKeys, recentKeySet);
      if (selected.length < count) {
        selected = selected.concat(pickUnique(collectChoicePool(subjects, ageTier), count - selected.length, usedIds, recentSet, usedKeys, recentKeySet));
      }
    } else if (questionStyle === 'boss_gauntlet') {
      // 守关 Boss 三阶段编排：第一阶段「破盾」(judge) -> 第二阶段「封印」(cloze) -> 第三阶段「合击」(choice+judge+cloze 混合)
      const [n1, n2, n3] = bossPhaseCfg.splitBossPhaseCounts(count);
      const tagPhase = (list, phase, phaseId) => list.map((q) => ({ ...q, bossPhase: phase, bossPhaseId: phaseId }));

      let p1 = pickUnique(collectJudgePool(subjects, ageTier), n1, usedIds, recentSet, usedKeys, recentKeySet);
      if (p1.length < n1) {
        p1 = p1.concat(pickUnique(collectChoicePool(subjects, ageTier), n1 - p1.length, usedIds, recentSet, usedKeys, recentKeySet));
      }

      let p2 = pickUnique(collectClozePool(subjects, ageTier), n2, usedIds, recentSet, usedKeys, recentKeySet);
      if (p2.length < n2) {
        p2 = p2.concat(pickUnique(collectChoicePool(subjects, ageTier), n2 - p2.length, usedIds, recentSet, usedKeys, recentKeySet));
      }

      const n3Judge = n3 >= 3 ? 1 : 0;
      const n3Cloze = n3 >= 3 ? 1 : 0;
      const n3Choice = Math.max(1, n3 - n3Judge - n3Cloze);
      let p3 = pickUnique(collectChoicePool(subjects, ageTier), n3Choice, usedIds, recentSet, usedKeys, recentKeySet)
        .concat(n3Judge ? pickUnique(collectJudgePool(subjects, ageTier), n3Judge, usedIds, recentSet, usedKeys, recentKeySet) : [])
        .concat(n3Cloze ? pickUnique(collectClozePool(subjects, ageTier), n3Cloze, usedIds, recentSet, usedKeys, recentKeySet) : []);
      if (p3.length < n3) {
        p3 = p3.concat(pickUnique(collectChoicePool(subjects, ageTier), n3 - p3.length, usedIds, recentSet, usedKeys, recentKeySet));
      }
      p3 = shuffle(p3);

      selected = tagPhase(p1, 1, 'shield')
        .concat(tagPhase(p2, 2, 'seal'))
        .concat(tagPhase(p3, 3, 'combo'));
      if (selected.length < count) {
        const extra = pickUnique(collectChoicePool(subjects, ageTier), count - selected.length, usedIds, recentSet, usedKeys, recentKeySet);
        selected = selected.concat(tagPhase(extra, 3, 'combo'));
      }
    } else {
      const dueMistakes = profile.mistakes.filter(
        (m) =>
          Array.isArray(m.options) &&
          m.options.length >= 2 &&
          subjects.indexOf(m.subject) !== -1 &&
          (!m.ageTier || m.ageTier === ageTier)
      );
      if (dueMistakes.length > 0 && !recentKeySet.has(makePromptKey(dueMistakes[0]))) {
        const reviewItem = { ...dueMistakes[0], isReviewInsert: true };
        selected.push(reviewItem);
        usedIds.add(reviewItem.id);
        usedKeys.add(makePromptKey(reviewItem));
      }

      const mainChoices = pickUnique(collectChoicePool(subjects, ageTier), Math.max(1, count - selected.length - 1), usedIds, recentSet, usedKeys, recentKeySet);
      selected = selected.concat(mainChoices);

      if (selected.length < count) {
        const spicePool = collectClozePool(subjects, ageTier).concat(collectJudgePool(subjects, ageTier));
        selected = selected.concat(pickUnique(spicePool, count - selected.length, usedIds, recentSet, usedKeys, recentKeySet));
      }
      if (selected.length < count) {
        selected = selected.concat(pickUnique(collectChoicePool(subjects, ageTier), count - selected.length, usedIds, recentSet, usedKeys, recentKeySet));
      }
      selected = shuffle(selected);
    }

    if (typeof storage.markQuestionsSeen === 'function') {
      storage.markQuestionsSeen(
        selected.map((q) => q.id),
        selected.map((q) => makePromptKey(q))
      );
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
        .concat(megaBank.getSubjectMegaPool('english', ageTier).match)
        .concat(omniBank.getOmniversePool('english', ageTier).match);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(mathBank.MATCH.filter((m) => m.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('math', ageTier).match);
    }
    if (subjects.indexOf('general') !== -1) {
      pool = pool
        .concat(generalBank.MATCH.filter((m) => m.ageTier === ageTier))
        .concat(megaBank.getSubjectMegaPool('general', ageTier).match)
        .concat(omniBank.getOmniversePool('general', ageTier).match);
    }
    if (subjects.indexOf('life') !== -1) {
      pool = pool
        .concat(lifeSciBank.getLifeOrSciencePool('life', ageTier).match)
        .concat(omniBank.getOmniversePool('life', ageTier).match);
    }
    if (subjects.indexOf('science') !== -1) {
      pool = pool
        .concat(lifeSciBank.getLifeOrSciencePool('science', ageTier).match)
        .concat(omniBank.getOmniversePool('science', ageTier).match);
    }
    if (subjects.indexOf('logic') !== -1) {
      pool = pool.concat(omniBank.getOmniversePool('logic', ageTier).match);
    }
    if (subjects.indexOf('art') !== -1) {
      pool = pool.concat(omniBank.getOmniversePool('art', ageTier).match);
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
        .concat(megaBank.getSubjectMegaPool('english', ageTier).spell)
        .concat(omniBank.getOmniversePool('english', ageTier).spell);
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
        .concat(megaBank.getSubjectMegaPool('general', ageTier).spell)
        .concat(omniBank.getOmniversePool('general', ageTier).spell);
    }
    if (subjects.indexOf('life') !== -1) {
      pool = pool
        .concat(lifeSciBank.getLifeOrSciencePool('life', ageTier).spell)
        .concat(omniBank.getOmniversePool('life', ageTier).spell);
    }
    if (subjects.indexOf('science') !== -1) {
      pool = pool
        .concat(lifeSciBank.getLifeOrSciencePool('science', ageTier).spell)
        .concat(omniBank.getOmniversePool('science', ageTier).spell);
    }
    if (subjects.indexOf('logic') !== -1) {
      pool = pool.concat(omniBank.getOmniversePool('logic', ageTier).spell);
    }
    if (subjects.indexOf('art') !== -1) {
      pool = pool.concat(omniBank.getOmniversePool('art', ageTier).spell);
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
