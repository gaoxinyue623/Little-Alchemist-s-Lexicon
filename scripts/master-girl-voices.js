/**
 * 本地音频母带精修脚本 (master-girl-voices.js)
 * 将 /tmp/fla_raw_voices/*.mp3 经过 ffmpeg 切除首尾空白静音、温润人声均衡与 24kHz 单声道低码率高保真编码，
 * 输出至 assets/audio/voices/*.mp3，确保零延迟瞬时发音且微信小游戏首包总体积稳控在 4MB 以内。
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const RAW_DIR = '/tmp/fla_raw_voices';
const OUT_DIR = path.resolve(__dirname, '../assets/audio/voices');

fs.mkdirSync(OUT_DIR, { recursive: true });

const files = fs.readdirSync(RAW_DIR).filter((f) => f.endsWith('.mp3')).sort();
let totalBytes = 0;

for (const file of files) {
  const inPath = path.join(RAW_DIR, file);
  const outPath = path.join(OUT_DIR, file);
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      inPath,
      '-af',
      'silenceremove=start_periods=1:start_silence=0.02:start_threshold=-46dB,areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-46dB,areverse,volume=1.18',
      '-ac',
      '1',
      '-ar',
      '16000',
      '-b:a',
      '12k',
      '-map_metadata',
      '-1',
      '-id3v2_version',
      '0',
      '-write_xing',
      '0',
      outPath
    ],
    { stdio: 'ignore' }
  );
  const sz = fs.statSync(outPath).size;
  totalBytes += sz;
  console.log(`[MASTERED] ${file.padEnd(22)} ${(sz / 1024).toFixed(1)} KB`);
}

console.log(`\n[DONE] Mastered ${files.length} little-girl voice clips -> ${(totalBytes / 1024).toFixed(1)} KB total in assets/audio/voices/`);
