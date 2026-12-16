/**
 * 双端全链路无头仿真校验套件 (WeChat Mini Game wx.* 真机环境模拟 + Browser H5 沙箱模拟)
 * 验证项：
 * 1. 全项目零 Emoji 审计
 * 2. 微信小游戏包体 (< 4096 KB) 与骨骼部件/UI纹理/音频完整性校验
 * 3. dist-wxgame/game.js 在模拟微信小游戏 wx.* 运行时中完整跑通 60fps 主循环：
 *    - 默认小女孩缔约创建 + wx.showKeyboard 改名
 *    - 大地图折线山径寻路跑动 (Walk 骨骼状态 + 尘土粒子)
 *    - 水墨吟唱战：蓄力挥杖 -> 杖顶发射追踪魔法弹 -> 命中 Boss 停顿震屏掉血 + 答错受挫后仰
 *    - 星盘共鸣阵：棱晶配对闪电光弧 + 魔力光球充能
 *    - 树屋炼金台：60fps 按住拖拽魔药瓶倾倒入坩埚 + 猫头鹰助教欢呼
 *    - 手札与学徒营地男女小法师实时骨骼切换
 * 4. web/index.html 与 dist-h5/index.html 在浏览器 VM 沙箱完整启动渲染校验
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

// ============ 1. 全项目零 Emoji 扫描 ============
const emojiRe = /\p{Extended_Pictographic}/u;
function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir)) {
    if (ent === '.DS_Store' || ent === '.git' || ent === 'node_modules') continue;
    const full = path.join(dir, ent);
    if (fs.statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const textFiles = walk(ROOT).filter((f) => /\.(js|json|html|css|md|wxml|wxss|svg)$/i.test(f));
for (const f of textFiles) {
  const txt = fs.readFileSync(f, 'utf8');
  const m = txt.match(emojiRe);
  assert(!m, `Forbidden emoji "${m && m[0]}" found in ${path.relative(ROOT, f)}`);
}
console.log(`[OK] Zero-Emoji audit passed across all ${textFiles.length} project files.`);

// ============ 2. 微信小游戏包体与核心资产校验 ============
const wxDir = path.join(ROOT, 'dist-wxgame');
assert(fs.existsSync(path.join(wxDir, 'game.js')), 'Missing dist-wxgame/game.js');
assert(fs.existsSync(path.join(wxDir, 'game.json')), 'Missing dist-wxgame/game.json');
const wxProj = JSON.parse(fs.readFileSync(path.join(wxDir, 'project.config.json'), 'utf8'));
assert(wxProj.compileType === 'game', 'Expected compileType === "game"');

const wxBytes = walk(wxDir).reduce((s, f) => s + fs.statSync(f).size, 0);
const wxKB = Math.round(wxBytes / 1024);
assert(wxKB < 4096, `WeChat Mini Game package exceeds 4MB: ${wxKB} KB`);
console.log(`[OK] dist-wxgame package verified: ${wxKB} KB (< 4096 KB WeChat Mini Game limit).`);

const requiredParts = [
  'assets/rigs/parts/girl_body.png',
  'assets/rigs/parts/girl_staff.png',
  'assets/rigs/parts/girl_wave.png',
  'assets/rigs/parts/girl_boot_l.png',
  'assets/rigs/parts/girl_boot_r.png',
  'assets/rigs/parts/girl_charm.png',
  'assets/rigs/parts/boy_body.png',
  'assets/rigs/parts/boy_staff.png',
  'assets/rigs/parts/boy_boot_l.png',
  'assets/rigs/parts/boy_boot_r.png',
  'assets/rigs/parts/boy_charm.png'
];
for (const rel of requiredParts) {
  const p = path.join(wxDir, rel);
  assert(fs.existsSync(p) && fs.statSync(p).size > 150, `Missing skeletal part: ${rel}`);
}
console.log(`[OK] All ${requiredParts.length} Boy & Girl articulated skeletal PNG parts verified.`);

// ============ Mock 2D Context ============
function createMockCtx() {
  let drawCalls = 0;
  const grad = { addColorStop() {} };
  return {
    get drawCalls() { return drawCalls; },
    save() {},
    restore() {},
    setTransform() {},
    transform() {},
    translate() {},
    rotate() {},
    scale() {},
    clearRect() {},
    fillRect() { drawCalls++; },
    strokeRect() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    arcTo() {},
    ellipse() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    rect() {},
    clip() {},
    fill() { drawCalls++; },
    stroke() { drawCalls++; },
    setLineDash() {},
    drawImage() { drawCalls++; },
    fillText() { drawCalls++; },
    strokeText() {},
    measureText(s) { return { width: String(s).length * 12 }; },
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; }
  };
}

// ============ 3. 微信小游戏运行时全场景 60fps 仿真 ============
function testWxMiniGameRuntime() {
  const mockCtx = createMockCtx();
  const mainCanvas = {
    width: 780,
    height: 1688,
    getContext: () => mockCtx
  };
  const kvStore = new Map();
  const touchHandlers = {};
  let rafCallback = null;
  let keyboardConfirmCb = null;

  const wxMock = {
    createCanvas: () => mainCanvas,
    getSystemInfoSync: () => ({
      windowWidth: 390,
      windowHeight: 844,
      pixelRatio: 2,
      safeArea: { top: 14, bottom: 830 }
    }),
    createImage: () => {
      const img = { width: 128, height: 128, onload: null, onerror: null };
      Object.defineProperty(img, 'src', {
        set(v) {
          const full = path.join(wxDir, v);
          assert(fs.existsSync(full), `WeChat Mini Game tried to load missing asset: ${v}`);
          if (img.onload) img.onload();
        }
      });
      return img;
    },
    createInnerAudioContext: () => {
      const a = { loop: false, volume: 1, play() {}, pause() {}, stop() {}, destroy() {}, onEnded() {}, onError() {} };
      Object.defineProperty(a, 'src', {
        set(v) {
          const full = path.join(wxDir, v);
          assert(fs.existsSync(full), `WeChat Mini Game tried to load missing audio: ${v}`);
        }
      });
      return a;
    },
    getStorageSync: (k) => kvStore.get(k),
    setStorageSync: (k, v) => kvStore.set(k, v),
    onTouchStart: (fn) => { touchHandlers.start = fn; },
    onTouchMove: (fn) => { touchHandlers.move = fn; },
    onTouchEnd: (fn) => { touchHandlers.end = fn; },
    onTouchCancel: (fn) => { touchHandlers.cancel = fn; },
    onShow: () => {},
    onHide: () => {},
    vibrateShort: () => {},
    onKeyboardConfirm: (fn) => { keyboardConfirmCb = fn; },
    offKeyboardConfirm: () => {},
    onKeyboardComplete: () => {},
    offKeyboardComplete: () => {},
    hideKeyboard: () => {},
    showKeyboard: () => {
      if (keyboardConfirmCb) keyboardConfirmCb({ value: '星露小法' });
    }
  };

  // 使用真实 require 在隔离上下文测试 dist-wxgame
  const savedGlobal = {
    wx: global.wx,
    GameGlobal: global.GameGlobal,
    requestAnimationFrame: global.requestAnimationFrame,
    FLA_MODULES: global.FLA_MODULES
  };

  global.wx = wxMock;
  global.GameGlobal = global;
  delete global.__MAIN_CANVAS__;
  delete global.FLA_MODULES;
  global.requestAnimationFrame = (cb) => {
    rafCallback = cb;
    return 1;
  };

  let liveApp = null;
  const stepFrames = (n) => {
    for (let i = 0; i < n; i++) {
      if (liveApp) {
        liveApp.tick(0.016, mockCtx);
      } else {
        assert(typeof rafCallback === 'function', 'RAF loop stopped unexpectedly');
        rafCallback();
      }
    }
  };

  const tapZone = (app, idPrefix) => {
    if (
      idPrefix.indexOf('mist') === -1 &&
      app.currentScene &&
      app.currentScene.mistVeilTimer > 0
    ) {
      app.currentScene.mistVeilTimer = 0;
      app.tick(0.016, mockCtx);
    }
    const z = app.hitZones.zones.find((item) => item.id === idPrefix || item.id.startsWith(idPrefix));
    assert(z, `HitZone "${idPrefix}" not found among: ${app.hitZones.zones.map((x) => x.id).join(', ')}`);
    const cx = z.x + z.w * 0.5;
    const cy = z.y + z.h * 0.5;
    touchHandlers.start({ touches: [{ clientX: cx, clientY: cy }] });
    touchHandlers.end({ changedTouches: [{ clientX: cx, clientY: cy }] });
  };

  try {
    // 拦截 GameApp 实例引用以便精细断言内部骨骼状态
    const gameAppMod = require(path.join(wxDir, 'src/core/gameApp.js'));
    const OrigGameApp = gameAppMod.GameApp;
    gameAppMod.GameApp = class extends OrigGameApp {
      constructor(opts) {
        super(opts);
        liveApp = this;
      }
    };

    require(path.join(wxDir, 'game.js'));
    assert(liveApp, 'GameApp did not instantiate in dist-wxgame/game.js');
    stepFrames(3);
    assert(mockCtx.drawCalls > 40, 'Canvas did not render frames');

    // (a) 校验首次进入默认打开缔约弹窗，默认选中图2小女孩，且提供四档年级选项（一二年级/三四年级/五六年级/初中）
    assert(liveApp.modals.activeModal === 'creator', 'Expected creator modal on first boot');
    assert(liveApp.modals.draftGender === 'girl', 'Expected default gender to be girl');
    const tierLabels = liveApp.storage.AGE_TIERS.map((t) => t.label);
    assert(
      tierLabels.join('|') === '一二年级|三四年级|五六年级|初中',
      `Expected 4 school grade bands, got: ${tierLabels.join('|')}`
    );
    for (const tid of ['junior', 'middle', 'upper', 'senior']) {
      assert(
        liveApp.hitZones.zones.some((z) => z.id === `draft-age-${tid}`),
        `Creator modal missing grade selector hitZone draft-age-${tid}`
      );
    }
    tapZone(liveApp, 'edit-nickname');
    assert(liveApp.modals.draftNickname === '星露小法', 'wx.showKeyboard nickname bridge failed');
    tapZone(liveApp, 'confirm-creator');
    stepFrames(2);
    assert(liveApp.modals.activeModal === null, 'Creator modal should close after confirm');

    // (b) 校验大地图平滑弧线御风飞行（点击云梦竹林 -> Fly 空中骨骼动画 + 3D 立体转身不扁平）
    const startX = liveApp.worldScene.mage.x;
    liveApp.worldScene.walkToSubject('general');
    assert(liveApp.worldScene.flightAnim !== null, 'Expected smooth curved flight animation');
    stepFrames(12);
    assert(liveApp.worldScene.mage.state === 'fly', 'Expected mage puppet in fly state');
    assert(Math.abs(liveApp.worldScene.mage.x - startX) > 5, 'Mage did not fly along curved sky arc');
    stepFrames(90);
    assert(liveApp.worldScene.mage.state === 'idle', 'Mage should land smoothly to idle upon reaching biome');

    // (c) 校验首页不再堆砌全部关卡入口 -> 踏入【云梦竹林】专属独立关卡地图 -> 启动 3-1 关卡
    assert(!liveApp.hitZones.zones.some((z) => z.id === 'mode-quiz'), 'Home hub should not expose all mode buttons directly');
    tapZone(liveApp, 'enter-region-map');
    stepFrames(3);
    assert(liveApp.currentSceneKey === 'region', 'Failed to enter dedicated RegionMapScene');
    assert(liveApp.regionScene.regionId === 'general', 'Expected general (云梦竹林) region map');
    assert(liveApp.regionScene.campaign.stages.length === 10, 'Expected 10 progressive stages per region');

    tapZone(liveApp, 'region-start-stage');
    stepFrames(3);
    assert(liveApp.currentSceneKey === 'quiz', 'Failed to enter InkBattleScene from RegionMapScene');
    const q0 = liveApp.quizScene.questions[0];
    assert(q0 && q0.prompt && q0.prompt.length > 3, 'Question prompt missing in InkBattleScene');
    const startBossHp = liveApp.quizScene.bossHp;
    tapZone(liveApp, `opt-${q0.answerIndex}`);
    assert(liveApp.quizScene.mage.state === 'cast', 'Expected mage in cast state on right answer');
    // 推进帧跨过 0.22s 挥杖发射点与 0.44s 飞弹飞行时间
    for (let i = 0; i < 65; i++) {
      liveApp.tick(0.016, mockCtx);
    }
    assert(liveApp.quizScene.bossHp === startBossHp - 1, 'Spell projectile did not damage Boss');
    tapZone(liveApp, 'quiz-next');
    liveApp.tick(0.016, mockCtx);
    // 测试答错受挫反馈
    const q1 = liveApp.quizScene.questions[1];
    const wrongIdx = (q1.answerIndex + 1) % q1.options.length;
    tapZone(liveApp, `opt-${wrongIdx}`);
    assert(liveApp.quizScene.mage.state === 'hit', 'Expected mage hit reaction on wrong answer');

    // 校验多元题型：闪电真伪辨识 (judge) + 情景秘卷填空 (cloze) + Boss 混合试炼 (boss_gauntlet) + 关卡递进解锁
    liveApp.startCampaignStage({ regionId: 'english', stageIndex: 4 });
    stepFrames(2);
    assert(liveApp.quizScene.questions[0].qType === 'judge', 'Stage 4 should serve judge (真伪辨识) questions');
    assert(liveApp.quizScene.questions[0].options.length === 2, 'Judge question should render 2 seals');

    liveApp.startCampaignStage({ regionId: 'math', stageIndex: 6 });
    stepFrames(2);
    assert(liveApp.quizScene.questions[0].qType === 'cloze', 'Stage 6 should serve cloze (情景填空) questions');

    liveApp.startCampaignStage({ regionId: 'english', stageIndex: 10 });
    stepFrames(2);
    const bossTypes = new Set(liveApp.quizScene.questions.map((q) => q.qType));
    assert(bossTypes.size >= 2, 'Stage 10 Boss gauntlet should mix multiple question types');
    assert(liveApp.quizScene.boss.kind === 'crystal_drake', 'Stage 10 Boss should use differentiated crystal_drake archetype');

    // 校验趣味互动：点击伴飞云朵精灵加时 + 蓄满3格释放【星辉奥义】必杀技
    const tBefore = liveApp.quizScene.timeLeft;
    tapZone(liveApp, 'battle-cloud-spirit');
    assert(liveApp.quizScene.timeLeft > tBefore, 'Tapping Cloud Spirit should grant +3s bonus time');
    liveApp.quizScene.manaCharge = 3;
    liveApp.tick(0.016, mockCtx);
    tapZone(liveApp, 'battle-ultimate');
    assert(liveApp.quizScene.doubleScoreNext === true, 'Ultimate skill should activate doubleScoreNext');

    // 校验连续重进同一秘境关卡不重样（防重复记忆 + 海量题库）
    const r1 = liveApp.gameEngine.getQuizRound({ subject: 'english', ageTier: 'junior', count: 5, questionStyle: 'choice' });
    const r2 = liveApp.gameEngine.getQuizRound({ subject: 'english', ageTier: 'junior', count: 5, questionStyle: 'choice' });
    const r1Ids = new Set(r1.map((q) => q.id));
    const overlapChoice = r2.filter((q) => r1Ids.has(q.id));
    assert(overlapChoice.length === 0, `Expected 0 repeated choice questions between consecutive runs, got ${overlapChoice.length}`);

    const j1 = liveApp.gameEngine.getQuizRound({ subject: 'general', ageTier: 'middle', count: 5, questionStyle: 'judge' });
    const j2 = liveApp.gameEngine.getQuizRound({ subject: 'general', ageTier: 'middle', count: 5, questionStyle: 'judge' });
    const j1Ids = new Set(j1.map((q) => q.id));
    assert(j2.filter((q) => j1Ids.has(q.id)).length === 0, 'Expected 0 repeated judge questions between consecutive runs');

    const m1 = liveApp.gameEngine.getMatchBoard({ subject: 'english', ageTier: 'junior' });
    const m2 = liveApp.gameEngine.getMatchBoard({ subject: 'english', ageTier: 'junior' });
    const m1Ids = new Set(m1.pairs.map((p) => p.id));
    assert(m2.pairs.filter((p) => m1Ids.has(p.id)).length === 0, 'Expected 0 repeated match pairs between consecutive runs');

    // 校验导入的 100 道四档年级精选题目完整性、答案合法性与课标学段归类准确性
    const impMod = require(path.join(wxDir, 'data/importedCuratedBank.js'));
    assert(impMod.ALL_QUESTIONS.length === 100, `Expected 100 imported questions, got ${impMod.ALL_QUESTIONS.length}`);
    for (const iq of impMod.ALL_QUESTIONS) {
      assert(iq.options.includes(iq.answerText), `Answer mismatch in ${iq.id}`);
      assert(['junior', 'middle', 'upper', 'senior'].includes(iq.ageTier), `Invalid grade tier in ${iq.id}: ${iq.ageTier}`);
    }
    for (const tid of ['junior', 'middle', 'upper', 'senior']) {
      const cnt = impMod.ALL_QUESTIONS.filter((q) => q.ageTier === tid).length;
      assert(cnt >= 18, `Expected >= 18 imported questions in ${tid}, got ${cnt}`);
    }
    const findImp = (id) => impMod.ALL_QUESTIONS.find((q) => q.id === id);
    assert(findImp('imp_q17').ageTier === 'senior' && findImp('imp_q18').ageTier === 'senior' && findImp('imp_q25').ageTier === 'senior', 'Junior-high literature/chemistry questions should be classified into senior (初中)');
    assert(findImp('imp_q11').ageTier === 'upper' && findImp('imp_q27').ageTier === 'upper', 'Upper-elementary classics/photosynthesis should be classified into upper (五六年级)');
    assert(findImp('imp_q79').ageTier === 'junior' && findImp('imp_q97').ageTier === 'junior', 'Basic rainbow/festival questions should be classified into junior (一二年级)');

    // 校验新增两大常识秘境（生活百科镇 life / 星海博物湾 science）独立地图与多元题库
    const lifeQ = liveApp.gameEngine.getQuizRound({ subject: 'life', ageTier: 'junior', count: 5, questionStyle: 'choice' });
    const sciQ = liveApp.gameEngine.getQuizRound({ subject: 'science', ageTier: 'middle', count: 5, questionStyle: 'judge' });
    assert(lifeQ.length === 5 && lifeQ[0].subject === 'life', 'Life Encyclopedia Town quiz generation failed');
    assert(sciQ.length === 5 && sciQ[0].subject === 'science', 'Starlight Science Bay judge generation failed');
    // 校验答题超时：直接扣分扣生命、禁止重答并 2.4 秒后自动跳转下一题
    liveApp.startCampaignStage({ regionId: 'english', stageIndex: 1 });
    stepFrames(2);
    liveApp.quizScene.blessingReady = false; // 排除当日随机刷出「星辉祝福」或「迷雾天气」对即时超时断言的干扰
    liveApp.quizScene.mistVeilTimer = 0;
    const hpBeforeTimeout = liveApp.quizScene.playerHp;
    liveApp.quizScene.timeLeft = 0.01;
    stepFrames(3);
    assert(liveApp.quizScene.timedOut === true && liveApp.quizScene.answered === true, 'Timeout should lock question');
    assert(liveApp.quizScene.playerHp === hpBeforeTimeout - 1, 'Timeout should deduct 1 HP');
    assert(liveApp.quizScene.autoNextTimer > 0, 'Timeout should schedule auto-next timer');

    // 校验魔法道具坊兑换、每日宝箱、怪兽图鉴、光尾外观、家长护眼设置与英语朗读安全调用
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), coins: 300, stars: 15, todayCorrect: 12, dailyChestClaimed: false });
    const buyRes = liveApp.storage.buyShopItem('max_hp_upgrade');
    assert(buyRes.ok && buyRes.profile.playerMaxHp === 4, 'Magic shop max HP upgrade failed');
    const shopPotionRes = liveApp.storage.buyShopItem('potion_hp');
    assert(shopPotionRes.ok, 'Magic shop potion purchase failed');
    const trailRes = liveApp.storage.buyShopItem('trail_cyan');
    assert(trailRes.ok && trailRes.profile.equippedTrail === 'cyan', 'Wand trail purchase/equip failed');
    const chestRes = liveApp.storage.claimDailyChest();
    assert(chestRes.ok && chestRes.profile.dailyChestClaimed === true, 'Daily chest claim failed');
    assert(liveApp.storage.recordMonsterDefeated('crystal_drake') === true, 'Bestiary unlock failed');
    liveApp.storage.setDailyLimitMinutes(45);
    assert(liveApp.storage.getAntiAddictionStatus().dailyLimitMinutes === 45, 'Parent daily limit update failed');
    liveApp.audio.speakEnglish('Hello little mage');

    // 校验拟人化小女孩（星露）36 条神经网络语音包资产、防连重轮换与英语整句智能提取（告别机械念 "blank"）
    const vpMod = require(path.join(wxDir, 'data/voicePackManifest.js'));
    const clipKeys = Object.keys(vpMod.CLIPS);
    assert(clipKeys.length >= 36, `Expected >= 36 neural little-girl voice clips, got ${clipKeys.length}`);
    for (const ck of clipKeys) {
      const mp3Full = path.join(wxDir, vpMod.CLIPS[ck].file);
      assert(fs.existsSync(mp3Full) && fs.statSync(mp3Full).size > 1200, `Missing or corrupt voice clip: ${vpMod.CLIPS[ck].file}`);
    }
    const pA = vpMod.resolveVoiceClip('真棒', 'praise').clip;
    const pB = vpMod.resolveVoiceClip('真棒', 'praise').clip;
    assert(pA && pB && pA.file !== pB.file, 'Consecutive little-girl praise clips should rotate without immediate repeat');
    assert(liveApp.audio.speakPraise('太厉害啦', 'praise') === true, 'WeChat Mini Game neural girl voice playback failed');

    const clozeSample = { prompt: 'The [ ___ ] is bright and warm.', answerText: 'sun' };
    const enBefore = liveApp.audio.extractEnglishSpeechText(clozeSample, false);
    const enAfter = liveApp.audio.extractEnglishSpeechText(clozeSample, true);
    assert(!/\bblank\b/i.test(enBefore), `Unanswered cloze should not read robotic "blank": ${enBefore}`);
    assert(enAfter === 'The sun is bright and warm.', `Answered cloze should read complete sentence, got: ${enAfter}`);
    const idiomSample = { prompt: '【地道习语】关于“piece of cake”，哪一项说法是正确的？', answerText: '小菜一碟' };
    assert(liveApp.audio.extractEnglishSpeechText(idiomSample, false) === 'piece of cake', 'Quoted English idiom extraction failed');

    // 校验所有涉及单词拼写的炼金题（全部四档年级）一律使用小写字母 a-z（含目标槽位、干扰魔药瓶与提示首字母）
    for (const tier of ['junior', 'middle', 'upper', 'senior']) {
      const spList = liveApp.gameEngine.getSpellRound({ subject: 'english', ageTier: tier, count: 40 });
      const wordSpells = spList.filter((p) => p.tokens.every((t) => /^[A-Za-z]$/.test(String(t))));
      assert(wordSpells.length > 0, `Expected English word-spelling items in ${tier}`);
      for (const wp of wordSpells) {
        for (const tk of wp.tokens) {
          assert(/^[a-z]$/.test(tk), `Expected lowercase token in ${wp.id}, got "${tk}"`);
        }
        for (const tile of wp.tilePool) {
          assert(/^[a-z]$/.test(tile.text), `Expected lowercase potion tile in ${wp.id}, got "${tile.text}"`);
        }
        assert(wp.tilePool.length <= 10, `Expected <= 10 potion bottles in ${wp.id}, got ${wp.tilePool.length}`);
      }
    }

    // 校验沪教牛津版（深圳用）二年级上下册 141 项单词与短语 100% 完整收录于一二年级 (junior) 词库且无重复选项
    const megaRef = require(path.join(wxDir, 'data/megaQuestionBank.js'));
    const juniorEnPool = megaRef.getSubjectMegaPool('english', 'junior');
    const juniorHeadwords = new Set(juniorEnPool.match.map((m) => m.left));
    const grade2Required = [
      // 2A Unit 1-6 (70)
      'eye', 'ear', 'nose', 'mouth', 'hand', 'see', 'hear', 'smell', 'taste', 'feel', 'soft', 'hard', 'thick', 'thin',
      'family', 'father', 'mother', 'brother', 'sister', 'uncle', 'aunt', 'cousin', 'old', 'young', 'cute', 'kind', 'nice', 'love',
      'toy', 'doll', 'ball', 'robot', 'kite', 'toy car', 'toy plane', 'toy bear', 'jigsaw puzzle', 'favourite',
      'home', 'park', 'zoo', 'cinema', 'pet shop', 'fruit shop', 'toy shop', 'shopping centre', 'near', 'want', 'buy',
      'farm', 'cow', 'sheep', 'pig', 'duck', 'chick', 'chicken', 'big', 'small', 'animal',
      'Mid-Autumn Festival', 'mooncake', 'moon', 'lantern', 'riddle', 'bright', 'celebrate', 'eat mooncakes', 'look at the moon', 'play with lanterns', 'solve riddles',
      // 2B Unit 1-6 (71)
      'food', 'rice', 'fish ball', 'congee', 'cake', 'bread', 'baozi', 'dim sum', 'eat', 'yummy',
      'clean', 'dirty', 'wash', 'wash my hands', 'brush my teeth', 'wash my face', 'hands', 'teeth', 'face', 'soap', 'water', 'every day', 'bedtime',
      'club', 'school clubs', 'paper-cutting', 'do paper-cutting', 'lion dance', 'do the lion dance', 'shuttlecock', 'kick a shuttlecock', 'join', 'member', 'have a try', 'crafts', 'mask',
      'people', 'animal', 'different', 'bird', 'horse', 'wing', 'leg', 'fly', 'run', 'walk', 'climb', 'fast', 'strong',
      'hero', 'helpful', 'kind', 'warm', 'worried', 'teacher', 'nurse', 'friend', 'give a hand', 'care',
      'honest', 'truth', 'tell the truth', 'lie', 'true', 'sorry', 'farm', 'farmer', 'wolf', 'boy', 'sleep', 'fall asleep'
    ];
    for (const w of grade2Required) {
      assert(juniorHeadwords.has(w), `Missing Grade 2 Oxford word/phrase in junior pool: "${w}"`);
    }
    for (const cq of juniorEnPool.choice.concat(juniorEnPool.cloze)) {
      const uniq = new Set(cq.options);
      assert(uniq.size === 4, `Duplicate option detected in ${cq.id}: ${JSON.stringify(cq.options)}`);
    }

    liveApp.openRegionMap('life');
    stepFrames(2);
    assert(liveApp.regionScene.regionId === 'life' && liveApp.regionScene.campaign.stages.length === 10, 'Life region map failed');
    liveApp.openRegionMap('science');
    stepFrames(2);
    assert(liveApp.regionScene.regionId === 'science' && liveApp.regionScene.campaign.stages.length === 10, 'Science region map failed');
    liveApp.openRegionMap('logic');
    stepFrames(2);
    assert(liveApp.regionScene.regionId === 'logic' && liveApp.regionScene._getVisibleStages().length >= 15, 'Logic endless region map failed');
    liveApp.openRegionMap('art');
    stepFrames(2);
    assert(liveApp.regionScene.regionId === 'art' && liveApp.regionScene._getVisibleStages().length >= 15, 'Art endless region map failed');

    // 校验新增两大领域（奇巧机关城 logic / 幻彩音画廊 art）全题型覆盖
    const logicChoice = liveApp.gameEngine.getQuizRound({ subject: 'logic', ageTier: 'middle', count: 5, questionStyle: 'choice' });
    const artCloze = liveApp.gameEngine.getQuizRound({ subject: 'art', ageTier: 'senior', count: 5, questionStyle: 'cloze' });
    const logicMatch = liveApp.gameEngine.getMatchBoard({ subject: 'logic', ageTier: 'junior' });
    const artSpell = liveApp.gameEngine.getSpellRound({ subject: 'art', ageTier: 'middle', count: 3 });
    assert(logicChoice.length === 5 && logicChoice[0].subject === 'logic', 'Logic choice bank failed');
    assert(artCloze.length === 5 && artCloze[0].subject === 'art', 'Art cloze bank failed');
    assert(logicMatch.pairCount >= 4, 'Logic match board failed');
    assert(artSpell.length === 3, 'Art spell round failed');

    // 校验「无尽云途」突破第 10 关后无缝解锁第 11 关、地图天际线动态向上无限延伸
    liveApp.storage.settleGameSession({
      mode: 'quiz',
      ageTier: 'middle',
      score: 360,
      stars: 3,
      correctCount: 10,
      maxCombo: 10,
      regionId: 'logic',
      stageIndex: 10
    });
    const logicProg = liveApp.storage.getRegionProgressSummary(liveApp.storage.loadProfile(), 'logic');
    assert(logicProg.unlockedStage >= 11, `Expected Stage 11 unlocked after clearing Stage 10, got ${logicProg.unlockedStage}`);
    liveApp.openRegionMap('logic');
    stepFrames(3);
    const visAfter11 = liveApp.regionScene._getVisibleStages(logicProg.unlockedStage);
    assert(visAfter11.length >= 19, `Expected endless horizon to extend to >=19 stages, got ${visAfter11.length}`);
    const stage25 = liveApp.stageCampaign.getStageConfig('logic', 25);
    assert(stage25 && stage25.index === 25 && stage25.isBoss === true && stage25.isEndless === true, 'Procedural Stage 25 Boss generation failed');

    // 校验全新思维解谜玩法（洛书星盘等和阵 magic_square + 秘卷符文密码阵 pattern_cipher）与新怪兽渲染
    liveApp.startCampaignStage({ regionId: 'logic', stageIndex: 3 });
    stepFrames(2);
    assert(liveApp.currentSceneKey === 'mind' && liveApp.mindScene.puzzleKind === 'magic_square', 'Expected magic_square MindTrialScene');
    while (liveApp.mindScene.selCell && !liveApp.mindScene.finished) {
      const { r, c } = liveApp.mindScene.selCell;
      const ansVal = liveApp.mindScene.puzzle.solution[r][c];
      liveApp.mindScene._tapMagicSquareKey(ansVal, 180, 320);
      liveApp.tick(0.016, mockCtx);
    }
    assert(liveApp.mindScene.finished && liveApp.modals.activeModal === 'settlement', 'Magic square completion failed');
    liveApp.modals.close();

    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), energy: 8 });
    liveApp.startCampaignStage({ regionId: 'art', stageIndex: 7 });
    stepFrames(2);
    assert(liveApp.currentSceneKey === 'mind' && liveApp.mindScene.puzzleKind === 'pattern_cipher', 'Expected pattern_cipher MindTrialScene');
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rd = liveApp.mindScene.puzzle.rounds[liveApp.mindScene.cipherRoundIdx];
      const rightOpt = rd.options.findIndex((o) => o.shape === rd.answer.shape && o.num === rd.answer.num);
      tapZone(liveApp, `cipher-opt-${rightOpt}`);
      liveApp.tick(0.016, mockCtx);
    }
    assert(liveApp.mindScene.finished && liveApp.modals.activeModal === 'settlement', 'Pattern cipher completion failed');
    liveApp.modals.close();
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), energy: 8 });

    // 校验答完最后一题点击【查看战果】正常弹出结算古卷并支持返回秘境地图/挑战下一关
    liveApp.startCampaignStage({ regionId: 'general', stageIndex: 1 });
    stepFrames(2);
    const totalQs = liveApp.quizScene.questions.length;
    for (let qi = 0; qi < totalQs; qi++) {
      const curQ = liveApp.quizScene.questions[qi];
      tapZone(liveApp, `opt-${curQ.answerIndex}`);
      liveApp.tick(0.016, mockCtx);
      tapZone(liveApp, 'quiz-next');
      liveApp.tick(0.016, mockCtx);
    }
    assert(liveApp.modals.activeModal === 'settlement', 'Clicking 查看战果 on last question did not open settlement modal');
    assert(
      liveApp.storage.getRegionProgressSummary(liveApp.storage.loadProfile(), 'general').unlockedStage === 2,
      'Clearing Stage 1 via 查看战果 should unlock Stage 2'
    );
    tapZone(liveApp, 'settle-home');
    stepFrames(2);
    assert(liveApp.modals.activeModal === null && liveApp.currentSceneKey === 'region', 'Settlement return to region map failed');

    // (d) 校验星盘共鸣阵：配对成功触发闪电光弧
    liveApp.switchScene('match');
    liveApp.tick(0.016, mockCtx);
    const c0 = liveApp.matchScene.cards[0];
    const partnerIdx = liveApp.matchScene.cards.findIndex((c, i) => i > 0 && c.pairId === c0.pairId);
    tapZone(liveApp, 'card-0');
    liveApp.tick(0.016, mockCtx);
    tapZone(liveApp, `card-${partnerIdx}`);
    assert(liveApp.matchScene.matchedPairs === 1, 'Astrolabe pair failed to match');
    assert(liveApp.vfx.arcs.length > 0, 'Expected resonance lightning arc VFX');

    // (e) 校验树屋炼金台：60fps 物理跟手拖拽魔药瓶倾倒入坩埚
    liveApp.switchScene('spell');
    liveApp.tick(0.016, mockCtx);
    const pz = liveApp.spellScene.puzzles[0];
    for (const wantedChar of pz.tokens) {
      liveApp.tick(0.016, mockCtx);
      const bItem = liveApp.spellScene.pool.find((p) => !p.used && p.char === wantedChar);
      const rect = liveApp.spellScene.bottleRects[bItem.index];
      const cz = liveApp.spellScene.cauldronZone;
      touchHandlers.start({ touches: [{ clientX: rect.cx, clientY: rect.cy }] });
      touchHandlers.move({ touches: [{ clientX: (rect.cx + cz.x) * 0.5, clientY: (rect.cy + cz.y) * 0.5 }] });
      touchHandlers.end({ changedTouches: [{ clientX: cz.x, clientY: cz.y }] });
    }
    assert(liveApp.spellScene.status === 'solved', '60fps drag-and-pour alchemy failed to solve puzzle');
    assert(liveApp.spellScene.owl.cheerTimer > 0, 'Owl scholar did not cheer upon brewing potion');

    // (f) 校验学徒营地一键切换为图1小男孩骨骼 + 大世界四档年级（含新增五六年级 upper）全领域题库与思维试炼校验
    liveApp.switchScene('world');
    liveApp.openCampModal();
    liveApp.tick(0.016, mockCtx);
    tapZone(liveApp, 'camp-switch-gender');
    liveApp.tick(0.016, mockCtx);
    assert(liveApp.worldScene.mage.genderId === 'boy', 'Failed to switch skeletal rig to Boy');
    liveApp.modals.close();
    liveApp.tick(0.016, mockCtx);
    tapZone(liveApp, 'age-upper');
    assert(liveApp.storage.loadProfile().ageTier === 'upper', 'World map failed to switch to 五六年级 (upper)');
    // 严格校验全部 4 档年级 × 8 大秘境 × 全题型均零串档（q.ageTier === tier）且配对数精确匹配年级设定
    for (const tier of ['junior', 'middle', 'upper', 'senior']) {
      const expectedPairs = liveApp.storage.getAgeTierMeta(tier).matchPairs;
      for (const subj of ['english', 'math', 'general', 'life', 'science', 'logic', 'art', 'all']) {
        const tChoice = liveApp.gameEngine.getQuizRound({ subject: subj, ageTier: tier, count: 5, questionStyle: 'choice' });
        const tJudge = liveApp.gameEngine.getQuizRound({ subject: subj, ageTier: tier, count: 4, questionStyle: 'judge' });
        const tCloze = liveApp.gameEngine.getQuizRound({ subject: subj, ageTier: tier, count: 4, questionStyle: 'cloze' });
        const tMulti = liveApp.gameEngine.getQuizRound({ subject: subj, ageTier: tier, count: 2, questionStyle: 'multi' });
        const tSort = liveApp.gameEngine.getQuizRound({ subject: subj, ageTier: tier, count: 2, questionStyle: 'sort' });
        const tOdd = liveApp.gameEngine.getQuizRound({ subject: subj, ageTier: tier, count: 2, questionStyle: 'odd_one' });
        const tRiddle = liveApp.gameEngine.getQuizRound({ subject: subj, ageTier: tier, count: 2, questionStyle: 'riddle' });
        const tClassify = liveApp.gameEngine.getQuizRound({ subject: subj, ageTier: tier, count: 1, questionStyle: 'classify' });
        const tMatch = liveApp.gameEngine.getMatchBoard({ subject: subj, ageTier: tier });
        const tSpell = liveApp.gameEngine.getSpellRound({ subject: subj, ageTier: tier, count: 3 });
        assert(
          tChoice.length === 5 &&
            tJudge.length === 4 &&
            tCloze.length === 4 &&
            tMulti.length === 2 &&
            tSort.length === 2 &&
            tOdd.length === 2 &&
            tRiddle.length === 2 &&
            tClassify.length === 1,
          `Quiz pool incomplete for ${tier}/${subj}`
        );
        assert(tMulti[0].qType === 'multi' && Array.isArray(tMulti[0].answerIndices) && tMulti[0].answerIndices.length >= 2, 'Multi question structure invalid');
        assert(tSort[0].qType === 'sort' && Array.isArray(tSort[0].correctOrderIndices) && tSort[0].correctOrderIndices.length === 4, 'Sort question structure invalid');
        assert(tOdd[0].qType === 'odd_one' && tOdd[0].options.length === 4, 'Odd-one-out question structure invalid');
        assert(tRiddle[0].qType === 'riddle' && Array.isArray(tRiddle[0].clues) && tRiddle[0].clues.length === 3, 'Riddle question structure invalid');
        assert(tClassify[0].qType === 'classify' && Array.isArray(tClassify[0].buckets) && tClassify[0].buckets.length === 2 && Array.isArray(tClassify[0].answerBuckets) && tClassify[0].answerBuckets.length === 4, 'Classify question structure invalid');
        for (const q of tChoice.concat(tJudge, tCloze, tMulti, tSort, tOdd, tRiddle, tClassify)) {
          if (!q.isReviewInsert) {
            assert(q.ageTier === tier, `Cross-grade leakage in ${subj}: expected ${tier}, got ${q.ageTier} (${q.id})`);
          }
        }
        assert(tMatch.pairCount === expectedPairs, `Expected ${expectedPairs} match pairs for ${tier} in ${subj}, got ${tMatch.pairCount}`);
        assert(tSpell.length === 3, `Spell pool incomplete for ${tier}/${subj}`);
        for (const sp of tSpell) {
          assert(sp.ageTier === tier, `Cross-grade spell leakage in ${subj}: expected ${tier}, got ${sp.ageTier} (${sp.id})`);
        }
      }
    }
    const mpMod = require(path.join(wxDir, 'utils/mindPuzzles.js'));
    assert(mpMod.generateSudoku('upper').size === 6 && mpMod.generateSudoku('upper').blanks === 11, 'Upper grade Sudoku config mismatch');
    assert(mpMod.generateSchulte('upper').size === 4 && mpMod.generateSchulte('upper').rounds === 2, 'Upper grade Schulte config mismatch');
    assert(mpMod.generateMagicSquare('upper').blanks === 5, 'Upper grade Magic Square config mismatch');
    // 严格校验新增三大思维试炼的四学段梯度（一二年级零乘除超纲、翻牌与迷宫规模随年级严格递进）
    const tfJr = mpMod.generateTwentyFour('junior');
    const tfSr = mpMod.generateTwentyFour('senior');
    assert(tfJr.allowedOps.join(',') === '+,-' && tfJr.rounds[0].cards.length === 3, 'Junior twenty_four must only use +/- with 3 cards');
    assert(tfSr.allowedOps.length === 4 && tfSr.rounds.length === 3 && tfSr.rounds[0].cards.length === 4, 'Senior twenty_four config mismatch');
    assert(mpMod.generateMemoryFlip('junior').pairCount === 3 && mpMod.generateMemoryFlip('senior').pairCount === 8, 'Memory flip grade tiering mismatch');
    assert(mpMod.generateStarMaze('junior').size === 5 && mpMod.generateStarMaze('junior').keyCount === 1, 'Junior star maze config mismatch');
    assert(mpMod.generateStarMaze('senior').size === 7 && mpMod.generateStarMaze('senior').keyCount === 3, 'Senior star maze config mismatch');

    // (g) 端到端模拟四大全新战斗题型交互：多选星印 (multi) / 星轨连珠 (sort) / 火眼破妄 (odd_one) / 三阶寻踪 (riddle)
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), energy: 8 });
    // 1. 多选星印 (math Stage 9)
    liveApp.startCampaignStage({ regionId: 'math', stageIndex: 9 });
    stepFrames(2);
    const mq = liveApp.quizScene.questions[0];
    assert(mq.qType === 'multi', `Expected multi qType on math Stage 9, got ${mq.qType}`);
    for (const ansIdx of mq.answerIndices) {
      tapZone(liveApp, `opt-${ansIdx}`);
      liveApp.tick(0.016, mockCtx);
    }
    tapZone(liveApp, 'quiz-multi-submit');
    assert(liveApp.quizScene.answered && liveApp.quizScene.lastCorrect === true, 'Multi-select question submission failed');

    // 2. 星轨连珠 (general Stage 9) + 撤回交互校验
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), energy: 8 });
    liveApp.startCampaignStage({ regionId: 'general', stageIndex: 9 });
    stepFrames(2);
    const sq = liveApp.quizScene.questions[0];
    assert(sq.qType === 'sort', `Expected sort qType on general Stage 9, got ${sq.qType}`);
    tapZone(liveApp, `opt-${sq.correctOrderIndices[1]}`);
    liveApp.tick(0.016, mockCtx);
    tapZone(liveApp, 'quiz-sort-undo');
    liveApp.tick(0.016, mockCtx);
    assert(liveApp.quizScene.sortPicked.length === 0, 'Sort undo button failed');
    for (const stepOptIdx of sq.correctOrderIndices) {
      tapZone(liveApp, `opt-${stepOptIdx}`);
      liveApp.tick(0.016, mockCtx);
    }
    assert(!liveApp.quizScene.answered, 'Sort should wait for confirmation before grading');
    tapZone(liveApp, 'quiz-sort-submit');
    liveApp.tick(0.016, mockCtx);
    assert(liveApp.quizScene.answered && liveApp.quizScene.lastCorrect === true, 'Sort question sequence completion failed');

    // 3. 火眼破妄 (english Stage 9)
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), energy: 8 });
    liveApp.startCampaignStage({ regionId: 'english', stageIndex: 9 });
    stepFrames(2);
    const oq = liveApp.quizScene.questions[0];
    assert(oq.qType === 'odd_one', `Expected odd_one qType on english Stage 9, got ${oq.qType}`);
    tapZone(liveApp, `opt-${oq.answerIndex}`);
    assert(liveApp.quizScene.answered && liveApp.quizScene.lastCorrect === true, 'Odd-one-out question tap failed');

    // 4. 三阶寻踪 (general Stage 7) + 线索揭秘与早答加分校验
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), energy: 8 });
    liveApp.startCampaignStage({ regionId: 'general', stageIndex: 7 });
    stepFrames(2);
    const rq = liveApp.quizScene.questions[0];
    assert(rq.qType === 'riddle' && liveApp.quizScene.riddleCluesShown === 1, 'Expected riddle qType starting at clue 1');
    tapZone(liveApp, 'quiz-next-clue');
    liveApp.tick(0.016, mockCtx);
    assert(liveApp.quizScene.riddleCluesShown === 2, 'Manual clue unveil button failed');
    tapZone(liveApp, `opt-${rq.answerIndex}`);
    assert(liveApp.quizScene.answered && liveApp.quizScene.lastCorrect === true, 'Riddle question answer failed');

    // 4b. 双匣知识归类 (life Stage 7) 端到端交互校验
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), energy: 8 });
    liveApp.startCampaignStage({ regionId: 'life', stageIndex: 7 });
    stepFrames(2);
    const clq = liveApp.quizScene.questions[0];
    assert(clq.qType === 'classify', `Expected classify qType on life Stage 7, got ${clq.qType}`);
    for (let ci = 0; ci < clq.options.length; ci++) {
      const wantB = clq.answerBuckets[ci];
      tapZone(liveApp, `classify-bucket-${wantB}`);
      liveApp.tick(0.016, mockCtx);
      tapZone(liveApp, `opt-${ci}`);
      liveApp.tick(0.016, mockCtx);
    }
    tapZone(liveApp, 'quiz-classify-submit');
    assert(liveApp.quizScene.answered && liveApp.quizScene.lastCorrect === true, 'Classify dual-chest submission failed');

    // 4c. 巧算星盘 24点 (math Stage 3) + 星象翻牌 (general Stage 8) + 星轨迷宫寻钥 (life Stage 8) 端到端通关校验
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), ageTier: 'junior', energy: 8 });
    liveApp.startCampaignStage({ regionId: 'math', stageIndex: 3 });
    stepFrames(2);
    assert(liveApp.mindScene.puzzleKind === 'twenty_four', 'Expected twenty_four on math Stage 3');
    for (let r = 0; r < liveApp.mindScene.puzzle.rounds.length; r++) {
      const rd = liveApp.mindScene.puzzle.rounds[r];
      for (const [idxA, opSym, idxB] of rd.steps) {
        const opIdx = liveApp.mindScene.puzzle.allowedOps.indexOf(opSym);
        tapZone(liveApp, `tf-card-${idxA}`);
        liveApp.tick(0.016, mockCtx);
        tapZone(liveApp, `tf-op-${opIdx}`);
        liveApp.tick(0.016, mockCtx);
        tapZone(liveApp, `tf-card-${idxB}`);
        liveApp.tick(0.016, mockCtx);
      }
    }
    assert(liveApp.mindScene.finished === true, 'Twenty-four mind trial did not complete cleanly');
    liveApp.modals.close();

    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), ageTier: 'junior', energy: 8 });
    liveApp.startCampaignStage({ regionId: 'general', stageIndex: 8 });
    for (let f = 0; f < 180; f++) liveApp.tick(0.02, mockCtx); // 等待 peek 结束进入 play
    assert(liveApp.mindScene.puzzleKind === 'memory_flip' && liveApp.mindScene.flipPhase === 'play', 'Memory flip did not enter play phase');
    const byPair = {};
    liveApp.mindScene.puzzle.cards.forEach((c, idx) => {
      byPair[c.pairId] = byPair[c.pairId] || [];
      byPair[c.pairId].push(idx);
    });
    for (const pid of Object.keys(byPair)) {
      tapZone(liveApp, `flip-card-${byPair[pid][0]}`);
      liveApp.tick(0.016, mockCtx);
      tapZone(liveApp, `flip-card-${byPair[pid][1]}`);
      liveApp.tick(0.016, mockCtx);
    }
    assert(liveApp.mindScene.finished === true, 'Memory flip trial did not complete cleanly');
    liveApp.modals.close();

    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), ageTier: 'middle', energy: 8 });
    liveApp.startCampaignStage({ regionId: 'life', stageIndex: 8 });
    stepFrames(2);
    assert(liveApp.mindScene.puzzleKind === 'star_maze', 'Expected star_maze on life Stage 8');
    let mazeGuard = 0;
    while (!liveApp.mindScene.finished && mazeGuard < 60) {
      mazeGuard++;
      const step = liveApp.mindScene._computeMazeBestNextStep();
      assert(step, 'Maze should always have a valid BFS path to keys and exit');
      tapZone(liveApp, `maze-cell-${step.r}-${step.c}`);
      liveApp.tick(0.016, mockCtx);
    }
    assert(liveApp.mindScene.finished === true, 'Star maze trial did not complete via BFS path');
    liveApp.modals.close();

    // 4d. 六大全新多科方格解题玩法 (字母数独 / 英语纵横字格 / 字母寻词方格 / 诗词九宫十二宫 / 多科纵横字格 / 纵横算式方格) + 地图【方格题阵】入口校验
    for (const tier of ['junior', 'middle', 'upper', 'senior']) {
      const as = mpMod.generateAlphaSudoku(tier);
      assert(as.letters.every((ch) => /^[a-z]$/.test(ch)), `Alpha sudoku letters must be lowercase in ${tier}`);
      assert(as.solution[0].join('') === as.magicWord, `Alpha sudoku row 0 should spell magic word ${as.magicWord}`);
      const wc = mpMod.generateWordCross(tier);
      assert(
        wc.openSkeleton === true &&
          wc.words.length >= 3 &&
          wc.words.every((w) => /^[a-z]+$/.test(w.word) && typeof w.num === 'number' && w.num >= 1) &&
          wc.keys.every((ch) => /^[a-z]$/.test(ch)),
        `WordCross lowercase or structure invalid in ${tier}`
      );
      for (let r = 0; r < wc.size; r++) {
        for (let c = 0; c < wc.size; c++) {
          const cell = wc.solution[r][c];
          if (cell !== null) {
            assert(/^[a-z]$/.test(cell), `WordCross board cell must be lowercase a-z in ${tier}, got "${cell}"`);
          }
        }
      }
      const pc = mpMod.generatePoemCross(tier);
      assert(pc.openSkeleton === true && pc.words.length >= 3 && pc.keys.length >= 6, `PoemCross invalid in ${tier}`);
      const ws = mpMod.generateWordSearch(tier);
      assert(ws.targets.length >= 3 && ws.board.length >= 5, `WordSearch invalid in ${tier}`);
      const pg = mpMod.generatePoemGrid(tier);
      assert(pg.rounds.length === 3 && pg.rounds[0].tiles.length >= 9, `PoemGrid invalid in ${tier}`);
      const ic = mpMod.generateIdiomCross(tier, 'science');
      assert(ic.words.length >= 3 && ic.keys.length >= 6, `IdiomCross invalid in ${tier}`);
      const cc = mpMod.generateCalcCross(tier);
      if (tier === 'junior') {
        assert(cc.solution[0][1] === '+' && cc.solution[2][1] === '+', 'Junior calc_cross must be pure addition');
      }
    }
    for (const subj of ['english', 'math', 'general', 'life', 'science', 'logic', 'art', 'all']) {
      assert(mpMod.getSubjectGridModes(subj).length >= 3, `Expected >=3 grid modes for ${subj}`);
    }

    // 秘境地图一键打开【方格题阵】并端到端通关英语纵横字格 (word_cross)
    liveApp.openRegionMap('english');
    stepFrames(2);
    tapZone(liveApp, 'region-open-grid-menu');
    liveApp.tick(0.016, mockCtx);
    assert(liveApp.regionScene.gridMenuOpen === true, 'RegionMap grid menu failed to open');
    tapZone(liveApp, 'grid-mode-word_cross');
    stepFrames(2);
    assert(liveApp.currentSceneKey === 'mind' && liveApp.mindScene.puzzleKind === 'word_cross', 'Failed to launch word_cross from grid menu');
    let crossGuard = 0;
    while (!liveApp.mindScene.finished && liveApp.mindScene.selCell && crossGuard < 20) {
      crossGuard++;
      const { r, c } = liveApp.mindScene.selCell;
      const wantCh = liveApp.mindScene.puzzle.solution[r][c];
      const kIdx = liveApp.mindScene.puzzle.keys.indexOf(wantCh);
      assert(kIdx !== -1, `Missing key "${wantCh}" in word_cross keypad`);
      tapZone(liveApp, `cross-key-${kIdx}`);
      liveApp.tick(0.016, mockCtx);
    }
    assert(liveApp.mindScene.finished === true && liveApp.modals.activeModal === 'settlement', 'word_cross failed to finish');
    liveApp.modals.close();

    // 端到端通关字母寻词方格 (word_search)
    liveApp.startTrial('mind', { subject: 'english', regionId: 'english', ageTier: 'middle', questionStyle: 'word_search' });
    stepFrames(2);
    for (const target of liveApp.mindScene.puzzle.targets) {
      for (const pt of target.cells) {
        tapZone(liveApp, `ws-cell-${pt.r}-${pt.c}`);
        liveApp.tick(0.016, mockCtx);
      }
    }
    assert(liveApp.mindScene.finished === true && liveApp.modals.activeModal === 'settlement', 'word_search failed to finish');
    liveApp.modals.close();

    // 端到端通关真言字母数独 (alpha_sudoku)
    liveApp.startTrial('mind', { subject: 'english', regionId: 'english', ageTier: 'upper', questionStyle: 'alpha_sudoku' });
    stepFrames(2);
    let alphaGuard = 0;
    while (!liveApp.mindScene.finished && liveApp.mindScene.selCell && alphaGuard < 30) {
      alphaGuard++;
      const { r, c } = liveApp.mindScene.selCell;
      const ch = liveApp.mindScene.puzzle.solution[r][c];
      tapZone(liveApp, `sudoku-key-${ch}`);
      liveApp.tick(0.016, mockCtx);
    }
    assert(liveApp.mindScene.finished === true && liveApp.modals.activeModal === 'settlement', 'alpha_sudoku failed to finish');
    liveApp.modals.close();

    // 端到端通关古诗九宫/十二宫方格 (poem_grid，艺术秘境第 1 关默认即古诗方格)
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), ageTier: 'upper', energy: 8 });
    liveApp.startCampaignStage({ regionId: 'art', stageIndex: 1 });
    stepFrames(2);
    assert(liveApp.mindScene.puzzleKind === 'poem_grid', 'Expected art Stage 1 to launch poem_grid');
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rd = liveApp.mindScene.puzzle.rounds[liveApp.mindScene.poemRoundIdx];
      const usedIdx = new Set();
      for (const ch of rd.verseChars) {
        const tIdx = rd.tiles.findIndex((t, i) => t === ch && !usedIdx.has(i));
        usedIdx.add(tIdx);
        tapZone(liveApp, `poem-tile-${tIdx}`);
        liveApp.tick(0.016, mockCtx);
      }
    }
    assert(liveApp.mindScene.finished === true && liveApp.modals.activeModal === 'settlement', 'poem_grid failed to finish');
    liveApp.modals.close();

    // 端到端通关博物纵横填字格 (idiom_cross，科学秘境第 1 关默认即纵横填字格)
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), ageTier: 'middle', energy: 8 });
    liveApp.startCampaignStage({ regionId: 'science', stageIndex: 1 });
    stepFrames(2);
    assert(liveApp.mindScene.puzzleKind === 'idiom_cross', 'Expected science Stage 1 to launch idiom_cross');
    let idiomGuard = 0;
    while (!liveApp.mindScene.finished && liveApp.mindScene.selCell && idiomGuard < 20) {
      idiomGuard++;
      const { r, c } = liveApp.mindScene.selCell;
      const wantCh = liveApp.mindScene.puzzle.solution[r][c];
      const kIdx = liveApp.mindScene.puzzle.keys.indexOf(wantCh);
      assert(kIdx !== -1, `Missing key "${wantCh}" in idiom_cross keypad`);
      tapZone(liveApp, `cross-key-${kIdx}`);
      liveApp.tick(0.016, mockCtx);
    }
    assert(liveApp.mindScene.finished === true && liveApp.modals.activeModal === 'settlement', 'idiom_cross failed to finish');
    liveApp.modals.close();

    // 端到端通关全新开放式古诗名句十字填字 (poem_cross，云梦竹林第 2 关 + 词号快捷胶囊切换校验)
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), ageTier: 'junior', energy: 8 });
    liveApp.startCampaignStage({ regionId: 'general', stageIndex: 2 });
    stepFrames(2);
    assert(liveApp.mindScene.puzzleKind === 'poem_cross', 'Expected general Stage 2 to launch poem_cross');
    if (liveApp.mindScene.puzzle.words.length >= 2) {
      tapZone(liveApp, 'cross-clue-1');
      liveApp.tick(0.016, mockCtx);
      assert(liveApp.mindScene.crossActiveWordIdx === 1, 'Tapping cross-clue-1 pill should switch active crossword clue');
    }
    let poemCrossGuard = 0;
    while (!liveApp.mindScene.finished && liveApp.mindScene.selCell && poemCrossGuard < 25) {
      poemCrossGuard++;
      const { r, c } = liveApp.mindScene.selCell;
      const wantCh = liveApp.mindScene.puzzle.solution[r][c];
      const kIdx = liveApp.mindScene.puzzle.keys.indexOf(wantCh);
      assert(kIdx !== -1, `Missing key "${wantCh}" in poem_cross keypad`);
      tapZone(liveApp, `cross-key-${kIdx}`);
      liveApp.tick(0.016, mockCtx);
    }
    assert(liveApp.mindScene.finished === true && liveApp.modals.activeModal === 'settlement', 'poem_cross failed to finish');
    liveApp.modals.close();

    // 端到端通关纵横算式方格 (calc_cross)
    liveApp.startTrial('mind', { subject: 'math', regionId: 'math', ageTier: 'senior', questionStyle: 'calc_cross' });
    stepFrames(2);
    let calcGuard = 0;
    while (!liveApp.mindScene.finished && liveApp.mindScene.selCell && calcGuard < 20) {
      calcGuard++;
      const { r, c } = liveApp.mindScene.selCell;
      const wantNum = liveApp.mindScene.puzzle.solution[r][c];
      const kIdx = liveApp.mindScene.puzzle.keys.indexOf(wantNum);
      assert(kIdx !== -1, `Missing key "${wantNum}" in calc_cross keypad`);
      tapZone(liveApp, `calc-key-${kIdx}`);
      liveApp.tick(0.016, mockCtx);
    }
    assert(liveApp.mindScene.finished === true && liveApp.modals.activeModal === 'settlement', 'calc_cross failed to finish');
    liveApp.modals.close();

    // 5. Boss 三阶段大合击现已融合 >= 4 种不同题型
    const bossMix = liveApp.gameEngine.getQuizRound({ subject: 'all', ageTier: 'upper', count: 10, questionStyle: 'boss_gauntlet' });
    const bossMixTypes = new Set(bossMix.map((x) => x.qType));
    assert(bossMixTypes.size >= 4, `Expected >= 4 distinct qTypes in upgraded Boss gauntlet, got ${bossMixTypes.size}`);

    // 6. P0 专项回归校验：数独/字母数独 100% 唯一解 + 无序炼金配方自由语序判对 + 星盘迷雾天气零崩溃 + 炼金错题净化
    for (const tier of ['junior', 'middle', 'upper', 'senior']) {
      for (let k = 0; k < 10; k++) {
        const sd = mpMod.generateSudoku(tier);
        const solCnt = mpMod.countSudokuSolutions(sd.grid, sd.size, sd.boxR, sd.boxC, 2);
        assert(solCnt === 1, `Sudoku in ${tier} must have unique solution, got ${solCnt}`);
        const asd = mpMod.generateAlphaSudoku(tier);
        const numGrid = asd.grid.map((row) => row.map((ch) => (ch ? asd.letters.indexOf(ch) + 1 : 0)));
        const aCnt = mpMod.countAlphaSudokuSolutions(numGrid, asd.size, asd.boxR, asd.boxC, 2);
        assert(aCnt === 1, `AlphaSudoku in ${tier} must have unique solution, got ${aCnt}`);
      }
    }
    const unorderedSample = {
      id: 'test_unordered_four_inv',
      subject: 'general',
      ageTier: 'middle',
      title: '排出中国古代四大发明',
      tokens: ['造纸术', '印刷术', '火药', '指南针'],
      unordered: true,
      distractors: ['蒸汽机']
    };
    assert(
      liveApp.gameEngine.checkSpellAnswer(unorderedSample, ['指南针', '造纸术', '火药', '印刷术']) === true,
      'Unordered spell set should accept any valid permutation'
    );
    assert(
      liveApp.gameEngine.checkSpellAnswer(unorderedSample, ['指南针', '造纸术', '火药', '蒸汽机']) === false,
      'Unordered spell set must still reject distractor tokens'
    );
    // 星盘配对遇迷雾天气渲染不崩溃且支持取消首张选牌
    liveApp.switchScene('match', {
      subject: 'science',
      ageTier: 'middle',
      stageEvent: { id: 'mist_weather', mistSeconds: 1.0 }
    });
    stepFrames(3);
    liveApp.matchScene.mistVeilTimer = 0;
    liveApp.tick(0.016, mockCtx);
    tapZone(liveApp, 'card-0');
    assert(liveApp.matchScene.firstIdx === 0, 'Expected card-0 selected');
    tapZone(liveApp, 'card-0');
    assert(liveApp.matchScene.firstIdx === -1, 'Tapping selected card again should deselect');
    // 炼金错题收录进错题手札后具备完整题干与选项，可正常发起净化小远征
    liveApp.switchScene('spell', { subject: 'art', ageTier: 'junior' });
    stepFrames(2);
    const sp0 = liveApp.spellScene.puzzles[0];
    liveApp.spellScene.slots = sp0.tokens.map((_, i) => ({
      char: i === 0 && sp0.distractors && sp0.distractors[0] ? sp0.distractors[0] : '错',
      poolIndex: i
    }));
    liveApp.spellScene._checkCompletion();
    const latestMistake = liveApp.storage.loadProfile().mistakes[0];
    assert(
      latestMistake && latestMistake.id === sp0.id && latestMistake.prompt.length > 3 && Array.isArray(latestMistake.options) && latestMistake.options.length >= 2,
      'Alchemy mistake should store full prompt and >=2 review options'
    );
    assert(liveApp.startPurifyExpedition('art') === true, 'Purify expedition should launch cleanly for Alchemy mistakes');

    // 7. P2 专项回归校验：双匣归类 6 题专场零凑数 + 初中 7x7 字母寻词 + 主线前10关全激活配对与炼金 + 24点程序化可解
    for (const tier of ['junior', 'middle', 'upper', 'senior']) {
      for (const subj of ['english', 'math', 'general', 'life', 'science', 'logic', 'art']) {
        const clsRound = liveApp.gameEngine.getQuizRound({ subject: subj, ageTier: tier, count: 6, questionStyle: 'classify' });
        assert(
          clsRound.length === 6 && clsRound.every((q) => q.qType === 'classify'),
          `Expected 6 pure classify questions for ${subj}/${tier}, got types: ${clsRound.map((q) => q.qType).join(',')}`
        );
      }
      for (let tRun = 0; tRun < 5; tRun++) {
        const tf = mpMod.generateTwentyFour(tier);
        assert(tf.rounds.length >= 2, `Twenty-four rounds missing for ${tier}`);
      }
    }
    const seniorWs = mpMod.generateWordSearch('senior');
    assert(seniorWs.board.length === 7, `Expected 7x7 board for senior word_search, got ${seniorWs.board.length}`);
    for (const rId of ['english', 'math', 'general', 'life', 'science', 'logic', 'art']) {
      const stages10 = liveApp.stageCampaign.getRegionCampaign(rId).stages;
      assert(stages10.some((s) => s.mode === 'match'), `Main campaign 1-10 in ${rId} should feature Astrolabe Match`);
      assert(stages10.some((s) => s.mode === 'spell'), `Main campaign 1-10 in ${rId} should feature Alchemy Spell`);
    }
    // 校验进入战役关卡后未作答直接点返回可无损退还 1 点体力
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), energy: 6 });
    liveApp.startCampaignStage({ regionId: 'general', stageIndex: 1 });
    stepFrames(2);
    assert(liveApp.storage.loadProfile().energy === 5, 'Entering stage should deduct 1 stamina');
    tapZone(liveApp, 'battle-back');
    stepFrames(2);
    assert(liveApp.storage.loadProfile().energy === 6, 'Exiting untouched battle stage should refund 1 stamina');
    const genSample = liveApp.gameEngine.getQuizRound({ subject: 'general', ageTier: 'middle', count: 25, questionStyle: 'choice' });
    assert(
      !genSample.some((q) => /蚕的蜕变|太阳系八大行星|鲸鱼/.test(q.prompt)),
      'General (Chinese Literature/History) realm should not leak natural science questions'
    );

    // 8. 动态主角 + 高颜值秘宝装扮坊 + 全槽位穿戴实时渲染校验
    liveApp.switchScene('world');
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), coins: 999, stars: 99 });
    stepFrames(2);
    tapZone(liveApp, 'open-shop');
    stepFrames(2);
    assert(liveApp.modals.activeModal === 'shop', 'Expected shop modal to open');
    // 切换头饰面饰分页并试穿、购买穿戴皇冠与金丝眼镜
    tapZone(liveApp, 'shop-tab-head');
    liveApp.tick(0.016, mockCtx);
    tapZone(liveApp, 'shop-preview-dress_crown_star');
    liveApp.tick(0.016, mockCtx);
    assert(liveApp.modals.shopPreview && liveApp.modals.shopPreview.headwear === 'dress_crown_star', 'Shop live preview failed');
    tapZone(liveApp, 'shop-buy-dress_crown_star');
    tapZone(liveApp, 'shop-buy-dress_glasses_scholar');
    liveApp.tick(0.016, mockCtx);
    // 切换披风羽翼分页购买极光精灵羽翼
    tapZone(liveApp, 'shop-tab-back');
    liveApp.tick(0.016, mockCtx);
    tapZone(liveApp, 'shop-buy-dress_wings_aurora');
    liveApp.tick(0.016, mockCtx);
    // 切换杖饰灵宠分页购买鸾羽杖饰、伴飞星灵团子与紫曜星河光尾
    tapZone(liveApp, 'shop-tab-aura');
    liveApp.tick(0.016, mockCtx);
    tapZone(liveApp, 'shop-buy-dress_staff_phoenix');
    tapZone(liveApp, 'shop-buy-dress_pet_star');
    tapZone(liveApp, 'shop-buy-trail_violet');
    liveApp.tick(0.016, mockCtx);
    const eqNow = liveApp.storage.getEquippedCosmetics();
    assert(
      eqNow.headwear === 'dress_crown_star' &&
        eqNow.face === 'dress_glasses_scholar' &&
        eqNow.back === 'dress_wings_aurora' &&
        eqNow.staffSkin === 'dress_staff_phoenix' &&
        eqNow.pet === 'dress_pet_star' &&
        eqNow.trail === 'violet',
      `Equipped cosmetics mismatch: ${JSON.stringify(eqNow)}`
    );
    // 校验已拥有装扮支持点击卸下与重新穿戴
    tapZone(liveApp, 'shop-buy-dress_pet_star');
    assert(liveApp.storage.getEquippedCosmetics().pet === null, 'Tapping equipped dress item should unequip it');
    tapZone(liveApp, 'shop-buy-dress_pet_star');
    assert(liveApp.storage.getEquippedCosmetics().pet === 'dress_pet_star', 'Tapping owned unequipped dress item should re-equip it');
    tapZone(liveApp, 'close-shop');
    stepFrames(4);

    // 9. 双版图风格（吉卜力水墨绘本版 <-> 蛋仔派对萌趣版）全UI与儿童话术一键切换全链路校验
    assert(liveApp.storage.getUiStyle() === 'storybook', 'Default style should start as storybook');
    tapZone(liveApp, 'toggle-ui-style');
    stepFrames(3);
    assert(liveApp.storage.getUiStyle() === 'eggy' && liveApp.storage.isEggyStyle() === true, 'WorldMap one-click toggle to eggy failed');
    const eggySubjMeta = liveApp.storage.getSubjectMeta('english');
    assert(eggySubjMeta.name === '欢唱字母岛' && eggySubjMeta.shortName === '快乐学英语', `Eggy subject copy mismatch: ${JSON.stringify(eggySubjMeta)}`);
    assert(liveApp.storage.translateText('破障四选一') === '选出正确答案', 'Eggy terminology translation failed for 破障四选一');
    assert(liveApp.storage.translateText('魔导错题手札') === '蛋仔错题屋', 'Eggy terminology translation failed for 魔导错题手札');
    assert(liveApp.storage.getRankInfo(0).title === '新手小萌蛋', 'Eggy rank title translation failed');

    // 在蛋仔派对版下全场景（大地图 -> 赛道选关 -> 答题PK -> 双双配对 -> 糖果甜品屋 -> 趣味方格 -> 各大弹窗）60fps 渲染零异常校验
    liveApp.openRegionMap('english');
    stepFrames(3);
    liveApp.storage.saveProfile({ ...liveApp.storage.loadProfile(), energy: 8 });
    liveApp.startCampaignStage({ regionId: 'english', stageIndex: 4 }); // judge 对/错题
    stepFrames(3);
    liveApp.switchScene('match', { subject: 'math', ageTier: 'junior' });
    stepFrames(3);
    liveApp.switchScene('spell', { subject: 'english', ageTier: 'junior' });
    stepFrames(3);
    liveApp.startTrial('mind', { subject: 'logic', ageTier: 'junior', questionStyle: 'pattern_cipher' });
    stepFrames(3);
    liveApp.switchScene('world');
    stepFrames(2);
    liveApp.openCampModal();
    stepFrames(2);
    liveApp.modals.openBestiary();
    stepFrames(2);
    liveApp.openNotebookModal();
    stepFrames(2);
    liveApp.openCreatorModal();
    stepFrames(2);
    tapZone(liveApp, 'draft-style-storybook');
    tapZone(liveApp, 'confirm-creator');
    stepFrames(2);
    assert(liveApp.storage.getUiStyle() === 'storybook', 'Switching back to storybook via Creator modal failed');

    console.log('[OK] Dual-edition one-click switch (Ghibli Storybook <-> Eggy Party) verified across all scenes & modals!');
    console.log('[OK] WeChat Mini Game 60fps simulation passed (Creator + Pathfinding Walk + Cast Projectile + Match Arc + Drag Alchemy + Boy/Girl Rig Switch)!');
  } finally {
    global.wx = savedGlobal.wx;
    global.GameGlobal = savedGlobal.GameGlobal;
    global.requestAnimationFrame = savedGlobal.requestAnimationFrame;
    global.FLA_MODULES = savedGlobal.FLA_MODULES;
  }
}

// ============ 4. 浏览器 H5 VM 沙箱启动与渲染校验 ============
function testH5Html(htmlFile) {
  const dir = path.dirname(htmlFile);
  const html = fs.readFileSync(htmlFile, 'utf8');
  const scripts = [];
  const re = /<script(?:\s+src="([^"]+)")?>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m[1]) {
      const fp = path.resolve(dir, m[1]);
      assert(fs.existsSync(fp), `Missing H5 script: ${fp}`);
      scripts.push({ name: fp, code: fs.readFileSync(fp, 'utf8') });
    } else if (m[2].trim()) {
      scripts.push({ name: htmlFile + '#inline', code: m[2] });
    }
  }

  const mockCtx = createMockCtx();
  const canvasEl = {
    width: 780,
    height: 1640,
    style: {},
    parentElement: { clientWidth: 390, clientHeight: 820 },
    getContext: () => mockCtx,
    addEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 820 })
  };

  let rafCb = null;
  const store = new Map();
  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    Promise,
    devicePixelRatio: 2,
    innerWidth: 390,
    innerHeight: 820,
    setTimeout: (fn) => { return 1; },
    clearTimeout: () => {},
    setInterval: () => 1,
    clearInterval: () => {},
    requestAnimationFrame: (cb) => { rafCb = cb; return 1; },
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v))
    },
    Image: function () {
      const img = { width: 128, height: 128, onload: null };
      Object.defineProperty(img, 'src', {
        set(v) {
          const clean = v.split('?')[0];
          const fp = path.resolve(dir, clean);
          assert(fs.existsSync(fp), `H5 tried to load missing texture: ${fp} (from ${htmlFile})`);
          if (img.onload) img.onload();
        }
      });
      return img;
    },
    addEventListener() {},
    document: {
      hidden: false,
      body: { appendChild() {} },
      addEventListener() {},
      getElementById: (id) => (id === 'game-canvas' ? canvasEl : null),
      createElement: () => canvasEl
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const ctx = vm.createContext(sandbox);
  for (const s of scripts) {
    vm.runInContext(s.code, ctx, { filename: s.name });
  }
  assert(sandbox.__FLA_APP__, `H5 app failed to mount in ${htmlFile}`);
  if (rafCb) rafCb();
  assert(mockCtx.drawCalls > 30, `H5 canvas draw calls too low in ${htmlFile}`);
}

testWxMiniGameRuntime();
testH5Html(path.join(ROOT, 'web/index.html'));
testH5Html(path.join(ROOT, 'dist-h5/index.html'));

// 5. 多分辨率 1:1 零拉伸压缩几何比例断言（涵盖窄长全面屏、短笔记本窗口与平板）
(function testZeroAspectDistortion() {
  const bridge = require(path.join(wxDir, 'src/platform/bridge.js'));
  const { WorldMapScene } = require(path.join(wxDir, 'src/scenes/worldMapScene.js'));
  const testViewports = [
    [375, 667],
    [390, 844],
    [440, 610], // 曾导致纵向压扁 20% 的短高笔记本窗口
    [768, 1024], // 4:3 平板
    [412, 915]
  ];
  for (const [vw, vh] of testViewports) {
    const fakeCanvas = {
      width: 0,
      height: 0,
      style: {},
      parentElement: { clientWidth: vw, clientHeight: vh },
      getContext: () => createMockCtx()
    };
    const rt = bridge.createStageRuntime({ canvas: fakeCanvas });
    const sx = fakeCanvas.width / rt.width;
    const sy = fakeCanvas.height / rt.height;
    assert(
      Math.abs(sx - sy) < 1e-4,
      `Aspect distortion detected on ${vw}x${vh}: scaleX=${sx}, scaleY=${sy}`
    );
    const dummyScene = new WorldMapScene({ runtime: rt });
    const mr = dummyScene._getMapRect();
    const wf = dummyScene._getWorldFrame(mr);
    assert(
      Math.abs(wf.w / wf.h - 768 / 1376) < 1e-4,
      `Map world frame aspect mismatch on ${vw}x${vh}`
    );
  }
  console.log('[OK] Zero aspect-ratio compression verified across all 5 phone/laptop/tablet viewports (1.0000:1.0000)!');
})();

console.log('[OK] Both web/index.html and dist-h5/index.html passed H5 Canvas 2D boot & asset verification!');
