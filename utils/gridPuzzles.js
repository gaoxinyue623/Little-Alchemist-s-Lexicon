/**
 * 多学科方格解谜生成引擎 (gridPuzzles.js)
 * 专为八大科目量身定制的五类方格解题玩法（全四档年级分龄、100% 确定性有解、零超纲）：
 * 1. 真言字母数独 (alpha_sudoku)  : 4x4 / 6x6 英语核心词汇字母宫格数独，首行点亮目标真言单词
 * 2. 英语纵横字格 (word_cross)    : 6x6 / 7x7 纵横交错英语单词填字母方格，配中文释义线索与小写字母键盘
 * 3. 字母寻词方格 (word_search)   : 5x5 / 6x6 英语字母矩阵寻词方格，按中文提示在横竖方格中点亮隐藏单词
 * 4. 诗词九宫/十二宫 (poem_grid)  : 3x3 九宫格（五言）与 4x3 十二宫格（七言）识别传世古诗名句
 * 5. 多科纵横填字格 (idiom_cross) : 6x6 古诗成语 / 自然科学 / 生活百科 / 音乐美学纵横交错汉字填字棋盘
 * 6. 纵横算式方格 (calc_cross)    : 5x5 横竖双向同时成立的算术等式推理方格（低年级纯加减零超纲）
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

  // ============================================================================
  // 1. 真言字母数独 (alpha_sudoku) —— 4x4 (无重复字母4字词) / 6x6 (无重复字母6字词)
  // ============================================================================
  const ALPHA_SUDOKU_WORDS = {
    size4: [
      { word: 'star', cn: '星辰' },
      { word: 'wind', cn: '微风' },
      { word: 'bird', cn: '小鸟' },
      { word: 'fish', cn: '游鱼' },
      { word: 'cake', cn: '蛋糕' },
      { word: 'home', cn: '家园' },
      { word: 'milk', cn: '牛奶' },
      { word: 'hand', cn: '小手' },
      { word: 'duck', cn: '小鸭' },
      { word: 'park', cn: '公园' },
      { word: 'lamp', cn: '提灯' },
      { word: 'gold', cn: '黄金' }
    ],
    size6: [
      { word: 'planet', cn: '行星' },
      { word: 'friend', cn: '朋友' },
      { word: 'spring', cn: '春天' },
      { word: 'flower', cn: '花朵' },
      { word: 'garden', cn: '花园' },
      { word: 'travel', cn: '旅行' },
      { word: 'nature', cn: '自然' },
      { word: 'monkey', cn: '小猴' },
      { word: 'forest', cn: '森林' },
      { word: 'silver', cn: '白银' }
    ]
  };

  function countAlphaSudokuSolutions(numGrid, size, boxR, boxC, limit = 2) {
    const boxesPerRow = size / boxC;
    const rowMask = new Array(size).fill(0);
    const colMask = new Array(size).fill(0);
    const boxMask = new Array(size).fill(0);
    const empties = [];
    const fullMask = ((1 << size) - 1) << 1;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const v = numGrid[r][c];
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

  function generateAlphaSudoku(ageTier) {
    const tier = ageTier || 'junior';
    const is6 = tier === 'upper' || tier === 'senior';
    const size = is6 ? 6 : 4;
    const boxR = 2;
    const boxC = is6 ? 3 : 2;
    const blanks = tier === 'senior' ? 14 : tier === 'upper' ? 10 : tier === 'middle' ? 7 : 5;
    const pool = is6 ? ALPHA_SUDOKU_WORDS.size6 : ALPHA_SUDOKU_WORDS.size4;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const letters = picked.word.split('');

    // 标准拉丁宫格基底，保证第 0 行严格拼出目标单词 letters[0..size-1]
    const solution = [];
    for (let r = 0; r < size; r++) {
      const row = [];
      for (let c = 0; c < size; c++) {
        const idx = ((r % boxR) * boxC + Math.floor(r / boxR) + c) % size;
        row.push(letters[idx]);
      }
      solution.push(row);
    }

    // 保留第 0 行单词顺序作为「首行真言彩蛋」，对下方行带内随机换行增强变化
    if (size === 4) {
      if (Math.random() < 0.5) {
        const tmp = solution[2];
        solution[2] = solution[3];
        solution[3] = tmp;
      }
    } else {
      for (const bandStart of [2, 4]) {
        if (Math.random() < 0.5) {
          const tmp = solution[bandStart];
          solution[bandStart] = solution[bandStart + 1];
          solution[bandStart + 1] = tmp;
        }
      }
    }

    const numSolution = solution.map((row) => row.map((ch) => letters.indexOf(ch) + 1));
    let bestBlankSet = new Set();
    for (let attempt = 0; attempt < 6; attempt++) {
      const workGrid = numSolution.map((row) => row.slice());
      const curSet = new Set();
      const allIdx = shuffle(Array.from({ length: size * size }, (_, i) => i));
      for (const idx of allIdx) {
        if (curSet.size >= blanks) break;
        const r = Math.floor(idx / size);
        const c = idx % size;
        const saved = workGrid[r][c];
        workGrid[r][c] = 0;
        if (countAlphaSudokuSolutions(workGrid, size, boxR, boxC, 2) === 1) {
          curSet.add(idx);
        } else {
          workGrid[r][c] = saved;
        }
      }
      if (curSet.size > bestBlankSet.size) {
        bestBlankSet = curSet;
      }
      if (bestBlankSet.size >= blanks) break;
    }
    const blankSet = bestBlankSet;
    const grid = [];
    const fixed = [];
    for (let r = 0; r < size; r++) {
      const gRow = [];
      const fRow = [];
      for (let c = 0; c < size; c++) {
        if (blankSet.has(r * size + c)) {
          gRow.push('');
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
      kind: 'alpha_sudoku',
      size,
      boxR,
      boxC,
      blanks,
      letters,
      magicWord: picked.word,
      magicMeaning: picked.cn,
      timeLimit: is6 ? 115 : 90,
      label: is6 ? `6x6 字母数独 (${picked.cn})` : `4x4 字母数独 (${picked.cn})`,
      solution,
      grid,
      fixed
    };
  }

  // ============================================================================
  // 2. 英语字母纵横填词方格 (word_cross) & 3. 字母寻词方格 (word_search)
  // ============================================================================
  const ENGLISH_LEXICON = {
    junior: [
      { w: 'his', cn: '他的' }, { w: 'her', cn: '她的' }, { w: 'and', cn: '和、与' },
      { w: 'can', cn: '能够、会' }, { w: 'see', cn: '看见' }, { w: 'you', cn: '你、你们' },
      { w: 'cat', cn: '小猫' }, { w: 'dog', cn: '小狗' }, { w: 'sun', cn: '太阳' },
      { w: 'pig', cn: '小猪' }, { w: 'cow', cn: '奶牛' }, { w: 'ear', cn: '耳朵' },
      { w: 'eye', cn: '眼睛' }, { w: 'red', cn: '红色' }, { w: 'ten', cn: '数字十' },
      { w: 'pen', cn: '钢笔' }, { w: 'cup', cn: '杯子' }, { w: 'bus', cn: '公交车' },
      { w: 'have', cn: '拥有、有' }, { w: 'want', cn: '想要' }, { w: 'here', cn: '在这里' },
      { w: 'like', cn: '喜欢' }, { w: 'play', cn: '玩耍' }, { w: 'read', cn: '阅读' },
      { w: 'kite', cn: '风筝' }, { w: 'book', cn: '书本' }, { w: 'moon', cn: '月亮' },
      { w: 'star', cn: '星星' }, { w: 'fish', cn: '小鱼' }, { w: 'bird', cn: '小鸟' },
      { w: 'hand', cn: '小手' }, { w: 'face', cn: '脸庞' }, { w: 'cake', cn: '蛋糕' },
      { w: 'milk', cn: '牛奶' }, { w: 'rice', cn: '米饭' }, { w: 'park', cn: '公园' },
      { w: 'home', cn: '家园' }, { w: 'farm', cn: '农场' }, { w: 'duck', cn: '鸭子' },
      { w: 'warm', cn: '温暖的' }, { w: 'kind', cn: '善良的' }, { w: 'fast', cn: '快速的' }
    ],
    middle: [
      { w: 'where', cn: '在哪里' }, { w: 'there', cn: '在那里' }, { w: 'what', cn: '什么' },
      { w: 'when', cn: '什么时候' }, { w: 'who', cn: '谁' }, { w: 'with', cn: '和……一起' },
      { w: 'they', cn: '他们' }, { w: 'from', cn: '来自' }, { w: 'many', cn: '许多' },
      { w: 'apple', cn: '苹果' }, { w: 'water', cn: '水' }, { w: 'bread', cn: '面包' },
      { w: 'tiger', cn: '老虎' }, { w: 'horse', cn: '骏马' }, { w: 'sheep', cn: '绵羊' },
      { w: 'green', cn: '绿色' }, { w: 'white', cn: '白色' }, { w: 'black', cn: '黑色' },
      { w: 'chair', cn: '椅子' }, { w: 'table', cn: '桌子' }, { w: 'clock', cn: '时钟' },
      { w: 'plant', cn: '植物' }, { w: 'cloud', cn: '云朵' }, { w: 'rainy', cn: '下雨的' },
      { w: 'sunny', cn: '晴朗的' }, { w: 'music', cn: '音乐' }, { w: 'dance', cn: '跳舞' },
      { w: 'happy', cn: '快乐的' }, { w: 'clean', cn: '干净的' }, { w: 'lunch', cn: '午餐' },
      { w: 'ruler', cn: '尺子' }, { w: 'grape', cn: '葡萄' }, { w: 'river', cn: '河流' }
    ],
    upper: [
      { w: 'where', cn: '在哪里' }, { w: 'which', cn: '哪一个' }, { w: 'often', cn: '经常' },
      { w: 'early', cn: '早早地' }, { w: 'write', cn: '书写' }, { w: 'earth', cn: '地球' },
      { w: 'planet', cn: '行星' }, { w: 'forest', cn: '森林' }, { w: 'bridge', cn: '桥梁' },
      { w: 'autumn', cn: '秋天' }, { w: 'winter', cn: '冬天' }, { w: 'spring', cn: '春天' },
      { w: 'summer', cn: '夏天' }, { w: 'museum', cn: '博物馆' }, { w: 'garden', cn: '花园' },
      { w: 'island', cn: '岛屿' }, { w: 'school', cn: '学校' }, { w: 'friend', cn: '朋友' },
      { w: 'doctor', cn: '医生' }, { w: 'season', cn: '季节' }, { w: 'travel', cn: '旅行' },
      { w: 'energy', cn: '能量' }, { w: 'nature', cn: '大自然' }, { w: 'future', cn: '未来' },
      { w: 'bright', cn: '明亮的' }, { w: 'wisdom', cn: '智慧' }, { w: 'silver', cn: '银色' }
    ],
    senior: [
      { w: 'science', cn: '科学' }, { w: 'history', cn: '历史' }, { w: 'culture', cn: '文化' },
      { w: 'courage', cn: '勇气' }, { w: 'climate', cn: '气候' }, { w: 'gravity', cn: '重力' },
      { w: 'library', cn: '图书馆' }, { w: 'journey', cn: '旅程' }, { w: 'harmony', cn: '和谐' },
      { w: 'balance', cn: '平衡' }, { w: 'ancient', cn: '古老的' }, { w: 'explore', cn: '探索' },
      { w: 'compass', cn: '指南针' }, { w: 'century', cn: '世纪' }, { w: 'lantern', cn: '灯笼' },
      { w: 'whisper', cn: '低语' }, { w: 'crystal', cn: '水晶' }, { w: 'theorem', cn: '定理' },
      { w: 'achieve', cn: '实现、达成' }, { w: 'honest', cn: '诚实的' }, { w: 'method', cn: '方法' },
      { w: 'value', cn: '价值' }, { w: 'habit', cn: '习惯' }, { w: 'proud', cn: '自豪的' }
    ]
  };

  /**
   * 开放式十字纵横交错骨架布局器（支持多分支连体交错、同起点横竖共号 1/2/3/4、紧凑包围盒裁剪）
   * 同时服务于：英语小写单词拼写 (word_cross)、古诗名句十字填字 (poem_cross)、四字成语十字填字 (idiom_cross)
   */
  function buildCrosswordLayout(entries, gridSize, targetWords) {
    let bestResult = null;
    for (let attempt = 0; attempt < 65; attempt++) {
      const pool = shuffle(entries);
      const board = Array.from({ length: gridSize }, () => new Array(gridSize).fill(null));
      const dirMask = Array.from({ length: gridSize }, () => new Array(gridSize).fill(0)); // 1=across, 2=down
      const placed = [];

      // 选一个长度适中偏长的核心词放在画布中央，更容易生长出多条横竖分支
      const sortedSeeds = pool.filter((e) => e.chars.length <= gridSize - 1).sort((a, b) => b.chars.length - a.chars.length);
      const first = sortedSeeds[Math.floor(Math.random() * Math.min(5, Math.max(1, sortedSeeds.length)))];
      if (!first) break;
      const r0 = Math.floor(gridSize * 0.5);
      const c0 = Math.floor((gridSize - first.chars.length) * 0.5);
      for (let i = 0; i < first.chars.length; i++) {
        board[r0][c0 + i] = first.chars[i];
        dirMask[r0][c0 + i] |= 1;
      }
      placed.push({ ...first, dir: 'across', r: r0, c: c0 });

      const canPlace = (chars, dir, sr, sc) => {
        const len = chars.length;
        const dr = dir === 'down' ? 1 : 0;
        const dc = dir === 'across' ? 1 : 0;
        const bit = dir === 'across' ? 1 : 2;
        const er = sr + dr * (len - 1);
        const ec = sc + dc * (len - 1);
        if (sr < 0 || sc < 0 || er >= gridSize || ec >= gridSize) return false;

        // 词首前与词尾后一格必须为空，避免首尾粘连成假词
        const preR = sr - dr;
        const preC = sc - dc;
        if (preR >= 0 && preC >= 0 && board[preR][preC] !== null) return false;
        const postR = er + dr;
        const postC = ec + dc;
        if (postR < gridSize && postC < gridSize && board[postR][postC] !== null) return false;

        let intersections = 0;
        let newCells = 0;
        for (let i = 0; i < len; i++) {
          const r = sr + dr * i;
          const c = sc + dc * i;
          const cur = board[r][c];
          if (cur !== null) {
            if (cur !== chars[i]) return false;
            // 禁止同方向重叠覆盖
            if (dirMask[r][c] & bit) return false;
            intersections += 1;
          } else {
            newCells += 1;
            // 非交叉格的法向两侧邻格必须为空，确保像经典填字图一样线条分明不并排粘连
            if (dir === 'across') {
              if (r > 0 && board[r - 1][c] !== null) return false;
              if (r < gridSize - 1 && board[r + 1][c] !== null) return false;
            } else {
              if (c > 0 && board[r][c - 1] !== null) return false;
              if (c < gridSize - 1 && board[r][c + 1] !== null) return false;
            }
          }
        }
        return intersections >= 1 && newCells >= 1;
      };

      for (let pass = 0; pass < 2 && placed.length < targetWords; pass++) {
        for (const cand of pool) {
          if (placed.length >= targetWords) break;
          if (placed.some((p) => p.key === cand.key)) continue;
          if (cand.chars.length > gridSize) continue;

          const spots = [];
          for (const p of placed) {
            const wantDir = p.dir === 'across' ? 'down' : 'across';
            for (let i = 0; i < p.chars.length; i++) {
              for (let j = 0; j < cand.chars.length; j++) {
                if (p.chars[i] !== cand.chars[j]) continue;
                const hitR = p.r + (p.dir === 'down' ? i : 0);
                const hitC = p.c + (p.dir === 'across' ? i : 0);
                const sr = wantDir === 'down' ? hitR - j : hitR;
                const sc = wantDir === 'across' ? hitC - j : hitC;
                if (canPlace(cand.chars, wantDir, sr, sc)) {
                  // 奖励同起点交叉（如 1横 HIS 与 1竖 HAVE 共用 1 号起点）与多词桥接交叉！
                  const sameStartBonus = sr === p.r && sc === p.c ? 3 : 0;
                  spots.push({ dir: wantDir, r: sr, c: sc, score: sameStartBonus + Math.random() });
                }
              }
            }
          }

          if (spots.length > 0) {
            spots.sort((a, b) => b.score - a.score);
            const bestSpot = spots[0];
            const dr = bestSpot.dir === 'down' ? 1 : 0;
            const dc = bestSpot.dir === 'across' ? 1 : 0;
            const bit = bestSpot.dir === 'across' ? 1 : 2;
            for (let i = 0; i < cand.chars.length; i++) {
              board[bestSpot.r + dr * i][bestSpot.c + dc * i] = cand.chars[i];
              dirMask[bestSpot.r + dr * i][bestSpot.c + dc * i] |= bit;
            }
            placed.push({ ...cand, dir: bestSpot.dir, r: bestSpot.r, c: bestSpot.c });
          }
        }
      }

      if (!bestResult || placed.length > bestResult.placed.length) {
        bestResult = { board, placed };
      }
      if (placed.length >= targetWords) {
        break;
      }
    }
    if (!bestResult || bestResult.placed.length < 3) return null;
    return normalizeOpenCrosswordGeometry(bestResult.placed);
  }

  /**
   * 将任意交错词组重映射为紧凑正方形包围坐标系 + 标准报纸十字填字编号（按从上到下、从左到右给起点编号，同起点横竖共享同一数字！）
   */
  function normalizeOpenCrosswordGeometry(rawPlaced) {
    let minR = 999;
    let maxR = -999;
    let minC = 999;
    let maxC = -999;
    rawPlaced.forEach((p) => {
      const dr = p.dir === 'down' ? 1 : 0;
      const dc = p.dir === 'across' ? 1 : 0;
      minR = Math.min(minR, p.r);
      minC = Math.min(minC, p.c);
      maxR = Math.max(maxR, p.r + dr * (p.chars.length - 1));
      maxC = Math.max(maxC, p.c + dc * (p.chars.length - 1));
    });
    const spanR = maxR - minR + 1;
    const spanC = maxC - minC + 1;
    const size = Math.max(spanR, spanC);
    const offR = Math.floor((size - spanR) * 0.5) - minR;
    const offC = Math.floor((size - spanC) * 0.5) - minC;

    const board = Array.from({ length: size }, () => new Array(size).fill(null));
    const shifted = rawPlaced.map((p) => {
      const r = p.r + offR;
      const c = p.c + offC;
      const dr = p.dir === 'down' ? 1 : 0;
      const dc = p.dir === 'across' ? 1 : 0;
      const cells = p.chars.map((ch, k) => {
        const rr = r + dr * k;
        const cc = c + dc * k;
        board[rr][cc] = ch;
        return { r: rr, c: cc };
      });
      return { ...p, r, c, cells };
    });

    // 按阅读顺序（先 r 后 c）为所有唯一词首格分配 1, 2, 3, 4... 序号；同起点横竖共享同一序号！
    const startCoords = [];
    shifted.forEach((p) => {
      const k = `${p.r},${p.c}`;
      if (!startCoords.some((s) => s.key === k)) {
        startCoords.push({ key: k, r: p.r, c: p.c });
      }
    });
    startCoords.sort((a, b) => (a.r !== b.r ? a.r - b.r : a.c - b.c));
    const numMap = {};
    startCoords.forEach((s, idx) => {
      numMap[s.key] = idx + 1;
    });

    const words = shifted
      .map((p) => ({
        num: numMap[`${p.r},${p.c}`],
        word: p.key,
        clue: p.clue,
        dir: p.dir,
        r: p.r,
        c: p.c,
        cells: p.cells
      }))
      .sort((a, b) => (a.num !== b.num ? a.num - b.num : a.dir === 'across' ? -1 : 1));

    const bounds = {
      minR: minR + offR,
      maxR: maxR + offR,
      minC: minC + offC,
      maxC: maxC + offC,
      rows: spanR,
      cols: spanC
    };

    return { board, size, words, bounds };
  }

  /**
   * 为开放式纵横填字智能挖空：优先保留少量锚点字，交叉格与核心拼写格交给玩家真正拼词默写
   */
  function buildCrosswordBlanksAndGrid(layout, maxBlanks, minAnchorsPerWord = 1) {
    const { size, board, words } = layout;
    const usageCount = {};
    words.forEach((w) => {
      w.cells.forEach((pt) => {
        const k = `${pt.r},${pt.c}`;
        usageCount[k] = (usageCount[k] || 0) + 1;
      });
    });

    const blankMap = new Set();
    // 1. 优先挑选约一半交叉格挖空（横竖双向交叉验证最有成就感），另一半交叉格可作为桥梁提示
    const crossKeys = shuffle(Object.keys(usageCount).filter((k) => usageCount[k] >= 2));
    crossKeys.slice(0, Math.ceil(crossKeys.length * 0.65)).forEach((k) => {
      if (blankMap.size < maxBlanks) blankMap.add(k);
    });

    // 2. 确保每个词至少有 1~2 个待拼写空格
    words.forEach((w) => {
      const curBlanks = w.cells.filter((pt) => blankMap.has(`${pt.r},${pt.c}`)).length;
      if (curBlanks === 0) {
        const candPts = shuffle(w.cells);
        const pickPt = candPts[0];
        if (pickPt) blankMap.add(`${pickPt.r},${pickPt.c}`);
      }
    });

    // 3. 继续挖空非锚点格直到达到难度目标，同时保证每个词至少保留 minAnchorsPerWord 个提示字/字母
    const allCells = [];
    words.forEach((w) => {
      w.cells.forEach((pt) => {
        const k = `${pt.r},${pt.c}`;
        if (!blankMap.has(k) && !allCells.includes(k)) allCells.push(k);
      });
    });
    for (const k of shuffle(allCells)) {
      if (blankMap.size >= maxBlanks) break;
      const [rr, cc] = k.split(',').map(Number);
      const safeToBlank = words.every((w) => {
        if (!w.cells.some((pt) => pt.r === rr && pt.c === cc)) return true;
        const remainVisible = w.cells.filter(
          (pt) => !blankMap.has(`${pt.r},${pt.c}`) && !(pt.r === rr && pt.c === cc)
        ).length;
        return remainVisible >= minAnchorsPerWord;
      });
      if (safeToBlank) blankMap.add(k);
    }

    const grid = Array.from({ length: size }, () => new Array(size).fill(null));
    const fixed = Array.from({ length: size }, () => new Array(size).fill(true));
    const neededChars = [];

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const ans = board[r][c];
        if (ans === null) continue;
        if (blankMap.has(`${r},${c}`)) {
          grid[r][c] = '';
          fixed[r][c] = false;
          if (!neededChars.includes(ans)) neededChars.push(ans);
        } else {
          grid[r][c] = ans;
          fixed[r][c] = true;
        }
      }
    }

    return { grid, fixed, neededChars };
  }

  function generateWordCross(ageTier) {
    const tier = ageTier || 'junior';
    const rawPool =
      tier === 'senior'
        ? ENGLISH_LEXICON.senior.concat(ENGLISH_LEXICON.upper.slice(0, 10), ENGLISH_LEXICON.middle.slice(0, 6))
        : tier === 'upper'
        ? ENGLISH_LEXICON.upper.concat(ENGLISH_LEXICON.middle.slice(0, 12), ENGLISH_LEXICON.junior.slice(0, 6))
        : tier === 'middle'
        ? ENGLISH_LEXICON.middle.concat(ENGLISH_LEXICON.junior.slice(0, 14))
        : ENGLISH_LEXICON.junior;

    const gridSize = tier === 'senior' ? 10 : tier === 'upper' ? 9 : 8;
    const targetWords = tier === 'senior' ? 6 : tier === 'upper' ? 5 : tier === 'middle' ? 5 : 4;
    // 严格保证所有英语单词拼写全部为小写字母 a-z
    const seenW = new Set();
    const entries = [];
    rawPool.forEach((x) => {
      const lw = String(x.w || '').toLowerCase().trim();
      if (!/^[a-z]{3,8}$/.test(lw) || seenW.has(lw) || lw.length > gridSize - 1) return;
      seenW.add(lw);
      entries.push({ key: lw, chars: lw.split(''), clue: x.cn });
    });

    let layout = buildCrosswordLayout(entries, gridSize, targetWords);
    if (!layout) {
      // 保底确定性经典 6 词全小写交叉骨架（致敬 his / have / her / where / want / and 经典拓扑！）
      layout = normalizeOpenCrosswordGeometry([
        { key: 'his', chars: ['h', 'i', 's'], clue: '他的', dir: 'across', r: 0, c: 2 },
        { key: 'have', chars: ['h', 'a', 'v', 'e'], clue: '拥有、有', dir: 'down', r: 0, c: 2 },
        { key: 'her', chars: ['h', 'e', 'r'], clue: '她的', dir: 'down', r: 2, c: 4 },
        { key: 'where', chars: ['w', 'h', 'e', 'r', 'e'], clue: '在哪里', dir: 'across', r: 3, c: 0 },
        { key: 'want', chars: ['w', 'a', 'n', 't'], clue: '想要', dir: 'down', r: 3, c: 0 },
        { key: 'and', chars: ['a', 'n', 'd'], clue: '和、与', dir: 'across', r: 5, c: 0 }
      ]);
    }

    const maxBlanks = tier === 'senior' ? 11 : tier === 'upper' ? 9 : tier === 'middle' ? 8 : 6;
    const { grid, fixed, neededChars } = buildCrosswordBlanksAndGrid(layout, maxBlanks, 1);

    const alphabet = 'abcdefghijklmnopqrstuvwxyz'.split('');
    const keySet = neededChars.slice();
    const maxKeys = Math.max(10, Math.min(14, keySet.length + 3));
    for (const ch of shuffle(alphabet)) {
      if (keySet.length >= maxKeys) break;
      if (!keySet.includes(ch)) keySet.push(ch);
    }

    return {
      kind: 'word_cross',
      openSkeleton: true,
      size: layout.size,
      bounds: layout.bounds,
      timeLimit: tier === 'senior' ? 120 : 115,
      label: '英语十字单词拼写',
      solution: layout.board,
      grid,
      fixed,
      words: layout.words,
      keys: shuffle(keySet)
    };
  }

  /**
   * 3. 英语字母矩阵寻词方格 (word_search)
   */
  function generateWordSearch(ageTier) {
    const tier = ageTier || 'junior';
    const size = tier === 'senior' ? 7 : tier === 'upper' ? 6 : 5;
    const wordCount = tier === 'upper' || tier === 'senior' ? 4 : 3;
    const pool = (
      tier === 'senior'
        ? ENGLISH_LEXICON.senior.concat(ENGLISH_LEXICON.upper)
        : tier === 'upper'
        ? ENGLISH_LEXICON.middle.concat(ENGLISH_LEXICON.upper)
        : tier === 'middle'
        ? ENGLISH_LEXICON.middle.concat(ENGLISH_LEXICON.junior)
        : ENGLISH_LEXICON.junior
    ).filter((x) => x.w.length >= 3 && x.w.length <= size);

    const board = Array.from({ length: size }, () => new Array(size).fill(null));
    const targets = [];

    for (const item of shuffle(pool)) {
      if (targets.length >= wordCount) break;
      const chars = item.w.toLowerCase().split('');
      const dirs = shuffle(['across', 'down']);
      let placed = null;

      for (const dir of dirs) {
        const maxR = dir === 'down' ? size - chars.length : size - 1;
        const maxC = dir === 'across' ? size - chars.length : size - 1;
        const spots = [];
        for (let r = 0; r <= maxR; r++) {
          for (let c = 0; c <= maxC; c++) spots.push([r, c]);
        }
        for (const [sr, sc] of shuffle(spots)) {
          let ok = true;
          for (let k = 0; k < chars.length; k++) {
            const rr = sr + (dir === 'down' ? k : 0);
            const cc = sc + (dir === 'across' ? k : 0);
            if (board[rr][cc] !== null && board[rr][cc] !== chars[k]) {
              ok = false;
              break;
            }
          }
          if (ok) {
            const cells = [];
            for (let k = 0; k < chars.length; k++) {
              const rr = sr + (dir === 'down' ? k : 0);
              const cc = sc + (dir === 'across' ? k : 0);
              board[rr][cc] = chars[k];
              cells.push({ r: rr, c: cc });
            }
            placed = { word: item.w.toLowerCase(), cn: item.cn, dir, cells };
            break;
          }
        }
        if (placed) break;
      }
      if (placed) targets.push(placed);
    }

    const fillers = 'aeioulnrstcmphbdgkwy'.split('');
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!board[r][c]) {
          board[r][c] = fillers[(r * 7 + c * 11 + Math.floor(Math.random() * fillers.length)) % fillers.length];
        }
      }
    }

    return {
      kind: 'word_search',
      size,
      timeLimit: 95,
      label: `${size}x${size} 字母寻词方格`,
      board,
      targets
    };
  }

  // ============================================================================
  // 4. 古诗九宫 / 十二宫点字方格 (poem_grid) —— 对齐课标四档学段
  // ============================================================================
  const POEM_GRID_BANK = {
    junior: [
      { verse: '床前明月光', clue: '《静夜思》李白 · 下句“疑是地上霜”', distractors: '星夜云风秋水' },
      { verse: '低头思故乡', clue: '《静夜思》李白 · 上句“举头望明月”', distractors: '家山归梦月云' },
      { verse: '处处闻啼鸟', clue: '《春晓》孟浩然 · 上句“春眠不觉晓”', distractors: '花林风声山雨' },
      { verse: '花落知多少', clue: '《春晓》孟浩然 · 上句“夜来风雨声”', distractors: '春叶飞红满园' },
      { verse: '红掌拨清波', clue: '《咏鹅》骆宾王 · 上句“白毛浮绿水”', distractors: '碧江游羽春风' },
      { verse: '汗滴禾下土', clue: '《悯农》李绅 · 上句“锄禾日当午”', distractors: '田麦粒辛苦春' },
      { verse: '更上一层楼', clue: '《登鹳雀楼》王之涣 · 上句“欲穷千里目”', distractors: '高山云海日登' },
      { verse: '能开二月花', clue: '《风》李峤 · 上句“解落三秋叶”', distractors: '春风吹柳桃红' }
    ],
    middle: [
      { verse: '春风花草香', clue: '《绝句》杜甫 · 上句“迟日江山丽”', distractors: '柳燕泥暖晴芳' },
      { verse: '沙暖睡鸳鸯', clue: '《绝句》杜甫 · 上句“泥融飞燕子”', distractors: '春水江鸥竹桃' },
      { verse: '独钓寒江雪', clue: '《江雪》柳宗元 · 上句“孤舟蓑笠翁”', distractors: '冰山风霜钓渔' },
      { verse: '每逢佳节倍思亲', clue: '《九月九日忆山东兄弟》王维 · 名句（7字）', distractors: '重阳秋月故乡人' },
      { verse: '霜叶红于二月花', clue: '《山行》杜牧 · 上句“停车坐爱枫林晚”', distractors: '秋山寒云林春红' },
      { verse: '轻舟已过万重山', clue: '《早发白帝城》李白 · 上句“两岸猿声啼不住”', distractors: '江水帆风千里云' },
      { verse: '早有蜻蜓立上头', clue: '《小池》杨万里 · 上句“小荷才露尖尖角”', distractors: '莲叶清波夏风荷' }
    ],
    upper: [
      { verse: '春风又绿江南岸', clue: '《泊船瓜洲》王安石 · 下句“明月何时照我还”', distractors: '柳水山青州千里' },
      { verse: '不识庐山真面目', clue: '《题西林壁》苏轼 · 下句“只缘身在此山中”', distractors: '云峰岭高远近看' },
      { verse: '淡妆浓抹总相宜', clue: '《饮湖上初晴后雨》苏轼 · 上句“欲把西湖比西子”', distractors: '山水晴光碧荷花' },
      { verse: '夜半钟声到客船', clue: '《枫桥夜泊》张继 · 上句“姑苏城外寒山寺”', distractors: '月落江火秋霜眠' },
      { verse: '不教胡马度阴山', clue: '《出塞》王昌龄 · 上句“但使龙城飞将在”', distractors: '秦月汉关万里征' },
      { verse: '同到牵牛织女家', clue: '《浪淘沙》刘禹锡 · 上句“如今直上银河去”', distractors: '星海黄河浪风沙' },
      { verse: '生当作人杰', clue: '《夏日绝句》李清照 · 下句“死亦为鬼雄”', distractors: '英雄江东豪气千' }
    ],
    senior: [
      { verse: '但愿人长久', clue: '《水调歌头》苏轼 · 下句“千里共婵娟”', distractors: '明月清风秋夜圆' },
      { verse: '大漠孤烟直', clue: '《使至塞上》王维 · 下句“长河落日圆”', distractors: '塞外黄沙风雪山' },
      { verse: '感时花溅泪', clue: '《春望》杜甫 · 下句“恨别鸟惊心”', distractors: '国破山河春草深' },
      { verse: '海内存知己', clue: '《送杜少府之任蜀州》王勃 · 下句“天涯若比邻”', distractors: '千里风烟故人情' },
      { verse: '先天下之忧而忧', clue: '《岳阳楼记》范仲淹 · 下句“后天下之乐而乐”', distractors: '江湖庙堂心民古' },
      { verse: '随风直到夜郎西', clue: '《闻王昌龄左迁龙标》李白 · 上句“我寄愁心与明月”', distractors: '杨花子规啼千里' },
      { verse: '春蚕到死丝方尽', clue: '《无题》李商隐 · 下句“蜡炬成灰泪始干”', distractors: '相思夜月晓风寒' }
    ]
  };

  function generatePoemGrid(ageTier) {
    const tier = ageTier || 'junior';
    const pool = shuffle(POEM_GRID_BANK[tier] || POEM_GRID_BANK.junior);
    const picked = pool.slice(0, 3);

    const rounds = picked.map((item) => {
      const verseChars = item.verse.split('');
      const is7 = verseChars.length > 5;
      const cols = is7 ? 4 : 3;
      const rows = 3;
      const totalCells = cols * rows;
      const tiles = verseChars.slice();
      for (const d of item.distractors.split('')) {
        if (tiles.length >= totalCells) break;
        if (!tiles.includes(d)) tiles.push(d);
      }
      const fallbackPool = '山水云月春风花夜江天星秋清梦'.split('');
      for (const f of fallbackPool) {
        if (tiles.length >= totalCells) break;
        if (!tiles.includes(f)) tiles.push(f);
      }
      return {
        verse: item.verse,
        verseChars,
        clue: item.clue,
        cols,
        rows,
        tiles: shuffle(tiles)
      };
    });

    const is12 = rounds[0] && rounds[0].cols === 4;
    return {
      kind: 'poem_grid',
      rounds,
      timeLimit: 100,
      label: is12 ? '4x3 诗词十二宫方格' : '3x3 诗词九宫方格'
    };
  }

  // ============================================================================
  // 5. 古诗名句十字交错填字 (poem_cross) & 四学段多科成语十字填字 (idiom_cross)
  // ============================================================================
  const POEM_CROSS_BANKS = {
    junior: [
      { w: '春眠不觉晓', clue: '孟浩然《春晓》首句，春夜酣睡不知天亮' },
      { w: '处处闻啼鸟', clue: '《春晓》“春眠不觉晓”下一句' },
      { w: '花落知多少', clue: '《春晓》末句，借落花表达惜春之情' },
      { w: '春去花还在', clue: '王维《画》：“远看山有色”后一句，春归花不谢' },
      { w: '远看山有色', clue: '《画》首句，写远望画中山峦色彩分明' },
      { w: '白日依山尽', clue: '王之涣《登鹳雀楼》首句，夕阳依傍群山落下' },
      { w: '白毛浮绿水', clue: '骆宾王《咏鹅》：“鹅鹅鹅，曲项向天歌”下一句' },
      { w: '红掌拨清波', clue: '《咏鹅》末句，红脚掌划动清澈水波' },
      { w: '床前明月光', clue: '李白《静夜思》首句，明亮月光洒在床前' },
      { w: '举头望明月', clue: '《静夜思》：“低头思故乡”上一句' },
      { w: '呼作白玉盘', clue: '李白《古朗月行》：“小时不识月”下一句' },
      { w: '能开二月花', clue: '李峤《风》：“解落三秋叶”下一句' },
      { w: '春暖花开', clue: '成语：春天气候温暖、百花盛开' },
      { w: '春回大地', clue: '成语：严冬过去，温暖春光重返人间' }
    ],
    middle: [
      { w: '春风又绿江南岸', clue: '王安石《泊船瓜洲》千古炼字名句' },
      { w: '明月何时照我还', clue: '《泊船瓜洲》末句，望月思念故乡' },
      { w: '飞流直下三千尺', clue: '李白《望庐山瀑布》写飞瀑直泻而下' },
      { w: '桃花潭水深千尺', clue: '李白《赠汪伦》借潭水之深喻友情深厚' },
      { w: '千里江陵一日还', clue: '李白《早发白帝城》写轻舟顺流一日千里' },
      { w: '一行白鹭上青天', clue: '杜甫《绝句》：“两个黄鹂鸣翠柳”下一句' },
      { w: '二月春风似剪刀', clue: '贺知章《咏柳》：“不知细叶谁裁出”下一句' },
      { w: '牧童遥指杏花村', clue: '杜牧《清明》：“借问酒家何处有”下一句' },
      { w: '月落乌啼霜满天', clue: '张继《枫桥夜泊》首句，写秋夜江畔寒霜' },
      { w: '江枫渔火对愁眠', clue: '《枫桥夜泊》次句，枫树渔火伴旅人无眠' },
      { w: '春风化雨', clue: '成语：适宜草木生长的风雨，喻良师教诲' },
      { w: '鸟语花香', clue: '成语：鸟儿啼鸣花儿芬芳的明媚春景' },
      { w: '水天一色', clue: '成语：江水与青天融为同一颜色' }
    ],
    upper: [
      { w: '明月松间照', clue: '王维《山居秋暝》写皎洁月光透过松林' },
      { w: '清泉石上流', clue: '《山居秋暝》：“明月松间照”对仗下句' },
      { w: '海内存知己', clue: '王勃《送杜少府之任蜀州》千古送别奇句' },
      { w: '天涯若比邻', clue: '“海内存知己”下一句，纵隔天涯亦如近邻' },
      { w: '野火烧不尽', clue: '白居易《赋得古原草送别》赞草之顽强' },
      { w: '春风吹又生', clue: '“野火烧不尽”下一句，春风一吹重焕生机' },
      { w: '千山鸟飞绝', clue: '柳宗元《江雪》首句，群山寂静飞鸟绝迹' },
      { w: '独钓寒江雪', clue: '《江雪》末句，孤舟老翁雪中垂钓' },
      { w: '只留清气满乾坤', clue: '王冕《墨梅》：“不要人夸好颜色”下一句' },
      { w: '要留清白在人间', clue: '于谦《石灰吟》末句，托物言志高洁凛然' },
      { w: '天下谁人不识君', clue: '高适《别董大》：“莫愁前路无知己”下一句' },
      { w: '高山流水', clue: '成语：伯牙钟子期古琴知音佳话' },
      { w: '海阔天空', clue: '成语：像大海与天空般胸怀辽阔' }
    ],
    senior: [
      { w: '海日生残夜', clue: '王湾《次北固山下》写残夜未尽红日已出' },
      { w: '江春入旧年', clue: '《次北固山下》：“海日生残夜”对仗下句' },
      { w: '会当凌绝顶', clue: '杜甫《望岳》抒发誓登泰山极顶的豪情' },
      { w: '一览众山小', clue: '《望岳》末句，俯视群山低小' },
      { w: '大漠孤烟直', clue: '王维《使至塞上》千古塞外壮观名句' },
      { w: '长河落日圆', clue: '“大漠孤烟直”对仗下句，黄河落日浑圆' },
      { w: '千里共婵娟', clue: '苏轼《水调歌头》：“但愿人长久”下一句' },
      { w: '采菊东篱下', clue: '陶渊明《饮酒》写东篱采菊闲适意境' },
      { w: '悠然见南山', clue: '“采菊东篱下”下一句，无心偶见南山胜景' },
      { w: '长风破浪会有时', clue: '李白《行路难》坚信终能乘长风破万里浪' },
      { w: '直挂云帆济沧海', clue: '“长风破浪会有时”下一句，扬帆横渡沧海' },
      { w: '病树前头万木春', clue: '刘禹锡：“沉舟侧畔千帆过”哲理下句' },
      { w: '山重水复疑无路', clue: '陆游《游山西村》写山水萦绕似无前路' },
      { w: '柳暗花明又一村', clue: '“山重水复疑无路”下一句，忽见新机' },
      { w: '山清水秀', clue: '成语：山水清澈秀丽，风景优美' }
    ]
  };

  const IDIOM_TIER_BANKS = {
    junior: [
      { w: '春暖花开', clue: '春天气候温暖、百花盛开的美景' },
      { w: '鸟语花香', clue: '鸟儿啼鸣花儿芬芳，形容春光美好' },
      { w: '百花齐放', clue: '各种各样的鲜花一起热闹地盛开' },
      { w: '五颜六色', clue: '形容色彩繁多而鲜艳好看' },
      { w: '一心一意', clue: '做事读书十分专心，不想别的事' },
      { w: '五湖四海', clue: '指全国各地乃至四面八方' },
      { w: '风和日丽', clue: '微风柔和阳光灿烂的晴朗天气' },
      { w: '春风化雨', clue: '适宜草木生长的风雨，喻温暖教导' },
      { w: '山清水秀', clue: '山青水清，形容大自然风景秀美' },
      { w: '水天一色', clue: '湖水与蓝天相连成同一种颜色' },
      { w: '日新月异', clue: '每天每月都在进步变化' },
      { w: '花好月圆', clue: '花儿盛开明月浑圆，寓意美好团圆' }
    ],
    middle: [
      { w: '画龙点睛', clue: '在关键处加上精辟一笔使作品传神' },
      { w: '画蛇添足', clue: '做了多余的事反而把事情弄巧成拙' },
      { w: '守株待兔', clue: '不主动努力却守着树桩妄想侥幸' },
      { w: '亡羊补牢', clue: '出了差错及时修补还不算晚' },
      { w: '水滴石穿', clue: '水一直滴能把石头滴穿，喻坚持不懈' },
      { w: '石破天惊', clue: '形容声音或文章议论新奇惊人' },
      { w: '海阔天空', clue: '像大海般辽阔，像天空般无边无际' },
      { w: '天高云淡', clue: '秋天天空高远明朗、白云轻薄舒卷' },
      { w: '云开日出', clue: '乌云散开太阳露出，比喻拨开迷雾' },
      { w: '日积月累', clue: '一天天一月月不断积累知识经验' },
      { w: '皓月当空', clue: '皎洁明亮的圆月高悬在夜空' },
      { w: '水落石出', clue: '水位退去石头显露，喻真相查明' }
    ],
    upper: [
      { w: '高山流水', clue: '伯牙子期古琴遇知音，喻乐曲高妙' },
      { w: '山明水秀', clue: '山光明朗水色秀丽，风景清幽' },
      { w: '水到渠成', clue: '水流到之处自然成渠，喻条件成熟事自成' },
      { w: '滴水穿石', clue: '微小的力量持之以恒也能攻克难关' },
      { w: '破釜沉舟', clue: '项羽砸锅沉船，喻下定决心不留退路' },
      { w: '乘风破浪', clue: '船借大风劈开巨浪，喻不畏艰险奋勇向前' },
      { w: '风起云涌', clue: '大风刮起乌云翻涌，喻事物蓬勃兴起' },
      { w: '壮志凌云', clue: '宏伟的志向直冲云霄' },
      { w: '负荆请罪', clue: '廉颇背着荆条向蔺相如诚恳认错赔礼' },
      { w: '自相矛盾', clue: '言语或行为前后抵触不能自圆其说' },
      { w: '精益求精', clue: '已经很好了还要求更加精湛完美' },
      { w: '聚精会神', clue: '集中全部精神，注意力高度专注' }
    ],
    senior: [
      { w: '一鼓作气', clue: '出自《曹刿论战》，趁士气正盛一举克敌' },
      { w: '气吞山河', clue: '气魄宏大足以吞没高山大河' },
      { w: '山重水复', clue: '山峦重叠水流曲折，比喻重重难关' },
      { w: '水落石出', clue: '出自《醉翁亭记》，后喻事情真相大白' },
      { w: '世外桃源', clue: '源自陶渊明《桃花源记》，喻安宁理想境界' },
      { w: '源远流长', clue: '水源很远水流很长，喻历史传统悠久' },
      { w: '长风破浪', clue: '出自李白诗，比喻胸怀远大抱负乘风前进' },
      { w: '风流人物', clue: '出自苏轼词，指建功立业的杰出英雄人物' },
      { w: '物华天宝', clue: '出自王勃《滕王阁序》，万物的精华天上的宝物' },
      { w: '海市蜃楼', clue: '大气光折射形成的虚像，喻虚幻事物' },
      { w: '心旷神怡', clue: '出自《岳阳楼记》，心境开阔精神愉快' },
      { w: '任重道远', clue: '出自《论语》，担子沉重路程遥远' }
    ]
  };

  const CHINESE_CROSS_BANKS = {
    general: IDIOM_TIER_BANKS.junior.concat(IDIOM_TIER_BANKS.middle),
    life: [
      { w: '交通安全', clue: '遵守红绿灯与斑马线，守护出行平安' },
      { w: '安全第一', clue: '日常活动与实验时首要牢记的准则' },
      { w: '安居乐业', clue: '生活安定舒心，愉快地从事日常工作' },
      { w: '助人为乐', clue: '热心帮助他人并从中感受到快乐' },
      { w: '知足常乐', clue: '懂得珍惜当下拥有就会常常快乐' },
      { w: '一尘不染', clue: '打扫得非常干净卫生，没有一点灰尘' },
      { w: '一心一意', clue: '做事读书十分专注，不三心二意' },
      { w: '春分秋分', clue: '昼夜长短几乎相等的两个重要节气' },
      { w: '分秒必争', clue: '珍惜每一分每一秒宝贵的时间' },
      { w: '早睡早起', clue: '养成规律健康作息的好习惯' },
      { w: '风和日丽', clue: '适合户外运动锻炼的晴朗温暖天气' },
      { w: '日积月累', clue: '健康习惯与知识每天一点点积累起来' }
    ],
    science: [
      { w: '北斗七星', clue: '夜空中呈勺子状、可指引北方的七颗亮星' },
      { w: '星罗棋布', clue: '像天上的群星和棋盘上的棋子般分布众多' },
      { w: '众星捧月', clue: '许多星星环绕着明月，也指群星拱卫' },
      { w: '日新月异', clue: '科学技术每天每月都在飞速革新进步' },
      { w: '日月星辰', clue: '太阳、月亮与满天繁星等宇宙天体的总称' },
      { w: '天高云淡', clue: '高气压晴朗天气下天空湛蓝云层稀薄' },
      { w: '云消雾散', clue: '水汽蒸发消散后天空重新恢复清朗通透' },
      { w: '海阔天空', clue: '地球广阔海洋与大气层相连的壮阔景象' },
      { w: '山清水秀', clue: '森林植被茂密、水循环清澈的优良生态' },
      { w: '水落石出', clue: '枯水期水位下降后河床岩石显露出来' },
      { w: '滴水成冰', clue: '气温低于零摄氏度凝固点时水结成冰' },
      { w: '冰消雪融', clue: '春季气温回升后冰雪吸收热量融化为水' }
    ],
    art: [
      { w: '琴棋书画', clue: '中国古代文人雅士推崇的四项传统艺术修养' },
      { w: '画龙点睛', clue: '画家张僧繇点上龙眼即飞天，比喻关键神来之笔' },
      { w: '诗情画意', clue: '如诗词般含蓄隽永、如画卷般优美的艺术意境' },
      { w: '高山流水', clue: '伯牙与钟子期古琴知音相遇的千古名曲典故' },
      { w: '山清水秀', clue: '山水画中青绿皴染表现出的清幽自然意境' },
      { w: '水墨丹青', clue: '中国传统水墨画与设色绘画艺术的雅称' },
      { w: '青出于蓝', clue: '靛青从蓼蓝草提炼却更深，比喻学生超越老师' },
      { w: '碧水蓝天', clue: '色彩明净通透的冷色调自然风景配色' },
      { w: '天籁之音', clue: '形容自然界或音乐厅中极其美妙动听的乐声' },
      { w: '弦外之音', clue: '琴弦余韵之外蕴含的深层情感与艺术留白' },
      { w: '阳春白雪', clue: '战国楚国高雅乐曲，后泛指高雅精湛的艺术作品' },
      { w: '春暖花开', clue: '色彩明快温暖、充满生机的春季写生主题' }
    ]
  };

  /**
   * 开放式古诗名句十字交错填字 (poem_cross)：五言/七言传世诗句与雅词纵横交错默写
   */
  function generatePoemCross(ageTier) {
    const tier = ageTier || 'junior';
    const rawPool = (POEM_CROSS_BANKS[tier] || POEM_CROSS_BANKS.junior).concat(
      (IDIOM_TIER_BANKS[tier] || IDIOM_TIER_BANKS.junior).slice(0, 6)
    );
    const gridSize = tier === 'junior' ? 8 : 10;
    const targetWords = tier === 'junior' ? 3 : 4;
    const entries = rawPool
      .filter((x) => x.w.length <= gridSize - 1)
      .map((x) => ({ key: x.w, chars: x.w.split(''), clue: x.clue }));

    let layout = buildCrosswordLayout(entries, gridSize, targetWords);
    if (!layout) {
      layout = normalizeOpenCrosswordGeometry([
        { key: '春眠不觉晓', chars: ['春', '眠', '不', '觉', '晓'], clue: '孟浩然《春晓》首句', dir: 'across', r: 1, c: 0 },
        { key: '春去花还在', chars: ['春', '去', '花', '还', '在'], clue: '《画》：“远看山有色”后句', dir: 'down', r: 1, c: 0 },
        { key: '花落知多少', chars: ['花', '落', '知', '多', '少'], clue: '《春晓》末句，惜春落花', dir: 'across', r: 3, c: 0 },
        { key: '能开二月花', chars: ['能', '开', '二', '月', '花'], clue: '李峤《风》：“解落三秋叶”下句', dir: 'down', r: 0, c: 4 }
      ]);
    }

    const maxBlanks = tier === 'senior' ? 9 : tier === 'upper' ? 8 : tier === 'middle' ? 7 : 5;
    const { grid, fixed, neededChars } = buildCrosswordBlanksAndGrid(layout, maxBlanks, 2);

    const distractPool = '山海云月星光风花春雪清安江天水夜人知万里明秋'.split('');
    const keyChars = neededChars.slice();
    const maxKeys = Math.max(10, Math.min(12, keyChars.length + 3));
    for (const ch of shuffle(distractPool)) {
      if (keyChars.length >= maxKeys) break;
      if (!keyChars.includes(ch)) keyChars.push(ch);
    }

    return {
      kind: 'poem_cross',
      openSkeleton: true,
      size: layout.size,
      bounds: layout.bounds,
      timeLimit: 115,
      label: '诗词名句十字填字',
      solution: layout.board,
      grid,
      fixed,
      words: layout.words,
      keys: shuffle(keyChars)
    };
  }

  function generateIdiomCross(ageTier, subject) {
    const tier = ageTier || 'junior';
    const subj = subject || 'general';
    const tierGeneral = IDIOM_TIER_BANKS[tier] || IDIOM_TIER_BANKS.junior;
    const basePool =
      subj === 'general'
        ? tierGeneral.concat((POEM_CROSS_BANKS[tier] || []).filter((p) => p.w.length <= 5).slice(0, 4))
        : subj === 'all'
        ? tierGeneral
            .concat(CHINESE_CROSS_BANKS.science)
            .concat(CHINESE_CROSS_BANKS.art)
            .concat(CHINESE_CROSS_BANKS.life)
        : (CHINESE_CROSS_BANKS[subj] || tierGeneral).concat(tierGeneral.slice(0, 5));

    const gridSize = 8;
    const targetWords = tier === 'junior' ? 4 : 5;
    const seenKeys = new Set();
    const entries = [];
    basePool.forEach((x) => {
      if (seenKeys.has(x.w)) return;
      seenKeys.add(x.w);
      entries.push({ key: x.w, chars: x.w.split(''), clue: x.clue });
    });
    let layout = buildCrosswordLayout(entries, gridSize, targetWords);

    if (!layout) {
      layout = normalizeOpenCrosswordGeometry([
        { key: '春暖花开', chars: ['春', '暖', '花', '开'], clue: '春天气候温暖、百花盛开的美景', dir: 'across', r: 2, c: 1 },
        { key: '鸟语花香', chars: ['鸟', '语', '花', '香'], clue: '鸟儿啼鸣花儿芬芳，形容春光美好', dir: 'down', r: 0, c: 3 },
        { key: '春风化雨', chars: ['春', '风', '化', '雨'], clue: '适宜草木生长的风雨，比喻良好熏陶', dir: 'down', r: 2, c: 1 },
        { key: '风和日丽', chars: ['风', '和', '日', '丽'], clue: '微风柔和阳光灿烂的晴朗天气', dir: 'across', r: 3, c: 1 }
      ]);
    }

    const maxBlanks = tier === 'senior' ? 8 : tier === 'upper' ? 7 : tier === 'middle' ? 6 : 5;
    const { grid, fixed, neededChars } = buildCrosswordBlanksAndGrid(layout, maxBlanks, 1);

    const distractPool = '山海云月星光风花春雪清安乐天水心'.split('');
    const keyChars = neededChars.slice();
    const maxKeys = Math.max(8, Math.min(12, keyChars.length + 3));
    for (const ch of shuffle(distractPool)) {
      if (keyChars.length >= maxKeys) break;
      if (!keyChars.includes(ch)) keyChars.push(ch);
    }

    const subjTitle =
      subj === 'science'
        ? '博物十字填字'
        : subj === 'life'
        ? '百科十字填字'
        : subj === 'art'
        ? '音画十字填字'
        : subj === 'all'
        ? '万象十字填字'
        : '成语诗词十字填字';

    return {
      kind: 'idiom_cross',
      openSkeleton: true,
      size: layout.size,
      bounds: layout.bounds,
      timeLimit: 110,
      label: subjTitle,
      solution: layout.board,
      grid,
      fixed,
      words: layout.words,
      keys: shuffle(keyChars)
    };
  }

  // ============================================================================
  // 6. 数理纵横算式方格 (calc_cross) —— 5x5 横竖六道等式同时成立
  // ============================================================================
  function generateCalcCross(ageTier) {
    const tier = ageTier || 'junior';
    let a, b, c, d, e, f, g, h, m;
    let opRow0 = '+', opRow2 = '+', opRow4 = '+', opCol0 = '+', opCol2 = '+', opCol4 = '+';

    if (tier === 'junior') {
      // 一二年级：严格 20 以内纯加减法，零乘除超纲！
      a = 2 + Math.floor(Math.random() * 5);
      b = 1 + Math.floor(Math.random() * 5);
      d = 2 + Math.floor(Math.random() * 5);
      e = 1 + Math.floor(Math.random() * 4);
      c = a + b;
      f = d + e;
      g = a + d;
      h = b + e;
      m = c + f;
    } else if (tier === 'middle') {
      // 三四年级：加减混合双向等式 (a - b = c, d - e = f, a + d = g, b + e = h => g - h = c + f)
      b = 2 + Math.floor(Math.random() * 7);
      c = 2 + Math.floor(Math.random() * 8);
      a = b + c;
      e = 1 + Math.floor(Math.random() * 6);
      f = 2 + Math.floor(Math.random() * 7);
      d = e + f;
      g = a + d;
      h = b + e;
      m = c + f;
      opRow0 = '-';
      opRow2 = '-';
      opRow4 = '-';
      opCol0 = '+';
      opCol2 = '+';
      opCol4 = '+';
    } else {
      // 五六年级 & 初中：进阶乘加或较大数双向等式 (a * b = c, d * b = f => (a + d) * b = c + f!)
      b = 2 + Math.floor(Math.random() * (tier === 'senior' ? 7 : 5));
      a = 2 + Math.floor(Math.random() * (tier === 'senior' ? 8 : 6));
      d = 2 + Math.floor(Math.random() * (tier === 'senior' ? 7 : 5));
      e = b;
      // 采用完全乘法交换封闭盘：a * b = c, d * e = f, g = a * d, h = b * e => g * h = c * f（若太大则用黄金加减盘）
      if (a * d * b * e <= 144) {
        c = a * b;
        f = d * e;
        g = a * d;
        h = b * e;
        m = c * f;
        opRow0 = '×';
        opRow2 = '×';
        opRow4 = '×';
        opCol0 = '×';
        opCol2 = '×';
        opCol4 = '×';
      } else {
        b = 4 + Math.floor(Math.random() * 12);
        c = 5 + Math.floor(Math.random() * 14);
        a = b + c;
        e = 3 + Math.floor(Math.random() * 10);
        f = 4 + Math.floor(Math.random() * 12);
        d = e + f;
        g = a + d;
        h = b + e;
        m = c + f;
        opRow0 = '-';
        opRow2 = '-';
        opRow4 = '-';
      }
    }

    const board = [
      [a, opRow0, b, '=', c],
      [opCol0, null, opCol2, null, opCol4],
      [d, opRow2, e, '=', f],
      ['=', null, '=', null, '='],
      [g, opRow4, h, '=', m]
    ];

    // 9 个数字坐标：设计可逐步唯一推导的无猜测挖空掩码
    const maskPatterns =
      tier === 'junior'
        ? [
            ['0,4', '2,2', '4,0', '4,4'],
            ['0,2', '2,4', '4,0', '4,2']
          ]
        : tier === 'middle'
        ? [
            ['0,2', '0,4', '2,0', '4,2', '4,4'],
            ['0,0', '2,4', '4,0', '4,2', '2,2']
          ]
        : [
            ['0,2', '0,4', '2,0', '2,4', '4,2', '4,4'],
            ['0,0', '0,4', '2,2', '4,0', '4,2', '2,4']
          ];
    const blankSet = new Set(maskPatterns[Math.floor(Math.random() * maskPatterns.length)]);

    const grid = Array.from({ length: 5 }, () => new Array(5).fill(null));
    const fixed = Array.from({ length: 5 }, () => new Array(5).fill(true));
    const keyNums = [];

    for (let r = 0; r < 5; r++) {
      for (let col = 0; col < 5; col++) {
        const val = board[r][col];
        if (val === null) continue;
        if (blankSet.has(`${r},${col}`)) {
          grid[r][col] = '';
          fixed[r][col] = false;
          if (!keyNums.includes(val)) keyNums.push(val);
        } else {
          grid[r][col] = val;
          fixed[r][col] = true;
        }
      }
    }

    let guard = 0;
    while (keyNums.length < 8 && guard < 40) {
      guard++;
      const cand = Math.max(1, keyNums[guard % keyNums.length] + ((guard % 5) - 2));
      if (!keyNums.includes(cand)) keyNums.push(cand);
    }

    return {
      kind: 'calc_cross',
      size: 5,
      timeLimit: 100,
      label: '5x5 纵横算式方格',
      solution: board,
      grid,
      fixed,
      keys: keyNums.sort((x, y) => x - y)
    };
  }

  /**
   * 返回每个科目推荐的专属方格题阵清单（供秘境地图【方格题阵】一键切换面板使用）
   */
  function getSubjectGridModes(subjectId) {
    const map = {
      english: [
        { style: 'word_cross', title: '英语十字拼词', desc: '开放式横竖交错小写单词拼写' },
        { style: 'word_search', title: '字母寻词方格', desc: '在字母矩阵中找出目标英文词' },
        { style: 'alpha_sudoku', title: '真言字母数独', desc: '每行每列每宫字母不重复并拼出单词' }
      ],
      math: [
        { style: 'sudoku', title: '数理宫格数独', desc: '经典 4x4 / 6x6 行列宫数字不重复' },
        { style: 'calc_cross', title: '纵横算式方格', desc: '横竖双向等式同时成立的数字方格' },
        { style: 'magic_square', title: '洛书九宫幻方', desc: '九宫格每行每列数字之和相等' }
      ],
      general: [
        { style: 'poem_cross', title: '古诗十字填字', desc: '五言七言传世诗句横竖交错默写' },
        { style: 'idiom_cross', title: '成语十字填字', desc: '四字成语与名句横竖交错推理补全' },
        { style: 'poem_grid', title: '诗词九宫方格', desc: '在九宫/十二宫字阵中点出传世诗句' },
        { style: 'sudoku', title: '竹简宫格数独', desc: '凝神推演行列宫数字规律' }
      ],
      life: [
        { style: 'idiom_cross', title: '百科十字填字', desc: '横竖交错补全安全健康与节气四字词' },
        { style: 'sudoku', title: '暖阳宫格数独', desc: '锻炼日常专注与行列排除推理' },
        { style: 'star_maze', title: '疏散寻钥方格', desc: '在方格迷宫收集应急星钥抵达出口' }
      ],
      science: [
        { style: 'idiom_cross', title: '博物十字填字', desc: '横竖交错补全天文地理与自然四字词' },
        { style: 'sudoku', title: '星海宫格数独', desc: '像科学家一样严密推演宫格坐标' },
        { style: 'schulte', title: '舒尔特专注格', desc: '按序极速点亮方格锻炼观察广度' }
      ],
      logic: [
        { style: 'sudoku', title: '机关宫格数独', desc: '4x4 / 6x6 严密逻辑宫格推演' },
        { style: 'magic_square', title: '洛书等和方格', desc: '九宫格每行每列数字等和推理' },
        { style: 'calc_cross', title: '天机算式方格', desc: '横竖六道算式联动推理破译' }
      ],
      art: [
        { style: 'poem_cross', title: '诗画十字填字', desc: '充满画意音律的古诗名句横竖交错' },
        { style: 'idiom_cross', title: '音画十字填字', desc: '横竖交错补全琴棋书画与名曲雅词' },
        { style: 'poem_grid', title: '雅韵诗词九宫', desc: '从字阵中点亮充满画意音律的名句' },
        { style: 'pattern_cipher', title: '琉璃密码方格', desc: '推演色彩图形与节拍周期规律' }
      ],
      all: [
        { style: 'word_cross', title: '英语十字拼词', desc: '开放式横竖交错小写英语单词拼写' },
        { style: 'poem_cross', title: '诗词十字填字', desc: '五言七言传世古诗句横竖交错填字' },
        { style: 'idiom_cross', title: '成语十字填字', desc: '跨学科四字成语雅词十字交错填字' },
        { style: 'poem_grid', title: '万象诗词九宫', desc: '九宫/十二宫方格点字成诗' },
        { style: 'calc_cross', title: '万象算式方格', desc: '横竖双向算术等式联动方格' }
      ]
    };
    return map[subjectId] || map.all;
  }

  const exported = {
    countAlphaSudokuSolutions,
    generateAlphaSudoku,
    generateWordCross,
    generateWordSearch,
    generatePoemGrid,
    generatePoemCross,
    generateIdiomCross,
    generateCalcCross,
    getSubjectGridModes
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.gridPuzzles = exported;
  }
})();
