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
  const diverseBank = flaMods.diverseQuestionBank || require('../data/diverseQuestionBank');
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
    const stemText = raw.prompt || raw.stem || '';
    const explainText = raw.explain || raw.explanation || '';

    if (qType === 'multi') {
      const finalOptions = shuffle(raw.options || []);
      const ansSet = new Set(Array.isArray(raw.answerTexts) ? raw.answerTexts : [raw.answerText]);
      const answerIndices = [];
      finalOptions.forEach((opt, idx) => {
        if (ansSet.has(opt)) answerIndices.push(idx);
      });
      return {
        ...raw,
        qType: 'multi',
        prompt: stemText,
        stem: stemText,
        explain: explainText,
        explanation: explainText,
        options: finalOptions,
        answerIndices: answerIndices.length ? answerIndices : [0],
        answerIndex: answerIndices.length ? answerIndices[0] : 0,
        answerText: raw.answerText || Array.from(ansSet).join('、')
      };
    }

    if (qType === 'sort') {
      const ordered = Array.isArray(raw.orderedItems) ? raw.orderedItems.slice() : (raw.options || []).slice();
      let finalOptions = shuffle(ordered);
      if (finalOptions.length >= 2 && finalOptions.every((v, idx) => v === ordered[idx])) {
        const tmp = finalOptions[0];
        finalOptions[0] = finalOptions[1];
        finalOptions[1] = tmp;
      }
      const correctOrderIndices = ordered.map((item) => finalOptions.indexOf(item));
      return {
        ...raw,
        qType: 'sort',
        orderedItems: ordered,
        prompt: stemText,
        stem: stemText,
        explain: explainText,
        explanation: explainText,
        options: finalOptions,
        correctOrderIndices,
        answerIndex: correctOrderIndices[0] >= 0 ? correctOrderIndices[0] : 0,
        answerText: raw.answerText || ordered.join(' → ')
      };
    }

    if (qType === 'classify') {
      const buckets = Array.isArray(raw.buckets) && raw.buckets.length >= 2 ? raw.buckets.slice(0, 2) : ['甲类', '乙类'];
      const bMap = raw.bucketMap || {};
      const finalOptions = shuffle(raw.options || []);
      const answerBuckets = finalOptions.map((opt, idx) =>
        bMap[opt] !== undefined ? Number(bMap[opt]) : idx % 2
      );
      return {
        ...raw,
        qType: 'classify',
        buckets,
        bucketMap: bMap,
        prompt: stemText,
        stem: stemText,
        explain: explainText,
        explanation: explainText,
        options: finalOptions,
        answerBuckets,
        answerIndex: 0,
        answerText:
          raw.answerText ||
          `${buckets[0]}：${finalOptions.filter((_, i) => answerBuckets[i] === 0).join('、')} ｜ ${buckets[1]}：${finalOptions.filter((_, i) => answerBuckets[i] === 1).join('、')}`
      };
    }

    // 真伪辨识固定左真右伪顺序，便于玩家肌肉记忆极速判定；其余题型（choice/cloze/odd_one/riddle）打乱选项
    const finalOptions = qType === 'judge' ? (raw.options || []).slice() : shuffle(raw.options || []);
    const answerIndex = finalOptions.indexOf(raw.answerText);
    return {
      ...raw,
      qType,
      clues: Array.isArray(raw.clues) ? raw.clues.slice() : undefined,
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
    const bucketSig = Array.isArray(q.buckets) ? q.buckets.join('&') : '';
    const clean = raw
      .replace(/【[^】]*】/g, '')
      .replace(/[？?！!。，,、：“”"'《》\s()（）\[\]_]/g, '')
      .toLowerCase();
    const ans = String(q.answerText || q.right || (Array.isArray(q.tokens) ? q.tokens.join('') : ''))
      .replace(/\s+/g, '')
      .toLowerCase();
    return bucketSig ? `${bucketSig}|${clean.slice(0, 20)}|${ans.slice(0, 16)}` : `${clean.slice(0, 26)}|${ans.slice(0, 12)}`;
  }

  function filterByExactSubject(list, wantedSubject) {
    return list
      .map((q) => {
        const realSubj = classifySubject(q);
        return realSubj === q.subject ? q : { ...q, subject: realSubj };
      })
      .filter((q) => q.subject === wantedSubject);
  }

  function filterStaticByTier(list, ageTier) {
    if (!Array.isArray(list)) return [];
    return list.filter((q) => q.ageTier === ageTier);
  }

  function collectChoicePool(subjects, ageTier) {
    let pool = [];
    const rawGeneralAndSci = filterStaticByTier(generalBank.QUIZ, ageTier)
      .concat(filterStaticByTier(richExp.GENERAL_EXTRA_CHOICE, ageTier))
      .concat(megaBank.getSubjectMegaPool('general', ageTier).choice);

    if (subjects.indexOf('english') !== -1) {
      pool = pool
        .concat(filterStaticByTier(englishBank.QUIZ, ageTier))
        .concat(filterStaticByTier(richExp.ENGLISH_EXTRA_CHOICE, ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).choice)
        .concat(omniBank.getOmniversePool('english', ageTier).choice);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(filterStaticByTier(mathBank.QUIZ, ageTier))
        .concat(filterStaticByTier(richExp.MATH_EXTRA_CHOICE, ageTier))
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
        .concat(megaBank.getSubjectMegaPool('science', ageTier).choice)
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
    const rawGeneralAndSci = filterStaticByTier(richExp.GENERAL_JUDGE, ageTier)
      .concat(megaBank.getSubjectMegaPool('general', ageTier).judge);

    if (subjects.indexOf('english') !== -1) {
      pool = pool
        .concat(filterStaticByTier(richExp.ENGLISH_JUDGE, ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).judge)
        .concat(omniBank.getOmniversePool('english', ageTier).judge);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(filterStaticByTier(richExp.MATH_JUDGE, ageTier))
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
    const rawGeneralAndSci = filterStaticByTier(richExp.GENERAL_CLOZE, ageTier)
      .concat(megaBank.getSubjectMegaPool('general', ageTier).cloze);

    if (subjects.indexOf('english') !== -1) {
      pool = pool
        .concat(filterStaticByTier(richExp.ENGLISH_CLOZE, ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).cloze)
        .concat(omniBank.getOmniversePool('english', ageTier).cloze);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(filterStaticByTier(richExp.MATH_CLOZE, ageTier))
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

  function collectDiversePool(subjects, ageTier, qType) {
    if (!diverseBank || typeof diverseBank.getDiversePool !== 'function') return [];
    return diverseBank.getDiversePool(subjects, ageTier, qType);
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
    } else if (
      questionStyle === 'multi' ||
      questionStyle === 'sort' ||
      questionStyle === 'odd_one' ||
      questionStyle === 'riddle' ||
      questionStyle === 'classify'
    ) {
      const mainPool = collectDiversePool(subjects, ageTier, questionStyle);
      selected = pickUnique(mainPool, count, usedIds, recentSet, usedKeys, recentKeySet);
      if (selected.length < count) {
        // 同关卡主推该特色题型，若题数超出单科池容量则混入互补新题型保持丰富度
        const companionTypes = ['classify', 'odd_one', 'riddle', 'multi', 'sort'].filter((t) => t !== questionStyle);
        let companionPool = [];
        companionTypes.forEach((t) => {
          companionPool = companionPool.concat(collectDiversePool(subjects, ageTier, t));
        });
        selected = selected.concat(pickUnique(companionPool, count - selected.length, usedIds, recentSet, usedKeys, recentKeySet));
      }
      if (selected.length < count) {
        selected = selected.concat(pickUnique(collectChoicePool(subjects, ageTier), count - selected.length, usedIds, recentSet, usedKeys, recentKeySet));
      }
    } else if (questionStyle === 'variety') {
      // 百变秘卷关卡：一关之内体验双匣归类 + 多选星印 + 星轨连珠 + 火眼破妄 + 三阶寻踪！
      const types = ['classify', 'multi', 'sort', 'odd_one', 'riddle'];
      types.forEach((t) => {
        if (selected.length < count) {
          selected = selected.concat(pickUnique(collectDiversePool(subjects, ageTier, t), Math.max(1, Math.floor(count / 5)), usedIds, recentSet, usedKeys, recentKeySet));
        }
      });
      if (selected.length < count) {
        const extra = collectClozePool(subjects, ageTier).concat(collectJudgePool(subjects, ageTier), collectChoicePool(subjects, ageTier));
        selected = selected.concat(pickUnique(extra, count - selected.length, usedIds, recentSet, usedKeys, recentKeySet));
      }
      selected = shuffle(selected);
    } else if (questionStyle === 'boss_gauntlet') {
      // 守关 Boss 三阶段编排：第一阶段「破盾」(judge+odd_one) -> 第二阶段「封印」(cloze+riddle) -> 第三阶段「合击」(choice+multi+sort 全题型大合击)
      const [n1, n2, n3] = bossPhaseCfg.splitBossPhaseCounts(count);
      const tagPhase = (list, phase, phaseId) => list.map((q) => ({ ...q, bossPhase: phase, bossPhaseId: phaseId }));

      const n1Odd = n1 >= 2 ? 1 : 0;
      let p1 = pickUnique(collectJudgePool(subjects, ageTier), n1 - n1Odd, usedIds, recentSet, usedKeys, recentKeySet)
        .concat(n1Odd ? pickUnique(collectDiversePool(subjects, ageTier, 'odd_one'), n1Odd, usedIds, recentSet, usedKeys, recentKeySet) : []);
      if (p1.length < n1) {
        p1 = p1.concat(pickUnique(collectJudgePool(subjects, ageTier).concat(collectChoicePool(subjects, ageTier)), n1 - p1.length, usedIds, recentSet, usedKeys, recentKeySet));
      }

      const n2Riddle = n2 >= 2 ? 1 : 0;
      let p2 = pickUnique(collectClozePool(subjects, ageTier), n2 - n2Riddle, usedIds, recentSet, usedKeys, recentKeySet)
        .concat(n2Riddle ? pickUnique(collectDiversePool(subjects, ageTier, 'riddle'), n2Riddle, usedIds, recentSet, usedKeys, recentKeySet) : []);
      if (p2.length < n2) {
        p2 = p2.concat(pickUnique(collectClozePool(subjects, ageTier).concat(collectChoicePool(subjects, ageTier)), n2 - p2.length, usedIds, recentSet, usedKeys, recentKeySet));
      }

      const n3Multi = n3 >= 3 ? 1 : 0;
      const n3SortOrCls = n3 >= 4 ? 1 : 0;
      const thirdExtraType = count >= 10 ? 'classify' : 'sort';
      const n3Choice = Math.max(1, n3 - n3Multi - n3SortOrCls);
      let p3 = pickUnique(collectChoicePool(subjects, ageTier), n3Choice, usedIds, recentSet, usedKeys, recentKeySet)
        .concat(n3Multi ? pickUnique(collectDiversePool(subjects, ageTier, 'multi'), n3Multi, usedIds, recentSet, usedKeys, recentKeySet) : [])
        .concat(n3SortOrCls ? pickUnique(collectDiversePool(subjects, ageTier, thirdExtraType), n3SortOrCls, usedIds, recentSet, usedKeys, recentKeySet) : []);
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
        .concat(filterStaticByTier(englishBank.MATCH, ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).match)
        .concat(omniBank.getOmniversePool('english', ageTier).match);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(filterStaticByTier(mathBank.MATCH, ageTier))
        .concat(megaBank.getSubjectMegaPool('math', ageTier).match);
    }
    if (subjects.indexOf('general') !== -1) {
      pool = pool
        .concat(filterStaticByTier(generalBank.MATCH, ageTier))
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
   * 单词拼写统一小写化守卫：凡是以单字母为单位拼写英文单词的配方，
   * 强制将目标字母序列、干扰字母及备用解全部规范为小写字母 (a-z)
   */
  function normalizeWordSpellingPuzzle(puzzle) {
    if (!puzzle || !Array.isArray(puzzle.tokens) || puzzle.tokens.length === 0) return puzzle;
    const isLetterSpelling = puzzle.tokens.every((t) => /^[A-Za-z]$/.test(String(t)));
    if (!isLetterSpelling) return puzzle;
    const tokens = puzzle.tokens.map((t) => String(t).toLowerCase());
    const distractors = Array.isArray(puzzle.distractors)
      ? puzzle.distractors.map((t) => (/^[A-Za-z]$/.test(String(t)) ? String(t).toLowerCase() : t))
      : [];
    const altTokens = Array.isArray(puzzle.altTokens)
      ? puzzle.altTokens.map((seq) => (Array.isArray(seq) ? seq.map((t) => String(t).toLowerCase()) : seq))
      : undefined;
    return {
      ...puzzle,
      tokens,
      distractors,
      ...(altTokens ? { altTokens } : {})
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
        .concat(filterStaticByTier(englishBank.SPELL, ageTier))
        .concat(filterStaticByTier(richExp.ENGLISH_EXTRA_SPELL, ageTier))
        .concat(megaBank.getSubjectMegaPool('english', ageTier).spell)
        .concat(omniBank.getOmniversePool('english', ageTier).spell);
    }
    if (subjects.indexOf('math') !== -1) {
      pool = pool
        .concat(filterStaticByTier(mathBank.SPELL, ageTier))
        .concat(filterStaticByTier(richExp.MATH_EXTRA_SPELL, ageTier))
        .concat(megaBank.getSubjectMegaPool('math', ageTier).spell);
    }
    if (subjects.indexOf('general') !== -1) {
      pool = pool
        .concat(filterStaticByTier(generalBank.SPELL, ageTier))
        .concat(filterStaticByTier(richExp.GENERAL_EXTRA_SPELL, ageTier))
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
    return picked.map((rawPuzzle) => {
      const puzzle = normalizeWordSpellingPuzzle(rawPuzzle);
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

  function checkSpellAnswer(rawPuzzle, userTokens) {
    const puzzle = normalizeWordSpellingPuzzle(rawPuzzle);
    if (!puzzle || !Array.isArray(userTokens)) return false;
    const isLetterSpelling = Array.isArray(puzzle.tokens) && puzzle.tokens.every((t) => /^[a-z]$/.test(String(t)));
    const normUser = isLetterSpelling ? userTokens.map((t) => String(t).toLowerCase()) : userTokens.map(String);
    if (puzzle.unordered) {
      if (normUser.length !== puzzle.tokens.length) return false;
      const a = normUser.slice().sort();
      const b = puzzle.tokens.map(String).sort();
      return a.every((val, idx) => val === b[idx]);
    }
    const candidates = [puzzle.tokens].concat(Array.isArray(puzzle.altTokens) ? puzzle.altTokens : []);
    return candidates.some(
      (seq) =>
        Array.isArray(seq) &&
        seq.length === normUser.length &&
        seq.every((val, idx) => String(val) === normUser[idx])
    );
  }

  const gameEngineExport = {
    shuffle,
    collectDiversePool,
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
