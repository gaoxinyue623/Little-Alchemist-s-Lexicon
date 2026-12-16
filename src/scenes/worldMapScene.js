/**
 * 全景 60fps 2.5D 立体吉卜力山水大世界探索场景 (WorldMapScene)
 * - 1:1 原画等比世界坐标系 (_getWorldFrame)：严格锁定 768:1376 原画纵横比，任何屏幕尺寸下 0 拉伸、0 压扁
 * - 多层立体微缩沙盘景深 (2.5D Diorama Depth)：
 *   1. 远景与地形层：精修高反差立体光影山水原画
 *   2. 地表立体细节层：透视缩扁石板踏步阶梯、中心自转鎏金星盘日晷、溪谷闪烁水波、竹林飘叶萤火、木屋袅袅炊烟与暖灯呼吸光晕、浮空岛飞瀑光尘
 *   3. Y 轴深度遮挡排序层 (Y-Sorted Entities)：带地面投影悬浮高度感的 3D 秘境图腾柱 + 9 部件骨骼小法师沿山径真实跑动
 *   4. 前景空气透视层：左上丁达尔暖阳斜射光束 + 1.26x 视差速率边缘云朵（拖动地图即呈现真实三维视差！）
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const bridge = mods.bridge || require('../platform/bridge');
  const ui = mods.storybookUi || require('../ui/storybookUi');
  const eggyArt = mods.eggyWorldArt || require('../ui/eggyWorldArt');
  const { MagePuppetRig } = mods.actors || require('../actors/magePuppet');
  const { WorldExploreLayer } = mods.worldExploreLayer || require('./worldExploreLayer');
  const livingMapFx = mods.livingMapFx || require('./livingMapFx');

  const MAP_NATIVE_ASPECT = 768 / 1376;

  // 八大秘境路标（锁定在 768:1376 新版八大地标厚涂原画坐标，配备八大独立科目徽章与直观学科标识）
  const BIOME_NODES = [
    { id: 'logic', rx: 0.22, ry: 0.24, standNode: 'n_logic', label: '奇巧机关城', subjectTag: '逻辑', icon: 'assets/ui/biome-logic.png' },
    { id: 'math', rx: 0.53, ry: 0.17, standNode: 'n_math', label: '数理浮岛', subjectTag: '数理', icon: 'assets/ui/biome-math.png' },
    { id: 'science', rx: 0.80, ry: 0.30, standNode: 'n_science', label: '星海博物湾', subjectTag: '科学', icon: 'assets/ui/biome-science.png' },
    { id: 'general', rx: 0.19, ry: 0.48, standNode: 'n_general', label: '云梦竹林', subjectTag: '语文', icon: 'assets/ui/biome-general.png' },
    { id: 'all', rx: 0.50, ry: 0.48, standNode: 'n_center', label: '万象星坛', subjectTag: '全科', icon: 'assets/ui/biome-all.png' },
    { id: 'art', rx: 0.81, ry: 0.54, standNode: 'n_art', label: '幻彩音画廊', subjectTag: '音画', icon: 'assets/ui/biome-art.png' },
    { id: 'life', rx: 0.27, ry: 0.72, standNode: 'n_life', label: '生活百科镇', subjectTag: '生活', icon: 'assets/ui/biome-life.png' },
    { id: 'english', rx: 0.76, ry: 0.74, standNode: 'n_english', label: '语灵溪谷', subjectTag: '英语', icon: 'assets/ui/biome-english.png' }
  ];

  // 石板山径与木桥折线寻路拓扑图
  const WAYPOINTS = {
    n_logic: { rx: 0.27, ry: 0.26, edges: ['n_math', 'n_general', 'n_upper_stair'] },
    n_math: { rx: 0.47, ry: 0.22, edges: ['n_upper_stair', 'n_science', 'n_logic'] },
    n_science: { rx: 0.71, ry: 0.33, edges: ['n_math', 'n_center', 'n_art'] },
    n_upper_stair: { rx: 0.48, ry: 0.35, edges: ['n_math', 'n_center', 'n_logic'] },
    n_general: { rx: 0.29, ry: 0.48, edges: ['n_bamboo_bridge', 'n_life_bridge', 'n_logic'] },
    n_bamboo_bridge: { rx: 0.39, ry: 0.49, edges: ['n_general', 'n_center'] },
    n_center: { rx: 0.47, ry: 0.51, edges: ['n_upper_stair', 'n_bamboo_bridge', 'n_river_bend', 'n_science', 'n_art'] },
    n_art: { rx: 0.72, ry: 0.54, edges: ['n_science', 'n_center', 'n_english'] },
    n_life_bridge: { rx: 0.34, ry: 0.62, edges: ['n_general', 'n_life', 'n_center'] },
    n_life: { rx: 0.30, ry: 0.73, edges: ['n_life_bridge', 'n_river_bend'] },
    n_river_bend: { rx: 0.55, ry: 0.65, edges: ['n_center', 'n_english', 'n_life'] },
    n_english: { rx: 0.66, ry: 0.76, edges: ['n_river_bend', 'n_art'] }
  };

  // 用于在地面绘制 2.5D 立体砂岩踏步石的边列表
  const PATH_SEGMENTS = [
    ['n_logic', 'n_math', 5],
    ['n_logic', 'n_general', 5],
    ['n_math', 'n_upper_stair', 5],
    ['n_upper_stair', 'n_center', 5],
    ['n_math', 'n_science', 5],
    ['n_science', 'n_center', 5],
    ['n_science', 'n_art', 5],
    ['n_center', 'n_art', 5],
    ['n_art', 'n_english', 5],
    ['n_general', 'n_bamboo_bridge', 4],
    ['n_bamboo_bridge', 'n_center', 3],
    ['n_general', 'n_life_bridge', 4],
    ['n_life_bridge', 'n_life', 4],
    ['n_life', 'n_river_bend', 5],
    ['n_center', 'n_river_bend', 5],
    ['n_river_bend', 'n_english', 5]
  ];

  function findWaypointPath(startId, goalId) {
    if (startId === goalId) return [WAYPOINTS[goalId]];
    const queue = [[startId]];
    const visited = new Set([startId]);
    while (queue.length > 0) {
      const path = queue.shift();
      const last = path[path.length - 1];
      const node = WAYPOINTS[last];
      if (!node) continue;
      for (const next of node.edges) {
        if (visited.has(next)) continue;
        const nextPath = path.concat(next);
        if (next === goalId) {
          return nextPath.slice(1).map((id) => ({ id, ...WAYPOINTS[id] }));
        }
        visited.add(next);
        queue.push(nextPath);
      }
    }
    return [{ id: goalId, ...WAYPOINTS[goalId] }];
  }

  class WorldMapScene {
    constructor(app) {
      this.app = app;
      this.mage = new MagePuppetRig('girl');
      this.mage.scale = 0.38;
      this.currentWaypointId = 'n_center';
      this.pathQueue = [];
      this.flightAnim = null; // { startRx, startRy, ctrlRx, ctrlRy, endRx, endRy, goalNodeId, t, duration }

      // 多层次高空与山谷轻透视差流云（赋予浮空大陆真实的云海漂流纵深感）
      this.clouds = [
        { rx: 0.16, ry: 0.08, w: 165, h: 54, spd: 11.5, alpha: 0.44 },
        { rx: 0.84, ry: 0.14, w: 175, h: 56, spd: -9.5, alpha: 0.40 },
        { rx: 0.46, ry: 0.36, w: 145, h: 42, spd: 7.8, alpha: 0.18 },
        { rx: 0.62, ry: 0.63, w: 150, h: 44, spd: -8.2, alpha: 0.18 },
        { rx: 0.14, ry: 0.88, w: 158, h: 50, spd: 9.0, alpha: 0.32 }
      ];

      // 动态环境微粒子：竹叶、溪谷萤火、木屋炊烟、浮岛飞瀑水珠
      this.leaves = Array.from({ length: 9 }, (_, i) => ({
        phase: i * 1.3,
        rx: 0.12 + (i % 5) * 0.05,
        ry: 0.34 + (i % 4) * 0.05,
        spdY: 0.018 + (i % 3) * 0.006
      }));
      this.smokePuffs = Array.from({ length: 5 }, (_, i) => ({
        t: i / 5
      }));

      this.time = 0;
      this.dragging = false;
      this.dragMoved = false;
      this.dragStartX = 0;
      this.dragStartY = 0;
      this.camStartX = 0;
      this.camStartY = 0;
      this.zoomedIn = false;
      this.commissionCardOpen = false;
      this.firstGuideStarted = false;
      this.firstGuideTimer = 0;
      // 探索趣味层：装饰物点击、每日迷雾小径、今日高光、轻量环境动效
      this.explore = new WorldExploreLayer(this);
      this.ambientTaps = new livingMapFx.AmbientTapLayer();
    }

    _getDockHeight() {
      return 78 + this.app.runtime.safeBottom * 0.45;
    }

    _getMapRect() {
      const W = this.app.runtime.width;
      const H = this.app.runtime.height;
      const dockH = this._getDockHeight();
      return { x: 0, y: 0, w: W, h: Math.max(420, H - dockH) };
    }

    /**
     * 计算严格保持 768:1376 原画等比的世界平面矩形（默认留出 8% 四周探索余量供手指平移俯瞰，绝不拉伸变形）
     */
    _getWorldFrame(mapRect) {
      const boxAspect = mapRect.w / Math.max(1, mapRect.h);
      let baseW = mapRect.w;
      let baseH = mapRect.h;
      if (MAP_NATIVE_ASPECT > boxAspect) {
        baseH = mapRect.h;
        baseW = baseH * MAP_NATIVE_ASPECT;
      } else {
        baseW = mapRect.w;
        baseH = baseW / MAP_NATIVE_ASPECT;
      }
      const bleed = 1.06;
      const w = baseW * bleed;
      const h = baseH * bleed;
      return {
        ox: mapRect.x + (mapRect.w - w) * 0.5,
        oy: mapRect.y + (mapRect.h - h) * 0.5,
        w,
        h
      };
    }

    _normToWorld(rx, ry, wf) {
      return {
        x: wf.ox + rx * wf.w,
        y: wf.oy + ry * wf.h
      };
    }

    enter() {
      const { storage, audio, camera } = this.app;
      const profile = storage.touchDailyStreak();
      this.mage.setGender(profile.gender);
      camera.reset();
      camera.targetZoom = 1.0;
      camera.zoom = 1.0;
      this.zoomedIn = false;

      const biome = BIOME_NODES.find((b) => b.id === profile.selectedSubject) || BIOME_NODES[2];
      this.currentWaypointId = biome.standNode;
      this.pathQueue.length = 0;
      this.flightAnim = null;
      const wp = WAYPOINTS[this.currentWaypointId];
      const mapRect = this._getMapRect();
      const wf = this._getWorldFrame(mapRect);
      const pos = this._normToWorld(wp.rx, wp.ry, wf);
      this.mage.x = pos.x;
      this.mage.y = pos.y;
      this.mage.setFlying(false);
      this.mage.setWalking(false);
      this.explore.cancelDetour();
      this.explore.fogEvent = null;
      this.commissionCardOpen = false;
      this.firstGuideStarted = false;
      this.firstGuideTimer = 0;
      this.explore.refreshPlan();

      // 初始将摄像机柔和对齐到当前所在秘境附近
      this._focusCameraOnWorldPoint(pos.x, pos.y, mapRect, wf, 1.0);

      if (audio) audio.playBgm('world');

      if (!profile.characterCreated) {
        this.app.openCreatorModal();
      }
    }

    _focusCameraOnWorldPoint(wx, wy, mapRect, wf, zoom) {
      const { camera } = this.app;
      camera.targetZoom = zoom;
      const cx = mapRect.w * 0.5 - 12;
      const cy = mapRect.h * 0.5 + 24;
      camera.targetX = (cx - wx) * 0.42;
      camera.targetY = (cy - wy) * 0.42 + (zoom <= 1.05 ? 18 : 0);
      camera.clampToBounds(mapRect.w, mapRect.h, wf.w, wf.h, 64, 48, 12, 12);
    }

    walkToSubject(subjectId) {
      const { storage, audio } = this.app;
      const prevSubj = storage.loadProfile().selectedSubject;
      storage.setSelectedSubject(subjectId);
      if (audio) audio.playTap();
      bridge.vibrate(true);

      const targetBiome = BIOME_NODES.find((b) => b.id === subjectId) || BIOME_NODES[3];
      const wasOnboarding = (storage.loadProfile().onboardingStep || 0) < 1;
      if (wasOnboarding) {
        storage.advanceOnboarding(1);
        this.firstGuideTimer = 0;
      }
      this.explore.cancelDetour();
      if (prevSubj === subjectId || (wasOnboarding && subjectId === 'english')) {
        this.flightAnim = null;
        this.pathQueue.length = 0;
        const mapRect0 = this._getMapRect();
        const wf0 = this._getWorldFrame(mapRect0);
        const goalWp0 = WAYPOINTS[targetBiome.standNode] || WAYPOINTS.n_center;
        const snapPos = this._normToWorld(goalWp0.rx, goalWp0.ry, wf0);
        this.currentWaypointId = targetBiome.standNode;
        this.mage.x = snapPos.x;
        this.mage.y = snapPos.y;
        this.mage.setFlying(false);
        this.mage.setWalking(false);
        this.mage.playCast();
        this.app.openRegionMap(subjectId);
        return;
      }

      const mapRect = this._getMapRect();
      const wf = this._getWorldFrame(mapRect);
      const startRx = (this.mage.x - wf.ox) / Math.max(1, wf.w);
      const startRy = (this.mage.y - wf.oy) / Math.max(1, wf.h);
      const goalWp = WAYPOINTS[targetBiome.standNode] || WAYPOINTS.n_center;
      const dx = goalWp.rx - startRx;
      const dy = goalWp.ry - startRy;
      const distNorm = Math.hypot(dx, dy);

      // 优美弧线御风飞行轨迹（向上/侧方自然拱起，彻底消除僵硬折线走格感）
      const archLift = Math.min(0.14, 0.05 + distNorm * 0.16);
      const ctrlRx = (startRx + goalWp.rx) * 0.5 + (dy >= 0 ? 0.06 : -0.06);
      const ctrlRy = Math.min(startRy, goalWp.ry) - archLift;
      const duration = Math.max(0.58, Math.min(1.18, 0.45 + distNorm * 1.15));

      this.flightAnim = {
        startRx,
        startRy,
        ctrlRx,
        ctrlRy,
        endRx: goalWp.rx,
        endRy: goalWp.ry,
        goalNodeId: targetBiome.standNode,
        t: 0,
        duration
      };
      this.pathQueue = [{ id: targetBiome.standNode, rx: goalWp.rx, ry: goalWp.ry }];

      if (Math.abs(dx) > 0.01) {
        this.mage.setFacing(dx < 0 ? -1 : 1);
      }
      this.mage.setFlying(true);
      this.app.vfx.spawnBurst(this.mage.x, this.mage.y - 18, 'gold', 10);

      const targetPt = this._normToWorld(targetBiome.rx, targetBiome.ry, wf);
      this._focusCameraOnWorldPoint(
        targetPt.x,
        targetPt.y,
        mapRect,
        wf,
        this.zoomedIn ? 1.26 : 1.06
      );
    }

    onPointerDown(x, y) {
      if (this.explore.fogEvent || this.commissionCardOpen) return;
      const mapRect = this._getMapRect();
      if (y < mapRect.h) {
        this.dragging = true;
        this.dragMoved = false;
        this.dragStartX = x;
        this.dragStartY = y;
        this.camStartX = this.app.camera.targetX;
        this.camStartY = this.app.camera.targetY;
      }
    }

    onPointerMove(x, y) {
      if (!this.dragging) return;
      const dx = x - this.dragStartX;
      const dy = y - this.dragStartY;
      if (Math.hypot(dx, dy) > 6) {
        this.dragMoved = true;
      }
      if (this.dragMoved) {
        const mapRect = this._getMapRect();
        const wf = this._getWorldFrame(mapRect);
        this.app.camera.targetX = this.camStartX + dx;
        this.app.camera.targetY = this.camStartY + dy;
        this.app.camera.clampToBounds(mapRect.w, mapRect.h, wf.w, wf.h, 64, 48, 12, 12);
      }
    }

    onPointerUp(x, y) {
      const wasDrag = this.dragMoved;
      this.dragging = false;
      this.dragMoved = false;
      if (wasDrag) return false;

      const mapRect = this._getMapRect();
      const wf = this._getWorldFrame(mapRect);
      if (y <= mapRect.h) {
        const worldPt = this.app.camera.screenToWorld(x, y, mapRect.w * 0.5, mapRect.h * 0.5);
        for (const b of BIOME_NODES) {
          const bp = this._normToWorld(b.rx, b.ry, wf);
          // 同时覆盖悬浮图腾与地面底座点击区
          if (Math.hypot(worldPt.x - bp.x, worldPt.y - (bp.y - 10)) <= 42) {
            this.walkToSubject(b.id);
            return true;
          }
        }
        // 非关卡装饰物 / 今日迷雾小径
        if (this.explore.handleTap(worldPt, wf)) return true;
        // 轻触任意山水地形触发主题灵动微交互（飞蝶 / 音符 / 齿轮 / 星芒涟漪）
        const curSubj = this.app.storage.loadProfile().selectedSubject || 'all';
        this.ambientTaps.spawn(worldPt.x, worldPt.y, curSubj);
        return true;
      }
      return false;
    }

    onWheel(deltaY) {
      const mapRect = this._getMapRect();
      const wf = this._getWorldFrame(mapRect);
      const nextZ = this.app.camera.targetZoom - deltaY * 0.0012;
      this.app.camera.targetZoom = Math.max(1.0, Math.min(1.4, nextZ));
      this.app.camera.clampToBounds(mapRect.w, mapRect.h, wf.w, wf.h, 64, 48, 12, 12);
    }

    update(dt) {
      this.time += dt;
      const mapRect = this._getMapRect();
      const wf = this._getWorldFrame(mapRect);

      for (const c of this.clouds) {
        c.rx += (c.spd * dt) / Math.max(320, wf.w);
        if (c.rx > 1.2) c.rx = -0.2;
        if (c.rx < -0.2) c.rx = 1.2;
      }

      for (const lf of this.leaves) {
        lf.ry += lf.spdY * dt;
        if (lf.ry > 0.56) {
          lf.ry = 0.32;
        }
      }

      for (const sp of this.smokePuffs) {
        sp.t += dt * 0.26;
        if (sp.t >= 1) sp.t -= 1;
      }

      // 沿优美贝塞尔弧线御风飞向目标秘境（起飞柔和加速 -> 空中滑翔 -> 轻盈缓降落点）
      if (this.flightAnim) {
        const fa = this.flightAnim;
        fa.t = Math.min(1, fa.t + dt / fa.duration);
        // 平滑缓入缓出曲线 (Smoothstep)
        const u = fa.t * fa.t * (3 - 2 * fa.t);
        const inv = 1 - u;
        const rx = inv * inv * fa.startRx + 2 * inv * u * fa.ctrlRx + u * u * fa.endRx;
        const ry = inv * inv * fa.startRy + 2 * inv * u * fa.ctrlRy + u * u * fa.endRy;
        const nextPt = this._normToWorld(rx, ry, wf);
        const moveDx = nextPt.x - this.mage.x;
        if (Math.abs(moveDx) > 0.8) {
          this.mage.setFacing(moveDx < 0 ? -1 : 1);
        }
        this.mage.x = nextPt.x;
        this.mage.y = nextPt.y;
        this.mage.setFlying(true);

        if (fa.t >= 1) {
          this.currentWaypointId = fa.goalNodeId;
          this.flightAnim = null;
          this.pathQueue.length = 0;
          this.mage.setFlying(false);
          this.app.vfx.spawnBurst(this.mage.x, this.mage.y - 24, 'gold', 14);
        }
      } else if (this.explore.controlsMage) {
        // 跑向装饰物 / 迷雾小径，结束后小跑回当前秘境站位
        const wp = WAYPOINTS[this.currentWaypointId] || WAYPOINTS.n_center;
        this.explore.updateMage(dt, wf, this._normToWorld(wp.rx, wp.ry, wf));
      } else {
        // 静止时严格锚定在当前秘境节点上，防止屏幕尺寸变化偏移
        const wp = WAYPOINTS[this.currentWaypointId];
        if (wp) {
          const anchor = this._normToWorld(wp.rx, wp.ry, wf);
          this.mage.x = anchor.x;
          this.mage.y = anchor.y;
        }
        this.mage.setFlying(false);
        this.mage.setWalking(false);
      }

      this.mage.update(dt, this.app.vfx);
      this.explore.update(dt);
      this.ambientTaps.update(dt);

      // 首关 30 秒轻引导：缔约完成后仅触发一次，小法师跑向第一块路标，猫头鹰说「点路标，我陪你进去」
      const gProf = this.app.storage.loadProfile();
      if (gProf.characterCreated && (gProf.onboardingStep || 0) < 1 && !this.app.modals.activeModal) {
        if (!this.firstGuideStarted && !this.flightAnim) {
          this.firstGuideStarted = true;
          this.firstGuideTimer = 30;
          const firstSign = BIOME_NODES.find((b) => b.id === 'english') || BIOME_NODES[0];
          this.app.storage.setSelectedSubject(firstSign.id);
          this.explore._goTo(firstSign.rx - 0.05, firstSign.ry + 0.03, () => {
            if (this.explore.detour) this.explore.detour.stayT = 30;
            if (this.app.audio && this.app.audio.speakPraise) {
              this.app.audio.speakPraise('点一点发光的路标，我陪你一起进去探险呀！', 'guide_welcome');
            }
          });
        } else if (this.firstGuideTimer > 0) {
          this.firstGuideTimer = Math.max(0, this.firstGuideTimer - dt);
          if (this.firstGuideTimer <= 0) {
            this.app.storage.advanceOnboarding(1);
          }
        }
      }
    }

    /**
     * 绘制地表 2.5D 立体动态环境细节（赋予原画鲜活微缩沙盘立体感）
     */
    _renderLivingDioramaDetails(ctx, wf, activeSubject) {
      const t = this.time;

      // 1. 山径 2.5D 透视微发光鎏金珍珠踏步石
      for (const [idA, idB, count] of PATH_SEGMENTS) {
        const a = this._normToWorld(WAYPOINTS[idA].rx, WAYPOINTS[idA].ry, wf);
        const b = this._normToWorld(WAYPOINTS[idB].rx, WAYPOINTS[idB].ry, wf);
        for (let i = 1; i < count; i++) {
          const k = i / count;
          const sx = a.x + (b.x - a.x) * k;
          const sy = a.y + (b.y - a.y) * k;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.fillStyle = 'rgba(28, 22, 38, 0.24)';
          ctx.beginPath();
          ctx.ellipse(0, 1.6, 4.6, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 248, 226, 0.80)';
          ctx.strokeStyle = 'rgba(228, 188, 112, 0.72)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.ellipse(0, 0, 4.2, 2.0, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // 2. 中心万象星坛：镶嵌在地面的 2.5D 透视自转鎏金星盘环
      const altar = this._normToWorld(0.51, 0.505, wf);
      ctx.save();
      ctx.translate(altar.x, altar.y);
      ctx.scale(1, 0.52);
      ctx.rotate(t * 0.45);
      ctx.strokeStyle = 'rgba(255, 220, 112, 0.62)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 3. 顶部数理浮岛：动态倾泻飞瀑水流 + 底部水雾 + 上升金色符文微尘
      const skyPos = this._normToWorld(0.54, 0.21, wf);
      for (let s = 0; s < 3; s++) {
        const wx = skyPos.x - 10 + s * 9;
        ctx.save();
        ctx.strokeStyle = s === 1 ? 'rgba(235, 252, 255, 0.78)' : 'rgba(165, 234, 248, 0.56)';
        ctx.lineWidth = s === 1 ? 2.8 : 1.9;
        ctx.lineCap = 'round';
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -t * (38 + s * 8);
        ctx.beginPath();
        ctx.moveTo(wx, skyPos.y + 6);
        ctx.quadraticCurveTo(wx + Math.sin(t * 2 + s) * 2, skyPos.y + 30, wx - 2, skyPos.y + 54);
        ctx.stroke();
        ctx.restore();
      }
      // 瀑布落水雾气呼吸扩散
      for (let m = 0; m < 3; m++) {
        const mt = (t * 0.55 + m * 0.33) % 1;
        ctx.save();
        ctx.globalAlpha = Math.sin(mt * Math.PI) * 0.38;
        ctx.fillStyle = '#F0FCFF';
        ctx.beginPath();
        ctx.arc(skyPos.x - 2 + (m - 1) * 8, skyPos.y + 54 - mt * 6, 4 + mt * 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3.5 天际翱翔的远景飞鸟（吉卜力清新自然动感）
      for (let b = 0; b < 3; b++) {
        const bt = (t * 0.045 + b * 0.31) % 1;
        const bx = wf.ox + (0.08 + bt * 0.84) * wf.w;
        const by = wf.oy + (0.09 + b * 0.032 + Math.sin(t * 2.2 + b * 2) * 0.008) * wf.h;
        const wing = Math.sin(t * 9.5 + b * 1.9) * 3.2;
        ctx.save();
        ctx.strokeStyle = 'rgba(62, 52, 42, 0.62)';
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx - 5.5, by + wing);
        ctx.quadraticCurveTo(bx - 2.5, by - 2.5, bx, by);
        ctx.quadraticCurveTo(bx + 2.5, by - 2.5, bx + 5.5, by + wing);
        ctx.stroke();
        ctx.restore();
      }

      // 4. 中左云梦竹林与山谷：微风风丝 + 随风翻滚飘落的翠竹细叶
      const windGust = Math.sin(t * 0.9) * 0.65 + Math.sin(t * 2.1) * 0.35;
      for (let wIdx = 0; wIdx < 2; wIdx++) {
        const wt = (t * 0.24 + wIdx * 0.5) % 1;
        const wx0 = wf.ox + (0.08 + wt * 0.52) * wf.w;
        const wy0 = wf.oy + (0.36 + wIdx * 0.26) * wf.h;
        ctx.save();
        ctx.globalAlpha = Math.sin(wt * Math.PI) * 0.34;
        ctx.strokeStyle = '#FFFDF2';
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(wx0, wy0);
        ctx.bezierCurveTo(wx0 + 26, wy0 - 10, wx0 + 52, wy0 + 10, wx0 + 78, wy0 - 4);
        ctx.stroke();
        ctx.restore();
      }
      for (const lf of this.leaves) {
        const lx = wf.ox + (lf.rx + Math.sin(t * 1.8 + lf.phase) * 0.028 + windGust * 0.022) * wf.w;
        const ly = wf.oy + lf.ry * wf.h;
        const flutter = Math.sin(t * 3.4 + lf.phase);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(flutter * 0.85 + 0.55);
        ctx.scale(1, 0.55 + Math.abs(flutter) * 0.45);
        ctx.fillStyle = lf.phase % 2 > 1 ? 'rgba(92, 174, 104, 0.84)' : 'rgba(134, 198, 118, 0.78)';
        ctx.beginPath();
        ctx.moveTo(-5.5, 0);
        ctx.quadraticCurveTo(0, -2.6, 5.5, 0);
        ctx.quadraticCurveTo(0, 2.6, -5.5, 0);
        ctx.fill();
        ctx.restore();
      }

      // 5. 右下语灵溪谷：灯笼木屋暖橙呼吸灯晕 + 袅袅炊烟 + 溪流波光
      const cottage = this._normToWorld(0.74, 0.71, wf);
      const lanternPulse = 0.34 + Math.sin(t * 3.4) * 0.1;
      const lg = ctx.createRadialGradient(cottage.x, cottage.y, 3, cottage.x, cottage.y, 46);
      lg.addColorStop(0, `rgba(255, 214, 110, ${lanternPulse})`);
      lg.addColorStop(1, 'rgba(255, 185, 70, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(cottage.x, cottage.y, 46, 0, Math.PI * 2);
      ctx.fill();

      // 屋顶袅袅白烟
      for (const sp of this.smokePuffs) {
        const sx = cottage.x + 8 + Math.sin(sp.t * 5 + t) * 5;
        const sy = cottage.y - 34 - sp.t * 36;
        const sr = 4 + sp.t * 9;
        ctx.save();
        ctx.globalAlpha = Math.sin(sp.t * Math.PI) * 0.36;
        ctx.fillStyle = '#FFFDF7';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 溪水流动波带与涟漪波光
      const streamStart = this._normToWorld(0.32, 0.72, wf);
      const streamMid = this._normToWorld(0.52, 0.81, wf);
      const streamEnd = this._normToWorld(0.76, 0.86, wf);
      for (let f = 0; f < 2; f++) {
        ctx.save();
        ctx.strokeStyle = f === 0 ? 'rgba(225, 252, 255, 0.62)' : 'rgba(148, 224, 238, 0.45)';
        ctx.lineWidth = f === 0 ? 2.2 : 1.5;
        ctx.lineCap = 'round';
        ctx.setLineDash([12, 14]);
        ctx.lineDashOffset = -t * (22 + f * 7);
        ctx.beginPath();
        ctx.moveTo(streamStart.x, streamStart.y + f * 5);
        ctx.quadraticCurveTo(streamMid.x, streamMid.y + f * 5, streamEnd.x, streamEnd.y + f * 4);
        ctx.stroke();
        ctx.restore();
      }
      for (let r = 0; r < 3; r++) {
        const rt = (t * 0.45 + r * 0.33) % 1;
        const rx = streamStart.x + (streamEnd.x - streamStart.x) * (0.25 + r * 0.25);
        const ry = streamStart.y + (streamEnd.y - streamStart.y) * (0.25 + r * 0.25);
        ctx.save();
        ctx.globalAlpha = (1 - rt) * 0.48;
        ctx.strokeStyle = '#F2FDFF';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 4 + rt * 12, 2 + rt * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5.5 左上奇巧机关城：云端自转黄铜双齿轮微缩地标 + 右中幻彩音画廊：水彩虹桥与漂浮金音符
      const gearPos = this._normToWorld(0.17, 0.20, wf);
      ctx.save();
      ctx.translate(gearPos.x, gearPos.y);
      ctx.rotate(t * 0.55);
      ctx.strokeStyle = 'rgba(242, 198, 108, 0.62)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      for (let g = 0; g < 8; g++) {
        const ga = (g * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ga) * 16, Math.sin(ga) * 16);
        ctx.lineTo(Math.cos(ga) * 22, Math.sin(ga) * 22);
        ctx.stroke();
      }
      ctx.restore();

      const artPos = this._normToWorld(0.82, 0.50, wf);
      ctx.save();
      const rainbowCols = ['rgba(255,148,184,0.42)', 'rgba(255,220,128,0.42)', 'rgba(132,226,248,0.42)'];
      rainbowCols.forEach((rc, ri) => {
        ctx.strokeStyle = rc;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(artPos.x, artPos.y + 14, 26 - ri * 3.5, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
      });
      ctx.restore();

      // 5.8 八大地标专属实时动态奇观（啮合巨齿轮、旋转木水车、双飞瀑、天文台扫掠星光、拨弦竖琴、炊烟彩蝶与八界流光星脉）
      livingMapFx.renderWorldLandmarks(ctx, wf, t, activeSubject, WAYPOINTS, PATH_SEGMENTS);

      // 6. 御风飞行时的发光星辉弧线航迹
      if (this.flightAnim) {
        const fa = this.flightAnim;
        const sp = this._normToWorld(fa.startRx, fa.startRy, wf);
        const cp = this._normToWorld(fa.ctrlRx, fa.ctrlRy, wf);
        const ep = this._normToWorld(fa.endRx, fa.endRy, wf);
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 236, 152, 0.78)';
        ctx.shadowColor = 'rgba(255, 200, 72, 0.85)';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 6]);
        ctx.lineDashOffset = -t * 36;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y - 16);
        ctx.quadraticCurveTo(cp.x, cp.y - 22, ep.x, ep.y - 16);
        ctx.stroke();
        ctx.restore();
      }

      // 7. 当前选中秘境地面的 2.5D 透视旋转法阵底座
      const activeNode = BIOME_NODES.find((b) => b.id === activeSubject);
      if (activeNode) {
        const gp = this._normToWorld(activeNode.rx, activeNode.ry, wf);
        ctx.save();
        ctx.translate(gp.x, gp.y + 18);
        ctx.scale(1, 0.45);
        ctx.rotate(-t * 1.5);
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([8, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    /**
     * 绘制带真实地面落影、科目专属宝石光晕与轻奢磨砂鎏金铭牌的 2.5D 悬浮秘境图腾
     */
    _renderBiomeTotem(ctx, b, wf, active) {
      const profile = this.app.storage.loadProfile();
      const summary = this.app.storage.getRegionProgressSummary(profile, b.id);
      if (ui.isEggyStyle && ui.isEggyStyle() && eggyArt && eggyArt.renderEggyBiomeTotem) {
        const groundPtEg = this._normToWorld(b.rx, b.ry, wf);
        const sMeta = this.app.storage.getSubjectMeta ? this.app.storage.getSubjectMeta(b.id) : null;
        eggyArt.renderEggyBiomeTotem(
          ctx,
          b,
          groundPtEg,
          active,
          this.time,
          summary,
          (sMeta && sMeta.worldLabel) || ui.t(b.label),
          (sMeta && sMeta.subjectTag) || b.subjectTag
        );
        return;
      }
      const th = ui.getSubjectTheme(b.id);
      const groundPt = this._normToWorld(b.rx, b.ry, wf);
      const bob = Math.sin(this.time * 2.7 + b.rx * 9) * 3.8;
      const hoverHeight = 18 - bob;

      // 1. 地面柔和透视光影
      const shadowScale = 1 - (hoverHeight - 14) * 0.025;
      ctx.save();
      ctx.translate(groundPt.x, groundPt.y + 18);
      ctx.scale(shadowScale, shadowScale * 0.42);
      const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      sg.addColorStop(0, active ? th.glow : 'rgba(18, 18, 36, 0.36)');
      sg.addColorStop(1, 'rgba(18, 18, 36, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. 悬浮科目宝石徽章主体
      ctx.save();
      ctx.translate(groundPt.x, groundPt.y - 8 + bob);
      if (active) {
        ctx.scale(1.1, 1.1);
      }

      // 外围柔和极光呼吸光环
      const halo = ctx.createRadialGradient(0, 0, 12, 0, 0, active ? 30 : 25);
      halo.addColorStop(0, th.glow);
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, active ? 30 : 25, 0, Math.PI * 2);
      ctx.fill();

      // 磨砂琉璃底座圆环 + 1.4px 香槟金细描边
      const medGrad = ctx.createLinearGradient(0, -21, 0, 21);
      medGrad.addColorStop(0, th.glassDarkTop);
      medGrad.addColorStop(1, th.glassDarkBot);
      ctx.fillStyle = medGrad;
      ctx.strokeStyle = active ? '#FFF6D2' : th.rimMid;
      ctx.lineWidth = active ? 1.8 : 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, 20.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ui.drawIcon(ctx, b.icon, -16, -16, 32, 32);

      // 路标上升星芒微粒
      for (let k = 0; k < 3; k++) {
        const sp = (this.time * 0.52 + k / 3 + b.rx) % 1;
        const sx = Math.sin(k * 2.1 + this.time * 1.3 + b.ry * 7) * 15;
        const sy = -22 - sp * 24;
        const sr = 1.8 + (1 - sp) * 1.8;
        ctx.save();
        ctx.globalAlpha = Math.sin(sp * Math.PI) * (active ? 0.96 : 0.68);
        ctx.fillStyle = th.accentBright;
        ui.drawFourPointStar(ctx, sx, sy, sr, sr * 0.35);
        ctx.fill();
        ctx.restore();
      }

      // 3. 轻奢磨砂毛玻璃鎏金细线科目铭牌（带科目色宝石圆点，一眼识别八大科目）
      const plateW = 74;
      const plateH = 19;
      ui.roundRectPath(ctx, -plateW * 0.5, 16, plateW, plateH, 9.5);
      const signGrad = ctx.createLinearGradient(0, 16, 0, 35);
      if (active) {
        signGrad.addColorStop(0, th.btnTop);
        signGrad.addColorStop(1, th.btnMid);
      } else {
        signGrad.addColorStop(0, th.glassDarkTop);
        signGrad.addColorStop(1, th.glassDarkBot);
      }
      ctx.fillStyle = signGrad;
      ctx.shadowColor = 'rgba(10, 12, 28, 0.32)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = active ? '#FFF8DE' : th.rimMid;
      ctx.stroke();

      // 左侧科目色微光宝石点
      ctx.fillStyle = active ? th.btnText : th.accent;
      ctx.beginPath();
      ctx.arc(-plateW * 0.5 + 7.5, 25.5, 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '700 10px "PingFang SC", "Hiragino Sans GB", sans-serif';
      ctx.fillStyle = active ? th.btnText : '#FFF9F0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, 3.5, 25.5);

      // 下方科目简称 + 关卡进度胶囊（直观区分八大科目与闯关进度）
      const progText =
        summary.clearedCount > 0
          ? `${b.subjectTag} · 第${summary.unlockedStage}关`
          : `${b.subjectTag} · 启程`;
      const progW = Math.max(58, progText.length * 8.4 + 10);
      ui.roundRectPath(ctx, -progW * 0.5, 37, progW, 14, 7);
      ctx.fillStyle = 'rgba(18, 20, 38, 0.80)';
      ctx.fill();
      ctx.lineWidth = 0.85;
      ctx.strokeStyle = 'rgba(236, 198, 120, 0.52)';
      ctx.stroke();
      ctx.font = '600 8.8px "PingFang SC", sans-serif';
      ctx.fillStyle = th.accentBright;
      ctx.fillText(progText, 0, 44);
      ctx.restore();
    }

    render(ctx, hitZones) {
      const { storage, camera, vfx, runtime } = this.app;
      const profile = storage.loadProfile();
      const isEggy = ui.isEggyStyle && ui.isEggyStyle();
      const gMeta = storage.getGenderMeta(profile.gender);
      const rank = storage.getRankInfo(profile.xp);
      const tierMeta = storage.getAgeTierMeta(profile.ageTier);
      const subjMeta = storage.getSubjectMeta
        ? storage.getSubjectMeta(profile.selectedSubject)
        : (storage.SUBJECT_META[profile.selectedSubject] || storage.SUBJECT_META.all);
      const dailyPct = Math.min(1, profile.todayCorrect / (profile.dailyGoalCorrect || 12));

      const W = runtime.width;
      const H = runtime.height;
      const mapRect = this._getMapRect();
      const wf = this._getWorldFrame(mapRect);

      // ====== 1. 世界地图 2.5D 摄像机视口 ======
      ctx.save();
      ctx.beginPath();
      ctx.rect(mapRect.x, mapRect.y, mapRect.w, mapRect.h);
      ctx.clip();

      camera.applyTransform(ctx, mapRect.w * 0.5, mapRect.h * 0.5);

      // 浮空大陆自然悬浮微呼吸律动（闲置时画面依然拥有云海浮岛轻盈漂浮的生命感）
      if (!this.dragging) {
        const breathX = Math.sin(this.time * 0.62) * 3.0;
        const breathY = Math.cos(this.time * 0.46) * 2.4;
        const breathS = 1 + Math.sin(this.time * 0.52) * 0.0055;
        const cxMid = mapRect.w * 0.5;
        const cyMid = mapRect.h * 0.5;
        ctx.translate(cxMid + breathX, cyMid + breathY);
        ctx.scale(breathS, breathS);
        ctx.translate(-cxMid, -cyMid);
      }

      // (a) 底图与地表细节：吉卜力山水绘本版 vs 蛋仔派对潮玩糖果岛版
      if (isEggy && eggyArt && eggyArt.renderEggyWorldMap) {
        eggyArt.renderEggyWorldMap(ctx, wf, this.time, profile.selectedSubject, WAYPOINTS, PATH_SEGMENTS);
        if (this.flightAnim) {
          const fa = this.flightAnim;
          const sp = this._normToWorld(fa.startRx, fa.startRy, wf);
          const cp = this._normToWorld(fa.ctrlRx, fa.ctrlRy, wf);
          const ep = this._normToWorld(fa.endRx, fa.endRy, wf);
          ctx.save();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -this.time * 40;
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y - 16);
          ctx.quadraticCurveTo(cp.x, cp.y - 22, ep.x, ep.y - 16);
          ctx.stroke();
          ctx.restore();
        }
      } else {
        const bgTex = bridge.getTexture('assets/art/world-map.jpg');
        if (bgTex && bgTex.loaded) {
          ctx.drawImage(bgTex.img, wf.ox, wf.oy, wf.w, wf.h);
        } else {
          ctx.fillStyle = '#CFE2CA';
          ctx.fillRect(wf.ox, wf.oy, wf.w, wf.h);
        }
        this._renderLivingDioramaDetails(ctx, wf, profile.selectedSubject);
      }
      this.explore.renderGround(ctx, wf);
      this.ambientTaps.render(ctx);

      // (c) Y 轴深度遮挡排序层：秘境立体图腾与行走小法师按脚底 Y 坐标前后遮挡绘制
      const renderables = BIOME_NODES.map((b) => {
        const gp = this._normToWorld(b.rx, b.ry, wf);
        return {
          y: gp.y + 18,
          draw: () => this._renderBiomeTotem(ctx, b, wf, profile.selectedSubject === b.id)
        };
      });
      renderables.push({
        y: this.mage.y,
        draw: () => this.mage.render(ctx)
      });
      renderables.sort((a, b) => a.y - b.y);
      for (const item of renderables) {
        item.draw();
      }
      this.explore.renderBubble(ctx);

      // 世界空间粒子
      vfx.render(ctx);
      ctx.restore();

      // ====== 1.5 前景空气透视层（丁达尔暖阳斜射光束 + 1.26x 高视差边缘云朵） ======
      ctx.save();
      ctx.beginPath();
      ctx.rect(mapRect.x, mapRect.y, mapRect.w, mapRect.h);
      ctx.clip();

      // 左上角动态呼吸摇曳丁达尔暖阳斜射光束（光线角度与亮度随时间轻柔律动）
      const raySwing = Math.sin(this.time * 0.52) * W * 0.06;
      const rayPulse = 0.18 + Math.sin(this.time * 1.15) * 0.05;
      const sunGrad = ctx.createLinearGradient(0, 0, W * 0.72 + raySwing, mapRect.h * 0.58);
      sunGrad.addColorStop(0, `rgba(255, 246, 204, ${rayPulse})`);
      sunGrad.addColorStop(0.5, `rgba(255, 238, 178, ${rayPulse * 0.34})`);
      sunGrad.addColorStop(1, 'rgba(255, 238, 178, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W * 0.62 + raySwing, 0);
      ctx.lineTo(W * 0.96 + raySwing, mapRect.h * 0.64);
      ctx.lineTo(0, mapRect.h * 0.36);
      ctx.closePath();
      ctx.fill();

      // 1.26x 前景视差云朵（仅在顶部天际与最下沿轻盈掠过）
      for (const c of this.clouds) {
        const cx = c.rx * W + camera.x * 1.26;
        const cy = c.ry * mapRect.h + camera.y * 1.26;
        const cg = ctx.createRadialGradient(cx, cy, 6, cx, cy, c.w * 0.5);
        cg.addColorStop(0, `rgba(255, 253, 246, ${c.alpha})`);
        cg.addColorStop(1, 'rgba(255, 253, 246, 0)');
        ctx.fillStyle = cg;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, c.h / c.w);
        ctx.beginPath();
        ctx.arc(0, 0, c.w * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // ====== 2. 左上角悬浮磨砂琉璃头像框 + 双槽流光进度条 + 四档年级切换胶囊 ======
      const activeSubjId = profile.selectedSubject || 'all';
      ui.setActiveSubject(activeSubjId);
      const activeTheme = ui.getSubjectTheme(activeSubjId);
      const topY = runtime.safeTop;
      ui.drawWoodPlaque(ctx, 52, topY + 5, 152, 42, 13, { dark: true, subject: activeSubjId, noPattern: true });

      const titleStr = `${profile.nickname} · ${rank.title}`;
      ctx.font = titleStr.length > 11
        ? '700 9.6px "PingFang SC", "Hiragino Sans GB", sans-serif'
        : '700 10.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
      ctx.fillStyle = '#FFF9F0';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(titleStr, 65, topY + 8.5, 132);

      const drawBar = (by, ratio, c0, c1) => {
        ui.roundRectPath(ctx, 65, by, 129, 7, 3.5);
        ctx.fillStyle = 'rgba(10, 12, 26, 0.55)';
        ctx.fill();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = 'rgba(255, 240, 198, 0.28)';
        ctx.stroke();
        if (ratio > 0.02) {
          const bw = Math.max(6, 127 * Math.min(1, ratio));
          ui.roundRectPath(ctx, 66, by + 0.8, bw, 5.4, 2.7);
          const bg = ctx.createLinearGradient(66, by, 66 + bw, by);
          bg.addColorStop(0, c0);
          bg.addColorStop(1, c1);
          ctx.fillStyle = bg;
          ctx.fill();
        }
      };
      drawBar(topY + 24, dailyPct, '#F46B84', '#FFB478');
      drawBar(topY + 34.5, (rank.progressPercent || 0) / 100, '#38C8F2', '#9CF8FF');

      ui.drawWoodPlaque(ctx, 10, topY + 1, 50, 50, 14, { subject: activeSubjId, noPattern: true });
      ui.drawDynamicMagePortrait(ctx, this.mage, 13.5, topY + 4.5, 43, 43, 11, { subject: activeSubjId });

      ctx.save();
      ctx.fillStyle = activeTheme.accent;
      ctx.strokeStyle = '#FFF7DD';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(14, topY + 47, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = activeTheme.btnText;
      ctx.font = '700 10px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(rank.level), 14, topY + 47.5);
      ctx.restore();

      hitZones.add('open-creator', 10, topY, 180, 52, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.app.openCreatorModal();
      });

      // 紧凑单行「四档年级短签 + 星辉委托」（合二为一节省 32px 纵向视野，避免遮挡左上奇巧机关城）
      const stripY = topY + 54;
      const shortLabels = { junior: '一二', middle: '三四', upper: '五六', senior: '初中' };
      const slotStep = 36;
      const stripW = 4 + storage.AGE_TIERS.length * slotStep;
      ui.drawWoodPlaque(ctx, 10, stripY, stripW, 24, 12, { dark: true, subject: activeSubjId, noPattern: true });
      storage.AGE_TIERS.forEach((tier, idx) => {
        const px = 12 + idx * slotStep;
        const active = profile.ageTier === tier.id;
        if (active) {
          ui.roundRectPath(ctx, px, stripY + 2, 34, 20, 10);
          const pillG = ctx.createLinearGradient(px, stripY + 2, px, stripY + 22);
          pillG.addColorStop(0, activeTheme.btnTop);
          pillG.addColorStop(1, activeTheme.btnMid);
          ctx.fillStyle = pillG;
          ctx.fill();
        }
        ctx.font = '700 10px "PingFang SC", sans-serif';
        ctx.fillStyle = active ? activeTheme.btnText : 'rgba(255, 248, 232, 0.85)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(shortLabels[tier.id] || tier.label.slice(0, 2), px + 17, stripY + 12.5);
        hitZones.add(`age-${tier.id}`, px, stripY, 35, 24, () => {
          storage.setAgeTier(tier.id);
          if (this.app.audio) this.app.audio.playTap();
          bridge.vibrate(true);
        });
      });

      const commStatus = storage.getDailyCommissionStatus();
      const commX = 14 + stripW;
      ui.drawWoodPlaque(ctx, commX, stripY, 102, 24, 12, {
        dark: true,
        subject: commStatus.doneCount >= commStatus.total ? 'general' : activeSubjId,
        noPattern: true
      });
      ui.drawIcon(ctx, 'assets/ui/star-gem.png', commX + 6, stripY + 4, 15, 15);
      ctx.font = '600 10px "PingFang SC", sans-serif';
      ctx.fillStyle = '#FFF9EE';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${isEggy ? '小任务' : '委托'} ${commStatus.doneCount}/${commStatus.total}`, commX + 24, stripY + 12.5);
      hitZones.add('toggle-daily-commissions', commX, stripY, 102, 26, () => {
        this.commissionCardOpen = !this.commissionCardOpen;
        if (this.app.audio) this.app.audio.playTap();
      });

      // 一键切换「蛋仔派对版（低龄好懂） <-> 水墨绘本版（高阶奇幻）」全局版图胶囊按钮
      const styleBtnX = 10;
      const styleBtnY = stripY + 28;
      const styleBtnW = 102;
      const styleBtnH = 26;
      if (ui.drawStyleToggleButton) {
        ui.drawStyleToggleButton(ctx, styleBtnX, styleBtnY, styleBtnW, styleBtnH, {
          label: isEggy ? '换绘本版' : '换蛋仔版',
          pressed: hitZones.isPressed('toggle-ui-style')
        });
      }
      hitZones.add('toggle-ui-style', styleBtnX, styleBtnY, styleBtnW, styleBtnH, () => {
        this.app.toggleEditionStyle();
      });

      // 每日 12 题达标后亮起可领取的【每日修行宝箱】徽章
      if (!profile.dailyChestClaimed && (profile.todayCorrect || 0) >= (profile.dailyGoalCorrect || 12)) {
        const chestPulse = 1 + Math.sin(this.time * 8) * 0.06;
        ctx.save();
        ctx.translate(202, topY + 26);
        ctx.scale(chestPulse, chestPulse);
        ui.drawGoldButton(ctx, -34, -14, 68, 28, '领宝箱', { fontSize: 11.5, r: 12 });
        ctx.restore();
        hitZones.add('claim-daily-chest', 168, topY + 10, 68, 32, () => {
          const res = storage.claimDailyChest();
          if (this.app.audio) {
            if (res.ok) this.app.audio.playWin();
            else this.app.audio.playTap();
          }
          if (res.ok) this.app.vfx.spawnBurst(202, topY + 26, 'gold', 24);
          this.app.showToast(res.msg, 2.6);
        });
      }

      // 首关 30 秒轻引导（只做一次，不重复弹窗）
      if (profile.characterCreated && (profile.onboardingStep || 0) < 1 && !this.app.modals.activeModal) {
        const tipText = isEggy ? '啾啾鸡：点小岛图标，我陪你进去玩' : '猫头鹰：点路标，我陪你进去';
        ctx.save();
        ctx.font = '900 11.5px "Songti SC", "PingFang SC", serif';
        const tipW = Math.min(W - 24, Math.ceil(ctx.measureText(tipText).width) + 56);
        const tipX = (W - tipW) * 0.5;
        const tipY = mapRect.h - 48;
        ui.roundRectPath(ctx, tipX, tipY, tipW, 36, 18);
        ctx.fillStyle = 'rgba(54, 34, 18, 0.92)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFE496';
        ctx.stroke();
        ui.drawIcon(ctx, 'assets/sprites/owl-scholar.png', tipX + 8, tipY + 2, 34, 30);
        ctx.fillStyle = '#FFF8E8';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(tipText, tipX + 46, tipY + 18.5);
        ctx.restore();
        hitZones.add('dismiss-onboarding', tipX, tipY, tipW, 36, () => {
          storage.advanceOnboarding(1);
          this.firstGuideTimer = 0;
          if (this.app.audio) this.app.audio.playTap();
        });
      }

      // ====== 3. 右上角悬浮磨砂资源胶囊 + 琉璃音效圆钮 + 侧边悬浮卡 ======
      const resW = 104;
      const resX = W - 10 - 38 - 6 - resW;
      ui.drawWoodPlaque(ctx, resX, topY + 6, resW, 30, 15, { dark: true, subject: activeSubjId, noPattern: true });

      ui.drawIcon(ctx, 'assets/ui/star-wood-on.png', resX + 8, topY + 13, 16, 16);
      ctx.font = '700 11.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#FFF9EC';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(profile.stars), resX + 27, topY + 21);

      ui.drawIcon(ctx, 'assets/ui/mana-crystal.png', resX + 54, topY + 13, 16, 16);
      ctx.fillText(String(profile.coins), resX + 73, topY + 21);

      const sndX = W - 10 - 19;
      const sndY = topY + 21;
      ui.drawWoodPlaque(ctx, sndX - 19, sndY - 19, 38, 38, 19, {
        dark: true,
        subject: activeSubjId,
        noPattern: true,
        pressed: hitZones.isPressed('toggle-sound')
      });
      ui.drawIcon(
        ctx,
        profile.soundEnabled ? 'assets/ui/sound-on.png' : 'assets/ui/sound-off.png',
        sndX - 10,
        sndY - 10,
        20,
        20
      );

      hitZones.add('toggle-sound', sndX - 20, sndY - 20, 40, 40, () => {
        const on = this.app.audio ? this.app.audio.toggleSound() : false;
        this.app.showToast(on ? '秘境音律已开启' : '秘境音律已静音');
      });

      const sideButtons = [
        {
          id: 'open-notebook',
          y: topY + 52,
          icon: 'assets/ui/quill-scroll.png',
          label: '手札',
          badge: profile.mistakes.length,
          fn: () => this.app.openNotebookModal()
        },
        {
          id: 'open-camp',
          y: topY + 106,
          dynamicPortrait: true,
          round: 8,
          label: '营地',
          badge: 0,
          fn: () => this.app.openCampModal()
        },
        {
          id: 'open-shop',
          y: topY + 160,
          magicItem: 'dress_crown_star',
          label: '装扮坊',
          badge: 0,
          fn: () => this.app.openShopModal()
        },
        {
          id: 'toggle-zoom',
          y: topY + 214,
          icon: 'assets/ui/biome-all.png',
          label: this.zoomedIn ? '全览' : '近景',
          badge: 0,
          fn: () => {
            this.zoomedIn = !this.zoomedIn;
            camera.targetZoom = this.zoomedIn ? 1.28 : 1.0;
            if (!this.zoomedIn) {
              camera.targetX = 0;
              camera.targetY = 0;
            } else {
              this._focusCameraOnWorldPoint(this.mage.x, this.mage.y, mapRect, wf, 1.28);
            }
            camera.clampToBounds(mapRect.w, mapRect.h, wf.w, wf.h, 64, 48, 12, 12);
            if (this.app.audio) this.app.audio.playTap();
          }
        }
      ];

      for (const sb of sideButtons) {
        const bx = W - 52;
        ui.drawWoodPlaque(ctx, bx, sb.y, 42, 46, 12, {
          subject: activeSubjId,
          pressed: hitZones.isPressed(sb.id)
        });
        if (sb.dynamicPortrait) {
          ui.drawDynamicMagePortrait(ctx, this.mage, bx + 10, sb.y + 5, 22, 22, 7, { subject: activeSubjId });
        } else if (sb.magicItem) {
          ui.drawMagicItemArt(ctx, sb.magicItem, bx + 21, sb.y + 16, 24);
        } else {
          ui.drawIcon(ctx, sb.icon, bx + 10, sb.y + 5, 22, 22, sb.round || 0);
        }
        ctx.font = isEggy ? '800 10px "PingFang SC", sans-serif' : '900 10px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = isEggy ? '#222E5C' : '#FFF6E3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(ui.t(sb.label), bx + 21, sb.y + 29);

        if (sb.badge > 0) {
          ctx.fillStyle = '#D84832';
          ctx.strokeStyle = '#382314';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(bx + 4, sb.y + 6, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '900 9.5px "PingFang SC", sans-serif';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(Math.min(99, sb.badge)), bx + 4, sb.y + 6.5);
        }

        hitZones.add(sb.id, bx, sb.y, 42, 46, () => {
          if (this.app.audio) this.app.audio.playTap();
          sb.fn();
        });
      }

      // ====== 4. 底部轻奢科目主题磨砂琉璃传送舱（自动随当前选中科目切换宝石主题色、徽章与底纹） ======
      const dockY = mapRect.h;
      const dockH = H - dockY;
      const regionSummary = storage.getRegionProgressSummary(profile, activeSubjId);
      const anti = storage.getAntiAddictionStatus();
      ctx.save();
      const dockGrad = ctx.createLinearGradient(0, dockY, 0, H);
      dockGrad.addColorStop(0, activeTheme.glassDarkTop);
      dockGrad.addColorStop(1, activeTheme.glassDarkBot);
      ctx.fillStyle = dockGrad;
      ctx.fillRect(0, dockY, W, dockH);

      ui.drawSubjectPattern(ctx, 0, dockY, W, dockH, activeSubjId, isEggy ? 0.22 : 0.12);

      // 顶部分割边（蛋仔模式采用纯白奶霜双层高光条，绘本模式采用 1.15px 香槟鎏金细线）
      ctx.strokeStyle = isEggy ? '#FFFFFF' : ui.createGoldRimGradient(ctx, 0, dockY, W, 2, activeTheme);
      ctx.lineWidth = isEggy ? 3 : 1.15;
      ctx.beginPath();
      ctx.moveTo(0, dockY + (isEggy ? 1.5 : 0.8));
      ctx.lineTo(W, dockY + (isEggy ? 1.5 : 0.8));
      ctx.stroke();

      ui.drawWoodPlaque(ctx, 12, dockY + 13, 46, 46, 14, { dark: true, subject: activeSubjId, noPattern: true });
      ui.drawIcon(ctx, `assets/ui/${subjMeta.iconKey}.png`, 18, dockY + 19, 34, 34);

      const dockMaxTextW = Math.max(120, W - 114 - 12 - 66 - 10);
      ctx.font = '700 13.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
      ctx.fillStyle = '#FFF9F0';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`${subjMeta.name} · ${activeTheme.shortName}`, 66, dockY + 14, dockMaxTextW);

      const stageTag =
        regionSummary.unlockedStage > 10
          ? `${isEggy ? '无限赛' : '无尽'}第${regionSummary.unlockedStage}关`
          : `第${regionSummary.unlockedStage}/10关`;
      ctx.font = '600 10px "PingFang SC", sans-serif';
      ctx.fillStyle = activeTheme.accentBright;
      ctx.fillText(
        `${stageTag}(${isEggy ? '过' : '破'}${regionSummary.clearedCount}) · 体力${anti.energy}/${anti.maxEnergy} · 剩${anti.remainMinutes}分`,
        66,
        dockY + 34,
        dockMaxTextW
      );

      const highlight = ui.t(this.explore.getHighlight(activeSubjId, profile.gender));
      ui.drawWrappedText(ctx, `${isEggy ? '今日惊喜：' : '今日高光：'}${highlight}`, 66, dockY + 49, Math.max(120, W - 116 - 12 - 66 - 8), 12, {
        font: '500 9.5px "PingFang SC", sans-serif',
        color: 'rgba(255, 244, 218, 0.82)',
        maxLines: 2
      });
      ctx.restore();

      const enterBtnW = 114;
      const enterBtnH = 46;
      const enterBtnX = W - enterBtnW - 12;
      const enterBtnY = dockY + 15;
      ui.drawGoldButton(ctx, enterBtnX, enterBtnY, enterBtnW, enterBtnH, '进入秘境地图', {
        fontSize: 13,
        themed: true,
        subject: activeSubjId,
        pressed: hitZones.isPressed('enter-region-map')
      });
      hitZones.add('enter-region-map', enterBtnX, enterBtnY, enterBtnW, enterBtnH, () => {
        if ((storage.loadProfile().onboardingStep || 0) < 1) {
          storage.advanceOnboarding(1);
          this.firstGuideTimer = 0;
        }
        if (this.app.audio) this.app.audio.playTap();
        bridge.vibrate(true);
        this.app.openRegionMap(profile.selectedSubject || 'all');
      });

      // 迷雾小径事件面板（最顶层，屏蔽下层点击）
      this.explore.renderScreen(ctx, hitZones, W, H);

      // 极简「每日星辉委托」轻便签（点任意处收起，不做复杂弹窗与打卡压力）
      if (this.commissionCardOpen && !this.explore.fogEvent && !this.app.modals.activeModal) {
        const cw = Math.min(W - 28, 312);
        const ch = 204;
        const cx = 14;
        const cy = stripY + 30;
        hitZones.add('commission-card-dismiss', 0, 0, W, H, () => {
          this.commissionCardOpen = false;
        });
        ui.roundRectPath(ctx, cx - 2, cy - 2, cw + 4, ch + 4, 18);
        ctx.fillStyle = 'rgba(20, 16, 12, 0.86)';
        ctx.fill();
        ui.drawParchmentPanel(ctx, cx, cy, cw, ch, 16);
        ctx.font = '900 13.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#321F13';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(ui.t('今日星辉委托（随缘小目标）'), cx + 14, cy + 12);

        let iy = cy + 38;
        commStatus.list.forEach((item) => {
          ui.roundRectPath(ctx, cx + 12, iy, cw - 24, 42, 10);
          ctx.fillStyle = item.done ? 'rgba(220, 246, 224, 0.92)' : 'rgba(255, 252, 244, 0.94)';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = item.done ? '#4F9A60' : '#B89B74';
          ctx.stroke();

          ctx.font = '800 11.5px "Songti SC", "PingFang SC", serif';
          ctx.fillStyle = item.done ? '#2A6A3A' : '#382210';
          ctx.textAlign = 'left';
          ctx.fillText(item.title, cx + 22, iy + 7);

          ctx.font = '700 9.5px "PingFang SC", sans-serif';
          ctx.fillStyle = '#7A542E';
          ctx.fillText(`奖励：${item.reward.label}`, cx + 22, iy + 24);

          ctx.textAlign = 'right';
          ctx.fillStyle = item.done ? '#2A6A3A' : '#8A5A1E';
          ctx.fillText(item.done ? '已完成' : `${item.current}/${item.target}`, cx + cw - 22, iy + 16);
          iy += 48;
        });

        ctx.font = '700 10px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#7A634C';
        ctx.textAlign = 'center';
        ctx.fillText('随缘完成，今天没做完也没关系哦（轻触收起）', cx + cw * 0.5, cy + ch - 18);
      }
    }
  }

  const exported = { WorldMapScene, BIOME_NODES };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.worldMapScene = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
