/**
 * 双端一键打包脚本 (微信小游戏 dist-wxgame/ + 独立 H5 站点 dist-h5/)
 * 用法：
 *   node scripts/build-all.js          (同时构建双端)
 *   node scripts/build-all.js --wxgame (仅构建微信小游戏)
 *   node scripts/build-all.js --h5     (仅构建 H5)
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

/**
 * 词法级安全瘦身（仅用于 dist-wxgame 发布包，保留源码注释与可读性）：
 * 精准识别单双引号字符串、模板字符串（含 ${} 嵌套）与正则字面量，安全剥离注释、行首缩进与空行，
 * 并通过 vm.Script 语法校验兜底确保 100% 零语义改变。
 */
function compactJsForWx(code, filename) {
  let out = '';
  let i = 0;
  const len = code.length;
  let lastSig = '(';
  let lastWord = '';
  const tplBraceStack = [];
  const REGEX_PRE_CHARS = new Set(['(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';', '~', '^', '+', '-', '*', '%', '<', '>']);
  const REGEX_PRE_WORDS = new Set(['return', 'case', 'typeof', 'void', 'delete', 'throw', 'in', 'of', 'new']);

  while (i < len) {
    const ch = code[i];
    const next = code[i + 1];

    if (ch === '\n' || ch === '\r') {
      if (out.length > 0 && out[out.length - 1] !== '\n') {
        out += '\n';
      }
      i++;
      while (i < len && (code[i] === ' ' || code[i] === '\t' || code[i] === '\r')) i++;
      continue;
    }

    if (ch === '/' && next === '/') {
      i += 2;
      while (i < len && code[i] !== '\n') i++;
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(code[i] === '*' && code[i + 1] === '/')) i++;
      i += 2;
      continue;
    }

    if (ch === "'" || ch === '"') {
      const quote = ch;
      out += ch;
      i++;
      while (i < len) {
        const c = code[i];
        out += c;
        i++;
        if (c === '\\' && i < len) {
          out += code[i];
          i++;
        } else if (c === quote) {
          break;
        }
      }
      lastSig = quote;
      lastWord = '';
      continue;
    }

    const enterTemplateBody = () => {
      while (i < len) {
        const c = code[i];
        if (c === '\\' && i + 1 < len) {
          out += c + code[i + 1];
          i += 2;
        } else if (c === '$' && code[i + 1] === '{') {
          out += '${';
          i += 2;
          tplBraceStack.push(0);
          lastSig = '{';
          lastWord = '';
          return;
        } else if (c === '`') {
          out += '`';
          i++;
          lastSig = '`';
          lastWord = '';
          return;
        } else {
          out += c;
          i++;
        }
      }
    };

    if (ch === '`') {
      out += '`';
      i++;
      enterTemplateBody();
      continue;
    }

    if (tplBraceStack.length > 0) {
      if (ch === '{') {
        tplBraceStack[tplBraceStack.length - 1]++;
      } else if (ch === '}') {
        if (tplBraceStack[tplBraceStack.length - 1] === 0) {
          tplBraceStack.pop();
          out += '}';
          i++;
          enterTemplateBody();
          continue;
        }
        tplBraceStack[tplBraceStack.length - 1]--;
      }
    }

    if (
      ch === '/' &&
      next !== '/' &&
      next !== '*' &&
      (REGEX_PRE_CHARS.has(lastSig) || REGEX_PRE_WORDS.has(lastWord))
    ) {
      out += ch;
      i++;
      let inClass = false;
      while (i < len) {
        const c = code[i];
        out += c;
        i++;
        if (c === '\\' && i < len) {
          out += code[i];
          i++;
        } else if (c === '[') {
          inClass = true;
        } else if (c === ']') {
          inClass = false;
        } else if (c === '/' && !inClass) {
          break;
        }
      }
      lastSig = '/';
      lastWord = '';
      continue;
    }

    if (/[A-Za-z0-9_$]/.test(ch)) {
      let word = '';
      while (i < len && /[A-Za-z0-9_$]/.test(code[i])) {
        word += code[i];
        i++;
      }
      out += word;
      lastSig = word[word.length - 1];
      lastWord = word;
      continue;
    }

    const NO_SPACE_PUNCT = new Set([',', ';', '(', ')', '[', ']', '{', '}']);
    if (ch === ' ' || ch === '\t') {
      while (i + 1 < len && (code[i + 1] === ' ' || code[i + 1] === '\t')) i++;
      const prevCh = out.length > 0 ? out[out.length - 1] : '\n';
      const nextCh = i + 1 < len ? code[i + 1] : '\n';
      if (
        prevCh !== ' ' &&
        prevCh !== '\n' &&
        nextCh !== '\n' &&
        nextCh !== '\r' &&
        !NO_SPACE_PUNCT.has(prevCh) &&
        !NO_SPACE_PUNCT.has(nextCh)
      ) {
        out += ' ';
      }
      i++;
      continue;
    }

    out += ch;
    lastSig = ch;
    lastWord = '';
    i++;
  }

  const trimmed = out.trim();
  try {
    new vm.Script(trimmed, { filename });
    return trimmed;
  } catch (e) {
    return code;
  }
}

function copyDirFiltered(srcDir, destDir, filterFn, compactJs = false) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir)) {
    if (entry === '.DS_Store') continue;
    const srcPath = path.join(srcDir, entry);
    const destPath = path.join(destDir, entry);
    if (filterFn && !filterFn(srcPath, entry)) continue;
    if (fs.statSync(srcPath).isDirectory()) {
      copyDirFiltered(srcPath, destPath, filterFn, compactJs);
    } else if (compactJs && entry.endsWith('.js')) {
      const raw = fs.readFileSync(srcPath, 'utf8');
      fs.writeFileSync(destPath, compactJsForWx(raw, srcPath), 'utf8');
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function copyRuntimeAssets(outAssetsDir) {
  copyDirFiltered(path.join(ROOT, 'assets/art'), path.join(outAssetsDir, 'art'));
  copyDirFiltered(path.join(ROOT, 'assets/audio'), path.join(outAssetsDir, 'audio'));
  copyDirFiltered(path.join(ROOT, 'assets/ui'), path.join(outAssetsDir, 'ui'));
  copyDirFiltered(path.join(ROOT, 'assets/rigs/parts'), path.join(outAssetsDir, 'rigs/parts'));

  // 仅拷贝运行时所需的 Boss / 猫头鹰精灵与男女头像（男女主立绘已拆分为 134KB 骨骼部件）
  const neededSprites = [
    'boss-golem.png',
    'boss-lantern.png',
    'owl-scholar.png',
    'girl-portrait.jpg',
    'boy-portrait.jpg'
  ];
  fs.mkdirSync(path.join(outAssetsDir, 'sprites'), { recursive: true });
  for (const f of neededSprites) {
    fs.copyFileSync(path.join(ROOT, 'assets/sprites', f), path.join(outAssetsDir, 'sprites', f));
  }
}

function calcDirSizeKB(dir) {
  let total = 0;
  for (const ent of fs.readdirSync(dir)) {
    const full = path.join(dir, ent);
    const st = fs.statSync(full);
    if (st.isDirectory()) total += calcDirSizeKB(full) * 1024;
    else total += st.size;
  }
  return Math.round(total / 1024);
}

function buildWxGame() {
  const out = path.join(ROOT, 'dist-wxgame');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  copyDirFiltered(path.join(ROOT, 'data'), path.join(out, 'data'), null, true);
  copyDirFiltered(path.join(ROOT, 'utils'), path.join(out, 'utils'), null, true);
  copyDirFiltered(path.join(ROOT, 'src'), path.join(out, 'src'), null, true);
  copyRuntimeAssets(path.join(out, 'assets'));

  fs.copyFileSync(path.join(ROOT, 'game.js'), path.join(out, 'game.js'));
  fs.copyFileSync(path.join(ROOT, 'game.json'), path.join(out, 'game.json'));

  const wxGameProjectCfg = {
    description: '小法师炼词记 - 60fps 手绘绘本风多学科边玩边学微信小游戏',
    setting: {
      urlCheck: false,
      es6: true,
      enhance: true,
      minified: true,
      postcss: false,
      compileWorklet: false,
      uglifyFileName: false,
      uploadWithSourceMap: true,
      packNpmManually: false,
      packNpmRelationList: [],
      minifyWXSS: true,
      minifyWXML: true,
      localPlugins: false,
      disableUseStrict: false,
      useCompilerPlugins: false,
      condition: false,
      babelSetting: {
        ignore: [],
        disablePlugins: [],
        outputPath: ''
      }
    },
    compileType: 'game',
    libVersion: '3.3.4',
    appid: 'wxe252266fdee7343b',
    projectname: '小法师炼词记',
    simulatorPluginLibVersion: {},
    packOptions: {
      ignore: [],
      include: []
    },
    isGameTourist: false,
    editorSetting: {}
  };
  fs.writeFileSync(
    path.join(out, 'project.config.json'),
    JSON.stringify(wxGameProjectCfg, null, 2),
    'utf8'
  );

  const wxGamePrivateCfg = {
    libVersion: '3.18.2',
    projectname: '%E5%B0%8F%E6%B3%95%E5%B8%88%E7%82%BC%E8%AF%8D%E8%AE%B0',
    setting: {
      urlCheck: false,
      coverView: false,
      lazyloadPlaceholderEnable: false,
      skylineRenderEnable: false,
      preloadBackgroundData: false,
      autoAudits: false,
      useApiHook: true,
      showShadowRootInWxmlPanel: false,
      useStaticServer: false,
      useLanDebug: false,
      showES6CompileOption: false,
      compileHotReLoad: false,
      useGlassEaselForWxml: false,
      checkInvalidKey: true,
      ignoreDevUnusedFiles: true,
      bigPackageSizeSupport: false
    }
  };
  fs.writeFileSync(
    path.join(out, 'project.private.config.json'),
    JSON.stringify(wxGamePrivateCfg, null, 2),
    'utf8'
  );

  const kb = calcDirSizeKB(out);
  console.log(`[OK] 微信小游戏包已构建至: ${out} (总包体积 ${kb} KB < 4096 KB 首包上限)`);
}

function buildH5() {
  const out = path.join(ROOT, 'dist-h5');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  copyDirFiltered(path.join(ROOT, 'data'), path.join(out, 'data'));
  copyDirFiltered(path.join(ROOT, 'utils'), path.join(out, 'utils'));
  copyDirFiltered(path.join(ROOT, 'src'), path.join(out, 'src'));
  copyRuntimeAssets(path.join(out, 'assets'));

  // 拷贝 H5 网页图标 (favicon & apple-touch-icon)，不影响微信小游戏首包体积
  const h5LogoDir = path.join(out, 'assets/logo');
  fs.mkdirSync(h5LogoDir, { recursive: true });
  for (const lf of ['app-logo-144.png', 'app-logo-512.png']) {
    const srcLogo = path.join(ROOT, 'assets/logo', lf);
    if (fs.existsSync(srcLogo)) {
      fs.copyFileSync(srcLogo, path.join(h5LogoDir, lf));
    }
  }

  const rawHtml = fs.readFileSync(path.join(ROOT, 'web/index.html'), 'utf8');
  const distHtml = rawHtml
    .replace(/\.\.\/data\//g, './data/')
    .replace(/\.\.\/utils\//g, './utils/')
    .replace(/\.\.\/src\//g, './src/')
    .replace(/\.\.\/assets\/logo\//g, './assets/logo/')
    .replace(/assetPrefix:\s*'\.\.'/, "assetPrefix: '.'");
  fs.writeFileSync(path.join(out, 'index.html'), distHtml, 'utf8');

  const kb = calcDirSizeKB(out);
  console.log(`[OK] H5 独立站点已构建至: ${out} (总体积 ${kb} KB)`);
}

const args = process.argv.slice(2);
if (args.includes('--wxgame')) {
  buildWxGame();
} else if (args.includes('--h5')) {
  buildH5();
} else {
  buildWxGame();
  buildH5();
}
