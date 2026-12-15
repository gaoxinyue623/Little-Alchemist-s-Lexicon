/**
 * 唯美厚涂角色头像、猫头鹰助教与守关怪物精灵透明抠图精修管线 (scripts/remaster-actors.js)
 * - 采用四连通边界泛洪 (Exterior Flood-Fill) + 柔和亚像素羽化 + 边缘白光去溢色 (Color Decontamination)
 *   既确保纯白背景 100% 干净透明、暗色舞台下零白边，又完好保留角色内部高光（如猫头鹰雪白胸羽、眼眸高光）
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { decodePng, encodePng } = require('./pngCodec');

const ROOT = path.resolve(__dirname, '..');
const SPRITES_DIR = path.join(ROOT, 'assets/sprites');
const BRAIN = '/Users/gaoxinyue/.gemini/antigravity/brain/ea58406e-21a2-4c40-b4c2-338a2b44d7e2';

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * 从纯白底原画中精准提取无白边透明 PNG 精灵，并自动紧凑裁切与等比缩放至目标画布尺寸
 */
function extractStudioWhiteSprite(srcPath, outPath, targetW, targetH, padRatio = 0.04) {
  const tmpPng = `/tmp/_actor_${path.basename(outPath)}.png`;
  execFileSync('sips', ['-Z', '560', '-s', 'format', 'png', srcPath, '--out', tmpPng], { stdio: 'ignore' });
  const img = decodePng(tmpPng);
  fs.rmSync(tmpPng, { force: true });

  const { width, height, data } = img;
  const total = width * height;
  const exterior = new Uint8Array(total); // 1 = 连通外部白底
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const isBgCandidate = (idx4) => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    return minC >= 236 && maxC - minC <= 18;
  };

  const tryPush = (x, y) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const p = y * width + x;
    if (exterior[p]) return;
    if (isBgCandidate(p * 4)) {
      exterior[p] = 1;
      queue[qTail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    tryPush(x, 0);
    tryPush(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryPush(0, y);
    tryPush(width - 1, y);
  }

  while (qHead < qTail) {
    const p = queue[qHead++];
    const x = p % width;
    const y = (p - x) / width;
    tryPush(x - 1, y);
    tryPush(x + 1, y);
    tryPush(x, y - 1);
    tryPush(x, y + 1);
  }

  // 计算外部背景距离用于柔和抗锯齿边缘羽化与去白边溢色
  const alpha = new Float32Array(total);
  for (let p = 0; p < total; p++) {
    alpha[p] = exterior[p] ? 0 : 1;
  }

  // 对紧邻外部背景的 2 层边缘像素按亮度与饱和度做亚像素平滑羽化 + 色彩去白化
  for (let pass = 0; pass < 2; pass++) {
    const nextAlpha = new Float32Array(alpha);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const p = y * width + x;
        if (alpha[p] <= 0) continue;
        const n0 = alpha[p - 1];
        const n1 = alpha[p + 1];
        const n2 = alpha[p - width];
        const n3 = alpha[p + width];
        const minNeighbor = Math.min(n0, n1, n2, n3);
        if (minNeighbor < 0.99) {
          const i = p * 4;
          const r = data[i] / 255;
          const g = data[i + 1] / 255;
          const b = data[i + 2] / 255;
          const lum = r * 0.299 + g * 0.587 + b * 0.114;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (lum > 0.84 && sat < 0.14) {
            const softA = Math.max(0, Math.min(1, (0.985 - lum) / 0.16 + sat * 1.8));
            nextAlpha[p] = Math.min(alpha[p], softA);
          } else {
            nextAlpha[p] = Math.min(alpha[p], 0.88 + sat * 0.3);
          }
        }
      }
    }
    alpha.set(nextAlpha);
  }

  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const i = p * 4;
      const a = alpha[p];
      if (a <= 0.02) {
        data[i + 3] = 0;
        continue;
      }
      // 边缘像素色彩去白溢 (Unmultiply white background spill)
      if (a < 0.96) {
        const inv = 1 - a;
        data[i] = clampByte(((data[i] / 255 - inv) / Math.max(0.22, a)) * 255);
        data[i + 1] = clampByte(((data[i + 1] / 255 - inv) / Math.max(0.22, a)) * 255);
        data[i + 2] = clampByte(((data[i + 2] / 255 - inv) / Math.max(0.22, a)) * 255);
      }
      data[i + 3] = clampByte(a * 255);
      if (data[i + 3] >= 16) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // 紧凑裁剪并双线性重采样至目标画布尺寸
  const cropW = Math.max(1, maxX - minX + 1);
  const cropH = Math.max(1, maxY - minY + 1);
  const innerW = targetW * (1 - padRatio * 2);
  const innerH = targetH * (1 - padRatio * 2);
  const scale = Math.min(innerW / cropW, innerH / cropH);
  const dstDrawW = cropW * scale;
  const dstDrawH = cropH * scale;
  const offX = (targetW - dstDrawW) * 0.5;
  const offY = (targetH - dstDrawH) * 0.5;

  const outData = new Uint8Array(targetW * targetH * 4);
  for (let dy = 0; dy < targetH; dy++) {
    const sy = minY + (dy + 0.5 - offY) / scale - 0.5;
    if (sy < minY - 0.5 || sy > maxY + 0.5) continue;
    const y0 = Math.max(minY, Math.min(maxY, Math.floor(sy)));
    const y1 = Math.max(minY, Math.min(maxY, y0 + 1));
    const ty = Math.max(0, Math.min(1, sy - y0));

    for (let dx = 0; dx < targetW; dx++) {
      const sx = minX + (dx + 0.5 - offX) / scale - 0.5;
      if (sx < minX - 0.5 || sx > maxX + 0.5) continue;
      const x0 = Math.max(minX, Math.min(maxX, Math.floor(sx)));
      const x1 = Math.max(minX, Math.min(maxX, x0 + 1));
      const tx = Math.max(0, Math.min(1, sx - x0));

      const i00 = (y0 * width + x0) * 4;
      const i10 = (y0 * width + x1) * 4;
      const i01 = (y1 * width + x0) * 4;
      const i11 = (y1 * width + x1) * 4;

      const w00 = (1 - tx) * (1 - ty);
      const w10 = tx * (1 - ty);
      const w01 = (1 - tx) * ty;
      const w11 = tx * ty;

      const a00 = data[i00 + 3] * w00;
      const a10 = data[i10 + 3] * w10;
      const a01 = data[i01 + 3] * w01;
      const a11 = data[i11 + 3] * w11;
      const aSum = a00 + a10 + a01 + a11;
      if (aSum < 2) continue;

      const di = (dy * targetW + dx) * 4;
      outData[di] = clampByte((data[i00] * a00 + data[i10] * a10 + data[i01] * a01 + data[i11] * a11) / aSum);
      outData[di + 1] = clampByte((data[i00 + 1] * a00 + data[i10 + 1] * a10 + data[i01 + 1] * a01 + data[i11 + 1] * a11) / aSum);
      outData[di + 2] = clampByte((data[i00 + 2] * a00 + data[i10 + 2] * a10 + data[i01 + 2] * a01 + data[i11 + 2] * a11) / aSum);
      outData[di + 3] = clampByte(aSum);
    }
  }

  fs.writeFileSync(outPath, encodePng({ width: targetW, height: targetH, data: outData }));
  const kb = Math.round(fs.statSync(outPath).size / 1024);
  console.log(`[OK] Extracted transparent sprite -> ${path.relative(ROOT, outPath)} (${targetW}x${targetH}, ${kb} KB)`);
}

function masterPortrait(srcPath, outPath, sizePx = 152) {
  execFileSync(
    'sips',
    ['-z', String(sizePx), String(sizePx), '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', srcPath, '--out', outPath],
    { stdio: 'ignore' }
  );
  const kb = Math.round(fs.statSync(outPath).size / 1024);
  console.log(`[OK] Mastered portrait -> ${path.relative(ROOT, outPath)} (${sizePx}x${sizePx}, ${kb} KB)`);
}

extractStudioWhiteSprite(
  path.join(BRAIN, 'owl_scholar_1797304311801.jpg'),
  path.join(SPRITES_DIR, 'owl-scholar.png'),
  180,
  156
);

extractStudioWhiteSprite(
  path.join(BRAIN, 'boss_lantern_1797305048878.jpg'),
  path.join(SPRITES_DIR, 'boss-lantern.png'),
  196,
  196
);

extractStudioWhiteSprite(
  path.join(BRAIN, 'boss_golem_1797305077388.jpg'),
  path.join(SPRITES_DIR, 'boss-golem.png'),
  208,
  208
);

masterPortrait(
  path.join(BRAIN, 'girl_portrait_1797305100475.jpg'),
  path.join(SPRITES_DIR, 'girl-portrait.jpg'),
  152
);

masterPortrait(
  path.join(BRAIN, 'boy_portrait_1797305124976.jpg'),
  path.join(SPRITES_DIR, 'boy-portrait.jpg'),
  152
);
