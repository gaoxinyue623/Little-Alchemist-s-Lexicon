/**
 * 全景大世界 + 八大科目专属闯关地图 + 八大科目专属战斗舞台高清精修与体积优化管线 (scripts/master-region-maps.js)
 * - 统一输出 17 张完全独立、零复用的唯美厚涂幻想原画至 assets/art/
 * - 严格锁定 world-map.jpg 为 768x1376 像素纵横比，确保全设备 1:1 零畸变摄像机视口
 * - 自动控制 JPEG 质量令 assets/art 总体积保持在 ~1.75MB 左右，确保微信小游戏整包 < 4096 KB
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { decodePng, encodePng } = require('./pngCodec');

const ROOT = path.resolve(__dirname, '..');
const ART_DIR = path.join(ROOT, 'assets/art');
const BRAIN = '/Users/gaoxinyue/.gemini/antigravity/brain/ea58406e-21a2-4c40-b4c2-338a2b44d7e2';

const JOBS = [
  // 1. 全景八大地标大世界沙盘 (严格锁定 768x1376)
  {
    name: 'world-map',
    out: path.join(ART_DIR, 'world-map.jpg'),
    src: path.join(BRAIN, 'world_map_painterly_1797304191119.jpg'),
    exactW: 768,
    exactH: 1376,
    jpegQuality: 67,
    sat: 1.08,
    bloom: 0.14
  },
  // 2. 八大科目各自完全独立的竖版闯关地图
  {
    name: 'map-english',
    out: path.join(ART_DIR, 'map-english.jpg'),
    src: path.join(BRAIN, 'map_english_1797304120399.jpg'),
    maxDim: 928,
    jpegQuality: 61,
    sat: 1.08,
    bloom: 0.16
  },
  {
    name: 'map-math',
    out: path.join(ART_DIR, 'map-math.jpg'),
    src: path.join(BRAIN, 'map_math_painterly_1797304204003.jpg'),
    maxDim: 928,
    jpegQuality: 61,
    sat: 1.07,
    bloom: 0.12
  },
  {
    name: 'map-general',
    out: path.join(ART_DIR, 'map-general.jpg'),
    src: path.join(BRAIN, 'map_general_1797304082701.jpg'),
    maxDim: 928,
    jpegQuality: 61,
    sat: 1.08,
    bloom: 0.13
  },
  {
    name: 'map-life',
    out: path.join(ART_DIR, 'map-life.jpg'),
    src: path.join(BRAIN, 'map_life_1797304126641.jpg'),
    maxDim: 928,
    jpegQuality: 61,
    sat: 1.08,
    bloom: 0.13
  },
  {
    name: 'map-science',
    out: path.join(ART_DIR, 'map-science.jpg'),
    src: path.join(BRAIN, 'map_science_1797304198789.jpg'),
    maxDim: 928,
    jpegQuality: 61,
    sat: 1.09,
    bloom: 0.14
  },
  {
    name: 'map-logic',
    out: path.join(ART_DIR, 'map-logic.jpg'),
    src: path.join(BRAIN, 'map_logic_1797304166828.jpg'),
    maxDim: 928,
    jpegQuality: 61,
    sat: 1.08,
    bloom: 0.13
  },
  {
    name: 'map-art',
    out: path.join(ART_DIR, 'map-art.jpg'),
    src: path.join(BRAIN, 'map_art_1797304183616.jpg'),
    maxDim: 928,
    jpegQuality: 61,
    sat: 1.09,
    bloom: 0.15
  },
  {
    name: 'map-all',
    out: path.join(ART_DIR, 'map-all.jpg'),
    src: path.join(BRAIN, 'map_all_1797304204008.jpg'),
    maxDim: 928,
    jpegQuality: 61,
    sat: 1.10,
    bloom: 0.15
  },
  // 3. 八大科目各自完全独立的横版战斗/试炼舞台
  {
    name: 'stage-english',
    out: path.join(ART_DIR, 'stage-english.jpg'),
    src: path.join(BRAIN, 'stage_english_1797304305391.jpg'),
    maxDim: 736,
    jpegQuality: 61,
    sat: 1.08,
    bloom: 0.14
  },
  {
    name: 'stage-math',
    out: path.join(ART_DIR, 'stage-math.jpg'),
    src: path.join(BRAIN, 'stage_math_1797304315471.jpg'),
    maxDim: 736,
    jpegQuality: 61,
    sat: 1.07,
    bloom: 0.13
  },
  {
    name: 'stage-general',
    out: path.join(ART_DIR, 'stage-general.jpg'),
    src: path.join(BRAIN, 'stage_general_1797304336546.jpg'),
    maxDim: 736,
    jpegQuality: 61,
    sat: 1.08,
    bloom: 0.13
  },
  {
    name: 'stage-life',
    out: path.join(ART_DIR, 'stage-life.jpg'),
    src: path.join(BRAIN, 'stage_life_1797304817680.jpg'),
    maxDim: 736,
    jpegQuality: 61,
    sat: 1.08,
    bloom: 0.13
  },
  {
    name: 'stage-science',
    out: path.join(ART_DIR, 'stage-science.jpg'),
    src: path.join(BRAIN, 'stage_science_1797304313128.jpg'),
    maxDim: 736,
    jpegQuality: 61,
    sat: 1.09,
    bloom: 0.14
  },
  {
    name: 'stage-logic',
    out: path.join(ART_DIR, 'stage-logic.jpg'),
    src: path.join(BRAIN, 'stage_logic_1797304838392.jpg'),
    maxDim: 736,
    jpegQuality: 61,
    sat: 1.08,
    bloom: 0.13
  },
  {
    name: 'stage-art',
    out: path.join(ART_DIR, 'stage-art.jpg'),
    src: path.join(BRAIN, 'stage_art_1797304853297.jpg'),
    maxDim: 736,
    jpegQuality: 61,
    sat: 1.09,
    bloom: 0.15
  },
  {
    name: 'stage-all',
    out: path.join(ART_DIR, 'stage-all.jpg'),
    src: path.join(BRAIN, 'stage_all_1797304879497.jpg'),
    maxDim: 736,
    jpegQuality: 61,
    sat: 1.10,
    bloom: 0.15
  }
];

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

// 清理已废弃的旧版共用战斗背景，避免占用微信小游戏 4MB 包体空间
for (const legacy of ['bamboo-stage.jpg', 'sky-stage.jpg', 'workshop-stage.jpg']) {
  const lp = path.join(ART_DIR, legacy);
  if (fs.existsSync(lp)) fs.rmSync(lp, { force: true });
}

let totalKB = 0;

for (const job of JOBS) {
  if (!fs.existsSync(job.src)) {
    throw new Error(`Missing source art for ${job.name}: ${job.src}`);
  }
  const tmpIn = `/tmp/_rmap_${job.name}_in.png`;
  const tmpOut = `/tmp/_rmap_${job.name}_out.png`;

  if (job.exactW && job.exactH) {
    execFileSync('sips', ['-z', String(job.exactH), String(job.exactW), '-s', 'format', 'png', job.src, '--out', tmpIn], {
      stdio: 'ignore'
    });
  } else {
    execFileSync('sips', ['-Z', String(job.maxDim), '-s', 'format', 'png', job.src, '--out', tmpIn], {
      stdio: 'ignore'
    });
  }

  const img = decodePng(tmpIn);
  const { width, height, data } = img;
  const copy = new Uint8Array(data);
  const blur = new Float32Array(width * height * 3);

  // 3x3 柔和邻域平滑采样，用于构建唯美厚涂柔光泛光 (Soft Volumetric Bloom) 并软化硬折边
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

      // 柔化极暗黑线像素并叠加梦幻高光泛光，强化《光·遇》/迪士尼厚涂空气感
      let r = copy[i] / 255;
      let g = copy[i + 1] / 255;
      let b = copy[i + 2] / 255;
      const br = blur[bi] / 255;
      const bg = blur[bi + 1] / 255;
      const bb = blur[bi + 2] / 255;

      const lum = r * 0.299 + g * 0.587 + b * 0.114;
      const blum = br * 0.299 + bg * 0.587 + bb * 0.114;

      // 若局部出现偏深暗边，向周围暖色柔和过渡，彻底消除生硬黑边感
      if (blum - lum > 0.08) {
        const lift = Math.min(0.52, (blum - lum) * 1.35);
        r = r * (1 - lift) + br * lift;
        g = g * (1 - lift) + bg * lift;
        b = b * (1 - lift) + bb * lift;
      }

      // 高光区域柔光弥散 (Soft Screen Bloom)
      if (blum > 0.52) {
        const glowW = (blum - 0.52) * job.bloom;
        r = 1 - (1 - r) * (1 - br * glowW);
        g = 1 - (1 - g) * (1 - bg * glowW);
        b = 1 - (1 - b) * (1 - bb * glowW);
      }

      const nLum = r * 0.299 + g * 0.587 + b * 0.114;
      r = nLum + (r - nLum) * job.sat;
      g = nLum + (g - nLum) * job.sat;
      b = nLum + (b - nLum) * job.sat;

      // 极轻微电影感边缘呼吸聚光
      const dx = nx - 0.5;
      const dy = ny - 0.5;
      const vig = 1 - Math.min(0.08, (dx * dx + dy * dy) * 0.18);

      data[i] = clampByte(r * vig * 255);
      data[i + 1] = clampByte(g * vig * 255);
      data[i + 2] = clampByte(b * vig * 255);
    }
  }

  fs.writeFileSync(tmpOut, encodePng({ width, height, data }));
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(job.jpegQuality), tmpOut, '--out', job.out], {
    stdio: 'ignore'
  });

  fs.rmSync(tmpIn, { force: true });
  fs.rmSync(tmpOut, { force: true });
  const kb = Math.round(fs.statSync(job.out).size / 1024);
  totalKB += kb;
  console.log(`[OK] Mastered ${job.name} -> ${path.relative(ROOT, job.out)} (${width}x${height}, ${kb} KB)`);
}

console.log(`[DONE] Total 17 mastered environment artworks size: ${totalKB} KB`);
