/**
 * 「魔导学徒营地 · 有温度的家」与「翻页怪兽图鉴」渲染模块 (campHome.js)
 * - 复用现有骨骼小法师 (campMage)、猫头鹰助教 (settleOwl) 与动态怪兽 (settleBoss)，轻量不卡顿
 * - 营地主视图：树屋客厅（点击小法师眨眼转圈说鼓励 + 猫头鹰站树屋门口给今日复习建议）+ 火漆勋章陈列墙（点击看日期与小故事）
 * - 试衣镜子视图：收集的帽饰 / 魔杖光效 / 飞行光尾实时试穿预览
 * - 怪兽图鉴：2 张/页可翻页手绘小卡，含弱点提示与「封印前故事」入口
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const ui = mods.storybookUi || require('./storybookUi');
  const campCfg = mods.campHomeConfig || require('../../data/campHomeConfig');
  const purifyCfg = mods.purifyConfig || require('../../data/purifyConfig');
  const bossPhaseCfg = mods.bossPhaseConfig || require('../../data/bossPhaseConfig');
  const stageStoryCfg = mods.stageStoryConfig || require('../../data/stageStoryConfig');

  function tap(m) {
    if (m.app.audio) m.app.audio.playTap();
  }

  function renderCampHeader(m, ctx, hitZones, px, py, pw, title, backToHome) {
    ctx.font = '900 17.5px "Songti SC", "PingFang SC", serif';
    ctx.fillStyle = '#321F13';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(ui.t(title), px + 18, py + 15);

    if (!backToHome && ui.drawStyleToggleButton) {
      const isEg = ui.isEggyStyle && ui.isEggyStyle();
      const swX = px + pw - 166;
      ui.drawStyleToggleButton(ctx, swX, py + 12, 86, 28, {
        label: isEg ? '换绘本版' : '换蛋仔版',
        fontSize: 10,
        pressed: hitZones.isPressed('camp-toggle-style')
      });
      hitZones.add('camp-toggle-style', swX, py + 10, 88, 32, () => {
        m.app.toggleEditionStyle();
      });
    }

    const lbl = backToHome ? '回树屋' : '关闭';
    const id = backToHome ? 'camp-back-home' : 'close-camp';
    ui.drawGoldButton(ctx, px + pw - 74, py + 11, 58, 30, lbl, { secondary: true, fontSize: 12 });
    hitZones.add(id, px + pw - 74, py + 11, 58, 30, () => {
      tap(m);
      if (backToHome) {
        m.campMage.cosmeticsOverride = undefined;
        m.campView = 'home';
      } else {
        m.campMage.cosmeticsOverride = undefined;
        m.close();
      }
    });
  }

  function renderCampHome(m, ctx, hitZones, W, H, px, py, pw, ph, profile) {
    const { storage, audio } = m.app;
    const rank = storage.getRankInfo(profile.xp);
    const advice = campCfg.getOwlReviewAdvice(profile, storage.SUBJECT_META);

    // ====== 1. 树屋客厅舞台（小法师 + 树屋门口猫头鹰） ======
    const stX = px + 14;
    const stY = py + 48;
    const stW = pw - 28;
    const stH = 172;
    ctx.save();
    ui.roundRectPath(ctx, stX, stY, stW, stH, 16);
    const isEggy = ui.isEggyStyle && ui.isEggyStyle();
    const roomGrad = ctx.createLinearGradient(0, stY, 0, stY + stH);
    if (isEggy) {
      roomGrad.addColorStop(0, '#66C8FF');
      roomGrad.addColorStop(0.62, '#AEE8FF');
      roomGrad.addColorStop(1, '#FFE6F4');
    } else {
      roomGrad.addColorStop(0, '#5E3D24');
      roomGrad.addColorStop(0.65, '#8A5C36');
      roomGrad.addColorStop(1, '#6E4627');
    }
    ctx.fillStyle = roomGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isEggy ? '#FFB636' : '#3B2312';
    ctx.stroke();
    ctx.clip();

    // 暖窗壁灯柔光
    const lamp = ctx.createRadialGradient(stX + stW * 0.3, stY + 40, 8, stX + stW * 0.3, stY + 54, 110);
    lamp.addColorStop(0, 'rgba(255, 236, 170, 0.42)');
    lamp.addColorStop(1, 'rgba(255, 210, 120, 0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(stX, stY, stW, stH);

    // 地板木纹台面
    ctx.fillStyle = 'rgba(54, 32, 16, 0.35)';
    ctx.fillRect(stX, stY + stH - 36, stW, 36);

    // 右侧树屋拱形木门（猫头鹰站于门前）
    const doorX = stX + stW - 74;
    const doorY = stY + 46;
    ctx.fillStyle = '#3B2414';
    ctx.beginPath();
    ctx.arc(doorX + 26, doorY + 26, 26, Math.PI, 0);
    ctx.lineTo(doorX + 52, stY + stH - 28);
    ctx.lineTo(doorX, stY + stH - 28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#D9B273';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 树屋门口猫头鹰助教
    const owlX = doorX + 26;
    const owlY = stY + stH - 52;
    ctx.save();
    ctx.translate(owlX, owlY);
    ctx.scale(0.68, 0.68);
    m.settleOwl.x = 0;
    m.settleOwl.y = 0;
    m.settleOwl.render(ctx);
    ctx.restore();

    // 小法师（客厅偏左站立，点击眨眼+转圈+说今日鼓励）
    const mageX = stX + 74;
    const mageY = stY + stH - 18;
    m.campMage.cosmeticsOverride = undefined;
    m.campMage.x = mageX;
    m.campMage.y = mageY;
    m.campMage.render(ctx);

    // 小法师今日鼓励气泡
    if (m.campMageBubbleTimer > 0 && m.campMageBubble) {
      ctx.font = '900 11px "Songti SC", "PingFang SC", serif';
      const bw = Math.min(182, ctx.measureText(m.campMageBubble).width + 20);
      const bx = Math.max(stX + 8, Math.min(stX + stW - bw - 8, mageX - bw * 0.35));
      const by = stY + 10;
      ui.roundRectPath(ctx, bx, by, bw, 24, 11);
      ctx.fillStyle = 'rgba(255, 250, 232, 0.96)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#7A4A12';
      ctx.stroke();
      ctx.fillStyle = '#382210';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.campMageBubble, bx + bw * 0.5, by + 12.5);
    } else {
      ctx.font = '800 9.5px "PingFang SC", sans-serif';
      ctx.fillStyle = 'rgba(255, 244, 214, 0.85)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('点我互动', mageX, stY + 14);
    }

    // 树屋门口猫头鹰「今日复习建议」暖心牌
    const tipX = stX + 122;
    const tipY = stY + 42;
    const tipW = Math.max(106, doorX - tipX - 8);
    ui.roundRectPath(ctx, tipX, tipY, tipW, 74, 12);
    ctx.fillStyle = 'rgba(255, 248, 232, 0.92)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#7A542E';
    ctx.stroke();
    ctx.font = '900 10px "Songti SC", "PingFang SC", serif';
    ctx.fillStyle = '#8B5B2C';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(ui.t('猫头鹰助教'), tipX + 8, tipY + 6);
    ui.drawWrappedText(ctx, ui.t(advice.text), tipX + 8, tipY + 21, tipW - 16, 14, {
      font: '700 10px "Songti SC", "PingFang SC", serif',
      color: '#3B2414',
      maxLines: 3
    });

    // 右下档案摘要条
    ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
    ctx.fillStyle = isEggy ? '#32204A' : '#FFECC4';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${profile.nickname} · Lv.${rank.level} ${rank.title} · 连续${profile.streakDays}天`, stX + 12, stY + stH - 12);
    ctx.restore();

    // 点击小法师：眨眼 + 转圈 + 欢呼 + 说今日一句鼓励（低龄段同步语音）
    hitZones.add('camp-mage-tap', mageX - 42, stY + 28, 84, stH - 36, () => {
      m.campMage.blinkProgress = 0.01;
      m.campMage.setFacing(-(m.campMage.facing || 1));
      m.campMage.playWin();
      m.campMageTapCount = (m.campMageTapCount || 0) + 1;
      const line = campCfg.getDailyCheer(storage.getTodayKey(), profile.ageTier, m.campMageTapCount - 1);
      m.campMageBubble = line;
      m.campMageBubbleTimer = 2.8;
      if (audio) {
        audio.playTap();
        if (audio.speakPraise) audio.speakPraise(line, 'camp_cheer');
      }
    });

    // 点击猫头鹰：扑翼欢呼 + 小女孩拟人语音提示今日复习建议（若有错题可进手札）
    hitZones.add('camp-owl-tap', doorX - 4, doorY, 60, stH - 60, () => {
      m.settleOwl.cheer();
      if (audio) {
        audio.playTap();
        if (audio.speakPraise) {
          audio.speakPraise(advice.text, advice.hasMistakes ? 'camp_owl_advice' : 'camp_cheer');
        }
      }
      if (advice.hasMistakes) {
        m.app.showToast('去手札净化迷雾小精灵吧~', 2.0);
      } else {
        m.app.showToast(advice.text, 2.2);
      }
    });

    // ====== 2. 快捷功能按钮行（试衣镜 / 怪兽图鉴 / 切换形象 / 家长小站） ======
    let curY = stY + stH + 10;
    const btnGap = 6;
    const bW = (pw - 28 - btnGap * 2) / 3;
    const monCount = (profile.defeatedMonsters || []).length;

    ui.drawGoldButton(ctx, px + 14, curY, bW, 34, '试衣镜 · 装扮', { fontSize: 11.5, r: 11 });
    hitZones.add('camp-wardrobe', px + 14, curY, bW, 34, () => {
      tap(m);
      const eq = storage.getEquippedCosmetics();
      m.campPreview = {
        hat: eq.hat,
        staff: eq.staff,
        headwear: eq.headwear,
        face: eq.face,
        back: eq.back,
        staffSkin: eq.staffSkin,
        pet: eq.pet,
        trail: profile.equippedTrail || 'gold'
      };
      m.campView = 'wardrobe';
    });

    const totalMons = storage.MONSTER_BESTIARY.length;
    ui.drawGoldButton(ctx, px + 14 + bW + btnGap, curY, bW, 34, `怪兽图鉴 ${monCount}/${totalMons}`, { fontSize: 11.5, r: 11 });
    hitZones.add('camp-bestiary', px + 14 + bW + btnGap, curY, bW, 34, () => {
      tap(m);
      m.openBestiary();
    });

    const otherGender = profile.gender === 'boy' ? 'girl' : 'boy';
    const switchLabel = isEggy
      ? (profile.gender === 'boy' ? '切换蛋小粉' : '切换蛋小黄')
      : (profile.gender === 'boy' ? '切换小女孩' : '切换小男孩');
    ui.drawGoldButton(ctx, px + 14 + (bW + btnGap) * 2, curY, bW, 34, switchLabel, { secondary: true, fontSize: 11, r: 11 });
    hitZones.add('camp-switch-gender', px + 14 + (bW + btnGap) * 2, curY, bW, 34, () => {
      storage.setGender(otherGender);
      m.campMage.setGender(otherGender);
      m.campMage.playCast();
      m.app.worldScene.mage.setGender(otherGender);
      if (m.app.regionScene) m.app.regionScene.mage.setGender(otherGender);
      if (audio) audio.playCreate();
      m.app.showToast('已切换小法师形象！');
    });

    curY += 42;

    // ====== 3. 火漆勋章陈列墙（点击查看获得日期与小故事） ======
    ctx.font = '900 13.5px "Songti SC", "PingFang SC", serif';
    ctx.fillStyle = '#321F13';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(ui.t('火漆勋章陈列墙（点击查看日期与故事）'), px + 16, curY + 2);

    const styledAchs = storage.getStyledAchievements ? storage.getStyledAchievements() : storage.ACHIEVEMENTS;
    const wallY = curY + 20;
    const badgeW = (pw - 40) / 3;
    const rowsCount = Math.max(2, Math.ceil(styledAchs.length / 3));
    const botY = py + ph - 46;
    const availWallH = Math.max(120, botY - wallY - 8);
    const rowGap = rowsCount >= 3 ? 5 : 8;
    const badgeH = Math.min(72, Math.floor((availWallH - rowGap * (rowsCount - 1)) / rowsCount));
    const compact = badgeH < 60;
    const unlockedList = profile.unlockedAchievements || [];
    const dates = profile.achievementDates || {};

    styledAchs.forEach((ach, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = px + 14 + col * (badgeW + 6);
      const by = wallY + row * (badgeH + rowGap);
      const unlocked = unlockedList.indexOf(ach.id) !== -1;

      ui.roundRectPath(ctx, bx, by, badgeW, badgeH, 10);
      ctx.fillStyle = unlocked ? '#FFF4D2' : '#E7DAC2';
      ctx.fill();
      ctx.lineWidth = unlocked ? 2 : 1.4;
      ctx.strokeStyle = unlocked ? '#8B4A2B' : '#A68E72';
      ctx.stroke();

      // 火漆圆托底
      const sealR = compact ? 11.5 : 16;
      const sealCy = compact ? by + 15 : by + 22;
      const iconSz = compact ? 16 : 22;
      ctx.save();
      ctx.fillStyle = unlocked ? '#B93E2C' : '#B5A38C';
      ctx.beginPath();
      ctx.arc(bx + badgeW * 0.5, sealCy, sealR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ui.drawIcon(ctx, `assets/ui/${ach.iconKey}.png`, bx + badgeW * 0.5 - iconSz * 0.5, sealCy - iconSz * 0.5, iconSz, iconSz);

      ctx.font = compact ? '900 10px "Songti SC", "PingFang SC", serif' : '900 10.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = unlocked ? '#321F13' : '#8A755D';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(ach.title, bx + badgeW * 0.5, compact ? by + 29 : by + 42);

      if (!compact || badgeH >= 48) {
        ctx.font = '700 8.5px "PingFang SC", sans-serif';
        ctx.fillStyle = unlocked ? '#8B5B2C' : '#9C8A76';
        ctx.fillText(unlocked ? (dates[ach.id] || '已点亮') : '待点亮', bx + badgeW * 0.5, compact ? by + badgeH - 12 : by + 57);
      }

      hitZones.add(`camp-badge-${ach.id}`, bx, by, badgeW, badgeH, () => {
        tap(m);
        m.campBadgeId = ach.id;
      });
    });

    // ====== 4. 底部快捷入口（修改名讳 / 家长小站 / 错题手札） ======
    const fW = (pw - 40) / 3;
    ui.drawGoldButton(ctx, px + 14, botY, fW, 34, '去错题手札', { secondary: true, fontSize: 11.5 });
    hitZones.add('camp-open-notebook', px + 14, botY, fW, 34, () => {
      tap(m);
      m.openNotebook();
    });
    ui.drawGoldButton(ctx, px + 20 + fW, botY, fW, 34, '家长小站', { secondary: true, fontSize: 11.5 });
    hitZones.add('camp-parent', px + 20 + fW, botY, fW, 34, () => {
      tap(m);
      m.openParent();
    });
    ui.drawGoldButton(ctx, px + 26 + fW * 2, botY, fW, 34, '修改名讳', { secondary: true, fontSize: 11.5 });
    hitZones.add('camp-edit', px + 26 + fW * 2, botY, fW, 34, () => {
      tap(m);
      m.openCreator();
    });

    // ====== 5. 火漆勋章详情小卡弹层（显示获得日期 + 小故事） ======
    if (m.campBadgeId) {
      const ach = styledAchs.find((a) => a.id === m.campBadgeId);
      if (ach) {
        const unlocked = unlockedList.indexOf(ach.id) !== -1;
        const gotDate = unlocked ? (dates[ach.id] || '早期珍藏') : '尚未获得';
        const story = (isEggy && ach.eggyStory) ? ach.eggyStory : ui.t(campCfg.getBadgeStory(ach.id));

        ctx.save();
        ctx.fillStyle = 'rgba(26, 16, 9, 0.55)';
        ctx.fillRect(px, py, pw, ph);
        ctx.restore();
        hitZones.add('camp-badge-blocker', px, py, pw, ph, () => {
          m.campBadgeId = null;
        });

        const cw = pw - 44;
        const ch = 224;
        const cx = px + 22;
        const cy = py + (ph - ch) * 0.5;
        ui.drawParchmentPanel(ctx, cx, cy, cw, ch, 18);

        ctx.save();
        ctx.fillStyle = unlocked ? '#B93E2C' : '#9E8D78';
        ctx.beginPath();
        ctx.arc(cx + 38, cy + 38, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ui.drawIcon(ctx, `assets/ui/${ach.iconKey}.png`, cx + 24, cy + 24, 28, 28);

        ctx.font = '900 16px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#321F13';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(ach.title, cx + 68, cy + 18);

        ctx.font = '800 11px "PingFang SC", sans-serif';
        ctx.fillStyle = unlocked ? '#8B4A2B' : '#7E6D5A';
        ctx.fillText(`获得日期：${gotDate}`, cx + 68, cy + 42);

        ui.drawWrappedText(ctx, unlocked ? story : `解锁方式：${ach.desc}`, cx + 20, cy + 76, cw - 40, 19, {
          font: '700 12.5px "Songti SC", "PingFang SC", serif',
          color: '#462C1A',
          maxLines: 5
        });

        ui.drawGoldButton(ctx, W * 0.5 - 56, cy + ch - 46, 112, 34, '合上故事', { fontSize: 12.5 });
        hitZones.add('camp-badge-close', W * 0.5 - 56, cy + ch - 46, 112, 34, () => {
          tap(m);
          m.campBadgeId = null;
        });
      }
    }
  }

  function renderCampWardrobe(m, ctx, hitZones, W, H, px, py, pw, ph, profile) {
    const { storage } = m.app;
    const ps = profile.purify;
    const eq = storage.getEquippedCosmetics();
    const prev = m.campPreview || {
      hat: eq.hat,
      staff: eq.staff,
      headwear: eq.headwear,
      face: eq.face,
      back: eq.back,
      staffSkin: eq.staffSkin,
      pet: eq.pet,
      trail: profile.equippedTrail || 'gold'
    };
    const unlockedTrails = profile.unlockedTrails || ['gold'];
    const unlockedDress = profile.unlockedDress || [];

    // 实时骨骼小法师试穿预览台（叠加光尾预览环）
    const boxX = px + 16;
    const boxY = py + 48;
    const boxW = pw - 32;
    const boxH = 136;
    ui.roundRectPath(ctx, boxX, boxY, boxW, boxH, 16);
    const stG = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
    stG.addColorStop(0, '#2B204B');
    stG.addColorStop(1, '#1A1633');
    ctx.fillStyle = stG;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#D9AC54';
    ctx.stroke();

    const trailObj = campCfg.CAMP_HOME.trailMeta.find((t) => t.id === prev.trail) || campCfg.CAMP_HOME.trailMeta[0];
    ctx.save();
    const tg = ctx.createRadialGradient(W * 0.5, boxY + 84, 10, W * 0.5, boxY + 84, 68);
    tg.addColorStop(0, trailObj.color);
    tg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.36;
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.arc(W * 0.5, boxY + 84, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    m.campMage.cosmeticsOverride = {
      ...eq,
      hat: prev.hat,
      staff: prev.staff,
      headwear: prev.headwear,
      face: prev.face,
      back: prev.back,
      staffSkin: prev.staffSkin,
      pet: prev.pet,
      trail: prev.trail
    };
    m.campMage.x = W * 0.5;
    m.campMage.y = boxY + 124;
    m.campMage.render(ctx);

    ctx.font = '800 10px "PingFang SC", sans-serif';
    ctx.fillStyle = '#FFECC4';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('点小法师转圈预览', boxX + boxW - 10, boxY + 8);
    hitZones.add('camp-preview-spin', boxX, boxY, boxW, boxH, () => {
      tap(m);
      m.campMage.setFacing(-(m.campMage.facing || 1));
      m.campMage.playWin();
    });

    // 1. 道具坊华服配饰（精选6款热门装扮快捷试穿 + 一键前往装扮坊）
    let y0 = boxY + boxH + 8;
    ctx.font = '900 11.5px "PingFang SC", sans-serif';
    ctx.fillStyle = '#321F13';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('角色装扮试穿（已解锁可直接穿戴，更多装扮见装扮坊）', px + 18, y0);
    y0 += 17;

    const cols = 3;
    const gap = 6;
    const cw = (pw - 32 - gap * 2) / cols;
    const ch = 56;
    const featuredDress = storage.SHOP_ITEMS.filter((it) => it.type === 'dress').slice(0, 6);
    featuredDress.forEach((item, i) => {
      const cx = px + 16 + (i % cols) * (cw + gap);
      const cy = y0 + Math.floor(i / cols) * (ch + 5);
      const owned = unlockedDress.indexOf(item.id) !== -1;
      const previewing = prev[item.slot] === item.id;
      ui.roundRectPath(ctx, cx, cy, cw, ch, 10);
      ctx.fillStyle = previewing ? '#FFF2C2' : '#FFFDF8';
      ctx.fill();
      ctx.lineWidth = previewing ? 2.2 : 1.3;
      ctx.strokeStyle = previewing ? '#C8922E' : '#9B8060';
      ctx.stroke();

      ui.drawMagicItemArt(ctx, item.id, cx + 18, cy + 28, 28);
      ctx.font = '800 10px "PingFang SC", sans-serif';
      ctx.fillStyle = '#321F13';
      ctx.textAlign = 'left';
      ctx.fillText(item.name.slice(0, 5), cx + 34, cy + 11);

      ctx.font = '700 8.8px "PingFang SC", sans-serif';
      ctx.fillStyle = owned ? '#2F6E41' : '#8A6B4A';
      ctx.fillText(owned ? (previewing ? '穿戴中' : '已拥有') : previewing ? '试穿中' : '点试穿', cx + 34, cy + 31);

      hitZones.add(`camp-dress-${item.id}`, cx, cy, cw, ch, () => {
        tap(m);
        prev[item.slot] = prev[item.slot] === item.id ? null : item.id;
        m.campPreview = prev;
        m.campMage.playCast();
        if (owned) {
          storage.equipShopDress(item.id);
        } else {
          m.app.showToast(`试穿「${item.name}」（可在装扮坊解锁）`, 1.8);
        }
      });
    });

    y0 += ch * 2 + 13;

    // 2. 真言碎片帽饰 & 杖辉
    ctx.font = '900 11.5px "PingFang SC", sans-serif';
    ctx.fillStyle = '#321F13';
    ctx.textAlign = 'left';
    ctx.fillText('真言手札帽饰与杖辉', px + 18, y0);
    y0 += 17;

    const ch2 = 46;
    purifyCfg.PURIFY.cosmetics.forEach((item, i) => {
      const cx = px + 16 + (i % cols) * (cw + gap);
      const cy = y0 + Math.floor(i / cols) * (ch2 + 5);
      const owned = ps.unlockedCosmetics.indexOf(item.id) !== -1;
      const previewing = prev[item.slot] === item.id;
      ui.roundRectPath(ctx, cx, cy, cw, ch2, 9);
      ctx.fillStyle = previewing ? '#FFF2C2' : '#FFFDF8';
      ctx.fill();
      ctx.lineWidth = previewing ? 2.2 : 1.2;
      ctx.strokeStyle = previewing ? '#C8922E' : '#9B8060';
      ctx.stroke();

      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(cx + 13, cy + 16, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '800 9.8px "PingFang SC", sans-serif';
      ctx.fillStyle = '#321F13';
      ctx.textAlign = 'left';
      ctx.fillText(item.name, cx + 23, cy + 9);

      ctx.font = '700 8.5px "PingFang SC", sans-serif';
      ctx.fillStyle = owned ? '#2F6E41' : '#8A6B4A';
      ctx.fillText(owned ? (previewing ? '已穿戴' : '点穿戴') : previewing ? '预览中' : '点预览', cx + 10, cy + 28);

      hitZones.add(`camp-prev-${item.id}`, cx, cy, cw, ch2, () => {
        tap(m);
        prev[item.slot] = prev[item.slot] === item.id ? null : item.id;
        m.campPreview = prev;
        if (owned) {
          storage.equipCosmetic(item.id);
        } else {
          m.app.showToast(`预览「${item.name}」（集齐 5 真言碎片可兑换）`, 2.0);
        }
      });
    });

    y0 += ch2 * 2 + 12;

    // 3. 四款飞行与施法光尾预览
    const trCols = campCfg.CAMP_HOME.trailMeta.length;
    const trW = (pw - 32 - gap * (trCols - 1)) / trCols;
    campCfg.CAMP_HOME.trailMeta.forEach((tr, i) => {
      const cx = px + 16 + i * (trW + gap);
      const owned = unlockedTrails.indexOf(tr.id) !== -1;
      const active = prev.trail === tr.id;
      ui.roundRectPath(ctx, cx, y0, trW, 44, 9);
      ctx.fillStyle = active ? '#FFF2C2' : '#FFFDF8';
      ctx.fill();
      ctx.lineWidth = active ? 2.2 : 1.2;
      ctx.strokeStyle = active ? '#C8922E' : '#9B8060';
      ctx.stroke();

      ui.drawMagicItemArt(ctx, `trail_${tr.id}`, cx + 13, y0 + 22, 20);
      ctx.font = '800 9.2px "PingFang SC", sans-serif';
      ctx.fillStyle = '#321F13';
      ctx.textAlign = 'left';
      ctx.fillText(tr.name.slice(0, 4), cx + 24, y0 + 8);
      ctx.font = '700 8.2px "PingFang SC", sans-serif';
      ctx.fillStyle = owned ? '#2F6E41' : '#8A6B4A';
      ctx.fillText(owned ? (active ? '已装备' : '切换') : '预览', cx + 24, y0 + 25);

      hitZones.add(`camp-trail-${tr.id}`, cx, y0, trW, 44, () => {
        tap(m);
        prev.trail = tr.id;
        m.campPreview = prev;
        if (owned) {
          storage.equipTrail(tr.id);
        } else {
          m.app.showToast(`预览「${tr.name}」（可在装扮坊解锁）`, 1.8);
        }
      });
    });

    const botBtnY = py + ph - 44;
    ui.drawGoldButton(ctx, px + 16, botBtnY, (pw - 40) * 0.5, 34, '去魔法装扮坊', { fontSize: 12 });
    hitZones.add('camp-goto-shop', px + 16, botBtnY, (pw - 40) * 0.5, 34, () => {
      tap(m);
      m.campMage.cosmeticsOverride = undefined;
      m.openShop('head');
    });

    ui.drawGoldButton(ctx, px + 24 + (pw - 40) * 0.5, botBtnY, (pw - 40) * 0.5, 34, '返回树屋客厅', {
      secondary: true,
      fontSize: 12
    });
    hitZones.add('camp-wardrobe-back', px + 24 + (pw - 40) * 0.5, botBtnY, (pw - 40) * 0.5, 34, () => {
      tap(m);
      m.campMage.cosmeticsOverride = undefined;
      m.campView = 'home';
    });
  }

  function renderCamp(m, ctx, hitZones, W, H) {
    const profile = m.app.storage.loadProfile();
    const pw = W - 24;
    const ph = Math.min(610, H - 40);
    const px = 12;
    const py = (H - ph) * 0.5;
    ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);

    const view = m.campView || 'home';
    renderCampHeader(m, ctx, hitZones, px, py, pw, view === 'wardrobe' ? '树屋试衣镜' : '魔导学徒营地 · 树屋之家', view === 'wardrobe');
    if (view === 'wardrobe') {
      renderCampWardrobe(m, ctx, hitZones, W, H, px, py, pw, ph, profile);
    } else {
      renderCampHome(m, ctx, hitZones, W, H, px, py, pw, ph, profile);
    }
  }

  /**
   * 怪兽图鉴（可翻页手绘小卡：每页 2 张，含手绘动态立绘、弱点提示与封印前故事入口）
   */
  function renderBestiary(m, ctx, hitZones, W, H) {
    const { storage, audio } = m.app;
    const profile = storage.loadProfile();
    const defeated = profile.defeatedMonsters || [];
    const pw = W - 26;
    const ph = Math.min(540, H - 48);
    const px = 13;
    const py = (H - ph) * 0.5;

    ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);

    // 子页：怪兽图鉴三页故事（第一页·初见 / 第二页·半封印 / 第三页·净化后，避免长文）
    if (m.bestiaryStoryId) {
      const styledList = storage.getStyledBestiary ? storage.getStyledBestiary() : storage.MONSTER_BESTIARY;
      const meta = styledList.find((item) => item.id === m.bestiaryStoryId) || styledList[0];
      const storyInfo = bossPhaseCfg.getPreSealStory(meta.id);
      const codexPages = stageStoryCfg.getMonsterCodexPages(meta.id);
      const spIdx = Math.max(0, Math.min(codexPages.length - 1, m.bestiaryStoryPage || 0));
      m.bestiaryStoryPage = spIdx;
      const curPage = codexPages[spIdx];

      ctx.font = '900 17px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#321F13';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(ui.t(`${meta.name} · 封印前故事`), px + 18, py + 16);

      ui.drawGoldButton(ctx, px + pw - 86, py + 12, 70, 30, '返回图鉴', { secondary: true, fontSize: 11.5 });
      hitZones.add('bestiary-story-back', px + pw - 86, py + 12, 70, 30, () => {
        tap(m);
        m.bestiaryStoryId = null;
        m.bestiaryStoryPage = 0;
      });

      ui.roundRectPath(ctx, px + 16, py + 54, pw - 32, 134, 14);
      ctx.fillStyle = '#F7EBD0';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#8C6A46';
      ctx.stroke();

      ctx.save();
      ctx.translate(W * 0.5, py + 114);
      ctx.scale(0.82, 0.82);
      m.settleBoss.setAppearance(meta.id, meta.name);
      m.settleBoss.x = 0;
      m.settleBoss.y = 0;
      m.settleBoss.render(ctx);
      ctx.restore();

      ctx.font = '900 12px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#7A4A12';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(ui.t(storyInfo.subtitle), W * 0.5, py + 166);

      // 三页短故事卡片（初见 / 半封印 / 净化后）
      ui.roundRectPath(ctx, px + 16, py + 198, pw - 32, ph - 294, 14);
      ctx.fillStyle = '#FFFDF6';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#C2A072';
      ctx.stroke();

      ctx.font = '900 12px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#8B5B2C';
      ctx.textAlign = 'left';
      ctx.fillText(`${ui.t(curPage.label)}  (${spIdx + 1}/${codexPages.length})`, px + 28, py + 210);

      ui.drawWrappedText(ctx, ui.t(curPage.text), px + 28, py + 236, pw - 56, 22, {
        font: '800 13.5px "Songti SC", "PingFang SC", serif',
        color: '#3D2616',
        maxLines: 5
      });

      if (spIdx === 2) {
        ui.drawWrappedText(ctx, campCfg.getMonsterWeaknessTip(meta.id), px + 28, py + 336, pw - 56, 16, {
          font: '800 11px "Songti SC", "PingFang SC", serif',
          color: '#254C66',
          maxLines: 2
        });
      }

      const navY = py + ph - 86;
      ui.drawGoldButton(ctx, px + 20, navY, 76, 30, '上一页', { secondary: true, fontSize: 11.5 });
      hitZones.add('bestiary-story-prev', px + 20, navY, 76, 30, () => {
        tap(m);
        m.bestiaryStoryPage = Math.max(0, spIdx - 1);
      });
      ui.drawGoldButton(ctx, px + pw - 96, navY, 76, 30, '下一页', { secondary: true, fontSize: 11.5 });
      hitZones.add('bestiary-story-next', px + pw - 96, navY, 76, 30, () => {
        tap(m);
        m.bestiaryStoryPage = Math.min(codexPages.length - 1, spIdx + 1);
      });

      ui.drawGoldButton(ctx, W * 0.5 - 70, py + ph - 48, 140, 34, '合上故事页', { fontSize: 12.5 });
      hitZones.add('bestiary-story-close', W * 0.5 - 70, py + ph - 48, 140, 34, () => {
        tap(m);
        m.bestiaryStoryId = null;
        m.bestiaryStoryPage = 0;
      });
      return;
    }

    // 主视图：可翻页手绘小卡（2 张/页，共 3 页）
    const all = storage.getStyledBestiary ? storage.getStyledBestiary() : storage.MONSTER_BESTIARY;
    const perPage = 2;
    const totalPages = Math.max(1, Math.ceil(all.length / perPage));
    const page = Math.max(0, Math.min(totalPages - 1, m.bestiaryPage || 0));
    m.bestiaryPage = page;
    const pageItems = all.slice(page * perPage, (page + 1) * perPage);

    ctx.font = '900 18px "Songti SC", "PingFang SC", serif';
    ctx.fillStyle = '#321F13';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(ui.t(`秘境怪兽图鉴 (${defeated.length}/${all.length})`), px + 18, py + 16);

    ui.drawGoldButton(ctx, px + pw - 74, py + 12, 58, 30, '返回', { secondary: true, fontSize: 12 });
    hitZones.add('close-bestiary', px + pw - 74, py + 12, 58, 30, () => {
      tap(m);
      m.openCamp();
    });

    const cardH = Math.min(186, (ph - 126) / 2);
    pageItems.forEach((mon, idx) => {
      const cx = px + 16;
      const cy = py + 54 + idx * (cardH + 12);
      const cw = pw - 32;
      const unlocked = defeated.indexOf(mon.id) !== -1;

      ui.roundRectPath(ctx, cx, cy, cw, cardH, 15);
      ctx.fillStyle = unlocked ? '#FFF7DC' : '#EAE0CE';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = unlocked ? '#6B4423' : '#A69580';
      ctx.stroke();

      // 左侧手绘小卡立绘框
      const artW = 92;
      ui.roundRectPath(ctx, cx + 10, cy + 12, artW, cardH - 24, 12);
      ctx.fillStyle = unlocked ? '#F5E4BE' : '#DCD1BD';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#9C7E58';
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha = unlocked ? 1 : 0.25;
      ctx.translate(cx + 10 + artW * 0.5, cy + cardH * 0.5);
      ctx.scale(0.62, 0.62);
      m.settleBoss.setAppearance(mon.id, mon.name);
      m.settleBoss.x = 0;
      m.settleBoss.y = 0;
      m.settleBoss.render(ctx);
      ctx.restore();

      // 右侧名称、简介与弱点提示
      const tx = cx + artW + 20;
      const tw = cw - artW - 30;
      ctx.font = '900 14.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = unlocked ? '#321F13' : '#7E6D5A';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(unlocked ? mon.name : ui.t('未知秘境怪兽'), tx, cy + 12);

      ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = unlocked ? '#8B5B2C' : '#9A8873';
      ctx.fillText(unlocked ? mon.title : '在闯关中击败后收录', tx, cy + 32);

      ui.drawWrappedText(ctx, unlocked ? mon.desc : ui.t('击败对应秘境中的守卫即可点亮这张手绘小卡。'), tx, cy + 50, tw, 15, {
        font: '700 11px "Songti SC", "PingFang SC", serif',
        color: unlocked ? '#4B311D' : '#8C7A66',
        maxLines: 2
      });

      const weakY = cy + 86;
      ui.roundRectPath(ctx, tx, weakY, tw, 46, 8);
      ctx.fillStyle = unlocked ? 'rgba(236, 248, 255, 0.92)' : 'rgba(220, 212, 198, 0.7)';
      ctx.fill();
      ui.drawWrappedText(ctx, mon.weaknessTip || ui.t(campCfg.getMonsterWeaknessTip(mon.id)), tx + 6, weakY + 5, tw - 12, 14, {
        font: '800 10px "Songti SC", "PingFang SC", serif',
        color: '#254C66',
        maxLines: 3
      });

      if (unlocked) {
        ui.drawGoldButton(ctx, tx + tw - 96, cy + cardH - 36, 96, 26, '封印前故事 >', { fontSize: 10.5, r: 10 });
        hitZones.add(`bestiary-story-${mon.id}`, cx, cy, cw, cardH, () => {
          if (audio) audio.playTap();
          m.settleBoss.setAppearance(mon.id, mon.name);
          m.bestiaryStoryId = mon.id;
          m.bestiaryStoryPage = 0;
        });
      } else {
        hitZones.add(`bestiary-locked-${mon.id}`, cx, cy, cw, cardH, () => {
          if (audio) audio.playTap();
          m.app.showToast('击败该秘境守卫后可解锁「封印前故事」');
        });
      }
    });

    // 底部翻页栏
    const botY = py + ph - 50;
    ui.drawGoldButton(ctx, px + 18, botY, 84, 34, '上一页', { secondary: true, fontSize: 12 });
    hitZones.add('bestiary-prev', px + 18, botY, 84, 34, () => {
      tap(m);
      m.bestiaryPage = Math.max(0, page - 1);
    });

    ctx.font = '900 12.5px "Songti SC", "PingFang SC", serif';
    ctx.fillStyle = '#4B311D';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`第 ${page + 1} / ${totalPages} 页`, W * 0.5, botY + 17);

    ui.drawGoldButton(ctx, px + pw - 102, botY, 84, 34, '下一页', { secondary: true, fontSize: 12 });
    hitZones.add('bestiary-next', px + pw - 102, botY, 84, 34, () => {
      tap(m);
      m.bestiaryPage = Math.min(totalPages - 1, page + 1);
    });
  }

  const exported = { renderCamp, renderBestiary };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.campHome = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
