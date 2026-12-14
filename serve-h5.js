/**
 * 零依赖 H5 60fps 动态游戏本地开发服务器与打包入口
 * - 本地预览：node serve-h5.js  (或 npm run dev:h5)
 * - 双端打包：node serve-h5.js --build
 */
const crypto = require('crypto');
const { execFile, execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const ROOT = __dirname;
const TTS_CACHE_DIR = path.join(os.tmpdir(), 'fla-girl-voice-cache-v1');
const ttsInFlight = new Map();

const EDGE_TTS_CANDIDATES = [
  'edge-tts',
  '/Library/Frameworks/Python.framework/Versions/3.10/bin/edge-tts',
  '/Library/Frameworks/Python.framework/Versions/3.11/bin/edge-tts',
  '/Library/Frameworks/Python.framework/Versions/3.12/bin/edge-tts',
  '/opt/homebrew/bin/edge-tts',
  '/usr/local/bin/edge-tts'
];

function resolveEdgeTtsBin() {
  for (const bin of EDGE_TTS_CANDIDATES) {
    if (bin === 'edge-tts') continue;
    if (fs.existsSync(bin)) return bin;
  }
  return 'edge-tts';
}

const EDGE_TTS_BIN = resolveEdgeTtsBin();

function synthesizeNeuralGirlMp3(text, lang = 'zh') {
  fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
  const isEn = lang === 'en';
  const voice = isEn ? 'en-US-AnaNeural' : 'zh-CN-XiaoyiNeural';
  const rate = isEn ? '-6%' : '-2%';
  const pitch = isEn ? '+2Hz' : '+6Hz';
  const hash = crypto.createHash('sha1').update(`${voice}|${rate}|${pitch}|${text}`).digest('hex');
  const outPath = path.join(TTS_CACHE_DIR, `${hash}.mp3`);

  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 200) {
    return Promise.resolve(outPath);
  }
  if (ttsInFlight.has(hash)) {
    return ttsInFlight.get(hash);
  }

  const job = new Promise((resolve, reject) => {
    execFile(
      EDGE_TTS_BIN,
      ['--voice', voice, `--rate=${rate}`, `--pitch=${pitch}`, '--text', text, '--write-media', outPath],
      { timeout: 9000 },
      (err) => {
        ttsInFlight.delete(hash);
        if (err || !fs.existsSync(outPath) || fs.statSync(outPath).size < 150) {
          reject(err || new Error('TTS synthesis empty'));
          return;
        }
        resolve(outPath);
      }
    );
  });
  ttsInFlight.set(hash, job);
  return job;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg'
};

function getLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

function startDevServer(port = Number(process.env.PORT) || 5173) {
  const server = http.createServer((req, res) => {
    const parsedUrl = new URL(req.url || '/', 'http://localhost');
    const urlPath = decodeURIComponent(parsedUrl.pathname);

    // 实时高拟真小女孩神经网络语音流接口（中文：晓伊童声 / 英文：安娜童声，带本地磁盘秒级缓存）
    if (urlPath === '/api/tts') {
      const lang = parsedUrl.searchParams.get('lang') === 'en' ? 'en' : 'zh';
      const rawText = String(parsedUrl.searchParams.get('text') || '').trim().slice(0, 220);
      if (!rawText) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Missing text');
        return;
      }
      synthesizeNeuralGirlMp3(rawText, lang)
        .then((mp3Path) => {
          const stat = fs.statSync(mp3Path);
          res.writeHead(200, {
            'Content-Type': 'audio/mpeg',
            'Content-Length': stat.size,
            'Cache-Control': 'public, max-age=86400'
          });
          fs.createReadStream(mp3Path).pipe(res);
        })
        .catch(() => {
          res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Neural TTS unavailable');
        });
      return;
    }

    if (urlPath === '/' || urlPath === '/h5' || urlPath === '/h5/' || urlPath === '/web' || urlPath === '/web/') {
      res.writeHead(302, { Location: '/web/index.html' });
      res.end();
      return;
    }

    const safeRel = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
    const filePath = path.join(ROOT, safeRel);
    if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(filePath).pipe(res);
  });

  server.listen(port, '0.0.0.0', () => {
    const lan = getLanIp();
    console.log('\n================================================');
    console.log('  小法师炼词记 (60fps 动态 2D 引擎) H5 预览已启动');
    console.log(`  本机访问:   http://localhost:${port}/web/index.html`);
    if (lan) {
      console.log(`  手机局域网: http://${lan}:${port}/web/index.html`);
    }
    console.log('================================================\n');
  });
}

if (process.argv.includes('--build')) {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-all.js')], { stdio: 'inherit' });
} else {
  startDevServer();
}
