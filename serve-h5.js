/**
 * 零依赖 H5 60fps 动态游戏本地开发服务器与打包入口
 * - 本地预览：node serve-h5.js  (或 npm run dev:h5)
 * - 双端打包：node serve-h5.js --build
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav'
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
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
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
