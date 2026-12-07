/**
 * 零依赖 H5 开发服务器与独立静态站点打包工具
 * - 本地预览：node serve-h5.js  (或 npm run dev:h5)
 * - 独立打包：node serve-h5.js --build  (或 npm run build:h5 -> 输出到 dist-h5/)
 */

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
  '.svg': 'image/svg+xml'
};

function copyDir(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir)) {
    const srcPath = path.join(srcDir, entry);
    const destPath = path.join(destDir, entry);
    if (fs.statSync(srcPath).isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function buildStandaloneH5() {
  const outDir = path.join(ROOT, 'dist-h5');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  // 复制共享核心题库、引擎与手绘美术资源
  copyDir(path.join(ROOT, 'data'), path.join(outDir, 'data'));
  copyDir(path.join(ROOT, 'utils'), path.join(outDir, 'utils'));
  copyDir(path.join(ROOT, 'assets'), path.join(outDir, 'assets'));

  // 复制 H5 静态资源并把 ../data、../utils、../assets 引用改写为当前目录 ./
  fs.copyFileSync(path.join(ROOT, 'h5/styles.css'), path.join(outDir, 'styles.css'));
  fs.copyFileSync(path.join(ROOT, 'h5/app.js'), path.join(outDir, 'app.js'));

  const rawHtml = fs.readFileSync(path.join(ROOT, 'h5/index.html'), 'utf8');
  const distHtml = rawHtml
    .replace(/\.\.\/data\//g, './data/')
    .replace(/\.\.\/utils\//g, './utils/')
    .replace(/\.\.\/assets/g, './assets');
  fs.writeFileSync(path.join(outDir, 'index.html'), distHtml, 'utf8');

  console.log('[OK] 独立 H5 站点已打包至:', outDir);
}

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
    if (urlPath === '/' || urlPath === '/h5' || urlPath === '/h5/') {
      res.writeHead(302, { Location: '/h5/index.html' });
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

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      startDevServer(port + 1);
    } else {
      throw err;
    }
  });

  server.listen(port, '0.0.0.0', () => {
    const lan = getLanIp();
    console.log('\n[H5] 小法师炼词记 H5 预览服务已启动:');
    console.log(`   本地访问:   http://localhost:${port}/h5/index.html`);
    if (lan) {
      console.log(`   手机局域网: http://${lan}:${port}/h5/index.html`);
    }
    console.log('   按 Ctrl+C 停止服务\n');
  });
}

if (process.argv.includes('--build')) {
  buildStandaloneH5();
} else {
  startDevServer();
}
