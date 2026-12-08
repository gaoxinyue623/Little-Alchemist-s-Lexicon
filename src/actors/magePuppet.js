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
  const bridge = mods.bridge || require('../platform/bridge');
  const rigManifest = mods.rigManifest || require('./rigManifest');

  class MagePuppetRig {
    constructor(genderId = 'girl') {
      this.x = 195;
      this.y = 300;
      this.scale = 0.5;
      this.facing = 1; // 1: 朝右, -1: 朝左
      this.visualFlip = 1;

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
      this.facing = dir < 0 ? -1 : 1;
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

      // 平滑转身（模拟 2.5D 纸片转身回弹）
      const flipDiff = this.facing - this.visualFlip;
      this.visualFlip += flipDiff * Math.min(1, dt * 18);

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

      // 待机俏皮小动作调度（定时主动踮脚挥手 / 轻转魔杖 / 好奇歪头张望）
      if (this.state === 'idle') {
        if (this.idleQuirk !== 'none') {
          this.idleQuirkTimer += dt;
          if (this.idleQuirkTimer >= 1.15) {
            this.idleQuirk = 'none';
            this.idleQuirkTimer = 0;
            this.idleQuirkCooldown = 2.6 + Math.random() * 2.4;
          }
        } else {
          this.idleQuirkCooldown -= dt;
          if (this.idleQuirkCooldown <= 0) {
            const quirks = ['hop_wave', 'staff_twirl', 'curious_sway'];
            this.idleQuirk = quirks[Math.floor(Math.random() * quirks.length)];
            this.idleQuirkTimer = 0;
            this.charmVel += (Math.random() < 0.5 ? -1 : 1) * 3.2;
          }
        }
      } else {
        this.idleQuirk = 'none';
        this.idleQuirkTimer = 0;
      }

      // 状态推进
      if (this.state === 'walk') {
        const prevStep = Math.floor(this.walkPhase / Math.PI);
        this.walkPhase += dt * 14.8;
        const currStep = Math.floor(this.walkPhase / Math.PI);
        if (currStep !== prevStep && vfx) {
          vfx.spawnDust(this.x, this.y - 2, 2);
        }
      } else if (this.state === 'cast') {
        if (this.stateTime < 0.2 && vfx && Math.random() < 0.65) {
          vfx.spawnChargeRunes(this.muzzleWorld.x, this.muzzleWorld.y);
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
        const b = Math.sin(t * 3.0);
        const sway = Math.sin(t * 1.65);
        pose.pelvisY = -b * 3.4;
        pose.breathScaleY = 1 + b * 0.028;
        pose.breathScaleX = 1 - b * 0.018;
        pose.bodyRot = sway * 0.036;
        pose.shearX = sway * 0.032;
        pose.staffRot = Math.sin(t * 2.4 + 0.6) * 0.095;
        pose.staffY = -b * 4.2;
        pose.waveRot = Math.sin(t * 3.2 - 0.5) * 0.16;

        // 叠加待机俏皮小动作
        if (this.idleQuirk === 'hop_wave') {
          const p = Math.sin((this.idleQuirkTimer / 1.15) * Math.PI);
          const hop = Math.abs(Math.sin((this.idleQuirkTimer / 1.15) * Math.PI * 2));
          pose.pelvisY -= hop * 12;
          pose.breathScaleY += (hop - 0.35) * 0.08;
          pose.breathScaleX -= (hop - 0.35) * 0.06;
          pose.waveRot -= 0.42 * p + Math.sin(t * 16) * 0.14 * p;
          pose.staffRot += 0.16 * p;
          pose.eyeMode = p > 0.35 ? 'happy' : 'normal';
        } else if (this.idleQuirk === 'staff_twirl') {
          const p = Math.sin((this.idleQuirkTimer / 1.15) * Math.PI);
          pose.staffRot += Math.sin(this.idleQuirkTimer * 9) * 0.28 * p;
          pose.staffY -= 8 * p;
          pose.bodyRot -= 0.05 * p;
          pose.staffGlow = 1.05;
        } else if (this.idleQuirk === 'curious_sway') {
          const s = Math.sin((this.idleQuirkTimer / 1.15) * Math.PI * 2);
          pose.bodyRot += s * 0.085;
          pose.shearX += s * 0.065;
          pose.waveRot += s * 0.22;
        }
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
    }

    render(ctx) {
      const rig = this.rig;
      const parts = rig.parts;
      const pose = this.smoothPose || this._computePose();
      const centerX = rig.canvasW * 0.5;
      const footY = rig.footY;

      // 原画中小女孩/小男孩默认面朝略偏右（魔杖在左侧 x~20，身体朝向中右）；
      // facing = 1 时按原画方向绘制，facing = -1 时水平翻转面朝左
      const flipScale = this.visualFlip;

      // 计算魔杖顶端发光点在世界坐标系中的实时精确位置（供飞弹发射口对齐）
      const stPart = parts.staff;
      const dxM = rig.muzzle.x - stPart.anchorX;
      const dyM = rig.muzzle.y - stPart.anchorY;
      const cosS = Math.cos(pose.staffRot);
      const sinS = Math.sin(pose.staffRot);
      const localStaffX = stPart.anchorX + pose.staffX + dxM * cosS - dyM * sinS;
      const localStaffY = stPart.anchorY + pose.staffY + dxM * sinS + dyM * cosS;

      const relBodyX = localStaffX - parts.body.anchorX;
      const relBodyY = localStaffY - parts.body.anchorY;
      const cosB = Math.cos(pose.bodyRot);
      const sinB = Math.sin(pose.bodyRot);
      const localCharX = parts.body.anchorX + pose.pelvisX + relBodyX * cosB - relBodyY * sinB;
      const localCharY = parts.body.anchorY + pose.pelvisY + relBodyX * sinB + relBodyY * cosB;

      this.muzzleWorld.x = this.x + (localCharX - centerX) * this.scale * (this.facing >= 0 ? 1 : -1);
      this.muzzleWorld.y = this.y + (localCharY - footY) * this.scale;

      ctx.save();
      ctx.translate(this.x, this.y);

      // 1. 脚底动态呼吸阴影（跳跃越高阴影越小越淡）
      const liftRatio = Math.max(0.55, 1 + pose.pelvisY / 45);
      const shadowR = rig.canvasW * 0.28 * this.scale * liftRatio;
      const shGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(4, shadowR));
      shGrad.addColorStop(0, 'rgba(42, 26, 14, 0.34)');
      shGrad.addColorStop(1, 'rgba(42, 26, 14, 0)');
      ctx.fillStyle = shGrad;
      ctx.save();
      ctx.scale(1, 0.32);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, shadowR), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. 角色局部骨骼空间
      ctx.scale(this.scale * flipScale, this.scale);
      ctx.translate(-centerX, -footY);

      // (a) 后层：左右短靴（藏于裙摆/裤脚后方摆动）
      this._drawPart(ctx, parts.bootL, pose.pelvisX + pose.bootLX, pose.pelvisY + pose.bootLY, pose.bootLRot);
      this._drawPart(ctx, parts.bootR, pose.pelvisX + pose.bootRX, pose.pelvisY + pose.bootRY, pose.bootRRot);

      // (b) 躯干父节点空间（弹性挤压拉伸 + 柔软水平切变晃动 + 头部/眨眼/挥手/帽坠/魔杖协同）
      ctx.save();
      ctx.translate(parts.body.anchorX + pose.pelvisX, parts.body.anchorY + pose.pelvisY);
      ctx.rotate(pose.bodyRot);
      if (pose.shearX) {
        ctx.transform(1, 0, pose.shearX, 1, 0, 0);
      }
      ctx.scale(pose.breathScaleX, pose.breathScaleY);
      ctx.translate(-parts.body.anchorX, -parts.body.anchorY);

      if (parts.wave) {
        this._drawPart(ctx, parts.wave, 0, 0, pose.waveRot);
      }
      this._drawPart(ctx, parts.body, 0, 0, 0);
      this._drawEyesOverlay(ctx, pose);
      this._drawPart(ctx, parts.charm, 0, 0, pose.charmRot);
      this._drawPart(ctx, parts.staff, pose.staffX, pose.staffY, pose.staffRot);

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

      // 魔杖顶端晶石/提灯实时呼吸辉光
      const glowR = 24 * pose.staffGlow;
      const gGrad = ctx.createRadialGradient(localStaffX, localStaffY, 2, localStaffX, localStaffY, glowR);
      if (this.genderId === 'girl') {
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

      ctx.restore();
      ctx.restore();
    }
  }

  /**
   * 战斗关卡动态怪物组件 (迷雾灯笼精 / 星环虹晶兽 / 古林岩巨像)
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
      if (ageTier === 'middle') {
        this.kind = 'prism';
        this.name = '星环虹晶兽';
        bridge.loadImage('assets/ui/prism-core.png');
        bridge.loadImage('assets/ui/prism-ring.png');
      } else if (ageTier === 'senior') {
        this.kind = 'golem';
        this.name = '古林岩巨像';
        bridge.loadImage('assets/sprites/boss-golem.png');
      } else {
        this.kind = 'lantern';
        this.name = '迷雾灯笼精';
        bridge.loadImage('assets/sprites/boss-lantern.png');
      }
    }

    playHit() {
      this.state = 'hit';
      this.stateTime = 0;
    }

    playAttack() {
      this.state = 'attack';
      this.stateTime = 0;
    }

    update(dt) {
      this.time += dt;
      this.stateTime += dt;
      if (this.state === 'hit' && this.stateTime > 0.44) {
        this.state = 'idle';
      } else if (this.state === 'attack' && this.stateTime > 0.52) {
        this.state = 'idle';
      }
    }

    render(ctx) {
      let ox = 0;
      let oy = Math.sin(this.time * 2.5) * (this.kind === 'golem' ? 3.5 : 8.5);
      let sx = 1;
      let sy = 1 + Math.sin(this.time * 3.1) * 0.025;
      let rot = Math.sin(this.time * 1.9) * 0.04;

      if (this.state === 'hit') {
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
      }

      ctx.save();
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

      if (this.kind === 'prism') {
        const ringTex = bridge.getTexture('assets/ui/prism-ring.png');
        const coreTex = bridge.getTexture('assets/ui/prism-core.png');
        if (ringTex && ringTex.loaded) {
          ctx.save();
          ctx.rotate(this.time * 0.9);
          ctx.drawImage(ringTex.img, -58, -58, 116, 116);
          ctx.restore();
        }
        if (coreTex && coreTex.loaded) {
          ctx.drawImage(coreTex.img, -44, -44, 88, 88);
        }
      } else {
        const path =
          this.kind === 'golem' ? 'assets/sprites/boss-golem.png' : 'assets/sprites/boss-lantern.png';
        const tex = bridge.getTexture(path);
        const size = this.kind === 'golem' ? 124 : 108;
        if (tex && tex.loaded) {
          ctx.drawImage(tex.img, -size * 0.5, -size * 0.5, size, size);
        }
      }

      ctx.restore();
    }
  }

  /**
   * 树屋炼金工坊猫头鹰助教动态组件
   */
  class OwlActor {
    constructor() {
      this.x = 324;
      this.y = 216;
      this.time = 0;
      this.cheerTimer = 0;
      bridge.loadImage('assets/sprites/owl-scholar.png');
    }

    cheer() {
      this.cheerTimer = 0.9;
    }

    update(dt) {
      this.time += dt;
      if (this.cheerTimer > 0) this.cheerTimer = Math.max(0, this.cheerTimer - dt);
    }

    render(ctx) {
      const tex = bridge.getTexture('assets/sprites/owl-scholar.png');
      if (!tex || !tex.loaded) return;
      const cheering = this.cheerTimer > 0;
      const hop = cheering ? Math.abs(Math.sin(this.time * 14)) * 14 : Math.sin(this.time * 2.6) * 2.5;
      const rot = cheering ? Math.sin(this.time * 16) * 0.14 : Math.sin(this.time * 1.8) * 0.04;
      const sx = cheering ? 1 + Math.sin(this.time * 24) * 0.08 : 1;

      ctx.save();
      ctx.translate(this.x, this.y - hop);
      ctx.rotate(rot);
      ctx.scale(sx, 1);
      ctx.drawImage(tex.img, -42, -36, 84, 72);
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
