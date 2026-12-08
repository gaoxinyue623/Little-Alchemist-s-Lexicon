/**
 * 四大秘境专属主题地图高清精修与微信小游戏体积优化管线 (scripts/master-region-maps.js)
 * 为四个秘境生成各自独立的高清 2.5D 主题地图：
 * - assets/art/map-english.jpg : 语灵溪谷（2.5D 等距手绘溪畔灯笼木屋与晶石山径原画）
 * - assets/art/map-math.jpg    : 数理浮岛（2.5D 等距手绘云海六重浮空几何石岛原画）
 * - assets/art/map-general.jpg : 云梦竹林（青绿山水翡翠竹海高反差锐化精修）
 * - assets/art/map-all.jpg     : 万象星坛（独立等距三界圣殿精修为星辉暮金观星圣地）
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { decodePng, encodePng } = require('./pngCodec');

const ROOT = path.resolve(__dirname, '..');
const BRAIN = '/Users/gaoxinyue/.gemini/antigravity/brain/e5614394-6928-4956-86db-b403d4b80e99';

const JOBS = [
  {
    name: 'english',
    out: path.join(ROOT, 'assets/art/map-english.jpg'),
    src: path.join(BRAIN, 'whispering_creek_valley_map_v2_1796710641121.jpg'),
    maxDim: 1120,
    sharpen: 0.38,
    sat: 1.14,
    grade: (r, g, b, nx, ny) => [r * 1.03, g * 1.01, b * 0.96]
  },
  {
    name: 'math',
    out: path.join(ROOT, 'assets/art/map-math.jpg'),
    src: path.join(BRAIN, 'floating_geometry_islands_map_1796710698381.jpg'),
    maxDim: 1120,
    sharpen: 0.40,
    sat: 1.15,
    grade: (r, g, b, nx, ny) => [r * 0.99, g * 1.02, b * 1.05]
  },
  {
    name: 'general',
    out: path.join(ROOT, 'assets/art/map-general.jpg'),
    src: path.join(BRAIN, 'bamboo_forest_stage_1796693348358.jpg'),
    maxDim: 1080,
    sharpen: 0.45,
    sat: 1.22,
    grade: (r, g, b, nx, ny) => [r * 0.97 + (1 - ny) * 0.03, g * 1.05, b * 0.96]
  },
  {
    name: 'all',
    out: path.join(ROOT, 'assets/art/map-all.jpg'),
    src: path.join(BRAIN, 'floating_geometry_islands_map_1796710698381.jpg'),
    maxDim: 1120,
    sharpen: 0.42,
    sat: 1.20,
    grade: (r, g, b, nx, ny) => {
      // 暮金星辉浮空圣殿调色：上方清透星夜靛蓝，中下保留暖金圣殿高光
      const nightMix = 0.28 + (1 - ny) * 0.24;
      const nr = r * (1 - nightMix * 0.48) + 0.07 * nightMix;
      const ng = g * (1 - nightMix * 0.40) + 0.09 * nightMix;
      const nb = b * (1 - nightMix * 0.10) + 0.26 * nightMix;
      return [nr, ng, nb];
    }
  }
];

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function filmic(v) {
  const d = Math.max(0, Math.min(1, (v - 0.03) / 0.95));
  const s = d * d * (3 - 2 * d);
  return d * 0.55 + s * 0.45;
}

for (const job of JOBS) {
  if (!fs.existsSync(job.src)) {
    throw new Error(`Missing source art for ${job.name}: ${job.src}`);
  }
  const tmpIn = `/tmp/_rmap_${job.name}_in.png`;
  const tmpOut = `/tmp/_rmap_${job.name}_out.png`;

  execFileSync('sips', ['-Z', String(job.maxDim), '-s', 'format', 'png', job.src, '--out', tmpIn], {
    stdio: 'ignore'
  });

  const img = decodePng(tmpIn);
  const { width, height, data } = img;
  const copy = new Uint8Array(data);
  const blur = new Float32Array(width * height * 3);

  for (let y = 0; y < height; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(height - 1, y + 1);
    for (let x = 0; x < width; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(width - 1, x + 1);
      let sr = 0, sg = 0, sb = 0;
      const pts = [
        [xm, ym], [x, ym], [xp, ym],
        [xm, y],  [x, y],  [xp, y],
        [xm, yp], [x, yp], [xp, yp]
      ];
      for (let k = 0; k < 9; k++) {
        const idx = (pts[k][1] * width + pts[k][0]) * 4;
        sr += copy[idx];
        sg += copy[idx + 1];
        sb += copy[idx + 2];
      }
      const bi = (y * width + x) * 3;
      blur[bi] = sr / 9;
      blur[bi + 1] = sg / 9;
      blur[bi + 2] = sb / 9;
    }
  }

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const i = (y * width + x) * 4;
      const bi = (y * width + x) * 3;

      let r = copy[i] + (copy[i] - blur[bi]) * job.sharpen;
      let g = copy[i + 1] + (copy[i + 1] - blur[bi + 1]) * job.sharpen;
      let b = copy[i + 2] + (copy[i + 2] - blur[bi + 2]) * job.sharpen;

      let nr = filmic(Math.max(0, Math.min(1, r / 255)));
      let ng = filmic(Math.max(0, Math.min(1, g / 255)));
      let nb = filmic(Math.max(0, Math.min(1, b / 255)));

      const lum = nr * 0.299 + ng * 0.587 + nb * 0.114;
      nr = lum + (nr - lum) * job.sat;
      ng = lum + (ng - lum) * job.sat;
      nb = lum + (nb - lum) * job.sat;

      [nr, ng, nb] = job.grade(nr, ng, nb, nx, ny);

      // 柔和四周暗角聚拢中心路线视觉焦点
      const dx = nx - 0.5;
      const dy = ny - 0.5;
      const vig = 1 - Math.min(0.16, (dx * dx + dy * dy) * 0.38);

      data[i] = clampByte(nr * vig * 255);
      data[i + 1] = clampByte(ng * vig * 255);
      data[i + 2] = clampByte(nb * vig * 255);
    }
  }

  fs.writeFileSync(tmpOut, encodePng({ width, height, data }));
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', tmpOut, '--out', job.out], {
    stdio: 'ignore'
  });

  fs.rmSync(tmpIn, { force: true });
  fs.rmSync(tmpOut, { force: true });
  const kb = Math.round(fs.statSync(job.out).size / 1024);
  console.log(`[OK] Mastered ${job.name} -> ${path.relative(ROOT, job.out)} (${width}x${height}, ${kb} KB)`);
}
