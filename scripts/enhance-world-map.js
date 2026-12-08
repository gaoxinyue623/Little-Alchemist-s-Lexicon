/**
 * 吉卜力手绘大地图高清立体光影精修管线 (scripts/enhance-world-map.js)
 * 解决原图水雾发灰、阴影层次不足导致的“扁平感”：
 * 1. 从 980KB 原始无损比例大图读取，执行 3x3 Unsharp Mask 墨线与建筑细节锐化
 * 2. 电影级 S-Curve 暗部加深与高光柔化（强化浮空岛悬崖投影、竹林树冠纵深与石桥立体暗面）
 * 3. 分区色彩空气透视（远景天穹清透青蓝 + 中景竹林翡翠苍翠 + 近景溪谷暖阳琥珀金光 + 四周微暗角聚拢视线）
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { decodePng, encodePng } = require('./pngCodec');

const ROOT = path.resolve(__dirname, '..');
const SRC_CANDIDATES = [
  '/Users/gaoxinyue/.gemini/antigravity/brain/e5614394-6928-4956-86db-b403d4b80e99/world_map_ghibli_shanshui_1796694704909.jpg',
  path.join(ROOT, 'assets/art/world-map.jpg')
];
const SRC_JPG = SRC_CANDIDATES.find((p) => fs.existsSync(p));
const OUT_JPG = path.join(ROOT, 'assets/art/world-map.jpg');

const tmpIn = '/tmp/_world_map_raw_in.png';
const tmpOut = '/tmp/_world_map_enhanced_out.png';

execFileSync('sips', ['-s', 'format', 'png', SRC_JPG, '--out', tmpIn], { stdio: 'ignore' });
const img = decodePng(tmpIn);
const { width, height, data } = img;
const srcCopy = new Uint8Array(data);

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

// 1. 计算 3x3 局部均值用于细节微反差锐化 (Unsharp Mask + Local Contrast)
const blur = new Float32Array(width * height * 3);
for (let y = 0; y < height; y++) {
  const ym = Math.max(0, y - 1);
  const yp = Math.min(height - 1, y + 1);
  for (let x = 0; x < width; x++) {
    const xm = Math.max(0, x - 1);
    const xp = Math.min(width - 1, x + 1);
    let sr = 0, sg = 0, sb = 0;
    const coords = [
      [xm, ym], [x, ym], [xp, ym],
      [xm, y],  [x, y],  [xp, y],
      [xm, yp], [x, yp], [xp, yp]
    ];
    for (let k = 0; k < 9; k++) {
      const idx = (coords[k][1] * width + coords[k][0]) * 4;
      sr += srcCopy[idx];
      sg += srcCopy[idx + 1];
      sb += srcCopy[idx + 2];
    }
    const bi = (y * width + x) * 3;
    blur[bi] = sr / 9;
    blur[bi + 1] = sg / 9;
    blur[bi + 2] = sb / 9;
  }
}

// 电影级 S-Curve 对比度映射（压深暗部墨线与阴影立体感，保留柔和暖高光）
function filmicContrast(norm) {
  // 去雾黑位下沉 (Dehaze black point)
  const dehazed = Math.max(0, Math.min(1, (norm - 0.055) / 0.925));
  // 平滑 S 曲线
  const s = dehazed * dehazed * (3 - 2 * dehazed);
  return dehazed * 0.42 + s * 0.58;
}

for (let y = 0; y < height; y++) {
  const ny = y / height;
  for (let x = 0; x < width; x++) {
    const nx = x / width;
    const i = (y * width + x) * 4;
    const bi = (y * width + x) * 3;

    // 锐化手绘墨线与砖石木纹细节 (amount = 0.52)
    let r = srcCopy[i] + (srcCopy[i] - blur[bi]) * 0.52;
    let g = srcCopy[i + 1] + (srcCopy[i + 1] - blur[bi + 1]) * 0.52;
    let b = srcCopy[i + 2] + (srcCopy[i + 2] - blur[bi + 2]) * 0.52;

    // 转入 [0,1] 执行去雾 + S-Curve 立体纵深重塑
    let nr = filmicContrast(Math.max(0, Math.min(1, r / 255)));
    let ng = filmicContrast(Math.max(0, Math.min(1, g / 255)));
    let nb = filmicContrast(Math.max(0, Math.min(1, b / 255)));

    // 提升吉卜力水粉色彩饱和度 (+30%)，让青绿山水与碧蓝溪水更明快鲜亮
    const lum = nr * 0.299 + ng * 0.587 + nb * 0.114;
    const satBoost = 1.30;
    nr = lum + (nr - lum) * satBoost;
    ng = lum + (ng - lum) * satBoost;
    nb = lum + (nb - lum) * satBoost;

    // 2.5D 空气透视与戏剧性冷暖阳光分层：
    // - 左上至中心暖金阳光斜射受光提亮
    const sunDist = Math.hypot((nx - 0.36) * 0.9, (ny - 0.38) * 1.1);
    const sunBeam = Math.max(0, 1 - sunDist * 1.15);
    nr += sunBeam * 0.045;
    ng += sunBeam * 0.028;
    nb -= sunBeam * 0.012;

    // - 远景高空天穹微添清透碧色，近景溪谷底部压稳暖棕暗部托底（制造上轻下重的微缩沙盘立体稳重感）
    if (ny < 0.28) {
      const skyT = (0.28 - ny) / 0.28;
      nb += skyT * 0.032;
      ng += skyT * 0.012;
    } else if (ny > 0.68) {
      const fgT = (ny - 0.68) / 0.32;
      const shadowMask = Math.max(0, 1 - lum * 1.25);
      nr *= 1 - fgT * 0.08 * shadowMask;
      ng *= 1 - fgT * 0.1 * shadowMask;
      nb *= 1 - fgT * 0.14 * shadowMask;
    }

    // 柔和画框立体暗角 (Vignette)，强化纵深聚焦感
    const edgeDist = Math.hypot((nx - 0.5) * 1.9, (ny - 0.48) * 1.75);
    if (edgeDist > 0.72) {
      const vig = Math.min(0.16, (edgeDist - 0.72) * 0.26);
      nr *= 1 - vig * 0.85;
      ng *= 1 - vig * 0.9;
      nb *= 1 - vig;
    }

    data[i] = clampByte(nr * 255);
    data[i + 1] = clampByte(ng * 255);
    data[i + 2] = clampByte(nb * 255);
    data[i + 3] = 255;
  }
}

fs.writeFileSync(tmpOut, encodePng({ width, height, data }));
// 输出高清 85% 质量 JPEG (严格保持原画 768x1376 零变形比例！)
execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '85', tmpOut, '--out', OUT_JPG], {
  stdio: 'ignore'
});

let darkPx = 0, satSum = 0;
const total = width * height;
for (let p = 0; p < total * 4; p += 4) {
  const r = data[p], g = data[p + 1], b = data[p + 2];
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  satSum += mx > 0 ? (mx - mn) / mx : 0;
  if ((r * 299 + g * 587 + b * 114) / 1000 < 80) darkPx++;
}

console.log(
  `[OK] Enhanced 2.5D world-map.jpg (${width}x${height}, ${Math.round(
    fs.statSync(OUT_JPG).size / 1024
  )} KB): avgSat=${(satSum / total).toFixed(3)} (was 0.252), shadowDepth=${(
    (darkPx / total) *
    100
  ).toFixed(1)}% (was 4.8%).`
);
