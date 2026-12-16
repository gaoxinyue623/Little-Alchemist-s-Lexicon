/**
 * 结算小剧场渲染 (settlementTheater.js)
 * - 三星：怪兽化作图鉴卡飞入背包 + 星章入包 + 经验条上涨 + 猫头鹰扑翼撒星辉
 * - 一/二星：怪兽变小消散 + 星章入包 + 鼓励语
 * - 失败：怪兽留在薄雾中，展示“最接近正确的一题”、柔和鼓励与复习入口（不提供立即重试）
 * - 时间轴状态由 StorybookModals 维护（_initTheater / _updateTheater / skipSettlementTheater）
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const ui = mods.storybookUi || require('./storybookUi');
  const settleCfg = mods.settlementConfig || require('../../data/settlementConfig');
  const { SETTLEMENT_THEATER } = settleCfg;
  const purifyMod = mods.purifyConfig || require('../../data/purifyConfig');
  const drawTruthShardFn = purifyMod.drawTruthShard;

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }
  function easeOutCubic(p) {
    return 1 - Math.pow(1 - p, 3);
  }
  function easeOutBack(p) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
  }

  function renderSettlement(m, ctx, hitZones, W, H) {
    const data = m.settlementData;
    const th = m.theater;
    if (!data || !th) return;
    const cfg = SETTLEMENT_THEATER;
    const tl = cfg.timeline;
    const tx = cfg.texts;
    const fmt = settleCfg.formatLine;
    const t = th.t;
    const isFail = th.kind === 'fail';
    const res = data.settlement || { earnedXp: 0, earnedCoins: 0 };
    const coinsGain = res.earnedCoins !== undefined ? res.earnedCoins : res.coinsGain || 0;

    const pw = W - 36;
    const ph = Math.min(H - 24, 480);
    const px = 18;
    const py = (H - ph) * 0.5;

    ui.drawParchmentPanel(ctx, px, py, pw, ph, 22);

    // 标题（失败时使用柔和标题，不出现"失败"字样）
    ctx.font = '900 19px "Songti SC", "PingFang SC", serif';
    ctx.fillStyle = '#321F13';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(ui.t(isFail ? tx.failTitle : data.title || '试炼圆满完成！'), W * 0.5, py + 16);

    // ====== 小剧场舞台 ======
    const sx = px + 14;
    const sy = py + 46;
    const sw = pw - 28;
    const sh = 190;
    ctx.save();
    ui.roundRectPath(ctx, sx, sy, sw, sh, 16);
    const bg = ctx.createLinearGradient(0, sy, 0, sy + sh);
    if (isFail) {
      bg.addColorStop(0, '#DCE3E8');
      bg.addColorStop(1, '#B9C7CF');
    } else if (ui.isEggyStyle && ui.isEggyStyle()) {
      bg.addColorStop(0, '#80DCFF');
      bg.addColorStop(0.65, '#CCF4FF');
      bg.addColorStop(1, '#FFF3B0');
    } else {
      bg.addColorStop(0, th.kind === 'three' ? '#FFF1C4' : '#F6E7C2');
      bg.addColorStop(1, '#D9C08E');
    }
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(74, 48, 26, 0.45)';
    ctx.stroke();
    ctx.clip();

    const L = {
      mageX: sx + sw * 0.32,
      mageY: sy + sh - 14,
      bossX: sx + sw * 0.72,
      bossY: sy + sh * 0.5,
      bagX: sx + sw - 36,
      bagY: sy + sh - 26
    };

    // 星章槽（失败时不展示空星，避免挫败感）
    if (!isFail) {
      for (let i = 0; i < 3; i++) {
        const lit = i < th.stars && t >= m._starLandTime(i);
        ui.drawIcon(ctx, lit ? 'assets/ui/star-wood-on.png' : 'assets/ui/star-wood-off.png', W * 0.5 - 44 + i * 30, sy + 8, 26, 26);
      }
    }

    // 怪兽：失败时留在原地轻轻浮动；1-2 星变小消散；3 星 / 图鉴新收录时化作图鉴卡飞入背包
    const boss = m.settleBoss;
    const bp = clamp01((t - tl.bossStart) / (tl.bossEnd - tl.bossStart));
    if (th.bossMode === 'stay') {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.translate(L.bossX, L.bossY);
      ctx.scale(0.7, 0.7);
      boss.x = 0;
      boss.y = 0;
      boss.render(ctx);
      ctx.restore();
      // 柔和薄雾
      const mg = ctx.createRadialGradient(L.bossX, L.bossY, 10, L.bossX, L.bossY, 80);
      mg.addColorStop(0, 'rgba(240, 244, 248, 0.35)');
      mg.addColorStop(1, 'rgba(240, 244, 248, 0)');
      ctx.fillStyle = mg;
      ctx.fillRect(L.bossX - 80, L.bossY - 80, 160, 160);
    } else if (th.bossMode === 'fade') {
      if (bp < 1) {
        ctx.save();
        ctx.globalAlpha = 1 - bp;
        ctx.translate(L.bossX, L.bossY - bp * 20);
        const s = 0.7 * (1 - bp * 0.85);
        ctx.scale(s, s);
        boss.x = 0;
        boss.y = 0;
        boss.render(ctx);
        ctx.restore();
      }
    } else if (bp < 1) {
      // 图鉴卡：缩小发光 -> 化作卡片 -> 抛物线飞入背包
      const shrinkEnd = 0.35;
      const morphEnd = 0.55;
      if (bp < shrinkEnd) {
        const k = bp / shrinkEnd;
        ctx.save();
        const gl = ctx.createRadialGradient(L.bossX, L.bossY, 4, L.bossX, L.bossY, 70);
        gl.addColorStop(0, `rgba(255, 236, 150, ${0.7 * k})`);
        gl.addColorStop(1, 'rgba(255, 236, 150, 0)');
        ctx.fillStyle = gl;
        ctx.fillRect(L.bossX - 70, L.bossY - 70, 140, 140);
        ctx.translate(L.bossX, L.bossY);
        const s = 0.7 * (1 - k * 0.45);
        ctx.scale(s, s);
        boss.x = 0;
        boss.y = 0;
        boss.render(ctx);
        ctx.restore();
      } else {
        let cx = L.bossX;
        let cy = L.bossY;
        let cs = 1;
        let rot = 0;
        if (bp < morphEnd) {
          cs = 0.4 + 0.6 * easeOutBack((bp - shrinkEnd) / (morphEnd - shrinkEnd));
        } else {
          const f = easeOutCubic((bp - morphEnd) / (1 - morphEnd));
          const ctrlX = (L.bossX + L.bagX) * 0.5;
          const ctrlY = Math.min(L.bossY, L.bagY) - 70;
          const inv = 1 - f;
          cx = inv * inv * L.bossX + 2 * inv * f * ctrlX + f * f * L.bagX;
          cy = inv * inv * L.bossY + 2 * inv * f * ctrlY + f * f * (L.bagY - 10);
          cs = 1 - f * 0.7;
          rot = f * 0.9;
        }
        drawBestiaryCard(m, ctx, cx, cy, cs, rot);
      }
    }

    // 背包
    drawSatchel(ctx, L.bagX, L.bagY, th.satchelBounce);
    const landedStars = th.starLanded.filter(Boolean).length;
    if (landedStars > 0) {
      ctx.font = '900 11px "PingFang SC", sans-serif';
      ctx.fillStyle = '#7A4A12';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${landedStars}`, L.bagX, L.bagY - 32);
    }

    // 小法师（成功欢呼跳跃 / 失败先后仰再站起）
    m.settleMage.x = L.mageX;
    m.settleMage.y = L.mageY;
    m.settleMage.render(ctx);

    // 星章：在空中弹出后飞入背包
    for (let i = 0; i < th.stars; i++) {
      const popStart = tl.starFirstPop + i * tl.starInterval;
      const flyStart = popStart + tl.starPopDur;
      const landT = flyStart + tl.starFlyDur;
      if (t < popStart || t >= landT) continue;
      const ox = W * 0.5 - 50 + i * 50;
      const oy = sy + 74;
      let x = ox;
      let y = oy;
      let s = 1;
      if (t < flyStart) {
        s = easeOutBack(clamp01((t - popStart) / tl.starPopDur)) * 1.1;
      } else {
        const f = easeOutCubic(clamp01((t - flyStart) / tl.starFlyDur));
        x = ox + (L.bagX - ox) * f;
        y = oy + (L.bagY - 12 - oy) * f - Math.sin(f * Math.PI) * 36;
        s = 1.1 - f * 0.7;
      }
      const sz = 44 * Math.max(0.05, s);
      ui.drawIcon(ctx, 'assets/ui/star-wood-on.png', x - sz * 0.5, y - sz * 0.5, sz, sz);
    }

    // 三星：猫头鹰飞入，在小法师头顶扑翼
    if (th.kind === 'three' && t >= tl.owlStart) {
      const p = easeOutCubic(clamp01((t - tl.owlStart) / 0.6));
      const fromX = sx - 30;
      const fromY = sy + 10;
      const toX = L.mageX + 56 + Math.sin(t * 2.2) * 10;
      const toY = sy + 52 + Math.sin(t * 3.4) * 5;
      L.owlX = fromX + (toX - fromX) * p;
      L.owlY = fromY + (toY - fromY) * p;
      ctx.save();
      ctx.translate(L.owlX, L.owlY);
      ctx.scale(0.62, 0.62);
      m.settleOwl.x = 0;
      m.settleOwl.y = 0;
      m.settleOwl.render(ctx);
      ctx.restore();
    }

    m.theaterVfx.render(ctx);
    ctx.restore();
    m.theaterLayout = L;

    // 图鉴收录提示
    if (th.bossMode === 'card' && data.bestiaryNew && t >= tl.bossEnd) {
      ctx.save();
      ctx.globalAlpha = clamp01((t - tl.bossEnd) / 0.3);
      ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#7A4A12';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(ui.t(fmt(tx.bestiaryCard, { boss: ui.t(data.bossName || m.settleBoss.name) })), sx + sw - 8, sy + sh - 18);
      ctx.restore();
    }

    // ====== 舞台下方信息区 ======
    let y0 = sy + sh + 10;
    const contentW = pw - 40;

    if (isFail && data.nearMiss) {
      // 最接近正确的一题
      const nm = data.nearMiss;
      const a = easeOutCubic(clamp01((t - tl.failNearMissIn) / 0.45));
      if (a > 0) {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(0, (1 - a) * 14);
        const cardH = 94;
        ui.drawWoodPlaque(ctx, px + 16, y0, pw - 32, cardH, 12, { dark: true });
        ctx.font = '900 11px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#FFE38E';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(tx.nearMissTitle, px + 28, y0 + 8);
        ui.drawWrappedText(ctx, nm.prompt, px + 28, y0 + 24, contentW - 24, 15, {
          font: '800 11.5px "Songti SC", "PingFang SC", serif',
          color: '#FFF6E3',
          maxLines: 2
        });
        ui.drawWrappedText(ctx, fmt(tx.nearMissAnswer, { answer: nm.answer }), px + 28, y0 + 55, contentW - 24, 15, {
          font: '900 11.5px "Songti SC", "PingFang SC", serif',
          color: '#A8F5B8',
          maxLines: 1
        });
        if (nm.detail) {
          ui.drawWrappedText(ctx, nm.detail, px + 28, y0 + 74, contentW - 24, 13, {
            font: '700 10px "PingFang SC", sans-serif',
            color: 'rgba(255, 246, 227, 0.78)',
            maxLines: 1
          });
        }
        ctx.restore();
      }
      y0 += 102;
    }

    // 鼓励语（净化小远征连续净化达标时改为猫头鹰鼓励）
    const exp = data.expedition || null;
    const owlLine = exp && exp.owl ? exp.owl.line : '';
    const lineText = ui.t(owlLine ? `猫头鹰：${owlLine}` : th.line);
    const lineIn = isFail ? tl.failLineIn : tl.lineFadeIn;
    if (t >= lineIn && lineText) {
      ctx.save();
      ctx.globalAlpha = clamp01((t - lineIn) / 0.4);
      ui.drawWrappedText(ctx, lineText, W * 0.5, y0, contentW, 18, {
        font: '900 13.5px "Songti SC", "PingFang SC", serif',
        color: isFail ? '#3D4A56' : '#5A3418',
        maxLines: 2,
        align: 'center'
      });
      ctx.restore();
    }
    y0 += isFail ? 28 : 40;

    // 经验条上涨（晋升时跨线清零续涨）；净化小远征不发经验，改为展示真言碎片
    if (exp) {
      const sp = clamp01((t - tl.xpStart) / 0.6);
      const shown = Math.round(exp.shards * sp);
      for (let i = 0; i < Math.max(1, exp.shards); i++) {
        const lit = i < shown;
        const sx = W * 0.5 - (Math.max(1, exp.shards) - 1) * 14 + i * 28;
        ctx.save();
        ctx.globalAlpha = lit ? 1 : 0.25;
        drawTruthShardFn(ctx, sx, y0 + 12, 10, lit ? '#FFE07A' : '#D8C8A8');
        ctx.restore();
      }
      y0 += 32;
    } else {
    const animXp = m._theaterXpAt(t);
    const rk = m.app.storage.getRankInfo(animXp);
    const barX = px + 22;
    const barW = pw - 44;
    ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
    ctx.fillStyle = '#4A3020';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${ui.t(tx.xpLabel)} · ${rk.title}`, barX, y0 + 12);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8A5A1E';
    ctx.fillText(`+${Math.round(animXp - th.xpPrev)} XP`, barX + barW, y0 + 12);
    ui.roundRectPath(ctx, barX, y0 + 16, barW, 10, 5);
    ctx.fillStyle = '#4A2E18';
    ctx.fill();
    const fillW = Math.max(6, barW * (rk.progressPercent / 100));
    ui.roundRectPath(ctx, barX, y0 + 16, fillW, 10, 5);
    ctx.fillStyle = th.rankUpFired ? '#FFD45E' : '#7FD6A0';
    ctx.fill();
    y0 += 32;
    if (th.rankUpFired && res.rankUp) {
      ctx.font = '900 11.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#B8741A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(ui.t(fmt(tx.rankUp, { title: res.rankUp.title })), W * 0.5, y0);
      y0 += 18;
    }
    }

    // 战果统计
    if (!isFail && t >= tl.statsFadeIn) {
      ctx.save();
      ctx.globalAlpha = clamp01((t - tl.statsFadeIn) / 0.4);
      ctx.font = '800 11px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#4A3020';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      if (exp) {
        ctx.fillText(ui.t(`净化 ${exp.purified} 只迷雾小精灵  ·  真言碎片 +${exp.shards}`), W * 0.5, y0);
      } else {
        ctx.fillText(ui.t(`得分 ${data.score}  ·  答对 ${data.correctCount}  ·  最高连击 ${data.maxCombo}  ·  +${coinsGain} 水晶`), W * 0.5, y0);
      }
      let extra = '';
      if (exp) {
        const parts = [];
        if (exp.ticket) parts.push('装扮试穿券 +1');
        if (exp.storyPage) parts.push(`解锁图鉴故事页 第${exp.storyPage}页`);
        extra = parts.join('  ·  ');
      } else if (res.newlyUnlockedStage) {
        extra = th.storyUnlock
          ? `${fmt(tx.newStage, { n: res.newlyUnlockedStage })}  ·  ${th.storyUnlock}`
          : fmt(tx.newStage, { n: res.newlyUnlockedStage });
      } else if (th.storyUnlock) {
        extra = `成长痕迹：${th.storyUnlock}`;
      } else if (res.newlyUnlockedBadges && res.newlyUnlockedBadges.length > 0) {
        extra = fmt(tx.newBadge, { title: res.newlyUnlockedBadges[0].title });
      }
      if (extra) {
        ctx.fillStyle = '#3F8A55';
        ctx.font = '900 11px "Songti SC", "PingFang SC", serif';
        ctx.fillText(ui.t(extra), W * 0.5, y0 + 17);
      }
      if (th.nextPreview) {
        ctx.fillStyle = '#7A4A12';
        ctx.font = '800 10.5px "Songti SC", "PingFang SC", serif';
        ctx.fillText(ui.t(th.nextPreview).slice(0, 28), W * 0.5, y0 + (extra ? 33 : 17));
      }
      ctx.restore();
    }

    // 跳过提示与全屏跳过热区（按钮后添加，优先级更高）
    const playing = t < th.dur;
    if (playing) {
      ctx.save();
      ctx.globalAlpha = 0.45 + Math.sin(t * 5) * 0.2;
      ctx.font = '700 10px "PingFang SC", sans-serif';
      ctx.fillStyle = '#5A4632';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(tx.skipHint, W * 0.5, py + ph - 66);
      ctx.restore();
    }
    hitZones.add('settle-skip', 0, 0, W, H, () => {
      if (m.skipSettlementTheater() && m.app.audio) m.app.audio.playTap();
    });

    // 底部双按钮
    const btnW = (pw - 46) * 0.5;
    const btnY = py + ph - 60;
    const backLabel = data.regionId ? tx.btnHomeRegion : tx.btnHomeWorld;
    const goHome = () => {
      m.close();
      if (data.regionId) {
        m.app.openRegionMap(data.regionId, {
          focusStage: res.newlyUnlockedStage || data.stageIndex || 1,
          walkFromStage: data.stageIndex || 1
        });
      } else {
        m.app.switchScene('world');
      }
    };
    ui.drawGoldButton(ctx, px + 18, btnY, btnW, 44, backLabel, { secondary: true, fontSize: 13.5 });
    hitZones.add('settle-home', px + 18, btnY, btnW, 44, () => {
      if (m.app.audio) m.app.audio.playTap();
      goHome();
    });

    const rbx = px + 28 + btnW;
    if (isFail) {
      // 失败：只提供复习入口（错题手札免体力），不提供"立即重试"，避免连续重试
      const pulse = t >= tl.failReviewPulse ? 1 + Math.sin(t * 4) * 0.03 : 1;
      ctx.save();
      ctx.translate(rbx + btnW * 0.5, btnY + 22);
      ctx.scale(pulse, pulse);
      ui.drawGoldButton(ctx, -btnW * 0.5, -22, btnW, 44, tx.btnReview, { fontSize: 13.5 });
      ctx.restore();
      hitZones.add('settle-review', rbx, btnY, btnW, 44, () => {
        if (m.app.audio) m.app.audio.playTap();
        goHome();
        m.openNotebook();
      });
    } else {
      const canNext = Boolean(data.onNextStage && data.stars >= 1);
      ui.drawGoldButton(ctx, rbx, btnY, btnW, 44, canNext ? tx.btnNext : tx.btnReplay, { fontSize: 13.5 });
      hitZones.add('settle-replay', rbx, btnY, btnW, 44, () => {
        if (m.app.audio) m.app.audio.playTap();
        const nextFn = canNext ? data.onNextStage : data.onReplay;
        m.close();
        if (nextFn) nextFn();
      });
    }
  }

  function drawSatchel(ctx, x, y, bounce) {
    const s = 1 + bounce * 0.22;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, 2 - s);
    ctx.strokeStyle = '#3B2210';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -14, 13, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ui.roundRectPath(ctx, -20, -14, 40, 30, 8);
    ctx.fillStyle = '#9A6332';
    ctx.fill();
    ctx.stroke();
    ui.roundRectPath(ctx, -20, -14, 40, 13, 6);
    ctx.fillStyle = '#B87A42';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFE07A';
    ctx.beginPath();
    ctx.arc(0, -2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBestiaryCard(m, ctx, x, y, scale, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ui.roundRectPath(ctx, -30, -40, 60, 80, 8);
    ctx.fillStyle = '#FFF4D6';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#C8922E';
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.rect(-26, -36, 52, 54);
    ctx.clip();
    ctx.translate(0, -9);
    ctx.scale(0.34, 0.34);
    m.settleBoss.x = 0;
    m.settleBoss.y = 0;
    m.settleBoss.render(ctx);
    ctx.restore();
    ctx.font = '900 8.5px "Songti SC", "PingFang SC", serif';
    ctx.fillStyle = '#5A3418';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(m.settleBoss.name || '').slice(0, 6), 0, 29);
    ctx.restore();
  }

  const exported = { renderSettlement, drawSatchel, drawBestiaryCard };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.settlementTheater = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
