/**
 * 1. 将图1小男孩 (boy-idle.png) 与 图2小女孩 (girl-idle.png) 精细切分为可动关节部件 PNG + rigManifest.js
 * 2. 将所有 SVG 图标与特效纹理光栅化为高清 @2x PNG 存入 assets/ui/，确保微信小游戏 iOS/Android 真机 100% 兼容
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { decodePng, encodePng } = require('./pngCodec');

const ROOT = path.resolve(__dirname, '..');
const PARTS_DIR = path.join(ROOT, 'assets/rigs/parts');
const UI_DIR = path.join(ROOT, 'assets/ui');

fs.mkdirSync(PARTS_DIR, { recursive: true });
fs.mkdirSync(UI_DIR, { recursive: true });

/**
 * 提取满足 maskFn(x, y) 的区域为紧凑包围盒 PNG，并在关节重叠区提供平滑延伸
 */
function extractPart(src, maskFn, extendTopCuff = 0) {
  const { width, height, data } = src;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  const buf = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const w = maskFn(x, y);
      if (w <= 0) continue;
      const i = (y * width + x) * 4;
      const a = Math.round(data[i + 3] * Math.min(1, w));
      if (a < 6) continue;
      buf[i] = data[i];
      buf[i + 1] = data[i + 1];
      buf[i + 2] = data[i + 2];
      buf[i + 3] = a;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (maxX < minX) {
    return { img: { width: 2, height: 2, data: new Uint8Array(16) }, x: 0, y: 0, w: 2, h: 2 };
  }

  // 靴子等下肢部件向上延伸 cuff 像素藏入裙摆/裤脚后方，迈步旋转时永不露缝
  const outMinY = Math.max(0, minY - extendTopCuff);
  const outW = maxX - minX + 1;
  const outH = maxY - outMinY + 1;
  const cropped = new Uint8Array(outW * outH * 4);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const si = (y * width + x) * 4;
      const di = ((y - outMinY) * outW + (x - minX)) * 4;
      cropped[di] = buf[si];
      cropped[di + 1] = buf[si + 1];
      cropped[di + 2] = buf[si + 2];
      cropped[di + 3] = buf[si + 3];
    }
  }

  if (extendTopCuff > 0 && minY > outMinY) {
    const refRow = minY - outMinY;
    for (let cy = 0; cy < refRow; cy++) {
      const fade = (cy + 1) / (refRow + 1);
      for (let cx = 0; cx < outW; cx++) {
        const refIdx = (refRow * outW + cx) * 4;
        const dstIdx = (cy * outW + cx) * 4;
        cropped[dstIdx] = cropped[refIdx];
        cropped[dstIdx + 1] = cropped[refIdx + 1];
        cropped[dstIdx + 2] = cropped[refIdx + 2];
        cropped[dstIdx + 3] = Math.round(cropped[refIdx + 3] * fade);
      }
    }
  }

  return {
    img: { width: outW, height: outH, data: cropped },
    x: minX,
    y: outMinY,
    w: outW,
    h: outH
  };
}

function cloneImg(src) {
  return { width: src.width, height: src.height, data: new Uint8Array(src.data) };
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * 唯美厚涂无黑边角色重着色渲染管线（非破坏性内存滤镜，100% 保留原有骨骼关节与眨眼坐标）：
 * 1. 自动识别深灰褐勾线像素（除瞳孔眼部核心外），将其柔和融化为相邻色块的深色体积暗部
 * 2. 注入左上角香槟暖阳体积边缘高光 (Volumetric Rim Light) 与魔杖晶核柔光漫射
 */
function stylizeHeroPainterly(rawSrc, opts = {}) {
  const out = cloneImg(rawSrc);
  const { width, height, data } = out;
  const orig = rawSrc.data;
  const eyeCenters = opts.eyes || [];

  const isNearEye = (x, y) => {
    for (const e of eyeCenters) {
      const dx = x - e.x;
      const dy = y - e.y;
      if (dx * dx + dy * dy <= 135) return true;
    }
    return false;
  };

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;
      const a = orig[i + 3];
      if (a < 12) continue;

      let r = orig[i];
      let g = orig[i + 1];
      let b = orig[i + 2];
      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;

      // 采样周围 5x5 内较亮的有色色块均值，将生硬黑褐线条柔和转化为同色系厚涂体积阴影
      if (!isNearEye(x, y) && lum < 0.44) {
        let sr = 0, sg = 0, sb = 0, sw = 0;
        for (let dy = -2; dy <= 2; dy++) {
          const ny = Math.max(0, Math.min(height - 1, y + dy));
          for (let dx = -2; dx <= 2; dx++) {
            const nx = Math.max(0, Math.min(width - 1, x + dx));
            const ni = (ny * width + nx) * 4;
            const na = orig[ni + 3];
            if (na < 40) continue;
            const nl = (orig[ni] * 0.299 + orig[ni + 1] * 0.587 + orig[ni + 2] * 0.114) / 255;
            const w = na * (0.35 + nl * 1.6);
            sr += orig[ni] * w;
            sg += orig[ni + 1] * w;
            sb += orig[ni + 2] * w;
            sw += w;
          }
        }
        if (sw > 0) {
          const mr = sr / sw;
          const mg = sg / sw;
          const mb = sb / sw;
          const blend = Math.min(0.68, (0.46 - lum) * 1.45);
          r = r * (1 - blend) + mr * 0.84 * blend;
          g = g * (1 - blend) + mg * 0.82 * blend;
          b = b * (1 - blend) + mb * 0.88 * blend;
        }
      }

      // 左上角暖金轮廓体积边缘光 (Sky / 迪士尼角色通透背光感)
      const upLeftA = orig[((y - 1) * width + (x - 1)) * 4 + 3];
      if (a > 120 && upLeftA < 90) {
        r = r + (255 - r) * 0.26;
        g = g + (246 - g) * 0.23;
        b = b + (214 - b) * 0.18;
      }

      // 魔杖顶端魔法光源柔和次表面散射提亮
      if (opts.muzzle) {
        const md = Math.hypot(x - opts.muzzle.x, y - opts.muzzle.y);
        if (md < 42) {
          const mw = Math.pow(1 - md / 42, 2) * 0.28;
          r = r + (255 - r) * mw;
          g = g + (236 - g) * mw;
          b = b + (196 - b) * mw;
        }
      }

      // 适度提升厚涂色彩通透饱和度
      const nLum = r * 0.299 + g * 0.587 + b * 0.114;
      const sat = 1.14;
      data[i] = clampByte(nLum + (r - nLum) * sat);
      data[i + 1] = clampByte(nLum + (g - nLum) * sat);
      data[i + 2] = clampByte(nLum + (b - nLum) * sat);
    }
  }
  return out;
}

function eraseMask(target, maskFn) {
  const { width, height, data } = target;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const w = maskFn(x, y);
      if (w <= 0) continue;
      const i = (y * width + x) * 4;
      data[i + 3] = Math.round(data[i + 3] * Math.max(0, 1 - w));
    }
  }
}

/**
 * 魔杖杆与披风轻微交叠处：从右侧相邻披风像素水平向内柔和补色，避免挥杖移开后披风出现缺口
 */
function healCapeOverlap(bodyImg, xLeftFn, xRightFn, y0, y1) {
  const { width, data } = bodyImg;
  for (let y = y0; y <= y1; y++) {
    const xl = Math.max(1, Math.round(xLeftFn(y)));
    const xr = Math.min(width - 4, Math.round(xRightFn(y)));
    const sampleIdx = (y * width + (xr + 3)) * 4;
    if (data[sampleIdx + 3] < 160) continue;
    for (let x = xl; x <= xr; x++) {
      const t = (x - xl) / Math.max(1, xr - xl + 1);
      if (t < 0.35) continue;
      const di = (y * width + x) * 4;
      data[di] = sampleIdx ? data[sampleIdx] : 180;
      data[di + 1] = data[sampleIdx + 1];
      data[di + 2] = data[sampleIdx + 2];
      data[di + 3] = Math.round(255 * Math.min(1, (t - 0.35) / 0.35));
    }
  }
}

function savePart(fileName, partObj, pivotWorldX, pivotWorldY) {
  const outPath = path.join(PARTS_DIR, fileName);
  fs.writeFileSync(outPath, encodePng(partObj.img));
  return {
    file: `assets/rigs/parts/${fileName}`,
    x: partObj.x,
    y: partObj.y,
    w: partObj.w,
    h: partObj.h,
    pivotX: pivotWorldX - partObj.x,
    pivotY: pivotWorldY - partObj.y,
    anchorX: pivotWorldX,
    anchorY: pivotWorldY
  };
}

// ================== 1. 切分图2小女孩 (girl-idle.png, 183x290) ==================
function buildGirlRig() {
  const rawSrc = decodePng(path.join(ROOT, 'assets/sprites/girl-idle.png'));
  const src = stylizeHeroPainterly(rawSrc, {
    muzzle: { x: 18, y: 128 },
    eyes: [{ x: 83, y: 90 }, { x: 117, y: 89 }]
  });
  const bodyWork = cloneImg(src);

  // (a) 帽尖星坠吊饰
  const charmMask = (x, y) => (x >= 5 && x <= 33 && y >= 41 && y <= 73 ? 1 : 0);
  // (b) 晶石魔杖 + 持杖右手小臂
  const staffMask = (x, y) => {
    if (y >= 108 && y <= 166 && x <= 46) return 1;
    if (y >= 167 && y <= 186 && x <= 53) return x >= 50 ? (54 - x) / 4 : 1;
    if (y >= 187 && y <= 284) {
      const shaftX = 32 + (y - 187) * 0.34;
      const dist = Math.abs(x - shaftX);
      if (dist <= 7.5 && x <= 65) return dist > 5.5 ? (7.5 - dist) / 2 : 1;
    }
    return 0;
  };
  // (c) 挥手左臂
  const waveMask = (x, y) => {
    if (y >= 95 && y <= 152 && x >= 133) {
      if (x < 137 && y > 124) return (x - 132) / 5;
      return 1;
    }
    return 0;
  };
  // (d) 左右小短靴（在裙摆 y=261 下方自然分离，向上延伸 6px 藏进裙摆后方）
  const bootLMask = (x, y) => (y >= 261 && y <= 288 && x >= 67 && x <= 100 ? 1 : 0);
  const bootRMask = (x, y) => (y >= 261 && y <= 288 && x >= 110 && x <= 143 ? 1 : 0);

  const charm = extractPart(src, charmMask, 0);
  const staff = extractPart(src, staffMask, 0);
  const wave = extractPart(src, waveMask, 0);
  const bootL = extractPart(src, bootLMask, 6);
  const bootR = extractPart(src, bootRMask, 6);

  eraseMask(bodyWork, charmMask);
  eraseMask(bodyWork, staffMask);
  eraseMask(bodyWork, waveMask);
  eraseMask(bodyWork, bootLMask);
  eraseMask(bodyWork, bootRMask);
  healCapeOverlap(
    bodyWork,
    (y) => 30 + (y - 187) * 0.34,
    (y) => 39 + (y - 187) * 0.34,
    188,
    228
  );

  const body = extractPart(bodyWork, () => 1, 0);

  return {
    id: 'girl',
    canvasW: src.width,
    canvasH: src.height,
    footY: 286,
    muzzle: { x: 18, y: 128 }, // 魔杖顶端发光粉晶坐标
    eyes: {
      left: { x: 83, y: 90, rx: 6.5, ry: 7.5 },
      right: { x: 117, y: 89, rx: 6.2, ry: 7.2 },
      skin: '#F8D6B9',
      lash: '#4A2E1E'
    },
    parts: {
      bootL: savePart('girl_boot_l.png', bootL, 84, 261),
      bootR: savePart('girl_boot_r.png', bootR, 123, 261),
      wave: savePart('girl_wave.png', wave, 136, 138),
      body: savePart('girl_body.png', body, 95, 258),
      charm: savePart('girl_charm.png', charm, 18, 42),
      staff: savePart('girl_staff.png', staff, 51, 173)
    }
  };
}

// ================== 2. 切分图1小男孩 (boy-idle.png, 182x290) ==================
function buildBoyRig() {
  const rawSrc = decodePng(path.join(ROOT, 'assets/sprites/boy-idle.png'));
  const src = stylizeHeroPainterly(rawSrc, {
    muzzle: { x: 28, y: 92 },
    eyes: [{ x: 75, y: 76 }, { x: 108, y: 83 }]
  });
  const bodyWork = cloneImg(src);

  // (a) 帽尖符石吊饰
  const charmMask = (x, y) => (x >= 141 && x <= 170 && y >= 37 && y <= 66 ? 1 : 0);
  // (b) 发光提灯魔杖 + 持杖右手
  const staffMask = (x, y) => {
    if (y >= 54 && y <= 139 && x <= 47) return 1;
    if (y >= 140 && y <= 162 && x <= 53) return x >= 49 ? (54 - x) / 5 : 1;
    if (y >= 163 && y <= 275) {
      const shaftX = 39 + (y - 163) * 0.19;
      const dist = Math.abs(x - shaftX);
      if (dist <= 7 && x <= 64) return dist > 5 ? (7 - dist) / 2 : 1;
    }
    return 0;
  };
  // (c) 左右皮靴（裤腿 y=233 下方分离，向上延伸 6px 藏入裤脚后方）
  const bootLMask = (x, y) => (y >= 233 && y <= 284 && x >= 66 && x <= 99 ? 1 : 0);
  const bootRMask = (x, y) => (y >= 233 && y <= 288 && x >= 105 && x <= 145 ? 1 : 0);

  const charm = extractPart(src, charmMask, 0);
  const staff = extractPart(src, staffMask, 0);
  const bootL = extractPart(src, bootLMask, 6);
  const bootR = extractPart(src, bootRMask, 6);

  eraseMask(bodyWork, charmMask);
  eraseMask(bodyWork, staffMask);
  eraseMask(bodyWork, bootLMask);
  eraseMask(bodyWork, bootRMask);

  const body = extractPart(bodyWork, () => 1, 0);

  return {
    id: 'boy',
    canvasW: src.width,
    canvasH: src.height,
    footY: 285,
    muzzle: { x: 28, y: 92 }, // 提灯魔杖灯芯发光坐标
    eyes: {
      left: { x: 75, y: 76, rx: 6.2, ry: 7.4 },
      right: { x: 108, y: 83, rx: 6.0, ry: 7.2 },
      skin: '#F7D3AE',
      lash: '#472C1C'
    },
    parts: {
      bootL: savePart('boy_boot_l.png', bootL, 83, 233),
      bootR: savePart('boy_boot_r.png', bootR, 121, 233),
      body: savePart('boy_body.png', body, 96, 232),
      charm: savePart('boy_charm.png', charm, 153, 39),
      staff: savePart('boy_staff.png', staff, 49, 150)
    }
  };
}

// ================== 3. 光栅化 UI 与特效 SVG -> 高清 PNG ==================
const SVG_LIST = [
  ['assets/icons/rune-tile-0.svg', 'rune-tile-0.png', 128],
  ['assets/icons/rune-tile-1.svg', 'rune-tile-1.png', 128],
  ['assets/icons/rune-tile-2.svg', 'rune-tile-2.png', 128],
  ['assets/icons/rune-tile-3.svg', 'rune-tile-3.png', 128],
  ['assets/icons/biome-all.svg', 'biome-all.png', 96],
  ['assets/icons/biome-math.svg', 'biome-math.png', 96],
  ['assets/icons/biome-general.svg', 'biome-general.png', 96],
  ['assets/icons/biome-english.svg', 'biome-english.png', 96],
  ['assets/icons/biome-life.svg', 'biome-life.png', 96],
  ['assets/icons/biome-science.svg', 'biome-science.png', 96],
  ['assets/icons/biome-logic.svg', 'biome-logic.png', 96],
  ['assets/icons/biome-art.svg', 'biome-art.png', 96],
  ['assets/icons/potion-red.svg', 'potion-red.png', 96],
  ['assets/icons/potion-blue.svg', 'potion-blue.png', 96],
  ['assets/icons/potion-amber.svg', 'potion-amber.png', 96],
  ['assets/icons/star-wood-on.svg', 'star-wood-on.png', 64],
  ['assets/icons/star-wood-off.svg', 'star-wood-off.png', 64],
  ['assets/icons/mana-crystal.svg', 'mana-crystal.png', 64],
  ['assets/icons/sound-on.svg', 'sound-on.png', 64],
  ['assets/icons/sound-off.svg', 'sound-off.png', 64],
  ['assets/icons/quill-scroll.svg', 'quill-scroll.png', 72],
  ['assets/icons/wax-medal.svg', 'wax-medal.png', 80],
  ['assets/icons/heart-ruby.svg', 'heart-ruby.png', 64],
  ['assets/icons/hourglass.svg', 'hourglass.png', 64],
  ['assets/icons/wood-back.svg', 'wood-back.png', 72],
  ['assets/icons/mage-token.svg', 'mage-token.png', 72],
  ['assets/icons/mode-battle.svg', 'mode-battle.png', 72],
  ['assets/icons/mode-runes.svg', 'mode-runes.png', 72],
  ['assets/icons/mode-cauldron.svg', 'mode-cauldron.png', 72],
  ['assets/icons/star-gem.svg', 'star-gem.png', 72],
  ['assets/rigs/prism-core.svg', 'prism-core.png', 180],
  ['assets/rigs/prism-ring.svg', 'prism-ring.png', 220],
  ['assets/rigs/cloud-spirit.svg', 'cloud-spirit.png', 96]
];

for (const [relSvg, outPng, maxPx] of SVG_LIST) {
  const srcPath = path.join(ROOT, relSvg);
  const dstPath = path.join(UI_DIR, outPng);
  execFileSync('sips', ['-s', 'format', 'png', '-Z', String(maxPx), srcPath, '--out', dstPath], {
    stdio: 'ignore'
  });
}

const girlRig = buildGirlRig();
const boyRig = buildBoyRig();

const manifestCode = `/**
 * 自动生成的小法师 2D 部件关节骨骼清单（图1小男孩 & 图2默认小女孩）
 */
(function () {
  const RIG_MANIFEST = ${JSON.stringify({ girl: girlRig, boy: boyRig }, null, 2)};
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.rigManifest = RIG_MANIFEST;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = RIG_MANIFEST;
  }
})();
`;

fs.writeFileSync(path.join(ROOT, 'src/actors/rigManifest.js'), manifestCode, 'utf8');

const partBytes = fs.readdirSync(PARTS_DIR).reduce((s, f) => s + fs.statSync(path.join(PARTS_DIR, f)).size, 0);
const uiBytes = fs.readdirSync(UI_DIR).reduce((s, f) => s + fs.statSync(path.join(UI_DIR, f)).size, 0);
console.log(
  `[OK] Generated ${fs.readdirSync(PARTS_DIR).length} articulated hero PNG parts (${Math.round(partBytes / 1024)} KB) + ${fs.readdirSync(UI_DIR).length} crisp @2x UI PNGs (${Math.round(uiBytes / 1024)} KB).`
);
