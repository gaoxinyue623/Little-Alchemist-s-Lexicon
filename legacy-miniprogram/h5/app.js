(function () {
  const { storage, gameEngine, audioManager: audio } = window.FLA_MODULES;
  const ASSET = window.FLA_ASSET_BASE || '../assets';

  const BIOME_NODES = [
    { id: 'math', left: 54, top: 18, label: '数理浮岛', sub: '数学思维', icon: `${ASSET}/icons/biome-math.svg` },
    { id: 'general', left: 25, top: 44, label: '云梦竹林', sub: '语文百科', icon: `${ASSET}/icons/biome-general.svg` },
    { id: 'all', left: 53, top: 49, label: '万象星坛', sub: '全科秘境', icon: `${ASSET}/icons/biome-all.svg` },
    { id: 'english', left: 72, top: 73, label: '语灵溪谷', sub: '趣味英语', icon: `${ASSET}/icons/biome-english.svg` }
  ];

  const MONSTERS = {
    junior: {
      kind: 'lantern',
      name: '迷雾灯笼精',
      sprite: `${ASSET}/sprites/boss-lantern.png`
    },
    middle: {
      kind: 'prism',
      name: '星环虹晶兽',
      core: `${ASSET}/rigs/prism-core.svg`,
      ring: `${ASSET}/rigs/prism-ring.svg`
    },
    senior: {
      kind: 'golem',
      name: '古林岩巨像',
      sprite: `${ASSET}/sprites/boss-golem.png`
    }
  };

  const POTIONS = [
    `${ASSET}/icons/potion-red.svg`,
    `${ASSET}/icons/potion-blue.svg`,
    `${ASSET}/icons/potion-amber.svg`
  ];

  const state = {
    route: 'home',
    notebookFilter: 'all',
    showCreator: false,
    draftGender: 'girl',
    draftNickname: '星露',
    draftAgeTier: 'junior',
    quiz: null,
    match: null,
    spell: null
  };

  let activeTimer = null;
  let toastTimer = null;

  const elMain = document.getElementById('app-main');
  const elTitle = document.getElementById('nav-title');
  const elBack = document.getElementById('nav-back');
  const elTabbar = document.getElementById('tabbar');
  const elTabAvatar = document.getElementById('tab-camp-avatar');
  const elSound = document.getElementById('sound-toggle');
  const elSoundImg = document.getElementById('sound-img');
  const elToast = document.getElementById('toast');

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function icon(name, cls = 'ico-16') {
    return `<img class="${cls}" src="${ASSET}/icons/${name}.svg" alt="" />`;
  }

  function syncChromeIcons() {
    const profile = storage.loadProfile();
    const gMeta = storage.getGenderMeta(profile.gender);
    if (elSoundImg) {
      elSoundImg.src = `${ASSET}/icons/${profile.soundEnabled !== false ? 'sound-on' : 'sound-off'}.svg`;
    }
    if (elTabAvatar) {
      elTabAvatar.src = `${ASSET}/sprites/${gMeta.portraitFile}`;
    }
  }

  function renderMageRig({ id = '', extraCls = '', sizeStyle = '', withSpirit = true, genderId, isCasting = false } = {}) {
    const gMeta = storage.getGenderMeta(genderId || storage.loadProfile().gender);
    const spriteFile = isCasting ? gMeta.castSprite : gMeta.idleSprite;
    return `
      <div ${id ? `id="${id}"` : ''} class="wc-hero ${extraCls}" style="${sizeStyle}"
           data-idle="${ASSET}/sprites/${gMeta.idleSprite}"
           data-cast="${ASSET}/sprites/${gMeta.castSprite}">
        <div class="wc-ground-shadow"></div>
        ${withSpirit ? `<img class="wc-spirit" src="${ASSET}/rigs/cloud-spirit.svg" alt="" />` : ''}
        <img class="wc-hero-img" src="${ASSET}/sprites/${spriteFile}" alt="" />
      </div>`;
  }

  function renderBossRig({ id = '', monster, extraCls = '', sizeStyle = '' }) {
    const inner = monster.kind === 'prism'
      ? `<img class="prism-ring" src="${monster.ring}" alt="" /><img class="prism-core" src="${monster.core}" alt="" />`
      : `<img class="wc-boss-img" src="${monster.sprite}" alt="" />`;
    return `
      <div ${id ? `id="${id}"` : ''} class="wc-boss boss-${monster.kind} ${extraCls}" style="${sizeStyle}">
        <div class="wc-ground-shadow"></div>
        ${inner}
      </div>`;
  }

  function renderOwlRig({ cheer = false } = {}) {
    return `
      <div class="wc-owl ${cheer ? 'owl-cheer' : ''}">
        <img class="wc-owl-img" src="${ASSET}/sprites/owl-scholar.png" alt="" />
      </div>`;
  }

  function playTone(kind) {
    if (!audio) return;
    if (kind === 'tap') audio.playTap();
    else if (kind === 'cast') audio.playCast();
    else if (kind === 'hit') audio.playHit();
    else if (kind === 'ok') audio.playMatch();
    else if (kind === 'pour') audio.playPour();
    else if (kind === 'err') audio.playWrong();
    else if (kind === 'win') audio.playVictory();
    else if (kind === 'create') audio.playCreate();
  }

  function showToast(msg) {
    if (!elToast) return;
    elToast.textContent = msg;
    elToast.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elToast.classList.add('hidden'), 1800);
  }

  function clearActiveTimer() {
    if (activeTimer) {
      clearInterval(activeTimer);
      activeTimer = null;
    }
  }

  function navigate(route, params = {}) {
    clearActiveTimer();
    state.route = route;
    const isTab = route === 'home' || route === 'notebook' || route === 'profile';
    const isHome = route === 'home';
    const elTopbar = document.querySelector('.topbar');
    if (elTopbar) {
      elTopbar.classList.toggle('hidden', isHome);
      elTopbar.classList.toggle('stage-floating', !isTab);
    }
    elBack.classList.toggle('hidden', isTab);
    elTabbar.classList.toggle('hidden', !isTab);
    elMain.classList.toggle('bleed-mode', !isTab || isHome);
    elMain.classList.toggle('home-full-mode', isHome);

    document.querySelectorAll('.tab-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === route);
    });

    const titles = {
      home: '小法师炼词记',
      notebook: '魔导手札',
      profile: '学徒营地',
      quiz: params.review ? '手札迷雾讨伐' : '水墨吟唱战',
      match: '星盘共鸣阵',
      spell: '树屋炼金台'
    };
    elTitle.textContent = titles[route] || '小法师炼词记';
    syncChromeIcons();

    if (audio) {
      if (route === 'quiz') audio.playBgm('battle');
      else if (route === 'match' || route === 'spell') audio.playBgm('workshop');
      else audio.playBgm('world');
    }

    if (route === 'quiz') initQuiz(params);
    else if (route === 'match') initMatch(params);
    else if (route === 'spell') initSpell(params);
    else render();

    elMain.scrollTop = 0;
  }

  // ================== 1. 大世界探索地图首页 ==================
  function renderHome() {
    const profile = storage.touchDailyStreak();
    const gMeta = storage.getGenderMeta(profile.gender);
    const rank = storage.getRankInfo(profile.xp);
    const tierMeta = storage.getAgeTierMeta(profile.ageTier);
    const subjMeta = storage.SUBJECT_META[profile.selectedSubject] || storage.SUBJECT_META.all;
    const dailyPct = Math.min(100, Math.round((profile.todayCorrect / (profile.dailyGoalCorrect || 12)) * 100));
    const targetNode = BIOME_NODES.find((b) => b.id === profile.selectedSubject) || BIOME_NODES[2];
    const mageLeft = targetNode.left - 11;
    const mageTop = targetNode.top + 2;

    if (!profile.characterCreated && !state.showCreator) {
      state.showCreator = true;
      state.draftGender = profile.gender || 'girl';
      state.draftNickname = profile.nickname || '星露';
      state.draftAgeTier = profile.ageTier || 'junior';
    }

    elMain.innerHTML = `
      <section class="world-map-frame">
        <img class="world-map-bg" src="${ASSET}/art/world-map.jpg" alt="" />
        <div class="cloud-fog fog-tl"></div>
        <div class="cloud-fog fog-tr"></div>

        <!-- 左上角悬浮原木头像框 + 双槽木牌 + 紧凑分龄境界条 -->
        <div class="map-hud-tl">
          <div class="avatar-hud" style="cursor:pointer;" data-action="open-creator" title="点击切换小法师性别与名讳">
            <div class="portrait-box">
              <img src="${ASSET}/sprites/${gMeta.portraitFile}" alt="" />
              <span class="lv-orb">${rank.level}</span>
            </div>
            <div class="bars-plaque">
              <div class="hud-rank-name">${esc(profile.nickname)} · ${esc(rank.title)}</div>
              <div class="bar-slot" title="今日试炼活力">
                <div class="bar-fill hp-coral" style="width:${dailyPct}%"></div>
              </div>
              <div class="bar-slot" title="魔导晋升资历">
                <div class="bar-fill mp-cyan" style="width:${rank.progressPercent}%"></div>
              </div>
            </div>
          </div>

          <div class="realm-mini-strip">
            ${storage.AGE_TIERS.map(
              (t) => `
              <button type="button" class="realm-mini-pill ${profile.ageTier === t.id ? 'active' : ''}"
                      data-action="set-tier" data-tier="${t.id}">
                ${esc(t.label)}
              </button>`
            ).join('')}
          </div>
        </div>

        <!-- 右上角悬浮资源木签 + 圆形原木音律按钮 -->
        <div class="map-hud-tr">
          <div class="resource-chip">
            <div class="res-item">${icon('star-wood-on')}<span>${profile.stars}</span></div>
            <div class="res-item">${icon('mana-crystal')}<span>${profile.coins}</span></div>
          </div>
          <button type="button" class="round-wood-btn" data-action="toggle-sound" aria-label="音效开关">
            <img src="${ASSET}/icons/${profile.soundEnabled ? 'sound-on' : 'sound-off'}.svg" alt="" />
          </button>
        </div>

        ${BIOME_NODES.map(
          (b) => `
          <div class="biome-pin ${profile.selectedSubject === b.id ? 'active' : ''}"
               style="left:${b.left}%;top:${b.top}%;"
               data-action="set-subject" data-subject="${b.id}">
            <div class="pin-medallion"><img src="${b.icon}" alt="" /></div>
            <div class="pin-sign">${esc(b.label)}</div>
          </div>`
        ).join('')}

        <div id="map-mage-wrap" class="map-mage" style="left:${mageLeft}%;top:${mageTop}%;">
          ${renderMageRig({ id: 'map-mage-rig', sizeStyle: 'width:70px;height:98px;', withSpirit: false })}
        </div>

        ${
          profile.mistakes.length > 0
            ? `<div class="map-alert-scroll" data-action="go-notebook">
                 ${icon('quill-scroll')}
                 <span>手札待净化错题 ${profile.mistakes.length} 道 · 点击讨伐</span>
               </div>`
            : ''
        }
      </section>

      <!-- 底部紧凑原木横匾 + 镶金发光符石按钮 -->
      <section class="rune-wood-dock">
        <div class="dock-biome-strip">
          <div class="dock-biome-tag">
            ${icon(subjMeta.iconKey, 'ico-18')}
            <span>${esc(subjMeta.biomeName)} · ${esc(tierMeta.badge)}</span>
          </div>
          <span class="dock-record-hint">最高 ${profile.bestScores.quiz} / ${profile.bestScores.match} / ${profile.bestScores.spell}</span>
        </div>

        <div class="rune-stone-row">
          <button type="button" class="rune-stone-slot" data-action="start-game" data-mode="quiz">
            <span class="rune-stone-tile rune-stone-glow"><img src="${ASSET}/icons/rune-tile-0.svg" alt="" /></span>
            <span class="rune-stone-label">水墨吟唱</span>
          </button>
          <button type="button" class="rune-stone-slot" data-action="start-game" data-mode="match">
            <span class="rune-stone-tile"><img src="${ASSET}/icons/rune-tile-1.svg" alt="" /></span>
            <span class="rune-stone-label">星盘共鸣</span>
          </button>
          <button type="button" class="rune-stone-slot" data-action="start-game" data-mode="spell">
            <span class="rune-stone-tile"><img src="${ASSET}/icons/rune-tile-2.svg" alt="" /></span>
            <span class="rune-stone-label">树屋炼金</span>
          </button>
          <button type="button" class="rune-stone-slot" data-action="start-game" data-mode="random">
            <span class="rune-stone-tile"><img src="${ASSET}/icons/rune-tile-3.svg" alt="" /></span>
            <span class="rune-stone-label">随机奇遇</span>
          </button>
        </div>
      </section>

      ${
        state.showCreator
          ? `<div class="modal-mask">
               <div class="modal-scroll">
                 <div style="font-size:18px;font-weight:900;">魔导学堂 · 入学缔约古卷</div>
                 <div style="font-size:12px;color:#6E543C;margin-top:3px;">选择你的小法师形象与试炼境界（默认小女孩）</div>
                 <div class="gender-cards">
                   ${storage.GENDERS.map(
                     (g) => `
                     <div class="gender-card ${state.draftGender === g.id ? 'active' : ''}"
                          data-action="draft-gender" data-gender="${g.id}">
                       <div style="height:114px;display:flex;align-items:center;justify-content:center;">
                         ${renderMageRig({ genderId: g.id, sizeStyle: 'width:80px;height:110px;', withSpirit: false })}
                       </div>
                       <div style="font-size:13px;font-weight:900;margin-top:3px;">${esc(g.shortLabel)} · ${esc(g.label)}</div>
                       <div style="font-size:10px;color:#6B523B;margin-top:2px;line-height:1.3;">${esc(g.desc)}</div>
                     </div>`
                   ).join('')}
                 </div>
                 <div class="name-input-box">
                   <span style="font-size:12px;font-weight:900;color:#4E341E;">学徒名讳</span>
                   <input id="creator-name-input" type="text" maxlength="8" value="${esc(state.draftNickname)}" placeholder="输入学徒昵称" />
                 </div>
                 <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px;">
                   ${storage.AGE_TIERS.map(
                     (t) => `
                     <button type="button" style="border:2px solid ${state.draftAgeTier === t.id ? '#382417' : '#8E6A45'};background:${state.draftAgeTier === t.id ? '#7A512D' : '#EAD8B7'};color:${state.draftAgeTier === t.id ? '#FFF6E3' : '#5C432C'};border-radius:8px;padding:6px 4px;font-size:11px;font-weight:800;cursor:pointer;font-family:inherit;"
                             data-action="draft-age" data-tier="${t.id}">
                       ${esc(t.label)} (${esc(t.badge)})
                     </button>`
                   ).join('')}
                 </div>
                 <button type="button" class="craft-btn btn-gold w-full" data-action="confirm-creator">
                   缔结契约 · 踏入奇幻大陆
                 </button>
               </div>
             </div>`
          : ''
      }
    `;
  }

  // ================== 2. 水墨吟唱战（上下分屏） ==================
  function initQuiz({ subject, ageTier, review = false }) {
    const profile = storage.loadProfile();
    const subj = subject || profile.selectedSubject || 'all';
    const tier = ageTier || profile.ageTier || 'junior';
    const tierMeta = storage.getAgeTierMeta(tier);
    const questions = gameEngine.getQuizRound({
      subject: subj,
      ageTier: tier,
      count: 6,
      reviewOnly: Boolean(review)
    });

    if (!questions.length) {
      showToast('手札暂无可讨伐卷轴');
      navigate('home');
      return;
    }

    state.quiz = {
      subject: subj,
      ageTier: tier,
      review: Boolean(review),
      tierMeta,
      monster: MONSTERS[tier] || MONSTERS.junior,
      monsterHp: questions.length,
      monsterTrailHp: questions.length,
      monsterMaxHp: questions.length,
      mageState: '',
      bossState: '',
      cometFlying: false,
      enemyWave: false,
      impactBurst: false,
      wardShield: false,
      stageShake: false,
      damagePop: '',
      hearts: 3,
      questions,
      idx: 0,
      hidden: {},
      freeHint: 1,
      timeLeft: tierMeta.quizSeconds,
      maxTime: tierMeta.quizSeconds,
      selected: -1,
      answered: false,
      lastOk: false,
      score: 0,
      combo: 0,
      maxCombo: 0,
      correctCount: 0,
      finished: false,
      stars: 0,
      settlement: null
    };
    render();
    startQuizTimer();
  }

  function startQuizTimer() {
    clearActiveTimer();
    activeTimer = setInterval(() => {
      const qz = state.quiz;
      if (!qz || qz.answered || qz.finished) return;
      qz.timeLeft -= 1;
      if (qz.timeLeft <= 0) {
        qz.timeLeft = 0;
        clearActiveTimer();
        storage.recordAnswer({
          question: qz.questions[qz.idx],
          isCorrect: false,
          isReviewMode: qz.review
        });
        qz.answered = true;
        qz.selected = -1;
        qz.lastOk = false;
        qz.combo = 0;
        const nextHearts = Math.max(0, qz.hearts - 1);
        playTone('err');
        triggerQuizCounterVfx(nextHearts);
      } else {
        const fill = document.getElementById('qz-sand-fill');
        const num = document.getElementById('qz-sand-num');
        const pct = Math.round((qz.timeLeft / qz.maxTime) * 100);
        if (fill) fill.style.width = pct + '%';
        if (num) num.textContent = `${qz.timeLeft}s`;
      }
    }, 1000);
  }

  function triggerQuizCastVfx(nextHp, popText) {
    const qz = state.quiz;
    qz.mageState = 'casting';
    qz.cometFlying = true;
    render();

    setTimeout(() => {
      if (!state.quiz || state.route !== 'quiz') return;
      qz.cometFlying = false;
      qz.impactBurst = true;
      qz.stageShake = true;
      qz.bossState = 'hit';
      qz.monsterHp = nextHp;
      qz.damagePop = popText;

      const stage = document.getElementById('qz-stage');
      const comet = document.getElementById('qz-comet');
      const boss = document.getElementById('qz-boss');
      const burstSlot = document.getElementById('qz-boss-fx');
      const hpFill = document.getElementById('qz-hp-fill');
      const hpText = document.getElementById('qz-hp-text');

      playTone('hit');
      if (comet) comet.remove();
      if (stage) stage.classList.add('stage-shake');
      if (boss) boss.classList.add('state-hit');
      if (hpFill) hpFill.style.width = `${(nextHp / qz.monsterMaxHp) * 100}%`;
      if (hpText) hpText.textContent = `${qz.monster.name} ${nextHp}/${qz.monsterMaxHp}`;
      if (burstSlot) {
        burstSlot.innerHTML = `
          <img class="impact-spark" src="${ASSET}/rigs/impact-burst.svg" alt="" />
          <div class="damage-float">${esc(popText)}</div>`;
      }
    }, 220);

    setTimeout(() => {
      if (!state.quiz || state.route !== 'quiz') return;
      qz.mageState = '';
      qz.bossState = '';
      qz.impactBurst = false;
      qz.stageShake = false;
      qz.monsterTrailHp = nextHp;
      const trail = document.getElementById('qz-hp-trail');
      const stage = document.getElementById('qz-stage');
      const mage = document.getElementById('qz-mage');
      const boss = document.getElementById('qz-boss');
      if (trail) trail.style.width = `${(nextHp / qz.monsterMaxHp) * 100}%`;
      if (stage) stage.classList.remove('stage-shake');
      if (mage) {
        mage.classList.remove('state-casting');
        const heroImg = mage.querySelector('.wc-hero-img');
        if (heroImg && mage.dataset.idle) heroImg.src = mage.dataset.idle;
      }
      if (boss) boss.classList.remove('state-hit');
    }, 560);
  }

  function triggerQuizCounterVfx(nextHearts) {
    const qz = state.quiz;
    qz.bossState = 'attack';
    qz.enemyWave = true;
    render();

    setTimeout(() => {
      if (!state.quiz || state.route !== 'quiz') return;
      qz.enemyWave = false;
      qz.mageState = 'hurt';
      qz.wardShield = true;
      qz.stageShake = true;
      qz.hearts = nextHearts;
      const wave = document.getElementById('qz-wave');
      const stage = document.getElementById('qz-stage');
      const mage = document.getElementById('qz-mage');
      const mageFx = document.getElementById('qz-mage-fx');
      if (wave) wave.remove();
      if (stage) stage.classList.add('stage-shake');
      if (mage) mage.classList.add('state-hurt');
      if (mageFx) mageFx.innerHTML = '<div class="ward-shield"></div>';
    }, 210);

    setTimeout(() => {
      if (!state.quiz || state.route !== 'quiz') return;
      qz.bossState = '';
      qz.mageState = '';
      qz.wardShield = false;
      qz.stageShake = false;
      render();
    }, 660);
  }

  function renderQuiz() {
    const qz = state.quiz;
    const gMeta = storage.getGenderMeta(storage.loadProfile().gender);
    const q = qz.questions[qz.idx];
    const subjMeta = storage.SUBJECT_META[q.subject] || storage.SUBJECT_META.all;
    const pct = Math.round((qz.timeLeft / qz.maxTime) * 100);

    elMain.innerHTML = `
      <div id="qz-stage" class="upper-stage ${qz.stageShake ? 'stage-shake' : ''}">
        <img class="stage-bg" src="${ASSET}/art/bamboo-stage.jpg" alt="" />
        <div class="mote m1"></div>
        <div class="mote m2"></div>
        <div class="mote m3"></div>
        <div class="stage-hud">
          <div style="display:flex;align-items:center;">
            <div style="width:46px;height:46px;background:#E5C79B;border:2px solid #4A3120;border-radius:11px;padding:2px;z-index:2;">
              <img src="${ASSET}/sprites/${gMeta.portraitFile}" style="width:100%;height:100%;border-radius:8px;object-fit:cover;display:block;" alt="" />
            </div>
            <div class="wood-plaque" style="margin-left:-6px;padding:5px 10px 6px 12px;">
              <div style="display:flex;gap:4px;">
                <img class="ico-16" style="${qz.hearts >= 1 ? '' : 'opacity:0.22;filter:grayscale(1)'}" src="${ASSET}/icons/heart-ruby.svg" alt="" />
                <img class="ico-16" style="${qz.hearts >= 2 ? '' : 'opacity:0.22;filter:grayscale(1)'}" src="${ASSET}/icons/heart-ruby.svg" alt="" />
                <img class="ico-16" style="${qz.hearts >= 3 ? '' : 'opacity:0.22;filter:grayscale(1)'}" src="${ASSET}/icons/heart-ruby.svg" alt="" />
              </div>
              <div style="width:68px;height:6px;background:#3D2614;border-radius:99px;margin-top:4px;overflow:hidden;">
                <div style="height:100%;width:${((qz.idx + 1) / qz.questions.length) * 100}%;background:#57C4D4;"></div>
              </div>
            </div>
          </div>
          <div class="wood-plaque" style="padding:5px 11px;display:flex;align-items:center;gap:6px;font-weight:900;font-size:14px;">
            ${qz.combo >= 2 ? `<span style="background:#F4B942;color:#3A200B;font-size:11px;padding:1px 7px;border-radius:99px;border:1.5px solid #382417;">${qz.combo}重连咏</span>` : ''}
            <span>${qz.score}</span>
          </div>
        </div>

        <div class="duel-actors">
          <div style="position:relative;">
            ${renderMageRig({ id: 'qz-mage', extraCls: qz.mageState ? 'state-' + qz.mageState : '', isCasting: qz.mageState === 'casting' })}
            <div id="qz-mage-fx">${qz.wardShield ? '<div class="ward-shield"></div>' : ''}</div>
          </div>

          ${qz.cometFlying ? `<img id="qz-comet" class="flying-comet" src="${ASSET}/rigs/spell-comet.svg" alt="" />` : ''}
          ${qz.enemyWave ? '<div id="qz-wave" class="enemy-shockwave"></div>' : ''}

          <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
            <div style="background:rgba(66,40,21,0.92);border:2px solid #382417;border-radius:8px;padding:3px 8px;margin-bottom:3px;min-width:108px;">
              <div id="qz-hp-text" style="font-size:11px;font-weight:800;color:#FFF4DC;text-align:center;">${esc(qz.monster.name)} ${qz.monsterHp}/${qz.monsterMaxHp}</div>
              <div style="position:relative;height:7px;background:#2C190B;border-radius:99px;overflow:hidden;margin-top:2px;">
                <div id="qz-hp-trail" style="position:absolute;inset:0;width:${(qz.monsterTrailHp / qz.monsterMaxHp) * 100}%;background:#FFF1A8;transition:width 0.45s ease-out;"></div>
                <div id="qz-hp-fill" style="position:relative;height:100%;width:${(qz.monsterHp / qz.monsterMaxHp) * 100}%;background:linear-gradient(90deg,#E55B3C,#F6A64C);transition:width 0.16s ease-out;"></div>
              </div>
            </div>
            ${renderBossRig({ id: 'qz-boss', monster: qz.monster, extraCls: qz.bossState ? 'state-' + qz.bossState : '' })}
            <div id="qz-boss-fx"></div>
          </div>
        </div>
      </div>

      <div class="lower-desk">
        <div class="hourglass-bar">
          ${icon('hourglass', 'ico-20')}
          <div style="flex:1;height:9px;background:#3E2716;border:1.5px solid #26160B;border-radius:99px;overflow:hidden;">
            <div id="qz-sand-fill" style="height:100%;width:${pct}%;background:${qz.timeLeft <= 4 ? '#E04F3A' : 'linear-gradient(90deg,#E6A136,#FFE380)'};"></div>
          </div>
          <span id="qz-sand-num" style="font-size:13px;font-weight:900;color:#FFF3D6;min-width:30px;">${qz.timeLeft}s</span>
          ${
            !qz.answered
              ? `<button type="button" class="craft-btn btn-gold" style="font-size:11px;padding:4px 9px;border-radius:99px;" data-action="quiz-5050">
                   ${icon('mana-crystal')}<span>破障(${qz.freeHint > 0 ? '赠' : '15'})</span>
                 </button>`
              : ''
          }
        </div>

        <div class="jade-scroll">
          <div class="roller"></div>
          <div class="scroll-canvas">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;">
              <span class="tag ${subjMeta.tagClass}">${icon(subjMeta.iconKey)}<span>${esc(subjMeta.name)}</span></span>
              <span style="font-size:11px;font-weight:700;color:#7A5E42;">第 ${qz.idx + 1}/${qz.questions.length} 卷 · ${esc(qz.tierMeta.badge)}</span>
            </div>
            <div style="font-size:17px;font-weight:900;line-height:1.45;white-space:pre-line;">${esc(q.prompt)}</div>
            ${q.subPrompt ? `<div style="font-size:12px;color:#7D6247;margin-top:4px;">${esc(q.subPrompt)}</div>` : ''}
          </div>
          <div class="roller"></div>
        </div>

        <div class="rune-choices">
          ${q.options
            .map((opt, idx) => {
              let cls = 'rune-choice-card';
              if (qz.hidden[idx]) cls += ' hidden-opt';
              if (qz.answered && idx === q.answerIndex) cls += ' correct';
              if (qz.answered && qz.selected === idx && idx !== q.answerIndex) cls += ' wrong';
              return `
                <button type="button" class="${cls}" data-action="quiz-pick" data-index="${idx}">
                  <img src="${ASSET}/icons/rune-tile-${idx % 4}.svg" style="width:32px;height:32px;flex-shrink:0;" alt="" />
                  <span style="font-size:15px;font-weight:800;">${qz.hidden[idx] ? '迷雾已破除' : esc(opt)}</span>
                </button>`;
            })
            .join('')}
        </div>

        ${
          qz.answered
            ? `<div class="parchment-panel" style="margin-top:11px;background:${qz.lastOk ? '#EEF7E8' : '#FDF0E6'};">
                 <div style="display:flex;align-items:center;gap:6px;font-size:15px;font-weight:900;margin-bottom:5px;">
                   ${icon('quill-scroll', 'ico-20')}
                   <span>${qz.lastOk ? '吟唱命中，法术轰击生效！' : '咒文偏差，已自动铭刻入魔导手札'}</span>
                 </div>
                 <div style="font-size:13px;color:#4D3723;line-height:1.5;margin-bottom:11px;">${esc(q.explain)}</div>
                 <button type="button" class="craft-btn btn-gold w-full" data-action="quiz-next">
                   ${qz.hearts <= 0 || qz.idx + 1 >= qz.questions.length ? '检阅试炼战果' : '吟唱下一卷'}
                 </button>
               </div>`
            : ''
        }
      </div>

      ${qz.finished && qz.settlement ? renderSettlementModal({
        stars: qz.stars,
        title: qz.monsterHp === 0 ? '秘境精怪已被彻底净化！' : '本轮吟唱试炼圆满落幕',
        subtitle: `试炼总分 ${qz.score} · 命中 ${qz.correctCount}/${qz.questions.length} 卷`,
        settlement: qz.settlement,
        replayAction: 'quiz-replay'
      }) : ''}
    `;
  }

  // ================== 3. 星盘共鸣阵（石刻星盘 + 棱晶石座） ==================
  function initMatch({ subject, ageTier }) {
    const profile = storage.loadProfile();
    const subj = subject || profile.selectedSubject || 'all';
    const tier = ageTier || profile.ageTier || 'junior';
    const board = gameEngine.getMatchBoard({ subject: subj, ageTier: tier });

    state.match = {
      subject: subj,
      ageTier: tier,
      cards: board.cards,
      pairCount: board.pairCount,
      matchedPairs: 0,
      firstIdx: -1,
      locked: false,
      hintPairId: '',
      hintsLeft: 2,
      timeLeft: board.timeLimitSeconds,
      score: 0,
      combo: 0,
      maxCombo: 0,
      mistakes: 0,
      toast: '点选两座关联棱晶完成星轨共鸣',
      finished: false,
      stars: 0,
      settlement: null
    };
    render();

    activeTimer = setInterval(() => {
      const m = state.match;
      if (!m || m.finished) return;
      m.timeLeft -= 1;
      if (m.timeLeft <= 0) {
        m.timeLeft = 0;
        finishMatch();
      } else {
        const el = document.getElementById('mt-time');
        if (el) el.textContent = `${m.timeLeft}s`;
      }
    }, 1000);
  }

  function finishMatch() {
    clearActiveTimer();
    const m = state.match;
    const cleared = m.matchedPairs >= m.pairCount;
    if (cleared) m.score += m.timeLeft * 5;
    let stars = 0;
    if (m.matchedPairs >= Math.ceil(m.pairCount / 2)) stars = 1;
    if (cleared) stars = 2;
    if (cleared && m.mistakes <= 2) stars = 3;

    m.stars = stars;
    m.finished = true;
    m.settlement = storage.settleGameSession({
      mode: 'match',
      ageTier: m.ageTier,
      score: m.score,
      stars,
      correctCount: m.matchedPairs,
      maxCombo: m.maxCombo
    });
    playTone('win');
    render();
  }

  function renderMatch() {
    const m = state.match;
    const angle = (m.matchedPairs / Math.max(1, m.pairCount)) * 120 - 60;
    elMain.innerHTML = `
      <div class="sky-banner">
        <img src="${ASSET}/art/sky-stage.jpg" style="width:100%;height:100%;object-fit:cover;display:block;" alt="" />
        <div style="position:absolute;left:10px;right:10px;top:48px;display:flex;justify-content:space-between;z-index:4;">
          <div class="wood-plaque" style="padding:4px 10px;display:flex;align-items:center;gap:5px;font-size:13px;font-weight:900;">
            ${icon('hourglass')}<span id="mt-time">${m.timeLeft}s</span>
          </div>
          <div class="wood-plaque" style="padding:4px 10px;display:flex;align-items:center;gap:5px;font-size:13px;font-weight:900;">
            ${icon('mode-runes')}<span>共鸣 ${m.matchedPairs}/${m.pairCount}</span>
          </div>
          <div class="wood-plaque" style="padding:4px 10px;display:flex;align-items:center;gap:5px;font-size:13px;font-weight:900;">
            ${icon('star-wood-on')}<span>${m.score}</span>
          </div>
        </div>
        <div style="position:absolute;left:26px;right:26px;bottom:8px;display:flex;align-items:center;justify-content:space-between;z-index:3;">
          ${renderMageRig({ extraCls: m.beamSurge ? 'state-casting' : '', sizeStyle: 'width:82px;height:102px;', withSpirit: false, isCasting: Boolean(m.beamSurge) })}
          <div style="flex:1;height:${m.beamSurge ? '13px' : '6px'};margin:0 -6px 14px;background:${m.beamSurge ? 'linear-gradient(90deg,#FFE47A,#FFF,#74ECFF)' : 'linear-gradient(90deg,rgba(116,236,255,0.6),#FFF,rgba(116,236,255,0.6))'};box-shadow:0 0 ${m.beamSurge ? '22px #FFE47A' : '12px #64E8FF'};border-radius:99px;transform:rotate(-7deg);transition:all 0.22s ease;"></div>
          ${renderBossRig({ monster: MONSTERS.middle, extraCls: m.beamSurge ? 'state-hit' : '', sizeStyle: 'width:86px;height:86px;' })}
        </div>
      </div>

      <div style="padding:11px 12px 24px;">
        <div class="stone-tablet">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(255,249,235,0.75);border:2px solid #382417;border-radius:10px;padding:6px 9px;margin-bottom:11px;">
            ${icon('satchel-bag', 'ico-20')}
            <span style="flex:1;font-size:12px;font-weight:800;text-align:center;">${esc(m.toast)}</span>
            <button type="button" class="craft-btn btn-gold" style="font-size:11px;padding:4px 10px;border-radius:99px;"
                    data-action="match-hint" ${m.hintsLeft <= 0 ? 'disabled' : ''}>
              星引(${m.hintsLeft})
            </button>
          </div>

          <div class="crystal-grid ${m.cards.length <= 8 ? 'grid-2col' : 'grid-3col'}">
            ${m.cards
              .map((c, idx) => {
                let cls = 'pedestal-card';
                if (c.selected) cls += ' selected';
                if (c.matched) cls += ' matched';
                if (c.wrongFlash) cls += ' wrong';
                if (m.hintPairId && m.hintPairId === c.pairId) cls += ' hint';
                const crystalSvg = c.side === 'left' ? 'crystal-pedestal-cyan' : 'crystal-pedestal-amber';
                return `
                  <div class="${cls}" data-action="match-tap" data-index="${idx}">
                    <img src="${ASSET}/icons/${crystalSvg}.svg" style="width:30px;height:30px;margin-bottom:3px;" alt="" />
                    <div style="font-size:14px;font-weight:900;line-height:1.3;">${c.matched ? '星轨已连' : esc(c.text)}</div>
                  </div>`;
              })
              .join('')}
          </div>

          <div style="margin-top:12px;display:flex;justify-content:center;">
            <div style="width:136px;height:38px;border-radius:80px 80px 8px 8px;background:linear-gradient(180deg,#E7BC63,#B98630);border:2.5px solid #382417;display:flex;align-items:flex-end;justify-content:center;overflow:hidden;">
              <div style="width:4px;height:28px;background:#382417;border-radius:4px;transform-origin:bottom center;transform:rotate(${angle}deg);transition:transform 0.35s ease;"></div>
            </div>
          </div>
        </div>
      </div>

      ${m.finished && m.settlement ? renderSettlementModal({
        stars: m.stars,
        title: m.matchedPairs >= m.pairCount ? '星盘棱晶已全部唤醒！' : '星轨试炼时限已至',
        subtitle: `总分 ${m.score} · 最高连续共鸣 ${m.maxCombo} 次`,
        settlement: m.settlement,
        replayAction: 'match-replay'
      }) : ''}
    `;
  }

  // ================== 4. 树屋炼金台（支持拖拽魔药瓶入坩埚 + 点击倾倒） ==================
  function initSpell({ subject, ageTier }) {
    const profile = storage.loadProfile();
    const subj = subject || profile.selectedSubject || 'all';
    const tier = ageTier || profile.ageTier || 'junior';
    const tierMeta = storage.getAgeTierMeta(tier);
    const puzzles = gameEngine.getSpellRound({ subject: subj, ageTier: tier, count: 4 });

    state.spell = {
      subject: subj,
      ageTier: tier,
      tierMeta,
      puzzles,
      idx: 0,
      slots: [],
      tiles: [],
      hintsLeft: tierMeta.spellHints,
      wrongAttempts: 0,
      status: 'playing',
      score: 0,
      combo: 0,
      maxCombo: 0,
      correctCount: 0,
      finished: false,
      stars: 0,
      settlement: null
    };
    loadSpellPuzzle(0);
  }

  function loadSpellPuzzle(index) {
    const sp = state.spell;
    const p = sp.puzzles[index];
    sp.idx = index;
    sp.slots = p.tokens.map((_, i) => ({ slotIndex: i, tileId: '', text: '' }));
    sp.tiles = p.tilePool.map((t, i) => ({
      ...t,
      used: false,
      bottle: POTIONS[i % POTIONS.length]
    }));
    sp.wrongAttempts = 0;
    sp.status = 'playing';
    render();
  }

  function pourBottle(tileId) {
    const sp = state.spell;
    if (!sp || sp.status === 'solved' || sp.status === 'revealed') return;
    const tile = sp.tiles.find((t) => t.tileId === tileId);
    const slot = sp.slots.find((s) => !s.tileId);
    if (!tile || tile.used || !slot) return;
    playTone('pour');
    tile.used = true;
    slot.tileId = tile.tileId;
    slot.text = tile.text;
    sp.cauldronSplash = true;
    sp.status = 'playing';
    setTimeout(() => {
      if (state.spell) state.spell.cauldronSplash = false;
    }, 380);
    if (sp.slots.every((s) => Boolean(s.tileId))) validateSpell();
    else render();
  }

  function validateSpell() {
    const sp = state.spell;
    const p = sp.puzzles[sp.idx];
    const ok = gameEngine.checkSpellAnswer(p, sp.slots.map((s) => s.text));
    if (ok) {
      playTone('ok');
      sp.combo += 1;
      sp.maxCombo = Math.max(sp.maxCombo, sp.combo);
      sp.correctCount += 1;
      sp.score += 120 + sp.combo * 20 + (sp.wrongAttempts === 0 ? 40 : 0);
      sp.status = 'solved';
      storage.recordAnswer({ question: p, isCorrect: true });
    } else {
      playTone('err');
      sp.combo = 0;
      sp.wrongAttempts += 1;
      sp.status = 'wrong';
    }
    render();
  }

  function renderSpell() {
    const sp = state.spell;
    const p = sp.puzzles[sp.idx];
    const subjMeta = storage.SUBJECT_META[p.subject] || storage.SUBJECT_META.all;

    elMain.innerHTML = `
      <div class="treehouse-stage" id="cauldron-dropzone">
        <img src="${ASSET}/art/workshop-stage.jpg" style="width:100%;height:100%;object-fit:cover;display:block;" alt="" />
        <div style="position:absolute;left:10px;right:10px;top:46px;display:flex;justify-content:space-between;align-items:center;z-index:5;">
          <div class="wood-plaque" style="padding:5px 10px;min-width:118px;">
            <div style="font-size:11px;font-weight:900;margin-bottom:3px;">配方 ${sp.idx + 1}/${sp.puzzles.length}</div>
            <div style="height:6px;background:#3D2514;border-radius:99px;overflow:hidden;">
              <div style="height:100%;width:${((sp.idx + 1) / sp.puzzles.length) * 100}%;background:#F6C85A;"></div>
            </div>
          </div>
          <div class="wood-plaque" style="padding:5px 10px;display:flex;align-items:center;gap:4px;">
            <img class="ico-16" src="${ASSET}/icons/${sp.correctCount >= 1 ? 'star-wood-on' : 'star-wood-off'}.svg" alt="" />
            <img class="ico-16" src="${ASSET}/icons/${sp.correctCount >= 2 ? 'star-wood-on' : 'star-wood-off'}.svg" alt="" />
            <img class="ico-16" src="${ASSET}/icons/${sp.correctCount >= 3 ? 'star-wood-on' : 'star-wood-off'}.svg" alt="" />
            <span style="font-size:13px;font-weight:900;margin-left:3px;">${sp.score}</span>
          </div>
        </div>

        <div class="parchment-panel" style="position:absolute;left:12px;right:12px;top:92px;padding:9px 11px;margin:0;z-index:5;background:rgba(255,252,244,0.93);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span class="tag ${subjMeta.tagClass}">${icon(subjMeta.iconKey)}<span>${esc(subjMeta.name)}</span></span>
            <span style="font-size:11px;color:#7A5E42;font-weight:700;">${esc(sp.tierMeta.label)} · ${esc(sp.tierMeta.badge)}</span>
          </div>
          <div style="font-size:15px;font-weight:900;line-height:1.35;">${esc(p.title)}</div>
          <div style="font-size:12px;color:#5C432C;margin-top:3px;">猫头鹰提示：${esc(p.hint)}</div>
        </div>

        <div style="position:absolute;left:18px;right:18px;bottom:4px;display:flex;align-items:flex-end;justify-content:space-between;z-index:4;">
          ${renderMageRig({ extraCls: sp.cauldronSplash || sp.status === 'solved' ? 'state-casting' : '', sizeStyle: 'width:82px;height:102px;', withSpirit: false, isCasting: Boolean(sp.cauldronSplash || sp.status === 'solved') })}
          <div class="cauldron-box ${sp.cauldronSplash || sp.status === 'solved' ? 'splash' : ''}">
            <div class="brew-bubble b1"></div>
            <div class="brew-bubble b2"></div>
            <div class="brew-bubble b3"></div>
            <img src="${ASSET}/icons/mode-cauldron.svg" style="width:82px;height:82px;" alt="" />
          </div>
          ${renderOwlRig({ cheer: Boolean(sp.cauldronSplash || sp.status === 'solved') })}
        </div>
      </div>

      <div class="workbench-console" id="workbench-dropzone">
        <div style="background:rgba(48,28,14,0.44);border:2.5px solid ${sp.status === 'wrong' ? '#B63A27' : sp.status === 'solved' ? '#4D9E5B' : '#382417'};border-radius:13px;padding:10px;margin-bottom:10px;">
          <div style="text-align:center;font-size:11px;color:#F4DFBC;font-weight:700;margin-bottom:8px;">
            ${sp.status === 'wrong' ? '药剂反应失衡！轻触镶槽取回重调' : '拖动魔药瓶至坩埚或轻触瓶身，按序注入炼金槽'}
          </div>
          <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:7px;">
            ${sp.slots
              .map(
                (s, i) => `
              <div class="brass-socket ${s.tileId ? 'filled' : ''}" data-action="spell-slot" data-index="${i}">
                ${esc(s.text || '·')}
              </div>`
              )
              .join('')}
          </div>
        </div>

        ${
          sp.status === 'playing' || sp.status === 'wrong'
            ? `<div style="display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-bottom:11px;">
                 <button type="button" class="craft-btn btn-parchment" style="font-size:12px;padding:5px 11px;" data-action="spell-clear">
                   ${icon('brass-gears')}<span>重置坩埚</span>
                 </button>
                 <button type="button" class="craft-btn btn-gold" style="font-size:12px;padding:5px 11px;" data-action="spell-hint">
                   ${icon('mana-crystal')}<span>魔晶导流(${sp.hintsLeft > 0 ? '余' + sp.hintsLeft : '15'})</span>
                 </button>
                 ${
                   sp.wrongAttempts >= 2
                     ? `<button type="button" class="craft-btn" style="font-size:12px;padding:5px 11px;background:#F4C4B4;color:#6B1E12;" data-action="spell-reveal">
                          ${icon('quill-scroll')}<span>揭晓秘方</span>
                        </button>`
                     : ''
                 }
               </div>
               <div style="background:rgba(54,32,16,0.3);border:2px solid #382417;border-radius:13px;padding:10px 8px 8px;">
                 <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:9px;">
                   ${sp.tiles
                     .map(
                       (t) => `
                     <div class="bottle-item ${t.used ? 'empty' : ''}" draggable="${!t.used}"
                          data-action="spell-tile" data-id="${esc(t.tileId)}">
                       <img src="${t.bottle}" style="width:34px;height:34px;pointer-events:none;" alt="" />
                       <span style="font-size:16px;font-weight:900;color:#2E1B0E;pointer-events:none;">${esc(t.text)}</span>
                     </div>`
                     )
                     .join('')}
                 </div>
                 <div style="height:8px;margin-top:8px;background:linear-gradient(180deg,#B88450,#6F4826);border:2px solid #382417;border-radius:5px;"></div>
               </div>`
            : `<div class="parchment-panel" style="margin:0;">
                 <div style="display:flex;align-items:center;gap:6px;font-size:15px;font-weight:900;margin-bottom:5px;">
                   ${icon('quill-scroll', 'ico-20')}
                   <span>${sp.status === 'solved' ? '秘药炼成！彩虹魔力共鸣绽放' : '已显现真言秘方并收录入魔导手札'}</span>
                 </div>
                 <div style="font-size:13px;color:#4E3723;line-height:1.5;margin-bottom:11px;">${esc(p.explain)}</div>
                 <button type="button" class="craft-btn btn-gold w-full" data-action="spell-next">
                   ${sp.idx + 1 >= sp.puzzles.length ? '检阅炼金成果' : '调配下一剂'}
                 </button>
               </div>`
        }
      </div>

      ${sp.finished && sp.settlement ? renderSettlementModal({
        stars: sp.stars,
        title: '树屋炼金试炼圆满完成',
        subtitle: `总分 ${sp.score} · 独立炼成 ${sp.correctCount}/${sp.puzzles.length} 剂`,
        settlement: sp.settlement,
        replayAction: 'spell-replay'
      }) : ''}
    `;

    // 绑定 HTML5 拖拽药水瓶到坩埚/工作台
    elMain.querySelectorAll('.bottle-item[draggable="true"]').forEach((bottle) => {
      bottle.addEventListener('dragstart', (ev) => {
        ev.dataTransfer.setData('text/plain', bottle.dataset.id);
      });
    });
    ['cauldron-dropzone', 'workbench-dropzone'].forEach((zoneId) => {
      const zone = document.getElementById(zoneId);
      if (!zone) return;
      zone.addEventListener('dragover', (ev) => ev.preventDefault());
      zone.addEventListener('drop', (ev) => {
        ev.preventDefault();
        const id = ev.dataTransfer.getData('text/plain');
        if (id) pourBottle(id);
      });
    });
  }

  // ================== 5. 魔导手札（错题秘卷） ==================
  function renderNotebook() {
    const profile = storage.loadProfile();
    const filter = state.notebookFilter;
    const list = profile.mistakes.filter((m) => filter === 'all' || m.subject === filter);
    const playableCount = list.filter((m) => Array.isArray(m.options) && m.options.length >= 2).length;
    const tabs = [
      { id: 'all', name: '全部' },
      { id: 'math', name: '数理' },
      { id: 'general', name: '文史' },
      { id: 'english', name: '语灵' }
    ];

    elMain.innerHTML = `
      <section class="brass-console" style="margin-bottom:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:11px;">
          <div style="display:flex;align-items:center;gap:8px;">
            ${icon('quill-scroll', 'ico-28')}
            <div>
              <div style="font-size:16px;font-weight:900;">迷雾错题魔导手札</div>
              <div style="font-size:12px;color:#EAD3AF;">待净化 ${list.length} 卷 · 已封印 ${profile.mistakesCleared || 0} 卷</div>
            </div>
          </div>
          ${
            playableCount > 0
              ? `<button type="button" class="craft-btn btn-gold" style="font-size:12px;padding:7px 11px;" data-action="review-battle">
                   讨伐试炼 (${playableCount})
                 </button>`
              : ''
          }
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);background:#5B3B20;border:2px solid #382417;border-radius:10px;padding:3px;gap:4px;">
          ${tabs
            .map(
              (t) => `
            <button type="button" style="border:${filter === t.id ? '1.5px solid #382417' : 'none'};background:${filter === t.id ? '#F8ECD2' : 'transparent'};color:${filter === t.id ? '#3A2312' : '#DFC6A2'};border-radius:7px;padding:6px 0;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;"
                    data-action="nb-filter" data-subject="${t.id}">${t.name}</button>`
            )
            .join('')}
        </div>
      </section>

      ${
        list.length === 0
          ? `<section class="parchment-panel" style="text-align:center;padding:34px 18px;">
               <img src="${ASSET}/sprites/owl-scholar.png" style="width:78px;height:70px;object-fit:contain;margin-bottom:8px;" alt="" />
               <div style="font-size:17px;font-weight:900;margin-bottom:6px;">手札澄澈无瑕，暂无迷雾错题</div>
               <div style="font-size:13px;color:#6B523B;line-height:1.5;margin-bottom:18px;">在秘境吟唱战与炼金调配中失误的卷轴会自动铭刻于此，供随时复盘净化。</div>
               <button type="button" class="craft-btn btn-gold" data-action="go-home">返回奇幻大陆探险</button>
             </section>`
          : list
              .map((item) => {
                const sm = storage.SUBJECT_META[item.subject] || storage.SUBJECT_META.all;
                return `
                <section class="parchment-panel">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <div style="display:flex;gap:6px;align-items:center;">
                      <span class="tag ${sm.tagClass}">${icon(sm.iconKey)}<span>${esc(sm.shortName)}</span></span>
                      <span class="tag" style="background:#F6D8CE;color:#8E2B19;border-color:#8E2B19;">迷雾 ×${item.wrongCount || 1}</span>
                    </div>
                    <button type="button" class="craft-btn btn-gold" style="font-size:11px;padding:4px 10px;border-radius:99px;"
                            data-action="nb-master" data-id="${esc(item.id)}">
                      ${icon('wax-medal')}<span>火漆封印</span>
                    </button>
                  </div>
                  <div style="font-size:15px;font-weight:900;line-height:1.45;">${esc(item.prompt)}</div>
                  <div style="margin-top:9px;background:#E5F2DF;border:1.5px solid #4B7A47;border-radius:8px;padding:7px 10px;font-size:13px;">
                    <span style="color:#2B5429;font-weight:700;">真言正解：</span>
                    <span style="color:#1F441E;font-weight:900;">${esc(item.answerText)}</span>
                  </div>
                  ${
                    item.explain
                      ? `<div style="margin-top:8px;background:rgba(142,105,67,0.12);border-radius:8px;padding:8px 10px;font-size:12px;color:#4E3724;line-height:1.5;display:flex;gap:6px;align-items:flex-start;">
                           ${icon('quill-scroll')}
                           <span>${esc(item.explain)}</span>
                         </div>`
                      : ''
                  }
                </section>`;
              })
              .join('')
      }
    `;
  }

  // ================== 6. 学徒营地（立绘卡与勋章墙） ==================
  function renderProfile() {
    const profile = storage.loadProfile();
    const rank = storage.getRankInfo(profile.xp);
    const subjRows = [
      { id: 'math', name: '数理浮岛 · 数学思维', iconKey: 'biome-math', color: '#47A8B5' },
      { id: 'general', name: '云梦竹林 · 语文百科', iconKey: 'biome-general', color: '#5D9B59' },
      { id: 'english', name: '语灵沼泽 · 趣味英语', iconKey: 'biome-english', color: '#8E62C7' }
    ].map((s) => {
      const st = profile.subjectStats[s.id] || { answered: 0, correct: 0 };
      const rate = st.answered > 0 ? Math.round((st.correct / st.answered) * 100) : 0;
      return { ...s, ...st, rate };
    });

    elMain.innerHTML = `
      <section class="parchment-panel">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:13px;">
          <div style="width:76px;height:88px;border-radius:14px;background:radial-gradient(circle,#FFFDF7,#EEDBB6);border:2px solid #4A3120;display:flex;align-items:center;justify-content:center;flex-shrink:0;overflow:hidden;">
            ${renderMageRig({ sizeStyle: 'width:68px;height:84px;' })}
          </div>
          <div style="flex:1;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span style="font-size:18px;font-weight:900;">${esc(profile.nickname)} · ${esc(rank.title)}</span>
              <span class="tag" style="background:#7A512D;color:#FFF6E3;">阶位 ${rank.level}</span>
            </div>
            <div style="font-size:12px;color:#6B523B;margin:4px 0 7px;">魔导资历 ${profile.xp}/${rank.nextMinXp} · 下一阶：${esc(rank.nextTitle)}</div>
            <div style="height:10px;background:#4A301B;border:2px solid #382417;border-radius:99px;overflow:hidden;">
              <div style="height:100%;width:${rank.progressPercent}%;background:linear-gradient(90deg,#E8A838,#FBE07A);"></div>
            </div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:7px;">
          <div style="background:rgba(138,98,58,0.14);border:2px solid #8E6943;border-radius:10px;padding:8px 4px;text-align:center;">
            <div style="font-size:17px;font-weight:900;">${profile.gamesPlayed}</div>
            <div style="font-size:11px;color:#6B523B;">出征次数</div>
          </div>
          <div style="background:rgba(138,98,58,0.14);border:2px solid #8E6943;border-radius:10px;padding:8px 4px;text-align:center;">
            <div style="font-size:17px;font-weight:900;">${profile.stars}</div>
            <div style="font-size:11px;color:#6B523B;">星辉宝石</div>
          </div>
          <div style="background:rgba(138,98,58,0.14);border:2px solid #8E6943;border-radius:10px;padding:8px 4px;text-align:center;">
            <div style="font-size:17px;font-weight:900;">${profile.maxComboEver}</div>
            <div style="font-size:11px;color:#6B523B;">最高连咏</div>
          </div>
          <div style="background:rgba(138,98,58,0.14);border:2px solid #8E6943;border-radius:10px;padding:8px 4px;text-align:center;">
            <div style="font-size:17px;font-weight:900;">${profile.mistakesCleared}</div>
            <div style="font-size:11px;color:#6B523B;">封印错题</div>
          </div>
        </div>
      </section>

      <section class="parchment-panel">
        <div style="font-size:15px;font-weight:900;margin-bottom:10px;padding-bottom:6px;border-bottom:1.5px dashed rgba(112,80,48,0.35);">三界秘境共鸣度</div>
        ${subjRows
          .map(
            (r) => `
          <div style="margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;margin-bottom:4px;">
              <span style="display:flex;align-items:center;gap:5px;font-weight:800;">${icon(r.iconKey)}<span>${r.name}</span></span>
              <span style="font-size:12px;color:#6B523B;font-weight:700;">${r.correct}/${r.answered} · ${r.rate}%</span>
            </div>
            <div style="height:10px;background:#E2D1B2;border:2px solid #382417;border-radius:99px;overflow:hidden;">
              <div style="height:100%;width:${r.rate}%;background:${r.color};"></div>
            </div>
          </div>`
          )
          .join('')}
      </section>

      <section class="parchment-panel">
        <div style="font-size:15px;font-weight:900;margin-bottom:10px;padding-bottom:6px;border-bottom:1.5px dashed rgba(112,80,48,0.35);">
          魔导公会勋章墙（${profile.unlockedAchievements.length}/${storage.ACHIEVEMENTS.length}）
        </div>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;">
          ${storage.ACHIEVEMENTS.map((a) => {
            const on = profile.unlockedAchievements.indexOf(a.id) !== -1;
            return `
              <div style="border-radius:11px;padding:10px 9px;border:2px solid #382417;background:${on ? 'linear-gradient(180deg,#FFF7DB,#F5DC9B)' : '#E5D7BE'};opacity:${on ? '1' : '0.72'};">
                ${icon(on ? a.iconKey : 'lock-iron', 'ico-28')}
                <div style="font-size:14px;font-weight:900;margin-top:4px;">${esc(a.title)}</div>
                <div style="font-size:11px;color:#6B523B;margin-top:2px;line-height:1.35;">${esc(a.desc)}</div>
              </div>`;
          }).join('')}
        </div>
      </section>

      <section class="brass-console">
        <div style="font-size:14px;font-weight:900;margin-bottom:8px;">切换学徒性别形象</div>
        <div style="display:flex;gap:8px;margin-bottom:13px;">
          ${storage.GENDERS.map(
            (g) => `
            <button type="button" class="craft-btn ${profile.gender === g.id ? 'btn-gold' : 'btn-parchment'}"
                    style="flex:1;font-size:12px;padding:8px 6px;"
                    data-action="switch-gender" data-gender="${g.id}">
              ${esc(g.shortLabel)} · ${esc(g.label)}
            </button>`
          ).join('')}
        </div>
        <div style="text-align:center;">
          <button type="button" class="craft-btn btn-parchment" style="font-size:12px;padding:7px 14px;" data-action="reset-profile">重铸本地魔导档案</button>
        </div>
      </section>
    `;
  }

  function renderSettlementModal({ stars, title, subtitle, settlement, replayAction }) {
    return `
      <div class="modal-mask">
        <div class="modal-scroll">
          <div style="display:flex;justify-content:center;gap:10px;margin-bottom:10px;">
            <img style="width:42px;height:42px;" src="${ASSET}/icons/${stars >= 1 ? 'star-wood-on' : 'star-wood-off'}.svg" alt="" />
            <img style="width:42px;height:42px;" src="${ASSET}/icons/${stars >= 2 ? 'star-wood-on' : 'star-wood-off'}.svg" alt="" />
            <img style="width:42px;height:42px;" src="${ASSET}/icons/${stars >= 3 ? 'star-wood-on' : 'star-wood-off'}.svg" alt="" />
          </div>
          <div style="font-size:19px;font-weight:900;">${esc(title)}</div>
          <div style="font-size:13px;color:#6B523B;margin:6px 0 13px;">${esc(subtitle)}</div>
          <div style="display:flex;justify-content:center;gap:8px;margin-bottom:12px;">
            <span class="tag tag-all" style="font-size:12px;padding:4px 10px;">${icon('mana-crystal')}<span>+${settlement.earnedCoins} 魔力水晶</span></span>
            <span class="tag tag-all" style="font-size:12px;padding:4px 10px;">${icon('star-wood-on')}<span>+${settlement.earnedXp} 魔导资历</span></span>
          </div>
          ${
            settlement.rankUp
              ? `<div style="background:#F7D479;border:2px solid #382417;padding:7px;border-radius:9px;font-size:13px;font-weight:900;margin-bottom:9px;">
                   晋升新阶位：${esc(settlement.rankUp.title)}
                 </div>`
              : ''
          }
          ${
            settlement.newlyUnlockedBadges && settlement.newlyUnlockedBadges.length > 0
              ? `<div style="background:#E5F2DF;border:2px solid #382417;padding:7px;border-radius:9px;font-size:13px;font-weight:900;margin-bottom:9px;">
                   授予新勋章：${esc(settlement.newlyUnlockedBadges[0].title)}
                 </div>`
              : ''
          }
          <div style="display:flex;gap:10px;margin-top:10px;">
            <button type="button" class="craft-btn btn-parchment" style="flex:1;" data-action="go-home">返回大陆</button>
            <button type="button" class="craft-btn btn-gold" style="flex:1;" data-action="${replayAction}">再次试炼</button>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    if (state.route === 'home') renderHome();
    else if (state.route === 'notebook') renderNotebook();
    else if (state.route === 'profile') renderProfile();
    else if (state.route === 'quiz') renderQuiz();
    else if (state.route === 'match') renderMatch();
    else if (state.route === 'spell') renderSpell();
  }

  // ================== 事件委托 ==================
  elMain.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    if (action === 'toggle-sound') {
      const enabled = audio ? audio.toggleSound() : false;
      syncChromeIcons();
      showToast(enabled ? '秘境音律已开启' : '秘境音律已静音');
      render();
    } else if (action === 'open-creator') {
      const p = storage.loadProfile();
      playTone('tap');
      state.showCreator = true;
      state.draftGender = p.gender || 'girl';
      state.draftNickname = p.nickname || '星露';
      state.draftAgeTier = p.ageTier || 'junior';
      render();
    } else if (action === 'draft-gender') {
      const inp = document.getElementById('creator-name-input');
      if (inp) state.draftNickname = inp.value;
      const nextG = target.dataset.gender === 'boy' ? 'boy' : 'girl';
      const prevDef = storage.getGenderMeta(state.draftGender).defaultName;
      const nextDef = storage.getGenderMeta(nextG).defaultName;
      if (!state.draftNickname || state.draftNickname === prevDef) {
        state.draftNickname = nextDef;
      }
      state.draftGender = nextG;
      playTone('tap');
      render();
    } else if (action === 'draft-age') {
      const inp = document.getElementById('creator-name-input');
      if (inp) state.draftNickname = inp.value;
      state.draftAgeTier = target.dataset.tier;
      playTone('tap');
      render();
    } else if (action === 'confirm-creator') {
      const inp = document.getElementById('creator-name-input');
      if (inp) state.draftNickname = inp.value;
      storage.completeCharacterCreation({
        gender: state.draftGender,
        nickname: state.draftNickname,
        ageTier: state.draftAgeTier
      });
      state.showCreator = false;
      syncChromeIcons();
      playTone('create');
      if (audio) audio.playBgm('world');
      render();
    } else if (action === 'switch-gender') {
      storage.setGender(target.dataset.gender);
      syncChromeIcons();
      playTone('create');
      showToast('已切换学徒性别形象');
      render();
    } else if (action === 'set-tier') {
      playTone('tap');
      storage.setAgeTier(target.dataset.tier);
      render();
    } else if (action === 'set-subject') {
      playTone('tap');
      const prevSubj = storage.loadProfile().selectedSubject;
      const nextSubj = target.dataset.subject;
      if (prevSubj === nextSubj) return;
      const prevNode = BIOME_NODES.find((b) => b.id === prevSubj) || BIOME_NODES[2];
      const nextNode = BIOME_NODES.find((b) => b.id === nextSubj) || BIOME_NODES[2];
      storage.setSelectedSubject(nextSubj);

      // 原地平滑移动小法师并播放欢快跳跃行走骨骼，不整页重绘导致地图闪烁
      const wrap = document.getElementById('map-mage-wrap');
      const rig = document.getElementById('map-mage-rig');
      if (wrap && rig) {
        elMain.querySelectorAll('.biome-pin').forEach((pin) => {
          pin.classList.toggle('active', pin.dataset.subject === nextSubj);
        });
        rig.classList.toggle('face-left', nextNode.left < prevNode.left);
        rig.classList.add('state-walking');
        wrap.style.left = `${nextNode.left - 11}%`;
        wrap.style.top = `${nextNode.top + 2}%`;
        setTimeout(() => {
          if (state.route === 'home') render();
        }, 520);
      } else {
        render();
      }
    } else if (action === 'start-game') {
      playTone('tap');
      const profile = storage.loadProfile();
      let mode = target.dataset.mode;
      if (mode === 'random') {
        const modes = ['quiz', 'match', 'spell'];
        mode = modes[Math.floor(Math.random() * modes.length)];
      }
      navigate(mode, { subject: profile.selectedSubject, ageTier: profile.ageTier });
    } else if (action === 'go-notebook') {
      navigate('notebook');
    } else if (action === 'go-home') {
      navigate('home');
    } else if (action === 'quiz-5050') {
      const qz = state.quiz;
      if (!qz || qz.answered || Object.keys(qz.hidden).length > 0) return;
      if (qz.freeHint <= 0 && !storage.spendCoins(15).ok) {
        showToast('需消耗 15 魔力水晶');
        return;
      }
      const q = qz.questions[qz.idx];
      const wrongs = [0, 1, 2, 3].filter((i) => i < q.options.length && i !== q.answerIndex);
      gameEngine.shuffle(wrongs).slice(0, 2).forEach((i) => { qz.hidden[i] = true; });
      qz.freeHint = Math.max(0, qz.freeHint - 1);
      playTone('tap');
      render();
    } else if (action === 'quiz-pick') {
      const qz = state.quiz;
      if (!qz || qz.answered || qz.finished) return;
      const idx = Number(target.dataset.index);
      if (qz.hidden[idx]) return;
      clearActiveTimer();
      const q = qz.questions[qz.idx];
      const ok = idx === q.answerIndex;
      storage.recordAnswer({ question: q, isCorrect: ok, isReviewMode: qz.review });
      qz.answered = true;
      qz.selected = idx;
      qz.lastOk = ok;
      if (ok) {
        playTone('cast');
        qz.combo += 1;
        qz.maxCombo = Math.max(qz.maxCombo, qz.combo);
        qz.correctCount += 1;
        qz.score += 100 + Math.min(qz.combo, 6) * 20 + qz.timeLeft * 3;
        const nextHp = Math.max(0, qz.monsterHp - 1);
        const popText = qz.combo >= 2 ? `连咏×${qz.combo} 暴击!` : '破障 -1';
        triggerQuizCastVfx(nextHp, popText);
      } else {
        playTone('err');
        qz.combo = 0;
        const nextHearts = Math.max(0, qz.hearts - 1);
        triggerQuizCounterVfx(nextHearts);
      }
    } else if (action === 'quiz-next') {
      const qz = state.quiz;
      if (qz.hearts <= 0 || qz.idx + 1 >= qz.questions.length) {
        clearActiveTimer();
        const ratio = qz.correctCount / Math.max(1, qz.questions.length);
        let stars = qz.correctCount > 0 ? 1 : 0;
        if (ratio >= 0.65) stars = 2;
        if (ratio >= 0.9 && qz.hearts === 3) stars = 3;
        qz.stars = stars;
        qz.finished = true;
        qz.settlement = storage.settleGameSession({
          mode: 'quiz',
          ageTier: qz.ageTier,
          score: qz.score,
          stars,
          correctCount: qz.correctCount,
          maxCombo: qz.maxCombo
        });
        playTone('win');
        render();
      } else {
        qz.idx += 1;
        qz.hidden = {};
        qz.selected = -1;
        qz.answered = false;
        qz.timeLeft = qz.maxTime;
        render();
        startQuizTimer();
      }
    } else if (action === 'quiz-replay') {
      initQuiz({ subject: state.quiz.subject, ageTier: state.quiz.ageTier, review: state.quiz.review });
    } else if (action === 'match-tap') {
      const m = state.match;
      if (!m || m.locked || m.finished) return;
      const idx = Number(target.dataset.index);
      const card = m.cards[idx];
      if (!card || card.matched) return;
      if (m.firstIdx === idx) {
        card.selected = false;
        m.firstIdx = -1;
        render();
        return;
      }
      if (m.firstIdx === -1) {
        playTone('tap');
        card.selected = true;
        m.firstIdx = idx;
        m.hintPairId = '';
        render();
        return;
      }
      const prev = m.cards[m.firstIdx];
      if (prev.pairId === card.pairId && prev.side !== card.side) {
        playTone('ok');
        prev.selected = false;
        prev.matched = true;
        card.selected = false;
        card.matched = true;
        m.firstIdx = -1;
        m.combo += 1;
        m.maxCombo = Math.max(m.maxCombo, m.combo);
        m.matchedPairs += 1;
        m.score += 120 + m.combo * 25;
        m.beamSurge = true;
        m.toast = `星轨共鸣：${card.note}`;
        storage.recordAnswer({ question: { id: prev.pairId, subject: prev.subject }, isCorrect: true });
        render();
        setTimeout(() => {
          if (state.match) {
            state.match.beamSurge = false;
            if (!state.match.finished && state.route === 'match') render();
          }
        }, 480);
        if (m.matchedPairs >= m.pairCount) setTimeout(finishMatch, 320);
      } else {
        playTone('err');
        prev.selected = false;
        prev.wrongFlash = true;
        card.selected = false;
        card.wrongFlash = true;
        m.firstIdx = -1;
        m.combo = 0;
        m.mistakes += 1;
        m.locked = true;
        m.toast = '两枚棱晶魔力排斥，请重新审视碑文';
        render();
        setTimeout(() => {
          if (!state.match) return;
          state.match.cards.forEach((c) => { c.wrongFlash = false; });
          state.match.locked = false;
          render();
        }, 440);
      }
    } else if (action === 'match-hint') {
      const m = state.match;
      if (!m || m.hintsLeft <= 0 || m.finished) return;
      const targetCard = m.cards.find((c) => !c.matched);
      if (!targetCard) return;
      m.hintPairId = targetCard.pairId;
      m.hintsLeft -= 1;
      m.toast = `星盘指针已唤醒一对共鸣：${targetCard.note}`;
      playTone('tap');
      render();
      setTimeout(() => {
        if (state.match) {
          state.match.hintPairId = '';
          render();
        }
      }, 1500);
    } else if (action === 'match-replay') {
      initMatch({ subject: state.match.subject, ageTier: state.match.ageTier });
    } else if (action === 'spell-tile') {
      pourBottle(target.dataset.id);
    } else if (action === 'spell-slot') {
      const sp = state.spell;
      if (!sp || sp.status === 'solved' || sp.status === 'revealed') return;
      const slot = sp.slots[Number(target.dataset.index)];
      if (!slot || !slot.tileId) return;
      const tile = sp.tiles.find((t) => t.tileId === slot.tileId);
      if (tile) tile.used = false;
      slot.tileId = '';
      slot.text = '';
      sp.status = 'playing';
      playTone('tap');
      render();
    } else if (action === 'spell-clear') {
      const sp = state.spell;
      sp.slots.forEach((s) => { s.tileId = ''; s.text = ''; });
      sp.tiles.forEach((t) => { t.used = false; });
      sp.status = 'playing';
      render();
    } else if (action === 'spell-hint') {
      const sp = state.spell;
      const p = sp.puzzles[sp.idx];
      if (sp.hintsLeft <= 0 && !storage.spendCoins(15).ok) {
        showToast('需消耗 15 魔力水晶');
        return;
      }
      const k = sp.slots.findIndex((s, i) => s.text !== p.tokens[i]);
      if (k === -1) return;
      if (sp.slots[k].tileId) {
        const old = sp.tiles.find((t) => t.tileId === sp.slots[k].tileId);
        if (old) old.used = false;
        sp.slots[k].tileId = '';
        sp.slots[k].text = '';
      }
      let cand = sp.tiles.find((t) => !t.used && t.text === p.tokens[k]);
      if (!cand) {
        for (let j = k + 1; j < sp.slots.length; j++) {
          if (sp.slots[j].text === p.tokens[k]) {
            cand = sp.tiles.find((t) => t.tileId === sp.slots[j].tileId);
            sp.slots[j].tileId = '';
            sp.slots[j].text = '';
            break;
          }
        }
      }
      if (!cand) return;
      cand.used = true;
      sp.slots[k].tileId = cand.tileId;
      sp.slots[k].text = cand.text;
      sp.hintsLeft = Math.max(0, sp.hintsLeft - 1);
      sp.status = 'playing';
      playTone('tap');
      if (sp.slots.every((s) => Boolean(s.tileId))) validateSpell();
      else render();
    } else if (action === 'spell-reveal') {
      const sp = state.spell;
      const p = sp.puzzles[sp.idx];
      storage.recordAnswer({ question: p, isCorrect: false });
      sp.slots = p.tokens.map((txt, i) => ({ slotIndex: i, tileId: 'rev_' + i, text: txt }));
      sp.status = 'revealed';
      sp.combo = 0;
      render();
    } else if (action === 'spell-next') {
      const sp = state.spell;
      if (sp.idx + 1 >= sp.puzzles.length) {
        const total = Math.max(1, sp.puzzles.length);
        let stars = sp.correctCount >= 1 ? 1 : 0;
        if (sp.correctCount >= Math.ceil(total * 0.7)) stars = 2;
        if (sp.correctCount === total) stars = 3;
        sp.stars = stars;
        sp.finished = true;
        sp.settlement = storage.settleGameSession({
          mode: 'spell',
          ageTier: sp.ageTier,
          score: sp.score,
          stars,
          correctCount: sp.correctCount,
          maxCombo: sp.maxCombo
        });
        playTone('win');
        render();
      } else {
        loadSpellPuzzle(sp.idx + 1);
      }
    } else if (action === 'spell-replay') {
      initSpell({ subject: state.spell.subject, ageTier: state.spell.ageTier });
    } else if (action === 'nb-filter') {
      state.notebookFilter = target.dataset.subject;
      render();
    } else if (action === 'nb-master') {
      storage.removeMistake(target.dataset.id);
      showToast('已施加火漆封印！');
      playTone('ok');
      render();
    } else if (action === 'review-battle') {
      const profile = storage.loadProfile();
      navigate('quiz', { subject: state.notebookFilter, ageTier: profile.ageTier, review: true });
    } else if (action === 'reset-profile') {
      if (window.confirm('确定要重铸魔导档案并清空所有星辉、魔力水晶与手札记录吗？')) {
        storage.resetProfile();
        showToast('魔导档案已重铸');
        render();
      }
    }
  });

  elTabbar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    playTone('tap');
    navigate(btn.dataset.tab);
  });

  elBack.addEventListener('click', () => {
    playTone('tap');
    navigate('home');
  });

  elSound.addEventListener('click', () => {
    const enabled = audio ? audio.toggleSound() : false;
    syncChromeIcons();
    showToast(enabled ? '秘境音律已开启' : '秘境音律已静音');
  });

  storage.touchDailyStreak();
  navigate('home');
})();
