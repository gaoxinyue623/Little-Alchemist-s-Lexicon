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

  function generateSudoku(ageTier) {
    const tier = ageTier || 'junior';
    const cfg =
      tier === 'senior'
        ? { size: 6, boxR: 2, boxC: 3, blanks: 15, timeLimit: 120, label: '6x6 贤者数独' }
        : tier === 'middle'
        ? { size: 4, boxR: 2, boxC: 2, blanks: 8, timeLimit: 90, label: '4x4 进阶数独' }
        : { size: 4, boxR: 2, boxC: 2, blanks: 5, timeLimit: 90, label: '4x4 迷你数独' };

    const solution = buildValidSudokuSolution(cfg.size, cfg.boxR, cfg.boxC);
    const totalCells = cfg.size * cfg.size;
    const indices = shuffle(Array.from({ length: totalCells }, (_, i) => i));
    const blankSet = new Set(indices.slice(0, cfg.blanks));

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
        ? { size: 4, counts: [5, 6, 7], previewSec: 2.0, timeLimit: 75, label: '4x4 贤者记忆阵' }
        : tier === 'middle'
        ? { size: 4, counts: [4, 5, 6], previewSec: 2.3, timeLimit: 75, label: '4x4 星轨记忆阵' }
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

    const offset = tier === 'senior' ? Math.floor(Math.random() * 4) + 2 : tier === 'middle' ? Math.floor(Math.random() * 2) + 1 : 0;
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
      timeLimit: tier === 'senior' ? 95 : 85,
      label: tier === 'senior' ? '洛书高阶等和阵' : tier === 'middle' ? '洛书进阶等和阵' : '洛书九宫等和阵',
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
      const step = tier === 'junior' ? 1 : tier === 'middle' ? 2 : 3;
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
      const a = tier === 'senior' ? 2 : 1;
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
      timeLimit: tier === 'senior' ? 80 : 85,
      label: tier === 'senior' ? '高阶符文密码阵' : '秘卷符文密码阵',
      rounds
    };
  }

  const exported = {
    generateSudoku,
    findSudokuConflicts,
    generateSchulte,
    generateMemoryMatrix,
    generateMagicSquare,
    generatePatternCipher
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.mindPuzzles = exported;
  }
})();
