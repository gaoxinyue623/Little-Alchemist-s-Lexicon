/**
 * 思维试炼题面生成器 (mindPuzzles.js)
 * 支持五大经典儿童/青少年认知思维训练玩法（全分龄适配、本地随机生成、100% 保证唯一有解）：
 * 1. 魔法数独 (sudoku)：4x4（低/中龄）与 6x6（高龄），行/列/宫不重复
 * 2. 星辰舒尔特方格 (schulte)：3x3 / 4x4 / 5x5 专注力与视觉广度训练
 * 3. 星轨记忆阵 (memory_matrix)：3x3 / 4x4 空间工作记忆矩阵
 * 4. 洛书星盘等和阵 (magic_square)：3x3 递进幻方推演，每行每列每对角线星数之和相等
 * 5. 秘卷符文密码阵 (pattern_cipher)：多维几何徽章与数值序列规律破译
 */
(function () {
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  /** 生成合法拉丁宫格数独终盘（支持 4x4[2x2宫] 与 6x6[2x3宫]） */
  function buildValidSudokuSolution(size, boxR, boxC) {
    const base = [];
    for (let r = 0; r < size; r++) {
      const row = [];
      for (let c = 0; c < size; c++) {
        const val = ((r % boxR) * boxC + Math.floor(r / boxR) + c) % size + 1;
        row.push(val);
      }
      base.push(row);
    }

    // 随机数字映射
    const sym = shuffle(Array.from({ length: size }, (_, i) => i + 1));

    // 行带与带内行随机置换
    const bandCount = size / boxR;
    const bandOrder = shuffle(Array.from({ length: bandCount }, (_, i) => i));
    const rowOrder = [];
    for (const b of bandOrder) {
      const inner = shuffle(Array.from({ length: boxR }, (_, i) => b * boxR + i));
      for (const r of inner) rowOrder.push(r);
    }

    // 列栈与栈内列随机置换
    const stackCount = size / boxC;
    const stackOrder = shuffle(Array.from({ length: stackCount }, (_, i) => i));
    const colOrder = [];
    for (const s of stackOrder) {
      const inner = shuffle(Array.from({ length: boxC }, (_, i) => s * boxC + i));
      for (const c of inner) colOrder.push(c);
    }

    const sol = [];
    for (let r = 0; r < size; r++) {
      const row = [];
      for (let c = 0; c < size; c++) {
        row.push(sym[base[rowOrder[r]][colOrder[c]] - 1]);
      }
      sol.push(row);
    }
    return sol;
  }

  function countSudokuSolutions(grid, size, boxR, boxC, limit = 2) {
    const boxesPerRow = size / boxC;
    const rowMask = new Array(size).fill(0);
    const colMask = new Array(size).fill(0);
    const boxMask = new Array(size).fill(0);
    const empties = [];
    const fullMask = ((1 << size) - 1) << 1;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const v = grid[r][c];
        if (v > 0) {
          const bit = 1 << v;
          const b = Math.floor(r / boxR) * boxesPerRow + Math.floor(c / boxC);
          if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) return 0;
          rowMask[r] |= bit;
          colMask[c] |= bit;
          boxMask[b] |= bit;
        } else {
          empties.push([r, c]);
        }
      }
    }

    let solutions = 0;
    function dfs(idx) {
      if (solutions >= limit) return;
      if (idx >= empties.length) {
        solutions += 1;
        return;
      }
      let bestPos = idx;
      let bestCand = 0;
      let bestCount = size + 1;
      for (let i = idx; i < empties.length; i++) {
        const [r, c] = empties[i];
        const b = Math.floor(r / boxR) * boxesPerRow + Math.floor(c / boxC);
        const cand = fullMask & ~(rowMask[r] | colMask[c] | boxMask[b]);
        let cnt = 0;
        for (let m = cand; m > 0; m &= m - 1) cnt++;
        if (cnt === 0) return;
        if (cnt < bestCount) {
          bestCount = cnt;
          bestCand = cand;
          bestPos = i;
          if (cnt === 1) break;
        }
      }
      const tmp = empties[idx];
      empties[idx] = empties[bestPos];
      empties[bestPos] = tmp;

      const [r, c] = empties[idx];
      const b = Math.floor(r / boxR) * boxesPerRow + Math.floor(c / boxC);
      for (let m = bestCand; m > 0 && solutions < limit; m &= m - 1) {
        const bit = m & -m;
        rowMask[r] |= bit;
        colMask[c] |= bit;
        boxMask[b] |= bit;
        dfs(idx + 1);
        rowMask[r] ^= bit;
        colMask[c] ^= bit;
        boxMask[b] ^= bit;
      }

      empties[bestPos] = empties[idx];
      empties[idx] = tmp;
    }

    dfs(0);
    return solutions;
  }

  function generateSudoku(ageTier) {
    const tier = ageTier || 'junior';
    const cfg =
      tier === 'senior'
        ? { size: 6, boxR: 2, boxC: 3, blanks: 15, timeLimit: 120, label: '6x6 贤者数独' }
        : tier === 'upper'
        ? { size: 6, boxR: 2, boxC: 3, blanks: 11, timeLimit: 115, label: '6x6 高阶数独' }
        : tier === 'middle'
        ? { size: 4, boxR: 2, boxC: 2, blanks: 8, timeLimit: 90, label: '4x4 进阶数独' }
        : { size: 4, boxR: 2, boxC: 2, blanks: 5, timeLimit: 90, label: '4x4 启蒙数独' };

    const solution = buildValidSudokuSolution(cfg.size, cfg.boxR, cfg.boxC);
    const totalCells = cfg.size * cfg.size;
    let bestBlankSet = new Set();

    // 逐格回溯验证唯一解（countSudokuSolutions === 1），彻底杜绝多解棋盘误判合法推理扣血
    for (let attempt = 0; attempt < 6; attempt++) {
      const workGrid = solution.map((row) => row.slice());
      const curSet = new Set();
      const indices = shuffle(Array.from({ length: totalCells }, (_, i) => i));
      for (const idx of indices) {
        if (curSet.size >= cfg.blanks) break;
        const r = Math.floor(idx / cfg.size);
        const c = idx % cfg.size;
        const saved = workGrid[r][c];
        workGrid[r][c] = 0;
        if (countSudokuSolutions(workGrid, cfg.size, cfg.boxR, cfg.boxC, 2) === 1) {
          curSet.add(idx);
        } else {
          workGrid[r][c] = saved;
        }
      }
      if (curSet.size > bestBlankSet.size) {
        bestBlankSet = curSet;
      }
      if (bestBlankSet.size >= cfg.blanks) break;
    }
    const blankSet = bestBlankSet;

    const grid = [];
    const fixed = [];
    for (let r = 0; r < cfg.size; r++) {
      const gRow = [];
      const fRow = [];
      for (let c = 0; c < cfg.size; c++) {
        const idx = r * cfg.size + c;
        if (blankSet.has(idx)) {
          gRow.push(0);
          fRow.push(false);
        } else {
          gRow.push(solution[r][c]);
          fRow.push(true);
        }
      }
      grid.push(gRow);
      fixed.push(fRow);
    }

    return {
      kind: 'sudoku',
      size: cfg.size,
      boxR: cfg.boxR,
      boxC: cfg.boxC,
      blanks: cfg.blanks,
      timeLimit: cfg.timeLimit,
      label: cfg.label,
      solution,
      grid,
      fixed
    };
  }

  function findSudokuConflicts(grid, size, boxR, boxC, r, c, val) {
    const conflicts = [];
    for (let i = 0; i < size; i++) {
      if (i !== c && grid[r][i] === val) conflicts.push({ r, c: i });
      if (i !== r && grid[i][c] === val) conflicts.push({ r: i, c });
    }
    const br = Math.floor(r / boxR) * boxR;
    const bc = Math.floor(c / boxC) * boxC;
    for (let rr = br; rr < br + boxR; rr++) {
      for (let cc = bc; cc < bc + boxC; cc++) {
        if ((rr !== r || cc !== c) && grid[rr][cc] === val) {
          if (!conflicts.some((p) => p.r === rr && p.c === cc)) {
            conflicts.push({ r: rr, c: cc });
          }
        }
      }
    }
    return conflicts;
  }

  function generateSchulte(ageTier) {
    const tier = ageTier || 'junior';
    const cfg =
      tier === 'senior'
        ? { size: 5, rounds: 1, timeLimit: 80, label: '5x5 舒尔特专注阵' }
        : tier === 'upper'
        ? { size: 4, rounds: 2, timeLimit: 85, label: '4x4 双轮专注阵' }
        : tier === 'middle'
        ? { size: 4, rounds: 1, timeLimit: 65, label: '4x4 舒尔特专注阵' }
        : { size: 3, rounds: 2, timeLimit: 60, label: '3x3 舒尔特专注阵' };

    const boards = [];
    const total = cfg.size * cfg.size;
    for (let k = 0; k < cfg.rounds; k++) {
      boards.push(shuffle(Array.from({ length: total }, (_, i) => i + 1)));
    }
    return {
      kind: 'schulte',
      size: cfg.size,
      totalPerRound: total,
      rounds: cfg.rounds,
      timeLimit: cfg.timeLimit,
      label: cfg.label,
      boards
    };
  }

  function generateMemoryMatrix(ageTier) {
    const tier = ageTier || 'junior';
    const cfg =
      tier === 'senior'
        ? { size: 4, counts: [5, 6, 7], previewSec: 1.95, timeLimit: 75, label: '4x4 贤者记忆阵' }
        : tier === 'upper'
        ? { size: 4, counts: [5, 6, 6], previewSec: 2.15, timeLimit: 75, label: '4x4 高阶记忆阵' }
        : tier === 'middle'
        ? { size: 4, counts: [4, 5, 5], previewSec: 2.4, timeLimit: 75, label: '4x4 星轨记忆阵' }
        : { size: 3, counts: [3, 3, 4], previewSec: 2.6, timeLimit: 70, label: '3x3 迷你记忆阵' };

    const total = cfg.size * cfg.size;
    const rounds = cfg.counts.map((cnt) => {
      const cells = shuffle(Array.from({ length: total }, (_, i) => i)).slice(0, cnt);
      return { targets: cells, count: cnt };
    });

    return {
      kind: 'memory_matrix',
      size: cfg.size,
      previewSec: cfg.previewSec,
      timeLimit: cfg.timeLimit,
      label: cfg.label,
      rounds
    };
  }

  /**
   * 4. 洛书星盘等和阵 (magic_square)
   * 基于洛书九宫幻方随机旋转/镜像与分龄常数偏移，采用可逐步唯一推导的挖空掩码（零猜测！）
   */
  function generateMagicSquare(ageTier) {
    const tier = ageTier || 'junior';
    let base = [
      [8, 1, 6],
      [3, 5, 7],
      [4, 9, 2]
    ];
    // 随机旋转 0~3 次
    const rots = Math.floor(Math.random() * 4);
    for (let k = 0; k < rots; k++) {
      base = [
        [base[2][0], base[1][0], base[0][0]],
        [base[2][1], base[1][1], base[0][1]],
        [base[2][2], base[1][2], base[0][2]]
      ];
    }
    if (Math.random() < 0.5) {
      base = base.map((row) => row.slice().reverse());
    }

    const offset =
      tier === 'senior'
        ? Math.floor(Math.random() * 4) + 3
        : tier === 'upper'
        ? Math.floor(Math.random() * 2) + 2
        : tier === 'middle'
        ? 1
        : 0;
    const solution = base.map((row) => row.map((v) => v + offset));
    const targetSum = 15 + offset * 3;

    // 阶梯式可唯一推导挖空模板（保证总存在仅缺 1 格的行/列/对角线，顺藤摸瓜 100% 推导出唯一解）
    const masksByTier = {
      junior: [
        [[0, 2], [1, 1], [2, 0]],
        [[0, 1], [1, 2], [2, 2]],
        [[0, 0], [1, 2], [2, 1]]
      ],
      middle: [
        [[0, 2], [1, 1], [2, 0], [2, 1]],
        [[0, 1], [1, 1], [2, 1], [2, 2]]
      ],
      upper: [
        [[0, 2], [1, 1], [1, 2], [2, 0], [2, 1]],
        [[0, 1], [1, 0], [1, 1], [2, 1], [2, 2]]
      ],
      senior: [
        [[0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1]],
        [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1], [2, 2]]
      ]
    };
    const maskPool = masksByTier[tier] || masksByTier.junior;
    const chosenMask = maskPool[Math.floor(Math.random() * maskPool.length)];
    const blankSet = new Set(chosenMask.map(([r, c]) => r * 3 + c));

    const grid = [];
    const fixed = [];
    const missingPool = [];
    for (let r = 0; r < 3; r++) {
      const gRow = [];
      const fRow = [];
      for (let c = 0; c < 3; c++) {
        if (blankSet.has(r * 3 + c)) {
          gRow.push(0);
          fRow.push(false);
          missingPool.push(solution[r][c]);
        } else {
          gRow.push(solution[r][c]);
          fRow.push(true);
        }
      }
      grid.push(gRow);
      fixed.push(fRow);
    }

    return {
      kind: 'magic_square',
      size: 3,
      targetSum,
      blanks: missingPool.length,
      timeLimit: tier === 'senior' ? 95 : tier === 'upper' ? 90 : 85,
      label:
        tier === 'senior'
          ? '洛书贤者等和阵'
          : tier === 'upper'
          ? '洛书高阶等和阵'
          : tier === 'middle'
          ? '洛书进阶等和阵'
          : '洛书九宫等和阵',
      solution,
      grid,
      fixed,
      candidates: shuffle(missingPool).sort((a, b) => a - b)
    };
  }

  /**
   * 5. 秘卷符文密码阵 (pattern_cipher)
   * 每关包含 3 轮递进图形+数值双维规律破译，纯手绘几何徽章（star/moon/sun/gem/gear）
   */
  const RUNE_SHAPES = [
    { id: 'sun', name: '曜阳', color: '#E89A2E' },
    { id: 'moon', name: '弦月', color: '#47A8BD' },
    { id: 'star', name: '星芒', color: '#D96B52' },
    { id: 'gem', name: '棱晶', color: '#68A85B' },
    { id: 'gear', name: '发条', color: '#9B6BC2' }
  ];

  function generatePatternCipher(ageTier) {
    const tier = ageTier || 'junior';
    const shapes = shuffle(RUNE_SHAPES);
    const rounds = [];

    // 第 1 轮：周期交替与数值等差复合规律
    {
      const sA = shapes[0];
      const sB = shapes[1];
      const sC = shapes[2];
      const step = tier === 'junior' ? 1 : tier === 'middle' ? 2 : tier === 'upper' ? 3 : 4;
      const start = Math.floor(Math.random() * 3) + 1;
      const cycle = tier === 'junior' ? [sA, sB] : [sA, sB, sC];
      const seq = [];
      for (let i = 0; i < 5; i++) {
        const sh = cycle[i % cycle.length];
        seq.push({ shape: sh.id, shapeName: sh.name, color: sh.color, num: start + i * step });
      }
      const ansSh = cycle[5 % cycle.length];
      const ansNum = start + 5 * step;
      const answer = { shape: ansSh.id, shapeName: ansSh.name, color: ansSh.color, num: ansNum };
      const wrong1 = { shape: cycle[(5 + 1) % cycle.length].id, shapeName: cycle[(5 + 1) % cycle.length].name, color: cycle[(5 + 1) % cycle.length].color, num: ansNum };
      const wrong2 = { shape: ansSh.id, shapeName: ansSh.name, color: ansSh.color, num: ansNum + step };
      const wrong3 = { shape: cycle[(5 + 1) % cycle.length].id, shapeName: cycle[(5 + 1) % cycle.length].name, color: cycle[(5 + 1) % cycle.length].color, num: Math.max(1, ansNum - 1) };
      rounds.push({
        clue: `观察徽章交替周期与数字每次 +${step} 的规律`,
        sequence: seq,
        blankIndex: 5,
        answer,
        options: shuffle([answer, wrong1, wrong2, wrong3])
      });
    }

    // 第 2 轮：镜像回文或倍增/二阶递进规律
    {
      const s0 = shapes[1];
      const s1 = shapes[2];
      const s2 = shapes[3];
      if (tier === 'junior') {
        // 对称回文徽章阵 A - B - C - C - B - [A]
        const pal = [s0, s1, s2, s2, s1, s0];
        const nums = [2, 4, 6, 6, 4, 2];
        const full = pal.map((sh, i) => ({ shape: sh.id, shapeName: sh.name, color: sh.color, num: nums[i] }));
        const answer = full[5];
        const opts = shuffle([
          answer,
          { shape: s1.id, shapeName: s1.name, color: s1.color, num: 2 },
          { shape: s0.id, shapeName: s0.name, color: s0.color, num: 8 },
          { shape: s2.id, shapeName: s2.name, color: s2.color, num: 4 }
        ]);
        rounds.push({
          clue: '左右对称的回文星阵，找出最右端对应的符石',
          sequence: full.slice(0, 5),
          blankIndex: 5,
          answer,
          options: opts
        });
      } else {
        // 阶差递增 (+1, +2, +3, +4, +5) + 双徽章交替
        const base = Math.floor(Math.random() * 3) + 2;
        const vals = [base];
        for (let i = 1; i <= 5; i++) vals.push(vals[i - 1] + i);
        const pair = [s0, s2];
        const full = vals.map((v, i) => {
          const sh = pair[i % 2];
          return { shape: sh.id, shapeName: sh.name, color: sh.color, num: v };
        });
        const answer = full[5];
        const opts = shuffle([
          answer,
          { shape: pair[0].id, shapeName: pair[0].name, color: pair[0].color, num: answer.num },
          { shape: answer.shape, shapeName: answer.shapeName, color: answer.color, num: answer.num - 1 },
          { shape: pair[0].id, shapeName: pair[0].name, color: pair[0].color, num: answer.num + 2 }
        ]);
        rounds.push({
          clue: '相邻数字的差依次为 +1、+2、+3、+4、+5，注意徽章交替',
          sequence: full.slice(0, 5),
          blankIndex: 5,
          answer,
          options: opts
        });
      }
    }

    // 第 3 轮：三元素拉丁互补或斐波那契叠加密码
    {
      const sX = shapes[0];
      const sY = shapes[3];
      const sZ = shapes[4];
      const a = tier === 'senior' || tier === 'upper' ? 2 : 1;
      const b = tier === 'senior' ? 3 : 2;
      const fib = [a, b, a + b, a + 2 * b, 2 * a + 3 * b, 3 * a + 5 * b];
      const tri = [sX, sY, sZ];
      const full = fib.map((v, i) => {
        const sh = tri[i % 3];
        return { shape: sh.id, shapeName: sh.name, color: sh.color, num: v };
      });
      const answer = full[5];
      const opts = shuffle([
        answer,
        { shape: sX.id, shapeName: sX.name, color: sX.color, num: answer.num },
        { shape: answer.shape, shapeName: answer.shapeName, color: answer.color, num: answer.num + 2 },
        { shape: sY.id, shapeName: sY.name, color: sY.color, num: Math.max(2, answer.num - 2) }
      ]);
      rounds.push({
        clue: '从第 3 枚起，数字等于前两枚之和，徽章按 3 枚一循环',
        sequence: full.slice(0, 5),
        blankIndex: 5,
        answer,
        options: opts
      });
    }

    return {
      kind: 'pattern_cipher',
      timeLimit: tier === 'senior' ? 80 : tier === 'upper' ? 82 : 85,
      label: tier === 'senior' ? '贤者符文密码阵' : tier === 'upper' ? '高阶符文密码阵' : '秘卷符文密码阵',
      rounds
    };
  }

  /**
   * 6. 巧算星盘 · 灵数凑标 (twenty_four)
   * 严格按四档年级区分运算范围与牌数：
   *   - junior (一二年级): 3 张牌仅用 + / - 巧凑 10 或 12 点（零乘除超纲）
   *   - middle (三四年级): 3 张牌用 + / - / × 入门凑 24 点
   *   - upper  (五六年级): 4 张牌用 + / - / × / ÷ 经典 24 点
   *   - senior (初中)    : 4 张牌双括号多步逆向 24 点（连闯 3 局）
   */
  function solveTwentyFourDeck(cards, ops, target, tier) {
    function dfs(arr, steps, trace) {
      if (arr.length === 1) {
        return arr[0] === target ? { steps, trace } : null;
      }
      for (let i = 0; i < arr.length; i++) {
        for (let j = 0; j < arr.length; j++) {
          if (i === j) continue;
          const a = arr[i];
          const b = arr[j];
          for (const op of ops) {
            if ((op === '+' || op === '×') && i > j) continue;
            let val = null;
            let desc = '';
            if (op === '+') {
              val = a + b;
              desc = `${a} + ${b} = ${val}`;
            } else if (op === '-') {
              if (a < b && tier !== 'senior') continue;
              val = a - b;
              desc = `${a} - ${b} = ${val}`;
            } else if (op === '×') {
              val = a * b;
              desc = `${a} × ${b} = ${val}`;
            } else if (op === '÷') {
              if (b <= 0 || a % b !== 0) continue;
              val = a / b;
              desc = `${a} ÷ ${b} = ${val}`;
            }
            if (val === null) continue;
            const nextArr = [];
            for (let k = 0; k < arr.length; k++) {
              if (k === i) nextArr.push(val);
              else if (k !== j) nextArr.push(arr[k]);
            }
            const res = dfs(nextArr, steps.concat([[i, op, j]]), trace.concat([desc]));
            if (res) return res;
          }
        }
      }
      return null;
    }
    const found = dfs(cards, [], []);
    if (!found) return null;
    return {
      cards: cards.slice(),
      target,
      hint: `分步巧算：${found.trace.join('，')}`,
      steps: found.steps
    };
  }

  function generateTwentyFour(ageTier) {
    const tier = ageTier || 'junior';
    const BANK = {
      junior: {
        ops: ['+', '-'],
        roundCount: 2,
        timeLimit: 85,
        label: '巧凑灵数盘 (加减凑标)',
        decks: [
          { cards: [6, 7, 3], target: 10, hint: '先算 6 + 7 = 13，再减 3 得 10', steps: [[0, '+', 1], [0, '-', 1]] },
          { cards: [8, 5, 3], target: 10, hint: '先算 8 + 5 = 13，再减 3 得 10', steps: [[0, '+', 1], [0, '-', 1]] },
          { cards: [9, 4, 3], target: 10, hint: '先算 9 + 4 = 13，再减 3 得 10', steps: [[0, '+', 1], [0, '-', 1]] },
          { cards: [9, 6, 3], target: 12, hint: '先算 9 + 6 = 15，再减 3 得 12', steps: [[0, '+', 1], [0, '-', 1]] },
          { cards: [7, 8, 3], target: 12, hint: '先算 7 + 8 = 15，再减 3 得 12', steps: [[0, '+', 1], [0, '-', 1]] },
          { cards: [5, 9, 2], target: 12, hint: '先算 5 + 9 = 14，再减 2 得 12', steps: [[0, '+', 1], [0, '-', 1]] }
        ]
      },
      middle: {
        ops: ['+', '-', '×'],
        roundCount: 2,
        timeLimit: 90,
        label: '三星巧算 24 点',
        decks: [
          { cards: [3, 4, 2], target: 24, hint: '连乘试试：3 × 4 × 2 = 24', steps: [[0, '×', 1], [0, '×', 1]] },
          { cards: [6, 2, 3], target: 24, hint: '先算 6 + 2 = 8，再乘 3 得 24', steps: [[0, '+', 1], [0, '×', 1]] },
          { cards: [5, 3, 9], target: 24, hint: '先算 5 × 3 = 15，再加 9 得 24', steps: [[0, '×', 1], [0, '+', 1]] },
          { cards: [7, 4, 4], target: 24, hint: '先算 7 × 4 = 28，再减 4 得 24', steps: [[0, '×', 1], [0, '-', 1]] },
          { cards: [9, 5, 6], target: 24, hint: '先算 9 - 5 = 4，再乘 6 得 24', steps: [[0, '-', 1], [0, '×', 1]] },
          { cards: [8, 2, 4], target: 24, hint: '先算 8 - 2 = 6，再乘 4 得 24', steps: [[0, '-', 1], [0, '×', 1]] }
        ]
      },
      upper: {
        ops: ['+', '-', '×', '÷'],
        roundCount: 2,
        timeLimit: 95,
        label: '经典四牌 24 点',
        decks: [
          { cards: [2, 3, 4, 1], target: 24, hint: '2 × 3 × 4 × 1 即可凑齐 24', steps: [[0, '×', 1], [0, '×', 1], [0, '×', 1]] },
          { cards: [6, 3, 2, 4], target: 24, hint: '先算 6 - 3 = 3，再连乘 2 和 4', steps: [[0, '-', 1], [0, '×', 1], [0, '×', 1]] },
          { cards: [9, 3, 4, 2], target: 24, hint: '先算 9 ÷ 3 = 3，再乘 4 乘 2', steps: [[0, '÷', 1], [0, '×', 1], [0, '×', 1]] },
          { cards: [8, 4, 3, 4], target: 24, hint: '先算 8 ÷ 4 = 2，再乘 3 乘 4', steps: [[0, '÷', 1], [0, '×', 1], [0, '×', 1]] },
          { cards: [5, 3, 2, 6], target: 24, hint: '先算 5 - 3 = 2，再算 2 × 2 × 6', steps: [[0, '-', 1], [0, '×', 1], [0, '×', 1]] }
        ]
      },
      senior: {
        ops: ['+', '-', '×', '÷'],
        roundCount: 3,
        timeLimit: 105,
        label: '贤者智算 24 点',
        decks: [
          { cards: [9, 5, 2, 4], target: 24, hint: '两组括号：(9 - 5) × (2 + 4) = 24', steps: [[0, '-', 1], [1, '+', 2], [0, '×', 1]] },
          { cards: [12, 7, 4, 6], target: 24, hint: '先算 7 - 4 = 3，再算 12 ÷ 3 × 6', steps: [[1, '-', 2], [0, '÷', 1], [0, '×', 1]] },
          { cards: [8, 9, 6, 3], target: 24, hint: '先算 6 - 3 = 3，再算 9 ÷ 3 × 8', steps: [[2, '-', 3], [1, '÷', 2], [0, '×', 1]] },
          { cards: [10, 4, 2, 2], target: 24, hint: '先算 10 + 4 - 2 = 12，再乘 2', steps: [[0, '+', 1], [0, '-', 1], [0, '×', 1]] },
          { cards: [11, 3, 5, 2], target: 24, hint: '两组差相乘：(11 - 3) × (5 - 2) = 24', steps: [[0, '-', 1], [1, '-', 2], [0, '×', 1]] },
          { cards: [13, 5, 9, 6], target: 24, hint: '两组差相乘：(13 - 5) × (9 - 6) = 24', steps: [[0, '-', 1], [1, '-', 2], [0, '×', 1]] }
        ]
      }
    };
    const cfg = BANK[tier] || BANK.junior;
    const randInt = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
    const dynamicDecks = [];
    const seenKeys = new Set();
    for (let attempt = 0; attempt < 90 && dynamicDecks.length < cfg.roundCount; attempt++) {
      let cards;
      let target = 24;
      if (tier === 'junior') {
        target = attempt % 2 === 0 ? 10 : 12;
        cards = [randInt(2, 9), randInt(2, 9), randInt(1, 7)];
      } else if (tier === 'middle') {
        cards = [randInt(2, 9), randInt(2, 8), randInt(2, 9)];
      } else if (tier === 'upper') {
        cards = [randInt(1, 9), randInt(2, 8), randInt(2, 9), randInt(1, 8)];
      } else {
        cards = [randInt(2, 13), randInt(2, 11), randInt(2, 9), randInt(2, 9)];
      }
      const sig = `${target}|${cards.slice().sort((x, y) => x - y).join(',')}`;
      if (seenKeys.has(sig)) continue;
      if (tier === 'junior') {
        const allAdd = cards[0] + cards[1] + cards[2] === target;
        if (dynamicDecks.length >= 1 && !allAdd && Math.random() < 0.35) continue;
      }
      const solved = solveTwentyFourDeck(cards, cfg.ops, target, tier);
      if (solved) {
        seenKeys.add(sig);
        dynamicDecks.push(solved);
      }
    }
    for (const d of shuffle(cfg.decks)) {
      if (dynamicDecks.length >= cfg.roundCount) break;
      dynamicDecks.push({
        cards: d.cards.slice(),
        target: d.target,
        hint: d.hint,
        steps: d.steps
      });
    }
    return {
      kind: 'twenty_four',
      allowedOps: cfg.ops,
      timeLimit: cfg.timeLimit,
      label: cfg.label,
      rounds: dynamicDecks
    };
  }

  /**
   * 7. 星象知识翻牌配对 (memory_flip)
   * 按四档年级匹配牌面数量与学科知识配对（反义词 / 乘法成语 / 分百国宝 / 初中数理化文言）
   */
  function generateMemoryFlip(ageTier) {
    const tier = ageTier || 'junior';
    const POOLS = {
      junior: {
        cols: 3,
        rows: 2,
        pairCount: 3,
        peekSec: 2.5,
        freeMisses: 4,
        timeLimit: 75,
        label: '3x2 启蒙反义翻牌阵',
        pairs: [
          ['big', 'small'],
          ['soft', 'hard'],
          ['clean', 'dirty'],
          ['thick', 'thin'],
          ['young', 'old'],
          ['春暖', '秋凉'],
          ['白天', '黑夜']
        ]
      },
      middle: {
        cols: 4,
        rows: 3,
        pairCount: 6,
        peekSec: 2.8,
        freeMisses: 5,
        timeLimit: 85,
        label: '4x3 进阶知识翻牌阵',
        pairs: [
          ['守株', '待兔'],
          ['亡羊', '补牢'],
          ['4 × 6', '24'],
          ['7 × 8', '56'],
          ['1千米', '1000米'],
          ['library', '图书馆'],
          ['winter', '冬天'],
          ['掩耳', '盗铃']
        ]
      },
      upper: {
        cols: 4,
        rows: 3,
        pairCount: 6,
        peekSec: 2.4,
        freeMisses: 4,
        timeLimit: 85,
        label: '4x3 高阶星象翻牌阵',
        pairs: [
          ['1/4', '25%'],
          ['3/5', '0.6'],
          ['王希孟', '千里江山'],
          ['张骞', '丝绸之路'],
          ['毕昇', '活字印刷'],
          ['最小质数', '2'],
          ['榫卯', '无钉抗震'],
          ['鲁智深', '水浒传']
        ]
      },
      senior: {
        cols: 4,
        rows: 4,
        pairCount: 8,
        peekSec: 2.6,
        freeMisses: 5,
        timeLimit: 95,
        label: '4x4 贤者万象翻牌阵',
        pairs: [
          ['√25', '5'],
          ['(-3)²', '9'],
          ['O₃', '臭氧层'],
          ['CO', '一氧化碳'],
          ['司马迁', '《史记》'],
          ['范仲淹', '岳阳楼记'],
          ['LIFO', '栈结构'],
          ['FIFO', '队列'],
          ['0.618', '黄金分割'],
          ['巴赫', '音乐之父']
        ]
      }
    };
    const cfg = POOLS[tier] || POOLS.junior;
    const chosen = shuffle(cfg.pairs).slice(0, cfg.pairCount);
    const rawCards = [];
    chosen.forEach((pr, idx) => {
      rawCards.push({ pairId: idx, side: 0, text: pr[0] });
      rawCards.push({ pairId: idx, side: 1, text: pr[1] });
    });
    const cards = shuffle(rawCards).map((c, i) => ({ ...c, index: i }));
    return {
      kind: 'memory_flip',
      cols: cfg.cols,
      rows: cfg.rows,
      pairCount: cfg.pairCount,
      peekSec: cfg.peekSec,
      freeMisses: cfg.freeMisses,
      timeLimit: cfg.timeLimit,
      label: cfg.label,
      cards
    };
  }

  /**
   * 8. 星轨迷宫寻钥 (star_maze)
   * 程序化生成 100% 连通的奇偶石阵迷宫：收集全部星钥后抵达右下角传送门！
   *   - junior (一二年级): 5x5 石阵，收集 1 把星钥
   *   - middle (三四年级): 5x5 分支石阵，收集 2 把星钥
   *   - upper  (五六年级): 7x7 机关迷城，收集 2 把星钥
   *   - senior (初中)    : 7x7 深渊迷城，收集 3 把星钥
   */
  function generateStarMaze(ageTier) {
    const tier = ageTier || 'junior';
    const cfg =
      tier === 'senior'
        ? { size: 7, keyCount: 3, extraLoops: 2, timeLimit: 90, label: '7x7 深渊寻钥迷阵' }
        : tier === 'upper'
        ? { size: 7, keyCount: 2, extraLoops: 2, timeLimit: 85, label: '7x7 机关寻钥迷阵' }
        : tier === 'middle'
        ? { size: 5, keyCount: 2, extraLoops: 1, timeLimit: 75, label: '5x5 双钥星轨迷宫' }
        : { size: 5, keyCount: 1, extraLoops: 1, timeLimit: 75, label: '5x5 启蒙寻钥迷宫' };

    const n = cfg.size;
    const grid = Array.from({ length: n }, () => new Array(n).fill(1));
    const visited = Array.from({ length: n }, () => new Array(n).fill(false));

    function carve(r, c) {
      visited[r][c] = true;
      grid[r][c] = 0;
      const dirs = shuffle([
        [-2, 0],
        [2, 0],
        [0, -2],
        [0, 2]
      ]);
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && !visited[nr][nc]) {
          grid[r + dr / 2][c + dc / 2] = 0;
          carve(nr, nc);
        }
      }
    }
    carve(0, 0);

    // 凿开少量附加回路，制造多路线选择乐趣
    const wallCandidates = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c] === 1) {
          const hOpen = c > 0 && c < n - 1 && grid[r][c - 1] === 0 && grid[r][c + 1] === 0;
          const vOpen = r > 0 && r < n - 1 && grid[r - 1][c] === 0 && grid[r + 1][c] === 0;
          if (hOpen || vOpen) wallCandidates.push({ r, c });
        }
      }
    }
    shuffle(wallCandidates)
      .slice(0, cfg.extraLoops)
      .forEach((w) => {
        grid[w.r][w.c] = 0;
      });

    // 挑选星钥坐标（优先选偶格拐角/分支，避开起点与终点）
    const roomCandidates = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c] === 0 && !(r === 0 && c === 0) && !(r === n - 1 && c === n - 1)) {
          if (r % 2 === 0 && c % 2 === 0) {
            roomCandidates.push({ r, c, pri: Math.abs(r - c) >= 2 ? 2 : 1 });
          }
        }
      }
    }
    roomCandidates.sort((a, b) => b.pri - a.pri);
    const topPool = shuffle(roomCandidates.slice(0, Math.max(cfg.keyCount + 2, 4)));
    const keys = topPool.slice(0, cfg.keyCount).map((p, idx) => ({ id: idx, r: p.r, c: p.c }));

    return {
      kind: 'star_maze',
      size: n,
      keyCount: keys.length,
      timeLimit: cfg.timeLimit,
      label: cfg.label,
      grid,
      start: { r: 0, c: 0 },
      exit: { r: n - 1, c: n - 1 },
      keys
    };
  }

  /** BFS 求迷宫最短下一步坐标（供提示与路径校验共用） */
  function findMazeNextStep(grid, from, target) {
    const n = grid.length;
    if (from.r === target.r && from.c === target.c) return null;
    const q = [{ r: from.r, c: from.c, first: null }];
    const seen = new Set([`${from.r},${from.c}`]);
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1]
    ];
    while (q.length > 0) {
      const cur = q.shift();
      for (const [dr, dc] of dirs) {
        const nr = cur.r + dr;
        const nc = cur.c + dc;
        const key = `${nr},${nc}`;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] === 0 && !seen.has(key)) {
          const firstStep = cur.first || { r: nr, c: nc };
          if (nr === target.r && nc === target.c) return firstStep;
          seen.add(key);
          q.push({ r: nr, c: nc, first: firstStep });
        }
      }
    }
    return null;
  }

  const gridPuzzles =
    (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES && globalThis.FLA_MODULES.gridPuzzles) ||
    require('./gridPuzzles');

  const exported = {
    countSudokuSolutions,
    countAlphaSudokuSolutions: gridPuzzles.countAlphaSudokuSolutions,
    generateSudoku,
    findSudokuConflicts,
    generateSchulte,
    generateMemoryMatrix,
    generateMagicSquare,
    generatePatternCipher,
    generateTwentyFour,
    generateMemoryFlip,
    generateStarMaze,
    findMazeNextStep,
    generateAlphaSudoku: gridPuzzles.generateAlphaSudoku,
    generateWordCross: gridPuzzles.generateWordCross,
    generateWordSearch: gridPuzzles.generateWordSearch,
    generatePoemGrid: gridPuzzles.generatePoemGrid,
    generatePoemCross: gridPuzzles.generatePoemCross,
    generateIdiomCross: gridPuzzles.generateIdiomCross,
    generateCalcCross: gridPuzzles.generateCalcCross,
    getSubjectGridModes: gridPuzzles.getSubjectGridModes
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.mindPuzzles = exported;
  }
})();
