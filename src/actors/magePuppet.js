/**
 * 小法师 2D 部件关节骨骼角色系统 (MagePuppetRig) + 动态 Boss / 猫头鹰博士角色组件
 * 基于图1小男孩 (boy) 与 图2默认小女孩 (girl) 切分的关节图层实现 60fps 鲜活动作状态机：
 * - idle: 胸腔呼吸起伏、帽尖星坠/符石物理单摆、随机自然眨眼、魔杖呼吸辉光、手部微摆
 * - walk: 左右小短靴交替迈步抬脚、双倍步频弹跳、转身平滑挤压、披风微倾与脚底尘土粒子
 * - cast: 蓄力后仰举高魔杖聚拢符文 -> 快速向前挥杖并在杖顶真实世界坐标触发飞弹发射
 * - hit:  受挫后仰震颤、帽子微弹、眯眼受惊表情
 * - win:  欢呼连续跳跃、双臂高举、月牙笑眼
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  // 「魔杖光效」装扮配色：[内芯, 中圈, 外沿]
  const STAFF_FX_COLORS = {
    staff_aurora: ['rgba(232, 255, 246, 0.96)', 'rgba(124, 245, 200, 0.58)', 'rgba(80, 220, 180, 0)'],
    staff_rose: ['rgba(255, 242, 248, 0.96)', 'rgba(255, 143, 184, 0.58)', 'rgba(255, 110, 160, 0)'],
    staff_moon: ['rgba(250, 252, 255, 0.98)', 'rgba(200, 220, 255, 0.62)', 'rgba(170, 200, 255, 0)']
  };
  const bridge = mods.bridge || require('../platform/bridge');
  const rigManifest = mods.rigManifest || require('./rigManifest');

  function checkEggyMode() {
    const m = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || mods;
    if (m.storybookUi && typeof m.storybookUi.isEggyStyle === 'function') {
      return m.storybookUi.isEggyStyle();
    }
    if (m.storage && typeof m.storage.isEggyStyle === 'function') {
      return m.storage.isEggyStyle();
    }
    return false;
  }

  class MagePuppetRig {
    constructor(genderId = 'girl') {
      this.x = 195;
      this.y = 300;
      this.scale = 0.5;
      this.facing = 1; // 1: 朝右, -1: 朝左
      this.renderFacing = 1;
      this.turnTimer = 0;
      this.turnDuration = 0.28;
      this.turnFrom = 1;
      this.turnTo = 1;
      this.flightTrailTimer = 0;

      this.state = 'idle';
      this.stateTime = 0;
      this.animTime = Math.random() * 10;
      this.walkPhase = 0;

      // 物理单摆（帽尖星坠/符石）
      this.charmAngle = 0;
      this.charmVel = 0;
      this.prevX = this.x;

      // 自然眨眼定时器与待机俏皮小动作（消除静止僵硬感）
      this.blinkCooldown = 1.6 + Math.random() * 2.0;
      this.blinkProgress = 0; // 0: 睁眼, 0..1: 眨眼曲线
      this.idleQuirk = 'none'; // none | hop_wave | staff_twirl | curious_sway
      this.idleQuirkTimer = 0;
      this.idleQuirkCooldown = 2.2 + Math.random() * 2.2;

      // 姿态弹性平滑插值缓存（让状态切换如手绘动画般柔顺不生硬）
      this.smoothPose = null;

      // 施法回调控制
      this.castFired = false;
      this.onCastFire = null;

      // 当前计算出的杖顶世界坐标
      this.muzzleWorld = { x: this.x, y: this.y - 60 };
      // 帽尖吊坠发光强度（0~1，阶位晋升时使用）与吊坠世界坐标
      this.charmGlow = 0;
      this.charmWorld = { x: this.x, y: this.y - 100 };

      this.setGender(genderId);
    }

    setGender(genderId) {
      const id = genderId === 'boy' ? 'boy' : 'girl';
      this.genderId = id;
      this.rig = rigManifest[id] || rigManifest.girl;
      Object.values(this.rig.parts).forEach((part) => {
        bridge.loadImage(part.file);
      });
    }

    setFacing(dir) {
      const next = dir < 0 ? -1 : 1;
      if (next !== this.facing) {
        this.turnFrom = this.facing;
        this.turnTo = next;
        this.facing = next;
        this.turnTimer = this.turnDuration;
        this.charmVel += next * 6.5;
      }
    }

    setFlying(isFlying) {
      if (isFlying) {
        if (this.state !== 'fly') {
          this.state = 'fly';
          this.stateTime = 0;
          this.charmVel -= this.facing * 4.2;
        }
        return;
      }
      if (this.state === 'fly') {
        this.state = 'idle';
        this.stateTime = 0;
      }
    }

    playCast(onFireCallback) {
      this.state = 'cast';
      this.stateTime = 0;
      this.castFired = false;
      this.onCastFire = onFireCallback || null;
      this.charmVel -= 4.5;
    }

    playHit() {
      this.state = 'hit';
      this.stateTime = 0;
      this.charmVel += 6.2;
    }

    playWin() {
      this.state = 'win';
      this.stateTime = 0;
    }

    setWalking(isWalking) {
      if (isWalking) {
        if (this.state !== 'walk') {
          this.state = 'walk';
          this.stateTime = 0;
        }
        return;
      }
      if (this.state === 'walk') {
        this.state = 'idle';
        this.stateTime = 0;
      }
    }

    getMuzzleWorldPos() {
      return { x: this.muzzleWorld.x, y: this.muzzleWorld.y };
    }

    update(dt, vfx) {
      this.animTime += dt;
      this.stateTime += dt;

      // 立体 3D 转身进度（绝不压扁成 0 宽纸片人，保留 0.62 圆柱体最小宽度 + 部件深度视差错位 + 轻盈垫步）
      if (this.turnTimer > 0) {
        this.turnTimer = Math.max(0, this.turnTimer - dt);
        const p = 1 - this.turnTimer / this.turnDuration;
        if (p >= 0.5) {
          this.renderFacing = this.turnTo;
        }
      } else {
        this.renderFacing = this.facing;
      }

      // 根据水平位移加速度驱动帽尖吊坠物理单摆
      const vx = (this.x - this.prevX) / Math.max(0.001, dt);
      this.prevX = this.x;
      const targetPendulum =
        Math.sin(this.animTime * 2.8 - 0.6) * 0.09 - Math.max(-0.45, Math.min(0.45, vx * 0.0022 * this.facing));
      const springForce = (targetPendulum - this.charmAngle) * 38;
      this.charmVel = (this.charmVel + springForce * dt) * Math.exp(-5.2 * dt);
      this.charmAngle += this.charmVel * dt;

      // 自然眨眼
      if (this.blinkProgress > 0) {
        this.blinkProgress += dt / 0.14;
        if (this.blinkProgress >= 1) {
          this.blinkProgress = 0;
          this.blinkCooldown = 2.4 + Math.random() * 2.6;
        }
      } else {
        this.blinkCooldown -= dt;
        if (this.blinkCooldown <= 0) {
          this.blinkProgress = 0.01;
        }
      }

      // 待机俏皮小动作调度（定时主动踮脚挥手 / 轻转魔杖 / 好奇歪头 / 欢快小跳）
      if (this.state === 'idle') {
        if (this.idleQuirk !== 'none') {
          this.idleQuirkTimer += dt;
          if (this.idleQuirkTimer >= 1.25) {
            this.idleQuirk = 'none';
            this.idleQuirkTimer = 0;
            this.idleQuirkCooldown = 1.6 + Math.random() * 1.8;
          }
        } else {
          this.idleQuirkCooldown -= dt;
          if (this.idleQuirkCooldown <= 0) {
            const quirks = ['hop_wave', 'staff_twirl', 'curious_sway', 'magic_float'];
            this.idleQuirk = quirks[Math.floor(Math.random() * quirks.length)];
            this.idleQuirkTimer = 0;
            this.charmVel += (Math.random() < 0.5 ? -1 : 1) * 3.8;
          }
        }
      } else {
        this.idleQuirk = 'none';
        this.idleQuirkTimer = 0;
      }

      const stMod = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES && globalThis.FLA_MODULES.storage) || mods.storage || null;
      const eqTrail =
        (this.cosmeticsOverride && this.cosmeticsOverride.trail) ||
        (stMod && stMod.getEquippedCosmetics ? stMod.getEquippedCosmetics().trail : 'gold');
      const burstTheme =
        eqTrail === 'cyan' ? 'cyan' : eqTrail === 'sakura' ? 'sakura' : eqTrail === 'violet' ? 'violet' : 'gold';

      // 状态推进
      if (this.state === 'fly') {
        this.walkPhase += dt * 8.5;
        this.flightTrailTimer -= dt;
        if (this.flightTrailTimer <= 0 && vfx) {
          this.flightTrailTimer = 0.05;
          vfx.spawnBurst(
            this.x - this.renderFacing * 10,
            this.y - 26 + Math.sin(this.animTime * 5) * 4,
            burstTheme,
            3
          );
        }
      } else if (this.state === 'walk') {
        const prevStep = Math.floor(this.walkPhase / Math.PI);
        this.walkPhase += dt * 14.8;
        const currStep = Math.floor(this.walkPhase / Math.PI);
        if (currStep !== prevStep && vfx) {
          vfx.spawnDust(this.x, this.y - 2, 2);
          if (eqTrail !== 'gold') {
            vfx.spawnBurst(this.x - this.renderFacing * 6, this.y - 10, burstTheme, 2);
          }
        }
      } else if (this.state === 'cast') {
        if (this.stateTime < 0.2 && vfx && Math.random() < 0.65) {
          const chargeCol =
            burstTheme === 'cyan'
              ? '#8CF4FF'
              : burstTheme === 'sakura'
              ? '#FFB2D2'
              : burstTheme === 'violet'
              ? '#D8ADFF'
              : '#FFE07D';
          vfx.spawnChargeRunes(this.muzzleWorld.x, this.muzzleWorld.y, chargeCol);
        }
        if (!this.castFired && this.stateTime >= 0.22) {
          this.castFired = true;
          if (this.onCastFire) {
            this.onCastFire(this.muzzleWorld.x, this.muzzleWorld.y);
          }
        }
        if (this.stateTime >= 0.72) {
          this.state = 'idle';
          this.stateTime = 0;
        }
      } else if (this.state === 'hit') {
        if (this.stateTime >= 0.5) {
          this.state = 'idle';
          this.stateTime = 0;
        }
      } else if (this.state === 'win') {
        if (this.stateTime >= 1.65) {
          this.state = 'idle';
          this.stateTime = 0;
        }
      }

      // 实时弹性平滑过渡各关节姿态，杜绝状态切换硬切感
      const rawPose = this._computePose();
      if (!this.smoothPose) {
        this.smoothPose = { ...rawPose };
      } else {
        const blend = Math.min(1, dt * (this.state === 'cast' || this.state === 'hit' ? 22 : 14));
        const numKeys = [
          'pelvisX', 'pelvisY', 'bodyRot', 'shearX',
          'breathScaleX', 'breathScaleY',
          'bootLRot', 'bootLX', 'bootLY',
          'bootRRot', 'bootRX', 'bootRY',
          'staffRot', 'staffX', 'staffY',
          'waveRot', 'charmRot', 'staffGlow', 'castSmear'
        ];
        for (const k of numKeys) {
          this.smoothPose[k] = this.smoothPose[k] + (rawPose[k] - this.smoothPose[k]) * blend;
        }
        this.smoothPose.eyeMode = rawPose.eyeMode;
        this.smoothPose.tintHit = rawPose.tintHit;
      }
    }

    _computePose() {
      const t = this.animTime;
      const pose = {
        pelvisX: 0,
        pelvisY: 0,
        bodyRot: 0,
        shearX: 0,
        breathScaleX: 1,
        breathScaleY: 1,
        bootLRot: 0,
        bootLX: 0,
        bootLY: 0,
        bootRRot: 0,
        bootRX: 0,
        bootRY: 0,
        staffRot: 0,
        staffX: 0,
        staffY: 0,
        waveRot: 0,
        charmRot: this.charmAngle,
        eyeMode: 'normal', // normal | happy | startled
        staffGlow: 0.58 + Math.sin(t * 3.6) * 0.22,
        castSmear: 0,
        tintHit: 0
      };

      if (this.state === 'idle') {
        const b = Math.sin(t * 3.4);
        const sway = Math.sin(t * 1.9);
        const rhythm = Math.abs(Math.sin(t * 1.7));
        // 明显更有生命力的呼吸弹动、双脚轻点节奏与魔杖 8 字悬浮律动
        pose.pelvisY = -b * 6.8 - rhythm * 3.6;
        pose.pelvisX = sway * 2.8;
        pose.breathScaleY = 1 + b * 0.044;
        pose.breathScaleX = 1 - b * 0.030;
        pose.bodyRot = sway * 0.068;
        pose.shearX = sway * 0.048;
        pose.bootLRot = Math.max(0, sway) * 0.16;
        pose.bootLY = -Math.max(0, sway) * 3.5;
        pose.bootRRot = Math.min(0, sway) * 0.16;
        pose.bootRY = -Math.max(0, -sway) * 3.5;
        pose.staffRot = Math.sin(t * 2.7 + 0.6) * 0.16;
        pose.staffX = Math.cos(t * 2.1) * 4.2;
        pose.staffY = -b * 7.2 - 2;
        pose.waveRot = Math.sin(t * 3.6 - 0.5) * 0.24;
        pose.staffGlow = 0.72 + Math.sin(t * 4.2) * 0.28;

        // 叠加待机俏皮小动作
        if (this.idleQuirk === 'hop_wave') {
          const p = Math.sin((this.idleQuirkTimer / 1.25) * Math.PI);
          const hop = Math.abs(Math.sin((this.idleQuirkTimer / 1.25) * Math.PI * 2));
          pose.pelvisY -= hop * 15;
          pose.breathScaleY += (hop - 0.35) * 0.09;
          pose.breathScaleX -= (hop - 0.35) * 0.07;
          pose.waveRot -= 0.48 * p + Math.sin(t * 16) * 0.16 * p;
          pose.staffRot += 0.20 * p;
          pose.eyeMode = p > 0.3 ? 'happy' : 'normal';
        } else if (this.idleQuirk === 'staff_twirl') {
          const p = Math.sin((this.idleQuirkTimer / 1.25) * Math.PI);
          pose.staffRot += Math.sin(this.idleQuirkTimer * 10) * 0.34 * p;
          pose.staffY -= 11 * p;
          pose.bodyRot -= 0.06 * p;
          pose.staffGlow = 1.2;
        } else if (this.idleQuirk === 'curious_sway') {
          const s = Math.sin((this.idleQuirkTimer / 1.25) * Math.PI * 2);
          pose.bodyRot += s * 0.105;
          pose.shearX += s * 0.075;
          pose.waveRot += s * 0.26;
        } else if (this.idleQuirk === 'magic_float') {
          const p = Math.sin((this.idleQuirkTimer / 1.25) * Math.PI);
          pose.pelvisY -= p * 18;
          pose.bootLRot += 0.26 * p;
          pose.bootRRot += 0.32 * p;
          pose.staffY -= 9 * p;
          pose.staffGlow = 1.25;
          pose.eyeMode = p > 0.4 ? 'happy' : 'normal';
        }
      } else if (this.state === 'fly') {
        // 优雅御风飞翔：腾空离地、柔和波浪浮沉、前倾破风姿态、双靴轻摆与魔杖引风星辉
        const hover = Math.sin(t * 4.6);
        const breeze = Math.sin(t * 2.8);
        const takeoff = Math.min(1, this.stateTime / 0.22);
        const lift = 34 * (1 - Math.pow(1 - takeoff, 2));
        pose.pelvisY = -lift + hover * 6.5;
        pose.breathScaleY = 1.03 + hover * 0.025;
        pose.breathScaleX = 0.97 - hover * 0.02;
        pose.bodyRot = 0.18 + breeze * 0.045;
        pose.shearX = 0.12 + breeze * 0.035;
        // 双靴向后轻柔飘荡摆动（似魔女宅急便空中飞行感）
        pose.bootLRot = 0.44 + Math.sin(t * 7.5) * 0.18;
        pose.bootLX = -8;
        pose.bootLY = -4 + Math.sin(t * 7.5) * 4;
        pose.bootRRot = 0.56 - Math.sin(t * 7.5) * 0.18;
        pose.bootRX = -4;
        pose.bootRY = -2 - Math.sin(t * 7.5) * 4;
        // 魔杖前伸引风并持续点亮星芒
        pose.staffRot = -0.26 + Math.sin(t * 4.2) * 0.08;
        pose.staffX = -4;
        pose.staffY = -6 + hover * 3;
        pose.waveRot = -0.28 + Math.sin(t * 5.6) * 0.16;
        pose.staffGlow = 1.05 + hover * 0.18;
      } else if (this.state === 'walk') {
        const p = this.walkPhase;
        const s = Math.sin(p);
        const c = Math.cos(p);
        const bounce = Math.abs(s);
        // 落地微压扁 + 迈步腾空微拉长（经典 Q 弹跑动韵律）
        pose.pelvisY = -bounce * 13.5;
        pose.breathScaleY = 0.94 + bounce * 0.12;
        pose.breathScaleX = 1.06 - bounce * 0.10;
        pose.bodyRot = 0.075 + c * 0.045;
        pose.shearX = 0.055 + c * 0.04;
        pose.bootLRot = s * 0.48;
        pose.bootLX = -s * 10.5;
        pose.bootLY = -Math.max(0, s) * 12.5;
        pose.bootRRot = -s * 0.48;
        pose.bootRX = s * 10.5;
        pose.bootRY = -Math.max(0, -s) * 12.5;
        pose.staffRot = -Math.sin(p - 0.4) * 0.22 + 0.06;
        pose.staffY = -bounce * 6.5;
        pose.waveRot = Math.sin(p - 0.35) * 0.34;
      } else if (this.state === 'cast') {
        const st = this.stateTime;
        pose.staffGlow = 1.3;
        if (st < 0.22) {
          // 1. 蓄力下蹲压缩（预备动作 Anticipation）
          const k = 1 - Math.pow(1 - st / 0.22, 2);
          pose.bodyRot = 0.14 * k;
          pose.shearX = 0.08 * k;
          pose.pelvisY = 4 * k;
          pose.breathScaleX = 1 + 0.09 * k;
          pose.breathScaleY = 1 - 0.09 * k;
          pose.staffRot = 0.48 * k;
          pose.staffY = -14 * k;
          pose.waveRot = -0.34 * k;
          pose.bootLRot = 0.15 * k;
          pose.bootRRot = -0.14 * k;
        } else if (st < 0.44) {
          // 2. 爆发腾空拉伸 + 迅猛挥杖释放光弧
          const k = (st - 0.22) / 0.22;
          const ease = 1 - Math.pow(1 - k, 3);
          const arc = Math.sin(k * Math.PI);
          pose.bodyRot = 0.14 - 0.30 * ease;
          pose.shearX = 0.08 - 0.18 * ease;
          pose.pelvisY = 4 - 16 * arc;
          pose.breathScaleX = 1.09 - 0.17 * arc;
          pose.breathScaleY = 0.91 + 0.19 * arc;
          pose.staffRot = 0.48 - 0.96 * ease;
          pose.staffX = -11 * ease;
          pose.staffY = -14 + 12 * ease;
          pose.waveRot = -0.34 + 0.62 * ease;
          pose.castSmear = arc;
          pose.eyeMode = 'happy';
        } else {
          // 3. 弹性回落缓冲 (Follow-through)
          const k = (st - 0.44) / 0.28;
          const inv = 1 - k;
          const settle = Math.sin(k * Math.PI) * 0.05;
          pose.bodyRot = -0.16 * inv;
          pose.shearX = -0.10 * inv;
          pose.pelvisY = 2.5 * Math.sin(k * Math.PI);
          pose.breathScaleX = 1 + settle;
          pose.breathScaleY = 1 - settle;
          pose.staffRot = -0.48 * inv;
          pose.staffX = -11 * inv;
          pose.staffY = -2 * inv;
          pose.waveRot = 0.28 * inv;
        }
      } else if (this.state === 'hit') {
        const k = 1 - this.stateTime / 0.5;
        const wobble = Math.sin(this.stateTime * 36) * k;
        pose.pelvisX = 13 * k + wobble * 5;
        pose.pelvisY = -5 * k;
        pose.bodyRot = 0.22 * k;
        pose.shearX = 0.14 * k;
        pose.breathScaleX = 1 + 0.10 * k;
        pose.breathScaleY = 1 - 0.09 * k;
        pose.staffRot = 0.34 * k;
        pose.waveRot = -0.34 * k;
        pose.eyeMode = 'startled';
        pose.tintHit = k;
      } else if (this.state === 'win') {
        const phase = this.stateTime * 7.2;
        const hop = Math.abs(Math.sin(phase));
        const sway = Math.sin(phase * 0.5);
        pose.pelvisY = -hop * 28;
        pose.breathScaleY = 0.92 + hop * 0.16;
        pose.breathScaleX = 1.08 - hop * 0.14;
        pose.bodyRot = sway * 0.10;
        pose.shearX = sway * 0.07;
        pose.staffRot = 0.42 * hop + sway * 0.12;
        pose.staffY = -13 * hop;
        pose.waveRot = -0.46 * hop + Math.sin(phase * 2) * 0.15;
        pose.bootLRot = 0.28 * hop;
        pose.bootRRot = -0.28 * hop;
        pose.eyeMode = 'happy';
        pose.staffGlow = 1.25;
      }

      return pose;
    }

    _drawPart(ctx, part, offsetX = 0, offsetY = 0, rot = 0, sx = 1, sy = 1) {
      if (!part) return;
      const tex = bridge.getTexture(part.file);
      if (!tex || !tex.loaded || !tex.img) return;
      ctx.save();
      ctx.translate(part.anchorX + offsetX, part.anchorY + offsetY);
      if (rot) ctx.rotate(rot);
      if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
      ctx.drawImage(tex.img, -part.pivotX, -part.pivotY, part.w, part.h);
      ctx.restore();
    }

    _drawEyesOverlay(ctx, pose) {
      const eyes = this.rig.eyes;
      if (!eyes) return;

      const drawSingleEye = (e) => {
        if (pose.eyeMode === 'happy') {
          ctx.save();
          ctx.fillStyle = eyes.skin;
          ctx.beginPath();
          ctx.ellipse(e.x, e.y, e.rx + 1.5, e.ry + 1.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = eyes.lash;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(e.x, e.y + 2.5, e.rx, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
          ctx.restore();
          return;
        }

        if (pose.eyeMode === 'startled') {
          ctx.save();
          ctx.fillStyle = eyes.skin;
          ctx.beginPath();
          ctx.ellipse(e.x, e.y, e.rx + 1.5, e.ry + 1.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = eyes.lash;
          ctx.lineWidth = 2.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(e.x - 4.5, e.y - 3.5);
          ctx.lineTo(e.x + 2.5, e.y);
          ctx.lineTo(e.x - 4.5, e.y + 3.5);
          ctx.stroke();
          ctx.restore();
          return;
        }

        if (this.blinkProgress > 0) {
          // 平滑上下闭合眼睑
          const amt = Math.sin(Math.min(1, this.blinkProgress) * Math.PI);
          if (amt > 0.12) {
            ctx.save();
            ctx.fillStyle = eyes.skin;
            ctx.beginPath();
            ctx.ellipse(e.x, e.y - (1 - amt) * e.ry * 0.5, e.rx + 1.5, (e.ry + 1.5) * amt, 0, 0, Math.PI * 2);
            ctx.fill();
            if (amt > 0.65) {
              ctx.strokeStyle = eyes.lash;
              ctx.lineWidth = 2.3;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.arc(e.x, e.y - 1, e.rx, Math.PI * 0.15, Math.PI * 0.85);
              ctx.stroke();
            }
            ctx.restore();
          }
        }
      };

      drawSingleEye(eyes.left);
      drawSingleEye(eyes.right);

      // 呼吸感暖粉腮红与眸光闪烁（睁眼态下让面容鲜活灵动）
      const blushAlpha = 0.22 + Math.sin(this.animTime * 3.2) * 0.08;
      ctx.save();
      ctx.fillStyle = `rgba(255, 130, 152, ${blushAlpha})`;
      ctx.beginPath();
      ctx.ellipse(eyes.left.x - 7, eyes.left.y + 10, 6.2, 3.4, 0, 0, Math.PI * 2);
      ctx.ellipse(eyes.right.x + 6, eyes.right.y + 10, 5.8, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      if (pose.eyeMode === 'normal' && this.blinkProgress <= 0.12) {
        const glint = 0.72 + Math.sin(this.animTime * 6.5) * 0.25;
        ctx.fillStyle = `rgba(255, 255, 255, ${glint})`;
        const ox = Math.sin(this.animTime * 1.4) * 1.1;
        ctx.beginPath();
        ctx.arc(eyes.left.x - 2 + ox, eyes.left.y - 2.4, 2.0, 0, Math.PI * 2);
        ctx.arc(eyes.right.x - 2 + ox, eyes.right.y - 2.4, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawFourStar(ctx, x, y, r, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : r * 0.36;
        const a = (Math.PI * i) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /** 脚底装备光尾魔法阵与上浮流萤星尘（让装备的光尾在待机/闯关/大地图全程可见） */
    _drawTrailFootAura(ctx, trailKey, liftY) {
      const key = trailKey || 'gold';
      const t = this.animTime;
      const pal =
        key === 'cyan'
          ? { ring: 'rgba(104, 240, 255, 0.74)', soft: 'rgba(84, 214, 255, 0.26)', star: '#B8FCFF' }
          : key === 'sakura'
          ? { ring: 'rgba(255, 148, 198, 0.78)', soft: 'rgba(255, 130, 186, 0.28)', star: '#FFE0EE' }
          : key === 'violet'
          ? { ring: 'rgba(196, 138, 255, 0.80)', soft: 'rgba(156, 96, 246, 0.28)', star: '#EFE0FF' }
          : { ring: 'rgba(255, 218, 116, 0.50)', soft: 'rgba(255, 206, 98, 0.16)', star: '#FFF2B8' };

      const isCustom = key !== 'gold';
      const baseR = (isCustom ? 36 : 26) * this.scale * 2.1;
      ctx.save();
      ctx.translate(0, liftY * this.scale * 0.15);
      // 地面透视旋转星环
      ctx.save();
      ctx.scale(1, 0.34);
      const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, baseR * 1.15);
      rg.addColorStop(0, pal.soft);
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 1.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(t * (isCustom ? 1.5 : 0.9));
      ctx.strokeStyle = pal.ring;
      ctx.lineWidth = isCustom ? 2.0 : 1.3;
      ctx.setLineDash(isCustom ? [8, 5] : [5, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (isCustom) {
        for (let i = 0; i < 4; i++) {
          const a = (Math.PI * 0.5) * i;
          this._drawFourStar(ctx, Math.cos(a) * baseR, Math.sin(a) * baseR, 4.5, pal.star);
        }
      }
      ctx.restore();

      // 周身缓缓上升的星尘/花瓣微粒
      const moteCount = isCustom ? 5 : 3;
      for (let i = 0; i < moteCount; i++) {
        const p = (t * 0.48 + i / moteCount) % 1;
        const ang = t * 1.4 + i * 2.1;
        const mx = Math.cos(ang) * (baseR * (0.55 + 0.25 * Math.sin(i * 3)));
        const my = -p * (86 * this.scale * 2.2) + liftY * this.scale * 0.4;
        const alpha = Math.sin(p * Math.PI) * (isCustom ? 0.92 : 0.65);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (key === 'sakura') {
          ctx.translate(mx, my);
          ctx.rotate(t * 2.5 + i);
          ctx.fillStyle = '#FFA4CA';
          ctx.beginPath();
          ctx.ellipse(0, 0, 3.6 * this.scale * 2, 2.0 * this.scale * 2, 0.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          this._drawFourStar(ctx, mx, my, (isCustom ? 4.2 : 3.0) * this.scale * 2, pal.star);
        }
        ctx.restore();
      }
      ctx.restore();
    }

    /** 背部动态披风 / 极光精灵羽翼 / 万象星轨背环（默认亦带微风飘动学徒披风下摆，消除静态贴图感） */
    _drawBackCosmetic(ctx, backId) {
      const t = this.animTime;
      const fast = this.state === 'fly' || this.state === 'walk' || this.state === 'cast' || this.state === 'win';
      const speedMul = fast ? 2.0 : 1.0;
      const cx = this.rig.parts.body.anchorX + 6;
      const shoulderY = 136;

      if (backId === 'dress_wings_aurora') {
        const flap = 0.78 + Math.sin(t * 5.6 * speedMul) * 0.24;
        ctx.save();
        ctx.translate(cx, shoulderY + 12);
        [-1, 1].forEach((dir) => {
          ctx.save();
          ctx.scale(dir * flap, 1);
          const wg = ctx.createLinearGradient(0, -48, 72, 48);
          wg.addColorStop(0, 'rgba(148, 250, 255, 0.88)');
          wg.addColorStop(0.5, 'rgba(226, 150, 255, 0.82)');
          wg.addColorStop(1, 'rgba(255, 224, 138, 0.82)');
          ctx.fillStyle = wg;
          ctx.strokeStyle = '#FFF9E6';
          ctx.lineWidth = 2.4;
          // 上蝶翼
          ctx.beginPath();
          ctx.moveTo(6, -6);
          ctx.bezierCurveTo(38, -66, 86, -44, 72, -4);
          ctx.quadraticCurveTo(44, 10, 8, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // 下蝶翼
          ctx.beginPath();
          ctx.moveTo(6, 4);
          ctx.bezierCurveTo(56, 8, 62, 52, 28, 56);
          ctx.quadraticCurveTo(12, 38, 4, 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // 翼脉星点
          this._drawFourStar(ctx, 48, -22, 6, '#FFFFFF');
          this._drawFourStar(ctx, 32, 28, 4.5, '#FFF5C0');
          ctx.restore();
        });
        ctx.restore();
        return;
      }

      if (backId === 'dress_astro_ring') {
        ctx.save();
        ctx.translate(cx - 2, shoulderY + 6);
        const pulse = 1 + Math.sin(t * 3.0) * 0.04;
        ctx.scale(pulse, pulse);
        // 外层旋转浑天金环
        ctx.save();
        ctx.rotate(t * 0.9 * speedMul);
        ctx.strokeStyle = '#FFE082';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.arc(0, 0, 68, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(140, 242, 255, 0.72)';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, 56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8;
          const rx = Math.cos(a) * 68;
          const ry = Math.sin(a) * 68;
          if (i % 2 === 0) {
            this._drawFourStar(ctx, rx, ry, 8.5, '#FFFDF0');
          } else {
            ctx.fillStyle = '#74EEFF';
            ctx.strokeStyle = '#5A3810';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(rx, ry, 4.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.restore();
        ctx.restore();
      }

      // 动态飘扬魔法披风（装备绯金/翠竹斗篷时展现华丽大披风；未装备背部饰品时亦绘制轻盈随风摆动的学徒星纹披风下摆）
      if (backId === 'dress_cape_royal' || backId === 'dress_cape_emerald' || !backId) {
        const isRoyal = backId === 'dress_cape_royal';
        const isEmerald = backId === 'dress_cape_emerald';
        const isGrand = isRoyal || isEmerald;
        const w1 = Math.sin(t * 4.2 * speedMul) * (isGrand ? 14 : 9);
        const w2 = Math.cos(t * 3.6 * speedMul) * (isGrand ? 11 : 7);
        const flare = fast ? 18 : 6;
        const botY = isGrand ? 252 : 242;
        const spanL = isGrand ? 48 : 34;
        const spanR = (isGrand ? 58 : 42) + flare;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx - 24, shoulderY);
        ctx.lineTo(cx + 26, shoulderY);
        ctx.bezierCurveTo(cx + 44, shoulderY + 42, cx + spanR + w1, botY - 26, cx + spanR + w1 * 0.8, botY);
        ctx.quadraticCurveTo(cx + 18, botY - 12 - w2 * 0.5, cx + 4 + w2 * 0.4, botY + 5);
        ctx.quadraticCurveTo(cx - 18, botY - 10 + w1 * 0.4, cx - spanL + w2 * 0.6, botY - 2);
        ctx.bezierCurveTo(cx - 44, botY - 34, cx - 34, shoulderY + 40, cx - 24, shoulderY);
        ctx.closePath();

        const cg = ctx.createLinearGradient(cx, shoulderY, cx + 20, botY);
        if (isRoyal) {
          cg.addColorStop(0, '#E03B5E');
          cg.addColorStop(0.58, '#A61B3E');
          cg.addColorStop(1, '#5E0E2A');
        } else if (isEmerald) {
          cg.addColorStop(0, '#4ED6A6');
          cg.addColorStop(0.58, '#22966E');
          cg.addColorStop(1, '#125642');
        } else {
          cg.addColorStop(0, this.genderId === 'girl' ? 'rgba(116, 78, 178, 0.92)' : 'rgba(62, 102, 176, 0.92)');
          cg.addColorStop(1, this.genderId === 'girl' ? 'rgba(68, 42, 122, 0.95)' : 'rgba(36, 62, 120, 0.95)');
        }
        ctx.fillStyle = cg;
        ctx.fill();
        ctx.lineWidth = isGrand ? 3.2 : 2.2;
        ctx.strokeStyle = isGrand ? '#FFE08A' : 'rgba(246, 212, 128, 0.78)';
        ctx.stroke();

        if (isGrand) {
          this._drawFourStar(ctx, cx + 26 + w1 * 0.5, botY - 22, 7.5, '#FFF3B8');
          this._drawFourStar(ctx, cx - 18 + w2 * 0.4, botY - 20, 6.0, '#FFF3B8');
        }
        ctx.restore();
      }
    }

    /** 面部装扮：博学金丝镜 / 星芒蝶翼面饰（自动对齐男女角色双眼坐标与头部倾角） */
    _drawFaceCosmetic(ctx, faceId) {
      if (!faceId || !this.rig.eyes) return;
      const { left, right } = this.rig.eyes;
      const mx = (left.x + right.x) * 0.5;
      const my = (left.y + right.y) * 0.5;
      const dx = right.x - left.x;
      const dy = right.y - left.y;
      const dist = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const r = dist * 0.34;

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);

      if (faceId === 'dress_glasses_scholar') {
        const sheen = Math.sin(this.animTime * 2.6) * 3;
        [-dist * 0.5, dist * 0.5].forEach((gx) => {
          ctx.fillStyle = 'rgba(182, 242, 255, 0.26)';
          ctx.beginPath();
          ctx.arc(gx, 0, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 3.0;
          ctx.strokeStyle = '#F2C15A';
          ctx.stroke();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = '#6B4212';
          ctx.beginPath();
          ctx.arc(gx, 0, r + 1.2, 0, Math.PI * 2);
          ctx.stroke();
          // 动态流光掠影
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(gx - 4 + sheen * 0.4, -5);
          ctx.lineTo(gx + 2 + sheen * 0.4, 2);
          ctx.stroke();
        });
        // 鼻梁金架 + 耳侧垂坠星链
        ctx.strokeStyle = '#F2C15A';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, -1, dist * 0.5 - r, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(dist * 0.5 + r, 2);
        ctx.quadraticCurveTo(dist * 0.5 + r + 5, 16, dist * 0.5 + r - 2, 25);
        ctx.stroke();
        this._drawFourStar(ctx, dist * 0.5 + r - 2, 27, 5.2, '#FFE68A');
      } else if (faceId === 'dress_mask_star') {
        [-1, 1].forEach((dir) => {
          ctx.save();
          ctx.scale(dir, 1);
          const mg = ctx.createLinearGradient(0, -14, dist * 0.5 + 18, 14);
          mg.addColorStop(0, 'rgba(255, 232, 250, 0.82)');
          mg.addColorStop(0.55, 'rgba(232, 122, 210, 0.72)');
          mg.addColorStop(1, 'rgba(104, 216, 255, 0.74)');
          ctx.fillStyle = mg;
          ctx.strokeStyle = '#FFE494';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(2, -3);
          ctx.bezierCurveTo(14, -20, dist * 0.5 + 22, -16, dist * 0.5 + 17, -1);
          ctx.quadraticCurveTo(dist * 0.5 + 11, 13, 10, 11);
          ctx.quadraticCurveTo(4, 6, 2, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
        this._drawFourStar(ctx, 0, -3, 7.2, '#FFF9D6');
      }
      ctx.restore();
    }

    /** 头顶角色装扮：星灵猫耳饰 / 星辉小皇冠 / 弦月星冕环 */
    _drawHeadwearCosmetic(ctx, headwearId) {
      if (!headwearId || !this.rig.eyes) return;
      const { left, right } = this.rig.eyes;
      const t = this.animTime;
      const mx = (left.x + right.x) * 0.5 + (this.genderId === 'boy' ? 3 : -2);
      const my = Math.min(left.y, right.y) - (this.genderId === 'boy' ? 48 : 54);
      const tilt = Math.atan2(right.y - left.y, right.x - left.x) * 0.55;

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(tilt);

      if (headwearId === 'dress_ears_cat') {
        const twitchL = Math.sin(t * 5.2) * 0.11;
        const twitchR = Math.sin(t * 4.4 + 1.1) * 0.12;
        [-1, 1].forEach((dir) => {
          ctx.save();
          ctx.translate(dir * 24, 8);
          ctx.rotate(dir * 0.26 + (dir < 0 ? twitchL : twitchR));
          ctx.fillStyle = '#382452';
          ctx.strokeStyle = '#FFE08A';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-14, 12);
          ctx.quadraticCurveTo(-2, -24, 2, -24);
          ctx.quadraticCurveTo(13, -4, 14, 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FF9AC4';
          ctx.beginPath();
          ctx.moveTo(-8, 9);
          ctx.lineTo(1, -15);
          ctx.lineTo(8.5, 9);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
        // 帽檐中央晃动小金铃
        ctx.save();
        ctx.translate(0, 14);
        ctx.rotate(Math.sin(t * 6) * 0.16);
        ctx.fillStyle = '#FFD962';
        ctx.strokeStyle = '#5A3610';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5A3610';
        ctx.beginPath();
        ctx.arc(0, 2, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (headwearId === 'dress_crown_star') {
        const bob = Math.sin(t * 3.4) * 2.5;
        ctx.translate(0, bob - 4);
        ctx.beginPath();
        ctx.moveTo(-22, 14);
        ctx.lineTo(-26, -10);
        ctx.lineTo(-12, 2);
        ctx.lineTo(0, -22);
        ctx.lineTo(12, 2);
        ctx.lineTo(26, -10);
        ctx.lineTo(22, 14);
        ctx.closePath();
        const cg = ctx.createLinearGradient(0, -22, 0, 15);
        cg.addColorStop(0, '#FFF8CF');
        cg.addColorStop(0.55, '#F4C14E');
        cg.addColorStop(1, '#B6761B');
        ctx.fillStyle = cg;
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = '#58340E';
        ctx.stroke();
        ctx.fillStyle = '#48D4FF';
        ctx.beginPath();
        ctx.arc(0, 2, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FF6E9A';
        ctx.beginPath();
        ctx.arc(-14, 6, 3.6, 0, Math.PI * 2);
        ctx.arc(14, 6, 3.6, 0, Math.PI * 2);
        ctx.fill();
        this._drawFourStar(ctx, 0, -26, 7.5 + Math.sin(t * 6) * 1.5, '#FFFFFF');
      } else if (headwearId === 'dress_halo_moon') {
        const hover = Math.sin(t * 3.2) * 4;
        ctx.translate(0, -14 + hover);
        ctx.save();
        ctx.scale(1, 0.38);
        ctx.strokeStyle = '#FFE496';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.arc(0, 26, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        // 悬浮弦月
        ctx.fillStyle = '#FFF5BE';
        ctx.strokeStyle = '#B88428';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, -4, 15, 0.35, Math.PI * 1.85);
        ctx.arc(5.5, -7, 11.8, Math.PI * 1.78, 0.42, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        this._drawFourStar(ctx, 9, -9, 7.2, '#96F8FF');
        // 环绕流萤微星
        for (let i = 0; i < 3; i++) {
          const a = t * 2.2 + (Math.PI * 2 * i) / 3;
          this._drawFourStar(ctx, Math.cos(a) * 32, 10 + Math.sin(a) * 11, 5.2, '#FFF9D8');
        }
      }
      ctx.restore();
    }

    /** 魔杖顶端杖饰（鸾羽星晶杖饰）与常驻双星环绕粒子 */
    _drawStaffOrnamentAndMotes(ctx, staffSkinId, lx, ly, rot, trailKey) {
      const t = this.animTime;
      if (staffSkinId === 'dress_staff_phoenix') {
        ctx.save();
        ctx.translate(lx, ly + 8);
        ctx.rotate(rot);
        [-1, 1].forEach((dir) => {
          ctx.save();
          ctx.scale(dir, 1);
          ctx.fillStyle = '#FFE074';
          ctx.strokeStyle = '#5E3810';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(4, 6);
          ctx.quadraticCurveTo(26, 0, 24, -20);
          ctx.quadraticCurveTo(13, -9, 3, -2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
        ctx.save();
        ctx.translate(0, -8);
        ctx.rotate(t * 2.4);
        this._drawFourStar(ctx, 0, 0, 12, '#9CF8FF');
        this._drawFourStar(ctx, 0, 0, 6.5, '#FFFFFF');
        ctx.restore();
        ctx.restore();
      }

      // 常驻双微星围绕杖顶晶石旋转，让魔杖在待机时也充满魔力动感
      const moteCol =
        trailKey === 'cyan'
          ? '#9CF8FF'
          : trailKey === 'sakura'
          ? '#FFB8D8'
          : trailKey === 'violet'
          ? '#DFB8FF'
          : '#FFF2A6';
      for (let i = 0; i < 2; i++) {
        const a = t * 3.8 + i * Math.PI;
        const ox = lx + Math.cos(a) * 18;
        const oy = ly + Math.sin(a) * 8;
        this._drawFourStar(ctx, ox, oy, 4.8, moteCol);
      }
    }

    /** 永久护心红晶胸章（购买生命晶核后体现）与腰间已购秘宝小挂坠（持有药水/护盾/沙漏时体现） */
    _drawEquipmentBadges(ctx, cosmetics) {
      if (!cosmetics) return;
      const t = this.animTime;
      const extraHearts = Math.max(0, Math.min(2, (cosmetics.maxHp || 3) - 3));
      const bx = this.rig.parts.body.anchorX;

      // 1. 永久生命晶核：在胸前衣襟悬浮闪烁的红宝石护心星徽
      for (let i = 0; i < extraHearts; i++) {
        const hx = bx + 6 + (i - (extraHearts - 1) * 0.5) * 18;
        const hy = 158 + Math.sin(t * 4 + i * 1.5) * 2.5;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.fillStyle = '#FF3E6C';
        ctx.strokeStyle = '#FFE694';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(0, 7);
        ctx.bezierCurveTo(-9, 1, -8, -6, -3.5, -6);
        ctx.bezierCurveTo(-1, -6, 0, -3.5, 0, -3);
        ctx.bezierCurveTo(0, -3.5, 1, -6, 3.5, -6);
        ctx.bezierCurveTo(8, -6, 9, 1, 0, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 2. 腰间秘宝小挂件（持有药水/护盾/沙漏时在腰侧随步伐微摆）
      const charms = [];
      if (cosmetics.hasPotion) charms.push('#FF5478');
      if (cosmetics.hasShield) charms.push('#54DCFF');
      if (cosmetics.hasSand) charms.push('#FFD45A');
      charms.forEach((col, idx) => {
        const cx = bx + 20 + idx * 9;
        const cy = 204;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.sin(t * 4.2 + idx) * 0.18 + this.charmAngle * 0.5);
        ctx.fillStyle = col;
        ctx.strokeStyle = '#FFF2BE';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 5, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }

    /** 伴飞星灵团子（装备 dress_pet_star 后在角色肩侧全程上下扑翼伴飞） */
    _drawCompanionPet(ctx, petId) {
      if (petId !== 'dress_pet_star') return;
      const t = this.animTime;
      const px = this.rig.parts.body.anchorX + 58 + Math.cos(t * 2.2) * 7;
      const py = 92 + Math.sin(t * 3.8) * 10;

      ctx.save();
      ctx.translate(px, py);
      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 32);
      glow.addColorStop(0, 'rgba(255, 236, 146, 0.62)');
      glow.addColorStop(1, 'rgba(255, 210, 110, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();

      // 扑扇小羽翼
      const flap = Math.sin(t * 11) * 0.36;
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.translate(dir * 16, -1);
        ctx.rotate(dir * flap);
        ctx.fillStyle = '#FFFDF5';
        ctx.strokeStyle = '#C89438';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(dir * 5, 0, 9, 5.2, dir * -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Q弹发光团子身体
      const bg = ctx.createRadialGradient(-4, -5, 2, 0, 2, 18);
      bg.addColorStop(0, '#FFFDF4');
      bg.addColorStop(0.6, '#FFE27E');
      bg.addColorStop(1, '#E89E34');
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#6B3E12';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 2, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 眨眼表情与腮红
      ctx.fillStyle = '#382010';
      if (this.blinkProgress > 0.35) {
        ctx.lineWidth = 2.0;
        ctx.strokeStyle = '#382010';
        ctx.beginPath();
        ctx.moveTo(-8, 1);
        ctx.lineTo(-3, 1);
        ctx.moveTo(3, 1);
        ctx.lineTo(8, 1);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(-5.8, 0.5, 2.4, 0, Math.PI * 2);
        ctx.arc(5.8, 0.5, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 118, 146, 0.62)';
      ctx.beginPath();
      ctx.arc(-9.5, 4.8, 3.0, 0, Math.PI * 2);
      ctx.arc(9.5, 4.8, 3.0, 0, Math.PI * 2);
      ctx.fill();
      this._drawFourStar(ctx, 0, -19, 6.8, '#FFF9D2');
      ctx.restore();
    }

    _drawHatOrnament(ctx, id, x, y) {
      ctx.save();
      ctx.translate(x, y);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#5A3410';
      if (id === 'hat_star') {
        ctx.fillStyle = '#FFD54F';
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 20 : 8.5;
          const a = -Math.PI / 2 + (Math.PI * i) / 5;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (id === 'hat_feather') {
        ctx.rotate(-0.7);
        ctx.fillStyle = '#4FC3D9';
        ctx.beginPath();
        ctx.ellipse(0, -18, 9, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(0, -38);
        ctx.stroke();
      } else if (id === 'hat_flower') {
        ctx.fillStyle = '#F48FB1';
        for (let i = 0; i < 5; i++) {
          const a = (Math.PI * 2 * i) / 5;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 10, Math.sin(a) * 10, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#FFE07A';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawChubbyFiveStar(ctx, cx, cy, outerR, innerR) {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const aOuter = -Math.PI * 0.5 + (i * Math.PI * 2) / 5;
        const aNextInner = aOuter + Math.PI / 5;
        const aPrevInner = aOuter - Math.PI / 5;
        const ox = cx + Math.cos(aOuter) * outerR;
        const oy = cy + Math.sin(aOuter) * outerR;
        const ix1 = cx + Math.cos(aPrevInner) * innerR;
        const iy1 = cy + Math.sin(aPrevInner) * innerR;
        const ix2 = cx + Math.cos(aNextInner) * innerR;
        const iy2 = cy + Math.sin(aNextInner) * innerR;
        const mx1 = (ix1 + ox) * 0.5;
        const my1 = (iy1 + oy) * 0.5;
        const mx2 = (ox + ix2) * 0.5;
        const my2 = (oy + iy2) * 0.5;
        if (i === 0) ctx.moveTo(mx1, my1);
        else ctx.lineTo(mx1, my1);
        ctx.quadraticCurveTo(ox, oy, mx2, my2);
        ctx.quadraticCurveTo(ix2, iy2, (ix2 + cx + Math.cos(aOuter + (Math.PI * 2) / 5) * outerR) * 0.5, (iy2 + cy + Math.sin(aOuter + (Math.PI * 2) / 5) * outerR) * 0.5);
      }
      ctx.closePath();
    }

    _traceEggyBodyPath(ctx, cx, cy, rx, ry) {
      // 上窄下宽的 Q 弹梨形潮玩盲盒蛋体轮廓（告别生硬几何正椭圆）
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry);
      ctx.bezierCurveTo(cx + rx * 0.62, cy - ry, cx + rx * 0.96, cy - ry * 0.42, cx + rx, cy + ry * 0.08);
      ctx.bezierCurveTo(cx + rx * 1.04, cy + ry * 0.66, cx + rx * 0.62, cy + ry, cx, cy + ry);
      ctx.bezierCurveTo(cx - rx * 0.62, cy + ry, cx - rx * 1.04, cy + ry * 0.66, cx - rx, cy + ry * 0.08);
      ctx.bezierCurveTo(cx - rx * 0.96, cy - ry * 0.42, cx - rx * 0.62, cy - ry, cx, cy - ry);
      ctx.closePath();
    }

    _renderEggyAvatar(ctx, pose, cosmetics, flipScale, turnDepthShift, turnHopY, centerX, footY) {
      const isGirl = this.genderId !== 'boy';
      const t = this.animTime;
      const totalLift = pose.pelvisY + turnHopY;
      const lineCol = isGirl ? '#8C2250' : '#854408';

      const wandBaseX = 44;
      const wandBaseY = 166;
      const wandTipOffsetX = -32;
      const wandTipOffsetY = -45;
      const wRot = pose.staffRot * 0.85;
      const cw = Math.cos(wRot);
      const sw = Math.sin(wRot);
      const localWandTipX = wandBaseX + pose.staffX * 0.6 + turnDepthShift * 0.7 + wandTipOffsetX * cw - wandTipOffsetY * sw;
      const localWandTipY = wandBaseY + pose.staffY * 0.6 + wandTipOffsetX * sw + wandTipOffsetY * cw;

      this.muzzleWorld.x = this.x + (localWandTipX + pose.pelvisX - centerX) * this.scale * (this.renderFacing >= 0 ? 1 : -1);
      this.muzzleWorld.y = this.y + (localWandTipY + totalLift - footY) * this.scale;

      this.charmWorld.x = this.x + (100 + pose.pelvisX - centerX) * this.scale * (this.renderFacing >= 0 ? 1 : -1);
      this.charmWorld.y = this.y + (48 + totalLift - footY) * this.scale;

      ctx.save();
      ctx.translate(this.x, this.y);

      // 1. 柔和彩色环境阴影与飞行喷射云团
      const liftRatio = Math.max(0.42, 1 + totalLift / 75);
      const shadowR = 56 * this.scale * liftRatio;
      ctx.save();
      ctx.scale(1, 0.34);
      const shG = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(5, shadowR));
      shG.addColorStop(0, `rgba(42, 56, 128, ${Math.max(0.16, 0.32 * liftRatio)})`);
      shG.addColorStop(1, 'rgba(42, 56, 128, 0)');
      ctx.fillStyle = shG;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(5, shadowR), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const activeTrailKey = (cosmetics && cosmetics.trail) || 'gold';
      this._drawTrailFootAura(ctx, activeTrailKey, totalLift);

      if (this.state === 'fly') {
        // 飞行状态脚下软萌彩虹推进云朵垫
        ctx.save();
        ctx.translate(0, totalLift * this.scale - 6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        [-14, 0, 14].forEach((cx, ci) => {
          const r = (ci === 1 ? 10 : 7.5) + Math.sin(t * 9 + ci) * 1.5;
          ctx.beginPath();
          ctx.arc(cx, ci === 1 ? 2 : 0, r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      ctx.scale(this.scale * flipScale, this.scale);
      ctx.translate(-centerX, -footY);

      // 2. 3D 潮玩双色厚底运动鞋 / 玛丽珍软胶鞋
      const drawSneaker = (fx, fy, fRot) => {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(fRot);
        // 白色厚橡胶鞋底包边
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.ellipse(0, 11, 21.5, 11.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 彩色立体鞋面
        const sg = ctx.createLinearGradient(0, -4, 0, 14);
        if (isGirl) {
          sg.addColorStop(0, '#FF8CB8');
          sg.addColorStop(1, '#EC4884');
        } else {
          sg.addColorStop(0, '#FFB340');
          sg.addColorStop(1, '#EC6E14');
        }
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(0, 7.5, 19.5, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 白色圆头鞋尖与金色搭扣/鞋带条
        ctx.fillStyle = '#FFFDF8';
        ctx.beginPath();
        ctx.ellipse(-4, 7.5, 8.5, 6.2, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isGirl ? '#FFE042' : '#3EC4FF';
        ctx.beginPath();
        ctx.arc(6, 5, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawSneaker(77 + pose.pelvisX + pose.bootLX * 0.8 - turnDepthShift * 0.4, 260 + totalLift + pose.bootLY * 0.8, pose.bootLRot);
      drawSneaker(123 + pose.pelvisX + pose.bootRX * 0.8 + turnDepthShift * 0.4, 260 + totalLift + pose.bootRY * 0.8, pose.bootRRot);

      // 3. Q弹果冻躯干骨骼空间
      ctx.save();
      ctx.translate(100 + pose.pelvisX, 224 + totalLift);
      ctx.rotate(pose.bodyRot * 1.15);
      const jellyX = pose.breathScaleX * (this.state === 'win' ? 1 + Math.sin(t * 16) * 0.05 : 1);
      const jellyY = pose.breathScaleY * (this.state === 'win' ? 1 - Math.sin(t * 16) * 0.05 : 1);
      ctx.scale(jellyX, jellyY);
      ctx.translate(-100, -224);

      if (cosmetics && cosmetics.back) {
        ctx.save();
        ctx.translate(0, 12);
        this._drawBackCosmetic(ctx, cosmetics.back);
        ctx.restore();
      }

      // 后侧挥舞的带拇指小肉手（带袖口包边）
      ctx.save();
      ctx.translate(163 - turnDepthShift * 0.4, 164);
      ctx.rotate(pose.waveRot + Math.sin(t * 4.5) * 0.15);
      const armG = ctx.createRadialGradient(8, -4, 2, 12, 2, 18);
      armG.addColorStop(0, isGirl ? '#FFDCEB' : '#FFF8AD');
      armG.addColorStop(1, isGirl ? '#F46CA2' : '#F4A622');
      ctx.fillStyle = armG;
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(-2, -7);
      ctx.quadraticCurveTo(10, -14, 21, -7);
      ctx.bezierCurveTo(30, -2, 29, 12, 16, 13);
      ctx.quadraticCurveTo(5, 13, -3, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 袖口白边
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(3, 1, -1, 6);
      ctx.stroke();
      ctx.restore();

      // 4. 3D 盲盒搪胶主体（多层体积光 + 底部环境紫粉反光 + 顶部柔光窗）
      const bodyG = ctx.createRadialGradient(76, 108, 10, 100, 154, 92);
      if (isGirl) {
        bodyG.addColorStop(0, '#FFEBF4');
        bodyG.addColorStop(0.36, '#FF9CC4');
        bodyG.addColorStop(0.78, '#F4629B');
        bodyG.addColorStop(1, '#D23E78');
      } else {
        bodyG.addColorStop(0, '#FFFCC4');
        bodyG.addColorStop(0.38, '#FFDE44');
        bodyG.addColorStop(0.78, '#F6A81E');
        bodyG.addColorStop(1, '#D67A0C');
      }
      ctx.fillStyle = bodyG;
      this._traceEggyBodyPath(ctx, 100, 153, 74, 79);
      ctx.fill();

      // 服装裁剪层（蛋小粉：草莓波浪背带裙与爱心口袋；蛋小黄：活力天蓝连帽运动马甲与拉链星章）
      ctx.save();
      this._traceEggyBodyPath(ctx, 100, 153, 73, 78);
      ctx.clip();

      // 右下侧 3D 环境反光月牙（赋予搪胶玩偶通透立体球感）
      ctx.fillStyle = isGirl ? 'rgba(255, 214, 246, 0.35)' : 'rgba(255, 240, 178, 0.35)';
      ctx.beginPath();
      ctx.ellipse(134, 186, 46, 52, 0.35, 0, Math.PI * 2);
      ctx.fill();

      if (isGirl) {
        // 甜心奶油草莓背带裤裙
        const skirtG = ctx.createLinearGradient(100, 174, 100, 234);
        skirtG.addColorStop(0, '#FFFDF8');
        skirtG.addColorStop(1, '#FFE4F0');
        ctx.fillStyle = skirtG;
        ctx.beginPath();
        ctx.moveTo(22, 188);
        ctx.quadraticCurveTo(60, 175, 100, 176);
        ctx.quadraticCurveTo(140, 175, 178, 188);
        ctx.lineTo(178, 238);
        ctx.lineTo(22, 238);
        ctx.closePath();
        ctx.fill();

        // 波浪粉红花边与背带扣
        ctx.strokeStyle = '#FF72A8';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let sx = 28; sx <= 172; sx += 18) {
          ctx.arc(sx + 9, 185, 9, Math.PI, 0);
        }
        ctx.stroke();

        // 肚子中央缝线小口袋与胖五角星徽章
        ctx.fillStyle = '#FFB2D2';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(100, 204, 15, 0, Math.PI);
        ctx.lineTo(85, 196);
        ctx.lineTo(115, 196);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFE042';
        this._drawChubbyFiveStar(ctx, 100, 203, 7.5, 3.8);
        ctx.fill();
      } else {
        // 活力天蓝敞开式潮玩运动卫衣马甲
        const vestG = ctx.createLinearGradient(100, 168, 100, 234);
        vestG.addColorStop(0, '#5AD2FF');
        vestG.addColorStop(1, '#2492EA');
        ctx.fillStyle = vestG;
        ctx.beginPath();
        ctx.moveTo(20, 176);
        ctx.quadraticCurveTo(62, 166, 100, 170);
        ctx.quadraticCurveTo(138, 166, 180, 176);
        ctx.lineTo(180, 238);
        ctx.lineTo(20, 238);
        ctx.closePath();
        ctx.fill();

        // 卫衣中央白色内搭V领与运动拉链条
        ctx.fillStyle = '#FFFDF6';
        ctx.beginPath();
        ctx.moveTo(86, 168);
        ctx.lineTo(114, 168);
        ctx.lineTo(108, 236);
        ctx.lineTo(92, 236);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#2072C4';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(100, 170);
        ctx.lineTo(100, 232);
        ctx.stroke();

        // 胸前酷炫闪电星徽
        ctx.fillStyle = '#FFE042';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        this._drawChubbyFiveStar(ctx, 127, 196, 8.5, 4.4);
        ctx.fill();
        ctx.stroke();

        // 额头潮玩半透明糖果运动遮阳帽檐带
        ctx.fillStyle = 'rgba(56, 196, 255, 0.88)';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(34, 98);
        ctx.quadraticCurveTo(100, 84, 166, 98);
        ctx.quadraticCurveTo(100, 108, 34, 98);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // 盲盒边缘白色轮廓反光弧 (Rim Light)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(100, 152, 69, Math.PI * 1.12, Math.PI * 1.52);
      ctx.stroke();
      ctx.restore();

      // 蛋体外轮廓彩色描边（柔和高级，彻底告别粗黑铁线）
      this._traceEggyBodyPath(ctx, 100, 153, 74, 79);
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 3.4;
      ctx.stroke();

      // 蛋小粉领口立体蝴蝶结金铃 / 蛋小黄拉链头与小领结
      if (isGirl) {
        // 两侧头顶小草莓发夹点缀
        [-1, 1].forEach((dir) => {
          ctx.save();
          ctx.translate(100 + dir * 53, 98);
          ctx.rotate(dir * 0.42);
          ctx.fillStyle = '#FF4D7E';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 0, 8, 6.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFE042';
          ctx.beginPath();
          ctx.arc(-2, 0, 1.4, 0, Math.PI * 2);
          ctx.arc(2.5, -1, 1.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        // 领口蝴蝶结与小金铃
        ctx.save();
        ctx.translate(100, 174);
        ctx.fillStyle = '#FF5892';
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(-9, 0, 9.5, 6, -0.22, 0, Math.PI * 2);
        ctx.ellipse(9, 0, 9.5, 6, 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFE042';
        ctx.beginPath();
        ctx.arc(0, 1, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        // 运动卫衣白色立体翻领边
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#2072C4';
        ctx.lineWidth = 2.0;
        [-1, 1].forEach((dir) => {
          ctx.beginPath();
          ctx.ellipse(100 + dir * 16, 171, 11, 5, dir * 0.32, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      }

      // 5. 3D 奶白微凹萌脸软胶窗（花生豆圆润曲线 + 顶部果冻柔光）
      ctx.fillStyle = '#FFF9F0';
      ctx.strokeStyle = isGirl ? '#E66898' : '#E28E1C';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(100, 99);
      ctx.bezierCurveTo(132, 99, 151, 114, 150, 136);
      ctx.bezierCurveTo(149, 157, 126, 167, 100, 165);
      ctx.bezierCurveTo(74, 167, 51, 157, 50, 136);
      ctx.bezierCurveTo(49, 114, 68, 99, 100, 99);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 额头左上高光点
      ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
      ctx.beginPath();
      ctx.ellipse(65, 92, 13, 5.8, -0.5, 0, Math.PI * 2);
      ctx.fill();

      // 6. 多层宝石动画大眼睛 + 喷枪腮红 + 灵动小舌头笑嘴
      const eyeL = 80;
      const eyeR = 120;
      const eyeY = 129;
      const isBlinking = this.blinkProgress > 0.25 && this.blinkProgress < 0.85;

      if (this.state === 'hit') {
        ctx.strokeStyle = '#3E1C14';
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(eyeL - 7, eyeY - 5);
        ctx.lineTo(eyeL + 4, eyeY);
        ctx.lineTo(eyeL - 7, eyeY + 5);
        ctx.moveTo(eyeR + 7, eyeY - 5);
        ctx.lineTo(eyeR - 4, eyeY);
        ctx.lineTo(eyeR + 7, eyeY + 5);
        ctx.stroke();
      } else if (this.state === 'win' || isBlinking) {
        ctx.strokeStyle = '#3E1C14';
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(eyeL, eyeY + 2, 8, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(eyeR, eyeY + 2, 8, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else {
        [eyeL, eyeR].forEach((ex, idx) => {
          const dir = idx === 0 ? -1 : 1;
          // 可爱上眼睑睫毛翘角
          if (isGirl) {
            ctx.strokeStyle = '#3E1C14';
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex + dir * 6, eyeY - 5);
            ctx.lineTo(ex + dir * 10.5, eyeY - 8);
            ctx.stroke();
          }
          // 深棕晶亮瞳底
          ctx.fillStyle = '#2D1418';
          ctx.beginPath();
          ctx.ellipse(ex, eyeY, 8.2, 9.6, 0, 0, Math.PI * 2);
          ctx.fill();

          // 瞳孔下半部琥珀/蔷薇宝石反光月牙
          ctx.fillStyle = isGirl ? '#FF7EB6' : '#FFB938';
          ctx.beginPath();
          ctx.ellipse(ex, eyeY + 3.8, 5.6, 3.8, 0, 0, Math.PI * 2);
          ctx.fill();

          // 中央深瞳仁回压
          ctx.fillStyle = '#2D1418';
          ctx.beginPath();
          ctx.arc(ex, eyeY - 0.8, 4.6, 0, Math.PI * 2);
          ctx.fill();

          // 双星高光点
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.ellipse(ex - 2.8, eyeY - 3.6, 3.2, 2.5, -0.35, 0, Math.PI * 2);
          ctx.arc(ex + 2.8, eyeY + 2.8, 1.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 柔和渐变腮红团 + 腮红白高光点
      [63, 137].forEach((bx) => {
        const bg = ctx.createRadialGradient(bx, 142, 1, bx, 142, 11);
        bg.addColorStop(0, 'rgba(255, 98, 146, 0.72)');
        bg.addColorStop(1, 'rgba(255, 98, 146, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(bx, 142, 11, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.beginPath();
        ctx.arc(bx - 2, 140.5, 1.3, 0, Math.PI * 2);
        ctx.fill();
      });

      // 立体开心小嘴（内含珊瑚粉小舌头）
      ctx.strokeStyle = '#3E1C14';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      if (this.state === 'win' || this.state === 'cast') {
        ctx.save();
        ctx.fillStyle = '#7A1E3A';
        ctx.beginPath();
        ctx.arc(100, 140, 8.2, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.clip();
        ctx.fillStyle = '#FF7B9C';
        ctx.beginPath();
        ctx.arc(100, 147, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(100, 140, 8.2, 0, Math.PI);
        ctx.closePath();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FF7B9C';
        ctx.beginPath();
        ctx.arc(100, 140, 5.6, 0.08 * Math.PI, 0.92 * Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // 7. 头顶 Q 弹果冻呆毛天线（蛋小粉：立体爱心球呆毛；蛋小黄：双环闪电球呆毛）
      ctx.save();
      ctx.translate(100, 74);
      ctx.rotate(this.charmAngle * 1.25);
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.quadraticCurveTo(-5, -10, 0, -19);
      ctx.stroke();

      const antG = ctx.createRadialGradient(-3, -25, 1.5, 0, -22, 12);
      antG.addColorStop(0, '#FFFFFF');
      antG.addColorStop(0.35, isGirl ? '#FFE042' : '#4CE0FF');
      antG.addColorStop(1, isGirl ? '#FF9A22' : '#1E92EC');
      ctx.fillStyle = antG;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -22, 10.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-3.2, -25, 2.4, 0, Math.PI * 2);
      ctx.fill();

      if (this.charmGlow > 0.02) {
        const cr = 36 * this.charmGlow;
        const cg = ctx.createRadialGradient(0, -22, 2, 0, -22, cr);
        cg.addColorStop(0, `rgba(255, 252, 190, ${0.9 * this.charmGlow})`);
        cg.addColorStop(1, 'rgba(255, 210, 80, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, -22, cr, 0, Math.PI * 2);
        ctx.fill();
      }
      if (cosmetics && cosmetics.hat) {
        this._drawHatOrnament(ctx, cosmetics.hat, 0, -19);
      }
      ctx.restore();

      if (cosmetics && cosmetics.face) {
        ctx.save();
        ctx.translate(0, 38);
        this._drawFaceCosmetic(ctx, cosmetics.face);
        ctx.restore();
      }
      if (cosmetics && cosmetics.headwear) {
        ctx.save();
        ctx.translate(0, 34);
        this._drawHeadwearCosmetic(ctx, cosmetics.headwear);
        ctx.restore();
      }
      this._drawEquipmentBadges(ctx, cosmetics);

      // 8. 3D 甜心天使翼星光棒棒糖魔杖 + 握杖小圆手
      ctx.save();
      ctx.translate(wandBaseX + pose.staffX * 0.6 + turnDepthShift * 0.7, wandBaseY + pose.staffY * 0.6);
      ctx.rotate(wRot);

      // 糖果旋转手柄杆
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(6, 15);
      ctx.lineTo(wandTipOffsetX, wandTipOffsetY);
      ctx.stroke();
      ctx.strokeStyle = '#FFFDF8';
      ctx.lineWidth = 5.2;
      ctx.stroke();
      ctx.strokeStyle = isGirl ? '#FF78B2' : '#3EC4FF';
      ctx.lineWidth = 4.8;
      ctx.setLineDash([5, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // 握杖小肉手
      const handG = ctx.createRadialGradient(-3, 0, 2, 0, 4, 13);
      handG.addColorStop(0, isGirl ? '#FFE4F0' : '#FFF8B2');
      handG.addColorStop(1, isGirl ? '#F2689E' : '#F4A620');
      ctx.fillStyle = handG;
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 4, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 杖顶迷你洁白小羽翼托与 3D 胖五角星宝石头
      ctx.save();
      ctx.translate(wandTipOffsetX, wandTipOffsetY);
      [-1, 1].forEach((dir) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(dir * 16, 4, 8.5, 4.8, dir * -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      ctx.rotate(t * 2.0);
      const starG = ctx.createRadialGradient(-4, -5, 2, 0, 0, 20);
      starG.addColorStop(0, '#FFFDF0');
      starG.addColorStop(0.45, '#FFE042');
      starG.addColorStop(1, '#F59B1A');
      ctx.fillStyle = starG;
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 2.6;
      this._drawChubbyFiveStar(ctx, 0, 0, 19.5, 10.5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isGirl ? '#FF6CA8' : '#42C8FF';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-1.8, -1.8, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();

      const glowR = 24 * pose.staffGlow;
      const gGrad = ctx.createRadialGradient(localWandTipX, localWandTipY, 2, localWandTipX, localWandTipY, glowR);
      gGrad.addColorStop(0, 'rgba(255, 255, 224, 0.94)');
      gGrad.addColorStop(0.5, 'rgba(255, 212, 72, 0.48)');
      gGrad.addColorStop(1, 'rgba(255, 212, 72, 0)');
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.arc(localWandTipX, localWandTipY, glowR, 0, Math.PI * 2);
      ctx.fill();

      this._drawStaffOrnamentAndMotes(
        ctx,
        cosmetics && cosmetics.staffSkin,
        localWandTipX,
        localWandTipY,
        wRot,
        activeTrailKey
      );
      if (cosmetics && cosmetics.pet) {
        this._drawCompanionPet(ctx, cosmetics.pet);
      }

      ctx.restore();
      ctx.restore();
    }

    render(ctx) {
      const rig = this.rig;
      const parts = rig.parts;
      const pose = this.smoothPose || this._computePose();
      const centerX = rig.canvasW * 0.5;
      const footY = rig.footY;
      const stMods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
      const cosmetics = this.cosmeticsOverride !== undefined
        ? this.cosmeticsOverride
        : stMods.storage && stMods.storage.getEquippedCosmetics
        ? stMods.storage.getEquippedCosmetics()
        : null;

      let turnScaleX = 1;
      let turnDepthShift = 0;
      let turnHopY = 0;
      let turnRimAlpha = 0;
      if (this.turnTimer > 0) {
        const p = 1 - this.turnTimer / this.turnDuration;
        const bell = Math.sin(p * Math.PI);
        turnScaleX = 1 - 0.36 * bell;
        turnDepthShift = Math.sin(p * Math.PI * 2) * 9.5;
        turnHopY = -bell * 9;
        turnRimAlpha = bell * 0.42;
      }
      const flipScale = this.renderFacing * turnScaleX;

      if (checkEggyMode()) {
        this._renderEggyAvatar(ctx, pose, cosmetics, flipScale, turnDepthShift, turnHopY, centerX, footY);
        return;
      }

      // 计算魔杖顶端发光点在世界坐标系中的实时精确位置（供飞弹发射口对齐）
      const stPart = parts.staff;
      const dxM = rig.muzzle.x - stPart.anchorX;
      const dyM = rig.muzzle.y - stPart.anchorY;
      const cosS = Math.cos(pose.staffRot);
      const sinS = Math.sin(pose.staffRot);
      const localStaffX = stPart.anchorX + pose.staffX + turnDepthShift * 0.9 + dxM * cosS - dyM * sinS;
      const localStaffY = stPart.anchorY + pose.staffY + dxM * sinS + dyM * cosS;

      const relBodyX = localStaffX - parts.body.anchorX;
      const relBodyY = localStaffY - parts.body.anchorY;
      const cosB = Math.cos(pose.bodyRot);
      const sinB = Math.sin(pose.bodyRot);
      const localCharX = parts.body.anchorX + pose.pelvisX + relBodyX * cosB - relBodyY * sinB;
      const localCharY = parts.body.anchorY + pose.pelvisY + turnHopY + relBodyX * sinB + relBodyY * cosB;

      this.muzzleWorld.x = this.x + (localCharX - centerX) * this.scale * (this.renderFacing >= 0 ? 1 : -1);
      this.muzzleWorld.y = this.y + (localCharY - footY) * this.scale;

      ctx.save();
      ctx.translate(this.x, this.y);

      // 1. 脚底动态立体投影（飞得越高，投影越柔和缩小，真实凸显离地三维高度感！）
      const totalLift = pose.pelvisY + turnHopY;
      const liftRatio = Math.max(0.42, 1 + totalLift / 75);
      const shadowAlpha = Math.max(0.14, 0.36 * liftRatio);
      const shadowR = rig.canvasW * 0.28 * this.scale * liftRatio;
      const shGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(4, shadowR));
      shGrad.addColorStop(0, `rgba(42, 26, 14, ${shadowAlpha})`);
      shGrad.addColorStop(1, 'rgba(42, 26, 14, 0)');
      ctx.fillStyle = shGrad;
      ctx.save();
      ctx.scale(1, 0.32);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, shadowR), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 飞行时角色脚下淡雅星辉托举光晕 + 常驻装备光尾旋转魔法阵与流萤微粒
      const activeTrailKey = (cosmetics && cosmetics.trail) || 'gold';
      this._drawTrailFootAura(ctx, activeTrailKey, totalLift);
      if (this.state === 'fly') {
        const fg = ctx.createRadialGradient(0, totalLift * this.scale - 6, 2, 0, totalLift * this.scale - 6, 30 * this.scale * 2);
        fg.addColorStop(0, this.genderId === 'girl' ? 'rgba(255, 226, 168, 0.42)' : 'rgba(156, 240, 255, 0.42)');
        fg.addColorStop(1, 'rgba(255, 226, 168, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.ellipse(0, totalLift * this.scale - 4, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. 角色局部骨骼空间
      ctx.scale(this.scale * flipScale, this.scale);
      ctx.translate(-centerX, -footY);

      // (a) 后层：左右短靴（带 3D 旋转深度视差错位）
      this._drawPart(ctx, parts.bootL, pose.pelvisX + pose.bootLX - turnDepthShift * 0.45, pose.pelvisY + turnHopY + pose.bootLY, pose.bootLRot);
      this._drawPart(ctx, parts.bootR, pose.pelvisX + pose.bootRX + turnDepthShift * 0.45, pose.pelvisY + turnHopY + pose.bootRY, pose.bootRRot);

      // (b) 躯干父节点空间（弹性挤压拉伸 + 柔软水平切变晃动 + 披风羽翼/头部/眨眼/眼镜/头饰/魔杖/灵宠 3D 视差协同）
      ctx.save();
      ctx.translate(parts.body.anchorX + pose.pelvisX, parts.body.anchorY + pose.pelvisY + turnHopY);
      ctx.rotate(pose.bodyRot);
      if (pose.shearX) {
        ctx.transform(1, 0, pose.shearX, 1, 0, 0);
      }
      ctx.scale(pose.breathScaleX, pose.breathScaleY);
      ctx.translate(-parts.body.anchorX, -parts.body.anchorY);

      // 背部动态披风 / 极光羽翼 / 星轨背环（绘于躯干底层）
      this._drawBackCosmetic(ctx, cosmetics && cosmetics.back);

      if (parts.wave) {
        this._drawPart(ctx, parts.wave, -turnDepthShift * 0.55, 0, pose.waveRot);
      }
      this._drawPart(ctx, parts.body, 0, 0, 0);
      this._drawEyesOverlay(ctx, pose);
      if (cosmetics && cosmetics.face) {
        this._drawFaceCosmetic(ctx, cosmetics.face);
      }
      if (cosmetics && cosmetics.headwear) {
        this._drawHeadwearCosmetic(ctx, cosmetics.headwear);
      }
      this._drawEquipmentBadges(ctx, cosmetics);
      this._drawPart(ctx, parts.charm, -turnDepthShift * 0.7, 0, pose.charmRot);
      // 帽尖吊坠：计算坠尖位置（供外部擒星辉），晋升时叠加呼吸金光
      if (parts.charm) {
        const cp = parts.charm;
        const lx = cp.w * 0.5 - cp.pivotX;
        const ly = (cp.h - cp.pivotY) * 0.85;
        const cc = Math.cos(pose.charmRot);
        const ss = Math.sin(pose.charmRot);
        const gx = cp.anchorX - turnDepthShift * 0.7 + lx * cc - ly * ss;
        const gy = cp.anchorY + lx * ss + ly * cc;
        this.charmWorld.x = this.x + (gx + pose.pelvisX - centerX) * this.scale * (this.renderFacing >= 0 ? 1 : -1);
        this.charmWorld.y = this.y + (gy + pose.pelvisY + turnHopY - footY) * this.scale;
        if (this.charmGlow > 0.02) {
          const pulse = 1 + Math.sin(this.animTime * 8) * 0.18;
          const cr = 52 * this.charmGlow * pulse;
          const cg = ctx.createRadialGradient(gx, gy, 2, gx, gy, cr);
          cg.addColorStop(0, `rgba(255, 252, 214, ${0.95 * this.charmGlow})`);
          cg.addColorStop(0.4, `rgba(255, 220, 110, ${0.55 * this.charmGlow})`);
          cg.addColorStop(1, 'rgba(255, 210, 90, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(gx, gy, cr, 0, Math.PI * 2);
          ctx.fill();
        }
        // 帽饰（真言碎片兑换 / 试穿券）：绘制在帽尖吊坠挂点
        if (cosmetics && cosmetics.hat) {
          this._drawHatOrnament(ctx, cosmetics.hat, cp.anchorX - turnDepthShift * 0.7, cp.anchorY);
        }
      }
      this._drawPart(ctx, parts.staff, pose.staffX + turnDepthShift * 0.9, pose.staffY, pose.staffRot);

      // 3D 转身瞬间的圆柱体边缘暖光扫掠（增强人物立体轮廓体积感）
      if (turnRimAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = turnRimAlpha;
        const rimGrad = ctx.createLinearGradient(parts.body.anchorX - 45, 0, parts.body.anchorX + 45, 0);
        rimGrad.addColorStop(0, 'rgba(255, 248, 220, 0)');
        rimGrad.addColorStop(0.5, 'rgba(255, 248, 220, 0.75)');
        rimGrad.addColorStop(1, 'rgba(255, 248, 220, 0)');
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.ellipse(parts.body.anchorX, parts.body.anchorY - 12, 34, 72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 挥杖爆发瞬间的手绘金色光弧拖尾 (Smear Arc)
      if (pose.castSmear > 0.08) {
        ctx.save();
        ctx.globalAlpha = pose.castSmear * 0.72;
        ctx.strokeStyle = this.genderId === 'girl' ? '#FFE4B5' : '#FFF0A0';
        ctx.lineWidth = 6 * pose.castSmear;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(stPart.anchorX, stPart.anchorY, Math.hypot(dxM, dyM) * 0.94, -2.2, -1.05);
        ctx.stroke();
        ctx.restore();
      }

      // 魔杖顶端晶石/提灯实时呼吸辉光（可被「魔杖光效」装扮替换配色）
      const staffFx = cosmetics && cosmetics.staff ? STAFF_FX_COLORS[cosmetics.staff] : null;
      const glowR = 24 * pose.staffGlow * (staffFx ? 1.2 : 1);
      const gGrad = ctx.createRadialGradient(localStaffX, localStaffY, 2, localStaffX, localStaffY, glowR);
      if (staffFx) {
        gGrad.addColorStop(0, staffFx[0]);
        gGrad.addColorStop(0.45, staffFx[1]);
        gGrad.addColorStop(1, staffFx[2]);
      } else if (this.genderId === 'girl') {
        gGrad.addColorStop(0, 'rgba(255, 252, 235, 0.92)');
        gGrad.addColorStop(0.45, 'rgba(255, 206, 158, 0.48)');
        gGrad.addColorStop(1, 'rgba(255, 190, 140, 0)');
      } else {
        gGrad.addColorStop(0, 'rgba(255, 250, 214, 0.95)');
        gGrad.addColorStop(0.45, 'rgba(255, 198, 88, 0.52)');
        gGrad.addColorStop(1, 'rgba(255, 180, 60, 0)');
      }
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.arc(localStaffX, localStaffY, glowR, 0, Math.PI * 2);
      ctx.fill();

      // 魔杖杖饰（鸾羽星晶杖饰）+ 环绕双星 + 伴飞灵宠团子
      this._drawStaffOrnamentAndMotes(
        ctx,
        cosmetics && cosmetics.staffSkin,
        localStaffX,
        localStaffY,
        pose.staffRot,
        activeTrailKey
      );
      if (cosmetics && cosmetics.pet) {
        this._drawCompanionPet(ctx, cosmetics.pet);
      }

      ctx.restore();
      ctx.restore();
    }
  }

  /**
   * - 战斗关卡动态怪物组件 (迷雾灯笼精 / 星环虹晶兽 / 古林岩巨像 / 迷雾幻灵 / 烟火小精 / 深海星鲸 / 奇巧发条傀儡 / 幻彩音律灵)
   */
  class BossActor {
    constructor(ageTier = 'junior') {
      this.x = 295;
      this.y = 220;
      this.time = 0;
      this.state = 'idle'; // idle | hit | attack | defeated
      this.stateTime = 0;
      this.setTier(ageTier);
    }

    setTier(ageTier) {
      this.ageTier = ageTier;
      this.state = 'idle';
      this.stateTime = 0;
      bridge.loadImage('assets/sprites/boss-lantern.png');
      bridge.loadImage('assets/sprites/boss-golem.png');
      bridge.loadImage('assets/ui/prism-core.png');
      bridge.loadImage('assets/ui/prism-ring.png');
      if (ageTier === 'middle') {
        this.kind = 'crystal_drake';
        this.name = '星环虹晶兽';
      } else if (ageTier === 'upper') {
        this.kind = 'clockwork_gear';
        this.name = '奇巧发条傀儡';
      } else if (ageTier === 'senior') {
        this.kind = 'golem';
        this.name = '古林岩巨像';
      } else {
        this.kind = 'lantern';
        this.name = '迷雾灯笼精';
      }
    }

    setAppearance(bossType, bossName) {
      this.state = 'idle';
      this.stateTime = 0;
      this.mistTint = null;
      this.kind = bossType || 'lantern';
      if (bossName) this.name = bossName;
    }

    /** 迷雾幻灵按学科染色（净化小远征中的迷雾小精灵） */
    setMistTint(tint) {
      this.mistTint = tint || null;
    }

    playHit() {
      if (this.state === 'defeated') return;
      this.state = 'hit';
      this.stateTime = 0;
    }

    playAttack() {
      if (this.state === 'defeated') return;
      this.state = 'attack';
      this.stateTime = 0;
    }

    playDefeated() {
      this.state = 'defeated';
      this.stateTime = 0;
    }

    /** 超时做鬼脸（左右摇头 + 吐舌，俏皮不嘲讽） */
    playGrimace() {
      if (this.state === 'defeated') return;
      this.state = 'grimace';
      this.stateTime = 0;
    }

    update(dt) {
      this.time += dt;
      this.stateTime += dt;
      if (this.state === 'hit' && this.stateTime > 0.44) {
        this.state = 'idle';
      } else if (this.state === 'attack' && this.stateTime > 0.52) {
        this.state = 'idle';
      } else if (this.state === 'grimace' && this.stateTime > 1.1) {
        this.state = 'idle';
      }
    }

    render(ctx) {
      let ox = 0;
      let oy = Math.sin(this.time * 2.5) * (this.kind === 'golem' ? 3.5 : 8.5);
      let sx = 1;
      let sy = 1 + Math.sin(this.time * 3.1) * 0.025;
      let rot = Math.sin(this.time * 1.9) * 0.04;
      let alpha = 1;

      if (this.state === 'defeated') {
        const p = Math.min(1, this.stateTime / 0.75);
        oy -= p * 26;
        sx = Math.max(0.05, 1 - p * 0.85);
        sy = Math.max(0.05, 1 - p * 0.85);
        rot = p * 2.4;
        alpha = Math.max(0, 1 - p);
        if (alpha <= 0.02) return;
      } else if (this.state === 'hit') {
        const k = 1 - this.stateTime / 0.44;
        ox = 14 * k + Math.sin(this.stateTime * 55) * 6 * k;
        sx = 1 - 0.16 * Math.sin(k * Math.PI);
        sy = 1 + 0.18 * Math.sin(k * Math.PI);
        rot = 0.18 * k;
      } else if (this.state === 'attack') {
        const lunge = Math.sin((this.stateTime / 0.52) * Math.PI);
        ox = -34 * lunge;
        sx = 1 + 0.1 * lunge;
        sy = 1 + 0.1 * lunge;
        rot = -0.14 * lunge;
      } else if (this.state === 'grimace') {
        const g = Math.min(1, this.stateTime / 1.1);
        rot = Math.sin(this.stateTime * 16) * 0.16 * (1 - g * 0.5);
        sx = 1 + Math.sin(this.stateTime * 12) * 0.06;
        sy = 1 - Math.sin(this.stateTime * 12) * 0.05;
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(this.x + ox, this.y + oy);

      // 地面投影
      ctx.save();
      ctx.translate(0, 56);
      ctx.scale(1, 0.3);
      const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, 42);
      sg.addColorStop(0, 'rgba(34, 22, 12, 0.32)');
      sg.addColorStop(1, 'rgba(34, 22, 12, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.rotate(rot);
      ctx.scale(sx, sy);

      if (checkEggyMode()) {
        const palMap = {
          lantern: ['#FFF29C', '#FFA828', '#FFF8E2', '#8A4408'],
          golem: ['#C6FAD4', '#46C67E', '#F0FFF4', '#1E6C42'],
          crystal_drake: ['#C8F6FF', '#3AB8F6', '#F2FCFF', '#1A5E96'],
          mist_wisp: ['#F0E2FF', '#A678F4', '#FAF4FF', '#563496'],
          flame_imp: ['#FFE0AC', '#FF6C46', '#FFF5EA', '#8C2C14'],
          star_whale: ['#B8F0FF', '#2C96E8', '#EEFAFF', '#164E8A'],
          clockwork_gear: ['#FFF4A8', '#E6A428', '#FFFCE8', '#7C4C0A'],
          prism_muse: ['#FFD2EE', '#F068B4', '#FFF4FA', '#8C225A']
        };
        const pal =
          (this.mistTint && [this.mistTint.light, this.mistTint.body, '#FFFFFF', '#4C3688']) ||
          palMap[this.kind] ||
          palMap.lantern;
        const lineCol = pal[3];
        const t = this.time;

        // 背部专属潮玩配件（泡泡龙透明晶翼 / 鲸鱼小胸鳍 / 发条齿轮肩甲）
        if (this.kind === 'crystal_drake' || this.kind === 'prism') {
          const flap = Math.sin(t * 6.5) * 0.24;
          [-1, 1].forEach((dir) => {
            ctx.save();
            ctx.scale(dir, 1);
            ctx.rotate(flap);
            ctx.fillStyle = 'rgba(255, 168, 224, 0.82)';
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(28, -8);
            ctx.quadraticCurveTo(58, -28, 56, -2);
            ctx.quadraticCurveTo(48, 16, 30, 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          });
        } else if (this.kind === 'star_whale') {
          const finRot = Math.sin(t * 5) * 0.2;
          [-1, 1].forEach((dir) => {
            ctx.save();
            ctx.translate(dir * 38, 8);
            ctx.rotate(dir * finRot);
            ctx.fillStyle = '#2482D6';
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(dir * 8, 0, 11, 6, dir * 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          });
        }

        // 小圆脚垫
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 2.2;
        [-16, 16].forEach((fx) => {
          ctx.beginPath();
          ctx.ellipse(fx, 39, 10.5, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });

        // 主体造型（棉花糖团子采用蓬松花朵云轮廓，积木巨像采用圆角积木铠甲，其余采用梨形盲盒蛋体）
        const bg = ctx.createRadialGradient(-14, -18, 6, 0, 2, 48);
        bg.addColorStop(0, pal[0]);
        bg.addColorStop(0.58, pal[1]);
        bg.addColorStop(1, pal[1]);
        ctx.fillStyle = bg;
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 2.6;

        if (this.kind === 'mist_wisp') {
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (Math.PI * 2 * i) / 8;
            const px = Math.cos(a) * 30;
            const py = Math.sin(a) * 27;
            ctx.moveTo(px + 18, py);
            ctx.arc(px, py, 18, 0, Math.PI * 2);
          }
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, 35, 0, Math.PI * 2);
          ctx.fill();
        } else if (this.kind === 'golem') {
          // 积木大力仔：立体圆角方块盲盒身体 + 肩部积木凸粒
          [-22, 22].forEach((sx) => {
            ctx.fillStyle = sx < 0 ? '#FFE042' : '#FF78B4';
            ctx.beginPath();
            ctx.arc(sx, -35, 8.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(-28, -34);
          ctx.lineTo(28, -34);
          ctx.quadraticCurveTo(40, -34, 40, -22);
          ctx.lineTo(40, 24);
          ctx.quadraticCurveTo(40, 38, 26, 38);
          ctx.lineTo(-26, 38);
          ctx.quadraticCurveTo(-40, 38, -40, 24);
          ctx.lineTo(-40, -22);
          ctx.quadraticCurveTo(-40, -34, -28, -34);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -40);
          ctx.bezierCurveTo(26, -40, 42, -18, 43, 4);
          ctx.bezierCurveTo(44, 27, 26, 40, 0, 40);
          ctx.bezierCurveTo(-26, 40, -44, 27, -43, 4);
          ctx.bezierCurveTo(-42, -18, -26, -40, 0, -40);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // 左上果冻高光弧
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(-18, -22, 8.5, 4, -0.55, 0, Math.PI * 2);
        ctx.fill();

        // 8 大对手专属头饰与趣味小道具
        if (this.kind === 'lantern') {
          // 星星睡帽与手提摇晃小星灯
          ctx.fillStyle = '#FF6FA8';
          ctx.beginPath();
          ctx.moveTo(-18, -35);
          ctx.quadraticCurveTo(2, -58, 22, -46);
          ctx.quadraticCurveTo(10, -34, -18, -35);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          const swing = Math.sin(t * 4) * 4;
          ctx.fillStyle = '#FFE042';
          ctx.beginPath();
          ctx.arc(46 + swing * 0.4, 2, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (this.kind === 'crystal_drake' || this.kind === 'prism') {
          // 软萌珊瑚小龙角
          ctx.fillStyle = '#FFE042';
          [-18, 18].forEach((hx) => {
            ctx.beginPath();
            ctx.ellipse(hx, -41, 6, 10, hx < 0 ? -0.3 : 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        } else if (this.kind === 'flame_imp') {
          // 跳动的三簇果冻小火苗发冠
          const fl = Math.sin(t * 8) * 3;
          ctx.fillStyle = '#FFE042';
          ctx.beginPath();
          ctx.moveTo(-14, -36);
          ctx.quadraticCurveTo(-12, -52, -4, -44);
          ctx.quadraticCurveTo(0, -60 + fl, 6, -44);
          ctx.quadraticCurveTo(14, -52, 14, -36);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (this.kind === 'star_whale') {
          // 头顶喷泉水花与顶起的小金星
          const sp = Math.abs(Math.sin(t * 4.5)) * 6;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(0, -39);
          ctx.quadraticCurveTo(-8, -50, -14, -46);
          ctx.moveTo(0, -39);
          ctx.quadraticCurveTo(8, -50, 14, -46);
          ctx.stroke();
          ctx.fillStyle = '#FFE042';
          ctx.beginPath();
          ctx.arc(0, -52 - sp, 5.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (this.kind === 'clockwork_gear') {
          // 头顶旋转立体发条钥匙
          ctx.save();
          ctx.translate(0, -45);
          ctx.scale(Math.max(0.25, Math.abs(Math.cos(t * 3.5))), 1);
          ctx.fillStyle = '#FFE042';
          ctx.strokeStyle = lineCol;
          ctx.lineWidth = 2;
          ctx.fillRect(-2.5, -2, 5, 10);
          ctx.beginPath();
          ctx.arc(-6.5, -4, 5.5, 0, Math.PI * 2);
          ctx.arc(6.5, -4, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (this.kind === 'prism_muse') {
          // 潮玩立体头戴式耳机与飘浮音符
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(0, -6, 43, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
          ctx.fillStyle = '#48D4FF';
          ctx.strokeStyle = lineCol;
          ctx.lineWidth = 2;
          [-42, 42].forEach((ex) => {
            ctx.beginPath();
            ctx.ellipse(ex, 0, 7.5, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }

        // 奶白萌脸软窗
        ctx.fillStyle = pal[2];
        ctx.beginPath();
        ctx.ellipse(0, 5, 28, 20, 0, 0, Math.PI * 2);
        ctx.fill();

        // 灵动大眼睛与腮红表情
        ctx.fillStyle = '#2B160C';
        ctx.strokeStyle = '#2B160C';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        if (this.state === 'hit') {
          ctx.beginPath();
          ctx.moveTo(-16, -2);
          ctx.lineTo(-7, 4);
          ctx.lineTo(-16, 9);
          ctx.moveTo(16, -2);
          ctx.lineTo(7, 4);
          ctx.lineTo(16, 9);
          ctx.stroke();
        } else if (this.state === 'grimace') {
          ctx.beginPath();
          ctx.arc(-11, 3, 5.2, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(11, 3, 5.2, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        } else {
          [-11.5, 11.5].forEach((ex) => {
            ctx.fillStyle = '#2A1418';
            ctx.beginPath();
            ctx.ellipse(ex, 2, 5.4, 6.4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = pal[1];
            ctx.beginPath();
            ctx.ellipse(ex, 4.6, 3.6, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(ex - 1.8, -0.5, 2.1, 0, Math.PI * 2);
            ctx.arc(ex + 1.8, 3.6, 1.0, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        ctx.fillStyle = 'rgba(255, 106, 152, 0.58)';
        ctx.beginPath();
        ctx.ellipse(-20, 9, 5.2, 3.2, 0, 0, Math.PI * 2);
        ctx.ellipse(20, 9, 5.2, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        if (this.state === 'grimace') {
          ctx.fillStyle = '#FF7898';
          ctx.strokeStyle = '#4A1828';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 15, 5.5, 6.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.strokeStyle = '#381A10';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(-3.2, 10, 3.2, 0.05 * Math.PI, 0.95 * Math.PI);
          ctx.arc(3.2, 10, 3.2, 0.05 * Math.PI, 0.95 * Math.PI);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      if (this.kind === 'crystal_drake' || this.kind === 'prism') {
        // 虹晶飞龙：无黑边厚涂极光晶翼 + 旋转鎏金星环 + 折射棱晶核心
        const flap = Math.sin(this.time * 6) * 0.25;
        const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 62);
        aura.addColorStop(0, 'rgba(200, 252, 255, 0.55)');
        aura.addColorStop(1, 'rgba(72, 186, 255, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, 62, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        [-1, 1].forEach((side) => {
          ctx.save();
          ctx.scale(side, 1);
          ctx.rotate(flap);
          const wg = ctx.createLinearGradient(16, -34, 62, 14);
          wg.addColorStop(0, 'rgba(232, 254, 255, 0.92)');
          wg.addColorStop(0.55, 'rgba(92, 218, 255, 0.78)');
          wg.addColorStop(1, 'rgba(42, 126, 214, 0.62)');
          ctx.fillStyle = wg;
          ctx.strokeStyle = 'rgba(240, 254, 255, 0.85)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(16, -4);
          ctx.quadraticCurveTo(56, -36, 64, -4);
          ctx.quadraticCurveTo(44, 16, 18, 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
        ctx.restore();
        const ringTex = bridge.getTexture('assets/ui/prism-ring.png');
        const coreTex = bridge.getTexture('assets/ui/prism-core.png');
        if (ringTex && ringTex.loaded) {
          ctx.save();
          ctx.rotate(this.time * 0.9);
          ctx.drawImage(ringTex.img, -56, -56, 112, 112);
          ctx.restore();
        }
        if (coreTex && coreTex.loaded) {
          ctx.drawImage(coreTex.img, -44, -44, 88, 88);
        }
      } else if (this.kind === 'mist_wisp') {
        // 迷雾幻灵：无黑边柔光星雾体积球体 + 次表面散射边缘光 + 灵动发光星眸
        const tint = this.mistTint;
        const g = ctx.createRadialGradient(0, -8, 6, 0, 0, 56);
        g.addColorStop(0, tint ? tint.light : 'rgba(236, 224, 255, 0.92)');
        g.addColorStop(0.55, tint ? tint.mid : 'rgba(138, 112, 216, 0.45)');
        g.addColorStop(1, 'rgba(72, 54, 128, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 56, 0, Math.PI * 2);
        ctx.fill();

        const bodyGrad = ctx.createRadialGradient(-8, -14, 4, 0, 6, 40);
        bodyGrad.addColorStop(0, tint ? tint.light : '#F4EEFF');
        bodyGrad.addColorStop(0.52, tint ? tint.body : '#8870CF');
        bodyGrad.addColorStop(1, tint ? tint.line : '#463284');
        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = 'rgba(246, 238, 255, 0.62)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(0, -6, 30, Math.PI, 0);
        ctx.quadraticCurveTo(33, 24, 18, 35 + Math.sin(this.time * 5) * 4);
        ctx.quadraticCurveTo(4, 22, 0, 37 - Math.sin(this.time * 5) * 4);
        ctx.quadraticCurveTo(-8, 22, -20, 35 + Math.sin(this.time * 5) * 4);
        ctx.quadraticCurveTo(-33, 24, -30, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.shadowColor = 'rgba(255, 232, 122, 0.85)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = '#FFF3A6';
        ctx.beginPath();
        ctx.ellipse(-10, -4, 5.5, 4.2, -0.18, 0, Math.PI * 2);
        ctx.ellipse(10, -4, 5.5, 4.2, 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (this.kind === 'flame_imp') {
        // 烟火小精：无黑边体积暖阳焰灵 + 多层流光火羽
        const fg = ctx.createRadialGradient(0, -2, 6, 0, 0, 58);
        fg.addColorStop(0, 'rgba(255, 246, 184, 0.95)');
        fg.addColorStop(0.52, 'rgba(252, 138, 62, 0.58)');
        fg.addColorStop(1, 'rgba(220, 64, 32, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(0, 0, 58, 0, Math.PI * 2);
        ctx.fill();

        const coreG = ctx.createRadialGradient(-6, -10, 4, 0, 6, 42);
        coreG.addColorStop(0, '#FFFAD6');
        coreG.addColorStop(0.45, '#FF9E44');
        coreG.addColorStop(1, '#C8421E');
        ctx.fillStyle = coreG;
        ctx.strokeStyle = 'rgba(255, 242, 192, 0.72)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, -45 + Math.sin(this.time * 8) * 3.5);
        ctx.quadraticCurveTo(33, -16, 28, 14);
        ctx.quadraticCurveTo(22, 34, 0, 34);
        ctx.quadraticCurveTo(-22, 34, -28, 14);
        ctx.quadraticCurveTo(-33, -16, 0, -45 + Math.sin(this.time * 8) * 3.5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFDF0';
        ctx.beginPath();
        ctx.arc(-9, 4, 5.2, 0, Math.PI * 2);
        ctx.arc(9, 4, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4A1E0C';
        ctx.beginPath();
        ctx.arc(-9, 4, 2.4, 0, Math.PI * 2);
        ctx.arc(9, 4, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.kind === 'star_whale') {
        // 深海星鲸：无黑边极光体积天体飞鲸 + 星河光斑
        const tailSwing = Math.sin(this.time * 4.2) * 8;
        const whaleAura = ctx.createRadialGradient(-4, 0, 8, 0, 0, 58);
        whaleAura.addColorStop(0, 'rgba(132, 242, 255, 0.36)');
        whaleAura.addColorStop(1, 'rgba(20, 90, 160, 0)');
        ctx.fillStyle = whaleAura;
        ctx.beginPath();
        ctx.arc(0, 0, 58, 0, Math.PI * 2);
        ctx.fill();

        const wg = ctx.createLinearGradient(-36, -24, 16, 26);
        wg.addColorStop(0, '#8CF2FF');
        wg.addColorStop(0.45, '#2E8CC0');
        wg.addColorStop(1, '#143C6E');
        ctx.fillStyle = wg;
        ctx.strokeStyle = 'rgba(216, 250, 255, 0.68)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(-6, 0, 39, 25, -0.06, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(28, 0);
        ctx.quadraticCurveTo(46, -18 + tailSwing, 53, -12 + tailSwing);
        ctx.quadraticCurveTo(42, 4, 51, 18 + tailSwing);
        ctx.quadraticCurveTo(36, 12, 26, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const bellyG = ctx.createLinearGradient(-10, 4, -10, 22);
        bellyG.addColorStop(0, 'rgba(232, 252, 255, 0.92)');
        bellyG.addColorStop(1, 'rgba(164, 228, 248, 0.55)');
        ctx.fillStyle = bellyG;
        ctx.beginPath();
        ctx.ellipse(-10, 12, 24, 9, 0, 0, Math.PI);
        ctx.fill();

        ctx.fillStyle = '#FFF2A6';
        for (let s = 0; s < 5; s++) {
          ctx.beginPath();
          ctx.arc(-22 + s * 10, -8 + (s % 2) * 5, 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#0D2238';
        ctx.beginPath();
        ctx.arc(-28, -2, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-29.2, -3.2, 1.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.kind === 'clockwork_gear') {
        // 奇巧发条傀儡：香槟鎏金金属立体渐变双层啮合齿轮 + 蓝宝石透镜星核
        const drawGear = (radius, teeth, angle, topCol, botCol) => {
          ctx.save();
          ctx.rotate(angle);
          const gg = ctx.createLinearGradient(-radius, -radius, radius, radius);
          gg.addColorStop(0, topCol);
          gg.addColorStop(1, botCol);
          ctx.fillStyle = gg;
          ctx.strokeStyle = 'rgba(255, 248, 220, 0.78)';
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          const step = (Math.PI * 2) / teeth;
          for (let i = 0; i < teeth; i++) {
            const a0 = i * step;
            const a1 = a0 + step * 0.22;
            const a2 = a0 + step * 0.52;
            const a3 = a0 + step * 0.74;
            const rIn = radius * 0.82;
            const rOut = radius;
            if (i === 0) ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
            else ctx.lineTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
            ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
            ctx.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
            ctx.lineTo(Math.cos(a3) * rIn, Math.sin(a3) * rIn);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        };

        ctx.save();
        ctx.translate(0, -46);
        const keyScaleX = Math.cos(this.time * 3.4);
        ctx.scale(Math.max(0.2, Math.abs(keyScaleX)), 1);
        ctx.fillStyle = '#F6D27E';
        ctx.strokeStyle = '#FFF6D8';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.rect(-3, 0, 6, 12);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-8, -4, 6, 0, Math.PI * 2);
        ctx.arc(8, -4, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        drawGear(44, 10, this.time * 0.75, '#F2CA78', '#8C5B1E');
        drawGear(31, 8, -this.time * 1.15, '#FFF0B8', '#B87E2E');

        const eyeGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 17);
        eyeGrad.addColorStop(0, '#FFFFFF');
        eyeGrad.addColorStop(0.48, '#66EEFF');
        eyeGrad.addColorStop(1, '#164E78');
        ctx.fillStyle = eyeGrad;
        ctx.strokeStyle = '#FFF5D2';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-5, -5, 3.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.kind === 'prism_muse') {
        // 幻彩音律灵：无黑边极光琉璃光环 + 鎏金竖琴羽翼 + 珍珠灵体
        const aura = ctx.createRadialGradient(0, -2, 6, 0, 0, 58);
        aura.addColorStop(0, 'rgba(255, 246, 254, 0.96)');
        aura.addColorStop(0.52, 'rgba(238, 138, 206, 0.52)');
        aura.addColorStop(1, 'rgba(138, 92, 210, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, 58, 0, Math.PI * 2);
        ctx.fill();

        const wingFlap = Math.sin(this.time * 5.2) * 0.18;
        [-1, 1].forEach((side) => {
          ctx.save();
          ctx.scale(side, 1);
          ctx.rotate(wingFlap);
          const wg = ctx.createLinearGradient(16, -34, 56, 16);
          wg.addColorStop(0, 'rgba(255, 236, 250, 0.92)');
          wg.addColorStop(1, 'rgba(196, 138, 238, 0.72)');
          ctx.fillStyle = wg;
          ctx.strokeStyle = 'rgba(255, 244, 214, 0.86)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(16, -6);
          ctx.quadraticCurveTo(52, -36, 56, -6);
          ctx.quadraticCurveTo(46, 20, 16, 14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#FFE99E';
          ctx.lineWidth = 1.1;
          for (let s = 1; s <= 3; s++) {
            ctx.beginPath();
            ctx.moveTo(22 + s * 7, -14 - s * 2);
            ctx.lineTo(22 + s * 6, 8);
            ctx.stroke();
          }
          ctx.restore();
        });

        const bodyG = ctx.createRadialGradient(-6, -12, 3, 0, 4, 30);
        bodyG.addColorStop(0, '#FFFFFF');
        bodyG.addColorStop(0.55, '#F6BBE2');
        bodyG.addColorStop(1, '#A66ED8');
        ctx.fillStyle = bodyG;
        ctx.strokeStyle = 'rgba(255, 246, 230, 0.82)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 2, 24, 27, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#52224C';
        ctx.lineWidth = 2.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-8, 0, 4.5, Math.PI * 1.15, Math.PI * 1.85);
        ctx.moveTo(4, -1);
        ctx.arc(8, 0, 4.5, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();

        for (let n = -1; n <= 1; n += 2) {
          const nx = n * 16;
          const ny = -34 + Math.sin(this.time * 4.5 + n) * 4;
          ctx.fillStyle = '#FFE98E';
          ctx.strokeStyle = '#FFF8DC';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(nx, ny + 6, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(nx + 3, ny + 6);
          ctx.lineTo(nx + 3, ny - 5);
          ctx.lineTo(nx + 9, ny - 3);
          ctx.stroke();
        }
      } else if (this.kind === 'golem') {
        const tex = bridge.getTexture('assets/sprites/boss-golem.png');
        if (tex && tex.loaded) {
          ctx.drawImage(tex.img, -62, -62, 124, 124);
        }
      } else {
        const tex = bridge.getTexture('assets/sprites/boss-lantern.png');
        if (tex && tex.loaded) {
          ctx.drawImage(tex.img, -54, -54, 108, 108);
        }
      }

      // 鬼脸：吐出粉色小舌头 + 眯眼弧线
      if (this.state === 'grimace') {
        const tongue = Math.min(1, this.stateTime / 0.18) * (1 + Math.sin(this.stateTime * 18) * 0.12);
        ctx.fillStyle = '#FF8FA3';
        ctx.strokeStyle = '#5A1E2A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 22 + 4 * tongue, 7, 8 * tongue, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#2A160C';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(-11, -2, 5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.moveTo(16, -2);
        ctx.arc(11, -2, 5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  /**
   * 树屋炼金工坊猫头鹰助教动态组件（支持开心/思考/惊讶/伸翅指路表情反馈）
   */
  class OwlActor {
    constructor() {
      this.x = 324;
      this.y = 216;
      this.time = 0;
      this.cheerTimer = 0;
      this.mood = 'idle'; // idle | happy | thinking | surprised | pointing
      this.moodTimer = 0;
      bridge.loadImage('assets/sprites/owl-scholar.png');
    }

    setMood(mood, duration = 1.8) {
      this.mood = mood || 'idle';
      this.moodTimer = duration;
      if (mood === 'happy' || mood === 'surprised') {
        this.cheerTimer = Math.max(this.cheerTimer, 0.9);
      }
    }

    cheer() {
      this.cheerTimer = 0.9;
      this.setMood('happy', 1.4);
    }

    update(dt) {
      this.time += dt;
      if (this.cheerTimer > 0) this.cheerTimer = Math.max(0, this.cheerTimer - dt);
      if (this.moodTimer > 0) {
        this.moodTimer = Math.max(0, this.moodTimer - dt);
        if (this.moodTimer <= 0 && this.mood !== 'pointing') {
          this.mood = 'idle';
        }
      }
    }

    render(ctx) {
      const cheering = this.cheerTimer > 0 || this.mood === 'happy';
      const surprised = this.mood === 'surprised';
      const thinking = this.mood === 'thinking';
      const pointing = this.mood === 'pointing';
      const hop = surprised
        ? Math.abs(Math.sin(this.time * 18)) * 18
        : cheering
        ? Math.abs(Math.sin(this.time * 14)) * 14
        : Math.sin(this.time * 2.6) * 2.5;
      const rot = thinking
        ? -0.16 + Math.sin(this.time * 3) * 0.04
        : pointing
        ? -0.12
        : cheering || surprised
        ? Math.sin(this.time * 16) * 0.14
        : Math.sin(this.time * 1.8) * 0.04;
      const sx = surprised ? 1.12 : cheering ? 1 + Math.sin(this.time * 24) * 0.08 : 1;

      if (checkEggyMode()) {
        const lineCol = '#8A4808';
        ctx.save();
        // 地面小彩影
        ctx.fillStyle = 'rgba(42, 68, 128, 0.2)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y + 30, 24, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(this.x, this.y - hop);
        ctx.rotate(rot);
        ctx.scale(sx, surprised ? 1.1 : 1);

        // 橙色小蹼脚丫
        ctx.fillStyle = '#FF8C2A';
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 2;
        [-10, 10].forEach((fx) => {
          ctx.beginPath();
          ctx.ellipse(fx, 26, 6.5, 3.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });

        // 扑扇立体小翅膀（支持指路姿势）
        const flap = cheering ? Math.sin(this.time * 22) * 0.48 : Math.sin(this.time * 5.2) * 0.16;
        [-1, 1].forEach((dir) => {
          ctx.save();
          ctx.translate(dir * 26, 2);
          ctx.rotate(dir * (pointing && dir < 0 ? -0.68 : flap));
          const wg = ctx.createLinearGradient(0, -8, 0, 8);
          wg.addColorStop(0, '#FFF59C');
          wg.addColorStop(1, '#FFC826');
          ctx.fillStyle = wg;
          ctx.strokeStyle = lineCol;
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.ellipse(dir * 6, 0, 11.5, 7, dir * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });

        // 3D 梨形盲盒小黄鸡圆肚皮
        const cg = ctx.createRadialGradient(-9, -11, 4, 0, 3, 33);
        cg.addColorStop(0, '#FFFCC2');
        cg.addColorStop(0.5, '#FFE03D');
        cg.addColorStop(1, '#EE9E16');
        ctx.fillStyle = cg;
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(0, -25);
        ctx.bezierCurveTo(19, -25, 30, -9, 30, 6);
        ctx.bezierCurveTo(30, 21, 17, 28, 0, 28);
        ctx.bezierCurveTo(-17, 28, -30, 21, -30, 6);
        ctx.bezierCurveTo(-30, -9, -19, -25, 0, -25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 奶白软绒小肚兜
        ctx.fillStyle = 'rgba(255, 253, 240, 0.85)';
        ctx.beginPath();
        ctx.ellipse(0, 14, 17, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // 头顶翘起的两撮呆毛绒羽 + 斜戴波点派对尖帽
        ctx.fillStyle = '#FFE03D';
        ctx.beginPath();
        ctx.ellipse(-5, -27, 4, 7, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.translate(4, -23);
        ctx.rotate(0.16);
        ctx.fillStyle = '#FF6FA8';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(0, -20);
        ctx.lineTo(10, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFE042';
        ctx.beginPath();
        ctx.arc(-2, -6, 2, 0, Math.PI * 2);
        ctx.arc(3, -11, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#48D4FF';
        ctx.beginPath();
        ctx.arc(0, -21, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // 晶亮大眼与立体小扁嘴
        if (cheering) {
          ctx.strokeStyle = '#32180C';
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(-11, -1, 4.8, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(11, -1, 4.8, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
        } else {
          [-11, 11].forEach((ex) => {
            ctx.fillStyle = '#2B1416';
            ctx.beginPath();
            ctx.ellipse(ex, -2, 4.4, 5.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(ex - 1.5, -3.8, 1.8, 0, Math.PI * 2);
            ctx.arc(ex + 1.4, 0.2, 0.9, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // 双层立体橙黄小鸟喙
        ctx.fillStyle = '#FF7E28';
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 3.5, 6.2, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (cheering || surprised) {
          ctx.fillStyle = '#FF5278';
          ctx.beginPath();
          ctx.arc(0, 4.8, 3.2, 0, Math.PI);
          ctx.fill();
        }

        ctx.fillStyle = 'rgba(255, 106, 148, 0.62)';
        ctx.beginPath();
        ctx.ellipse(-17.5, 4, 4.5, 2.8, 0, 0, Math.PI * 2);
        ctx.ellipse(17.5, 4, 4.5, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();

        if (thinking) {
          ctx.font = '900 14px "PingFang SC", sans-serif';
          ctx.fillStyle = '#FF5892';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.5;
          ctx.textAlign = 'center';
          ctx.strokeText('?', 24, -23);
          ctx.fillText('?', 24, -23);
        }
        ctx.restore();
        return;
      }

      const tex = bridge.getTexture('assets/sprites/owl-scholar.png');
      if (!tex || !tex.loaded) return;

      ctx.save();
      ctx.translate(this.x, this.y - hop);
      ctx.rotate(rot);
      ctx.scale(sx, surprised ? 1.1 : 1);
      ctx.drawImage(tex.img, -42, -36, 84, 72);

      // 表情叠加（不破坏原画，增强情绪表达）
      if (this.mood === 'happy') {
        ctx.strokeStyle = '#FFE07A';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(-11, -10, 5, Math.PI * 1.15, Math.PI * 1.85);
        ctx.moveTo(16, -10);
        ctx.arc(11, -10, 5, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (surprised) {
        ctx.strokeStyle = '#FFF59D';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(-11, -10, 6.5, 0, Math.PI * 2);
        ctx.moveTo(17.5, -10);
        ctx.arc(11, -10, 6.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (thinking) {
        ctx.font = '900 13px "PingFang SC", sans-serif';
        ctx.fillStyle = '#FFE88A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', 22, -26 + Math.sin(this.time * 5) * 2);
      } else if (pointing) {
        // 伸出左侧小翅膀向左下方瓶子方向轻轻挥动指路
        const wave = Math.sin(this.time * 8) * 0.18;
        ctx.save();
        ctx.translate(-26, 6);
        ctx.rotate(0.65 + wave);
        ctx.fillStyle = '#B88450';
        ctx.strokeStyle = '#4A2B14';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(-12, 6, 16, 7, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  const exported = { MagePuppetRig, BossActor, OwlActor };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.actors = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
