/**
 * 《魔导错题手札》—— 迷雾小精灵净化 (purifyNotebook.js)
 * - 错题按学科显示不同颜色的迷雾小精灵；保留学科筛选、翻阅正解与解析
 * - 「净化小远征」：3 题一轮，只从错题出题，免体力
 * - 真言碎片 5 枚兑换帽饰 / 魔杖光效；装扮试穿券当天试穿；图鉴故事页阅读
 * - 连续净化 3 天：猫头鹰送一句鼓励
 * 视图：list（小精灵列表） / wardrobe（衣橱） / story（图鉴故事页）
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const ui = mods.storybookUi || require('./storybookUi');
  const purifyMod = mods.purifyConfig || require('../../data/purifyConfig');
  const { PURIFY, subjectColor, drawMistSprite, drawTruthShard, formatLine } = purifyMod;
  const TX = PURIFY.texts;

  function tap(m) {
    if (m.app.audio) m.app.audio.playTap();
  }

  function drawChip(ctx, x, y, w, h, label, opts = {}) {
    ui.roundRectPath(ctx, x, y, w, h, h * 0.5);
    ctx.fillStyle = opts.bg || 'rgba(110, 74, 43, 0.92)';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#3B2516';
    ctx.stroke();
    ctx.font = opts.font || '900 11px "Songti SC", "PingFang SC", serif';
    ctx.fillStyle = opts.color || '#FFF6E3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ui.t(label), x + w * 0.5 + (opts.offsetX || 0), y + h * 0.5 + 0.5);
  }

  function renderHeader(m, ctx, hitZones, px, py, pw, title) {
    ctx.font = '900 17px "Songti SC", "PingFang SC", serif';
    ctx.fillStyle = '#321F13';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(ui.t(title), px + 18, py + 16);
    ui.drawGoldButton(ctx, px + pw - 74, py + 12, 58, 30, '关闭', { secondary: true, fontSize: 12 });
    hitZones.add('close-nb', px + pw - 74, py + 12, 58, 30, () => {
      tap(m);
      m.close();
    });
  }

  function renderResourceRow(m, ctx, hitZones, px, py, pw, ps) {
    const y = py + 48;
    let x = px + 16;
    // 真言碎片
    const shardW = 112;
    drawChip(ctx, x, y, shardW, 26, formatLine(TX.shardChip, { n: ps.truthShards, cost: PURIFY.shardCost }), { offsetX: 8 });
    drawTruthShard(ctx, x + 14, y + 13, 8);
    x += shardW + 6;
    const tkW = 66;
    drawChip(ctx, x, y, tkW, 26, formatLine(TX.tickets, { n: ps.tryOnTickets }), { bg: 'rgba(86, 66, 140, 0.9)' });
    x += tkW + 6;
    const wdW = 56;
    ui.drawGoldButton(ctx, x, y - 1, wdW, 28, TX.wardrobe, { fontSize: 11.5, r: 12 });
    hitZones.add('nb-wardrobe', x, y - 1, wdW, 28, () => {
      tap(m);
      m.nbView = 'wardrobe';
    });
    x += wdW + 6;
    const stW = Math.max(80, px + pw - 16 - x);
    ui.drawGoldButton(ctx, x, y - 1, stW, 28, formatLine(TX.stories, { n: ps.storyPages, total: PURIFY.stories.length }), {
      secondary: true,
      fontSize: 11,
      r: 12
    });
    hitZones.add('nb-stories', x, y - 1, stW, 28, () => {
      tap(m);
      m.nbView = 'story';
      m.nbStoryIdx = Math.max(0, Math.min(PURIFY.stories.length - 1, (ps.storyPages || 1) - 1));
    });
  }

  function renderList(m, ctx, hitZones, W, H, px, py, pw, ph, profile, ps) {
    const { storage, audio } = m.app;
    const t = m.nbTime || 0;

    // 学科筛选签（自适应 8 大领域，紧凑清晰）
    const tabs = PURIFY.tabs;
    const gap = tabs.length >= 8 ? 3.5 : 5;
    const tw = (pw - 32 - gap * (tabs.length - 1)) / tabs.length;
    tabs.forEach((tb, i) => {
      const tx = px + 16 + i * (tw + gap);
      const on = m.nbSubject === tb.id;
      ui.roundRectPath(ctx, tx, py + 84, tw, 28, 8);
      ctx.fillStyle = on ? '#7A512D' : '#EAD8B7';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#3B2516';
      ctx.stroke();
      if (tb.id !== 'all') {
        ctx.fillStyle = subjectColor(tb.id).mid;
        ctx.beginPath();
        if (tw < 42) {
          ctx.arc(tx + tw * 0.5, py + 88.5, 2.4, 0, Math.PI * 2);
        } else {
          ctx.arc(tx + 8, py + 98, 3.5, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      ctx.font = tw < 42 ? '800 10px "Songti SC", "PingFang SC", serif' : '800 11px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = on ? '#FFF7E5' : '#4E3723';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tb.label, tx + tw * 0.5 + (tb.id !== 'all' && tw >= 42 ? 3 : 0), py + (tw < 42 && tb.id !== 'all' ? 100.5 : 98.5));
      hitZones.add(`nb-tab-${tb.id}`, tx, py + 84, tw, 28, () => {
        m.nbSubject = tb.id;
        m.nbPage = 0;
        tap(m);
      });
    });

    // 连续净化 3 天：猫头鹰鼓励
    let listY = py + 120;
    const owl = storage.getOwlPurifyEncouragement();
    if (owl) {
      ui.roundRectPath(ctx, px + 16, listY, pw - 32, 36, 12);
      ctx.fillStyle = 'rgba(236, 248, 255, 0.95)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#2E5A78';
      ctx.stroke();
      const hop = Math.abs(Math.sin(t * 3)) * 2;
      ui.drawIcon(ctx, 'assets/sprites/owl-scholar.png', px + 20, listY + 2 - hop, 38, 32);
      ui.drawWrappedText(ctx, owl.line, px + 64, listY + 4, pw - 92, 14, {
        font: '800 11px "Songti SC", "PingFang SC", serif',
        color: '#1E3A52',
        maxLines: 2
      });
      listY += 42;
    }

    const list = profile.mistakes.filter((x) => m.nbSubject === 'all' || x.subject === m.nbSubject);
    if (list.length === 0) {
      ctx.font = '800 13px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#6E543C';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ui.t(TX.empty), W * 0.5, listY + 120);
      drawTruthShard(ctx, W * 0.5, listY + 80, 14);
      return;
    }

    const pageSize = 3;
    const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    if (m.nbPage >= totalPages) m.nbPage = totalPages - 1;
    const pageItems = list.slice(m.nbPage * pageSize, (m.nbPage + 1) * pageSize);

    let cy = listY;
    const cardH = 104;
    for (const item of pageItems) {
      const c = subjectColor(item.subject);
      ui.roundRectPath(ctx, px + 16, cy, pw - 32, cardH, 13);
      ctx.fillStyle = '#FFFDF8';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.body;
      ctx.stroke();

      // 学科迷雾小精灵
      drawMistSprite(ctx, px + 48, cy + 42, 22, item.subject, t);
      ctx.font = '800 9px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = c.line;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(ui.t(c.name), px + 48, cy + 74);
      if ((item.wrongCount || 1) > 1) {
        ctx.fillStyle = '#A0522D';
        ctx.fillText(`${ui.isEggyStyle && ui.isEggyStyle() ? '错' : '迷雾'} x${item.wrongCount}`, px + 48, cy + 86);
      }

      const textX = px + 84;
      const textW = pw - 32 - 84 - 54;
      ui.drawWrappedText(ctx, item.stem || item.prompt || '秘境题目', textX, cy + 9, textW, 16, {
        font: '900 12.5px "Songti SC", "PingFang SC", serif',
        color: '#321F13',
        maxLines: 2
      });
      ui.drawWrappedText(ctx, `${ui.isEggyStyle && ui.isEggyStyle() ? '正确答案' : '正解'}：${item.answerText || ''}`, textX, cy + 43, pw - 32 - 84 - 14, 15, {
        font: '800 11.5px "Songti SC", "PingFang SC", serif',
        color: '#2F6E41',
        maxLines: 1
      });
      ui.drawWrappedText(ctx, `解析：${item.explain || item.explanation || '熟记规律即可破障'}`, textX, cy + 61, pw - 32 - 84 - 14, 14, {
        font: '700 11px "Songti SC", "PingFang SC", serif',
        color: '#6E543C',
        maxLines: 2
      });

      // 主动放走（不获得碎片）
      const rbx = px + pw - 16 - 50;
      ui.drawGoldButton(ctx, rbx, cy + 8, 44, 24, TX.release, { secondary: true, fontSize: 10.5, r: 10 });
      hitZones.add(`seal-${item.id}`, rbx, cy + 8, 44, 24, () => {
        storage.removeMistake(item.id);
        if (audio) audio.playTap();
        m.app.showToast(TX.releaseToast);
      });
      cy += cardH + 8;
    }

    // 分页 + 净化小远征
    const botY = py + ph - 52;
    let btnX = px + 16;
    if (totalPages > 1) {
      ui.drawGoldButton(ctx, btnX, botY, 54, 38, '上页', { secondary: true, fontSize: 12 });
      hitZones.add('nb-prev', btnX, botY, 54, 38, () => {
        m.nbPage = Math.max(0, m.nbPage - 1);
        tap(m);
      });
      ui.drawGoldButton(ctx, btnX + 58, botY, 54, 38, '下页', { secondary: true, fontSize: 12 });
      hitZones.add('nb-next', btnX + 58, botY, 54, 38, () => {
        m.nbPage = Math.min(totalPages - 1, m.nbPage + 1);
        tap(m);
      });
      ctx.font = '800 10px "PingFang SC", sans-serif';
      ctx.fillStyle = '#6E543C';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${m.nbPage + 1}/${totalPages}`, btnX + 56, botY - 2);
      btnX += 120;
    }
    const expW = px + pw - 16 - btnX;
    const label = `${formatLine(TX.expedition, { n: PURIFY.roundSize })} (${list.length})`;
    ui.drawGoldButton(ctx, btnX, botY, expW, 38, label, { fontSize: expW < 200 ? 11 : 12.5 });
    hitZones.add('nb-battle', btnX, botY, expW, 38, () => {
      tap(m);
      const ok = m.app.startPurifyExpedition(m.nbSubject);
      if (ok && m.activeModal === 'notebook') m.close();
    });
  }

  function renderWardrobe(m, ctx, hitZones, W, H, px, py, pw, ph, ps) {
    const { storage } = m.app;
    const eq = storage.getEquippedCosmetics();

    // 实时试衣：骨骼小法师预览
    const mage = m.campMage;
    mage.x = W * 0.5;
    mage.y = py + 206;
    ui.roundRectPath(ctx, px + 16, py + 84, pw - 32, 132, 14);
    ctx.fillStyle = 'rgba(255, 246, 222, 0.9)';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#8C6A46';
    ctx.stroke();
    mage.render(ctx);
    if (eq.tryOnId) {
      ctx.font = '800 10px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#5A4690';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      const it = PURIFY.cosmetics.find((c) => c.id === eq.tryOnId);
      ctx.fillText(`${TX.trying}：${it ? it.name : ''}`, px + pw - 26, py + 92);
    }

    const cols = 2;
    const gap = 10;
    const cw = (pw - 32 - gap) / cols;
    const chh = 92;
    PURIFY.cosmetics.forEach((item, i) => {
      const cx = px + 16 + (i % cols) * (cw + gap);
      const cy = py + 226 + Math.floor(i / cols) * (chh + 8);
      const owned = ps.unlockedCosmetics.indexOf(item.id) !== -1;
      const equipped = eq[item.slot] === item.id;
      ui.roundRectPath(ctx, cx, cy, cw, chh, 12);
      ctx.fillStyle = equipped ? '#FFF3C8' : '#FFFDF8';
      ctx.fill();
      ctx.lineWidth = equipped ? 2.6 : 1.6;
      ctx.strokeStyle = equipped ? '#C8922E' : '#8C6A46';
      ctx.stroke();

      // 预览图标：帽饰色块 / 杖辉光晕
      const ix = cx + 26;
      const iy = cy + 28;
      if (item.slot === 'staff') {
        const g = ctx.createRadialGradient(ix, iy, 2, ix, iy, 18);
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(0.5, item.color);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ix, iy, 18, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(ix, iy);
        ctx.scale(0.6, 0.6);
        mage._drawHatOrnament(ctx, item.id, 0, 0);
        ctx.restore();
      }
      ctx.font = '900 12px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#321F13';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(item.name, cx + 52, cy + 12);
      ctx.font = '700 9.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#6E543C';
      ctx.fillText(item.slot === 'hat' ? '帽饰' : '魔杖光效', cx + 52, cy + 30);

      const by = cy + chh - 32;
      if (owned) {
        const lbl = equipped ? TX.unequip : TX.equip;
        ui.drawGoldButton(ctx, cx + 10, by, cw - 20, 26, lbl, { secondary: equipped, fontSize: 11, r: 10 });
        hitZones.add(`wd-equip-${item.id}`, cx + 10, by, cw - 20, 26, () => {
          tap(m);
          storage.equipCosmetic(item.id);
        });
      } else {
        const bw = (cw - 26) * 0.5;
        ui.drawGoldButton(ctx, cx + 10, by, bw, 26, formatLine(TX.redeem, { cost: PURIFY.shardCost }), { fontSize: 9.5, r: 10 });
        hitZones.add(`wd-redeem-${item.id}`, cx + 10, by, bw, 26, () => {
          const res = storage.redeemCosmetic(item.id);
          if (m.app.audio) res.ok ? m.app.audio.playMatch() : m.app.audio.playTap();
          m.app.showToast(res.msg, 2);
        });
        ui.drawGoldButton(ctx, cx + 16 + bw, by, bw, 26, equipped ? TX.trying : TX.tryOn, { secondary: true, fontSize: 9.5, r: 10 });
        hitZones.add(`wd-tryon-${item.id}`, cx + 16 + bw, by, bw, 26, () => {
          if (equipped) return;
          const res = storage.useTryOnTicket(item.id);
          tap(m);
          m.app.showToast(res.msg, 2);
        });
      }
    });

    renderBackButton(m, ctx, hitZones, W, py, ph);
  }

  function renderStory(m, ctx, hitZones, W, H, px, py, pw, ph, ps) {
    const total = PURIFY.stories.length;
    const idx = Math.max(0, Math.min(total - 1, m.nbStoryIdx || 0));
    const unlocked = idx < ps.storyPages;
    const story = PURIFY.stories[idx];
    const t = m.nbTime || 0;

    ui.roundRectPath(ctx, px + 16, py + 84, pw - 32, ph - 150, 14);
    ctx.fillStyle = 'rgba(255, 250, 236, 0.95)';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#8C6A46';
    ctx.stroke();

    ctx.font = '900 10.5px "PingFang SC", sans-serif';
    ctx.fillStyle = '#8C6A46';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`图鉴故事页 ${idx + 1}/${total}`, W * 0.5, py + 96);

    const subjects = ['default', 'english', 'math', 'general', 'life', 'science', 'default'];
    drawMistSprite(ctx, W * 0.5, py + 160, 34, subjects[idx] || 'default', t, { alpha: unlocked ? 1 : 0.25 });

    if (unlocked) {
      ctx.font = '900 16px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#321F13';
      ctx.fillText(story.title, W * 0.5, py + 214);
      ui.drawWrappedText(ctx, story.text, px + 34, py + 246, pw - 68, 20, {
        font: '700 12.5px "Songti SC", "PingFang SC", serif',
        color: '#4A3020',
        maxLines: 8
      });
    } else {
      ctx.font = '800 13px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#8C7A66';
      ctx.fillText(formatLine(TX.storyLocked, { n: (idx + 1) * PURIFY.storyEvery }), W * 0.5, py + 226);
    }

    const by = py + ph - 104;
    ui.drawGoldButton(ctx, px + 26, by, 70, 32, '上一页', { secondary: true, fontSize: 11.5 });
    hitZones.add('story-prev', px + 26, by, 70, 32, () => {
      tap(m);
      m.nbStoryIdx = Math.max(0, idx - 1);
    });
    ui.drawGoldButton(ctx, px + pw - 96, by, 70, 32, '下一页', { secondary: true, fontSize: 11.5 });
    hitZones.add('story-next', px + pw - 96, by, 70, 32, () => {
      tap(m);
      m.nbStoryIdx = Math.min(total - 1, idx + 1);
    });

    renderBackButton(m, ctx, hitZones, W, py, ph);
  }

  function renderBackButton(m, ctx, hitZones, W, py, ph) {
    const bw = 140;
    const by = py + ph - 52;
    ui.drawGoldButton(ctx, W * 0.5 - bw * 0.5, by, bw, 38, TX.back, { fontSize: 13 });
    hitZones.add('nb-back', W * 0.5 - bw * 0.5, by, bw, 38, () => {
      tap(m);
      m.nbView = 'list';
    });
  }

  function renderNotebook(m, ctx, hitZones, W, H) {
    const { storage } = m.app;
    const profile = storage.loadProfile();
    const ps = profile.purify;
    const pw = W - 24;
    const ph = Math.min(620, H - 40);
    const px = 12;
    const py = (H - ph) * 0.5;
    ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);

    const view = m.nbView || 'list';
    const title = view === 'wardrobe' ? '真言衣橱' : view === 'story' ? '迷雾图鉴故事' : TX.title;
    renderHeader(m, ctx, hitZones, px, py, pw, title);
    renderResourceRow(m, ctx, hitZones, px, py, pw, ps);

    if (view === 'wardrobe') renderWardrobe(m, ctx, hitZones, W, H, px, py, pw, ph, ps);
    else if (view === 'story') renderStory(m, ctx, hitZones, W, H, px, py, pw, ph, ps);
    else renderList(m, ctx, hitZones, W, H, px, py, pw, ph, profile, ps);
  }

  const exported = { renderNotebook };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.purifyNotebook = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
