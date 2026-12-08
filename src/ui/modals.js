/**
 * 绘本古卷弹层系统：
 * 1. CreatorModal: 《入学缔约古卷》—— 实时渲染动态呼吸眨眼的图2小女孩（默认）与图1小男孩，支持微信原生键盘输入名讳
 * 2. NotebookModal: 《魔导错题手札》—— 学科筛选、滑动翻阅错题解析、火漆封印、发起错题讨伐战
 * 3. CampModal: 《魔导学徒营地》—— 实时骨骼角色展示、一键切换男女形象、阶位经验、三科掌握度与 6 枚火漆勋章墙
 * 4. SettlementModal: 《试炼通关结算古卷》—— 小法师欢呼跳跃动画、三星木雕星章、晋升与勋章奖励
 */
(function () {
  const mods = (typeof globalThis !== 'undefined' && globalThis.FLA_MODULES) || {};
  const bridge = mods.bridge || require('../platform/bridge');
  const ui = mods.storybookUi || require('../ui/storybookUi');
  const { MagePuppetRig } = mods.actors || require('../actors/magePuppet');

  class StorybookModals {
    constructor(app) {
      this.app = app;
      this.activeModal = null; // null | 'creator' | 'notebook' | 'camp' | 'settlement'

      // 缔约弹窗草稿与两个实时骨骼预览角色
      this.draftGender = 'girl';
      this.draftNickname = '星露';
      this.draftAgeTier = 'junior';
      this.previewGirl = new MagePuppetRig('girl');
      this.previewGirl.scale = 0.34;
      this.previewBoy = new MagePuppetRig('boy');
      this.previewBoy.scale = 0.34;

      // 营地与结算骨骼预览角色
      this.campMage = new MagePuppetRig('girl');
      this.campMage.scale = 0.38;
      this.settleMage = new MagePuppetRig('girl');
      this.settleMage.scale = 0.4;

      // 错题手札筛选与分页/滚动
      this.nbSubject = 'all';
      this.nbPage = 0;

      // 结算数据
      this.settlementData = null;
    }

    openCreator() {
      const p = this.app.storage.loadProfile();
      this.draftGender = p.gender || 'girl';
      this.draftNickname = p.nickname || '星露';
      this.draftAgeTier = p.ageTier || 'junior';
      this.activeModal = 'creator';
    }

    openNotebook() {
      this.nbSubject = 'all';
      this.nbPage = 0;
      this.activeModal = 'notebook';
    }

    openCamp() {
      const p = this.app.storage.loadProfile();
      this.campMage.setGender(p.gender);
      this.activeModal = 'camp';
    }

    openSettlement(payload) {
      const p = this.app.storage.loadProfile();
      this.settleMage.setGender(p.gender);
      this.settleMage.playWin();
      this.settlementData = payload;
      this.activeModal = 'settlement';
    }

    close() {
      this.activeModal = null;
    }

    update(dt) {
      if (!this.activeModal) return;
      if (this.activeModal === 'creator') {
        this.previewGirl.update(dt, null);
        this.previewBoy.update(dt, null);
      } else if (this.activeModal === 'camp') {
        this.campMage.update(dt, null);
      } else if (this.activeModal === 'settlement') {
        this.settleMage.update(dt, this.app.vfx);
      }
    }

    render(ctx, hitZones) {
      if (!this.activeModal) return false;
      const W = this.app.runtime.width;
      const H = this.app.runtime.height;

      // 半透明暖墨遮罩（拦截底层点击）
      ctx.save();
      ctx.fillStyle = 'rgba(26, 16, 9, 0.68)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      hitZones.add('modal-backdrop', 0, 0, W, H, () => {});

      if (this.activeModal === 'creator') {
        this._renderCreator(ctx, hitZones, W, H);
      } else if (this.activeModal === 'notebook') {
        this._renderNotebook(ctx, hitZones, W, H);
      } else if (this.activeModal === 'camp') {
        this._renderCamp(ctx, hitZones, W, H);
      } else if (this.activeModal === 'settlement') {
        this._renderSettlement(ctx, hitZones, W, H);
      }
      return true;
    }

    _renderCreator(ctx, hitZones, W, H) {
      const { storage, audio } = this.app;
      const pw = W - 32;
      const ph = 472;
      const px = 16;
      const py = Math.max(24, (H - ph) * 0.5);

      ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);

      ctx.font = '900 18px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#321F13';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('魔导学堂 · 入学缔约古卷', W * 0.5, py + 18);

      ctx.font = '700 12px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#6E543C';
      ctx.fillText('选择你的小法师形象与试炼境界（默认小女孩）', W * 0.5, py + 43);

      // 男女小法师动态骨骼立绘卡片
      const cardW = (pw - 36) * 0.5;
      const cardH = 192;
      const cardY = py + 68;

      storage.GENDERS.forEach((g, idx) => {
        const cx = px + 14 + idx * (cardW + 8);
        const active = this.draftGender === g.id;

        ctx.save();
        if (active) {
          ctx.shadowColor = 'rgba(246, 198, 72, 0.85)';
          ctx.shadowBlur = 14;
        }
        ui.roundRectPath(ctx, cx, cardY, cardW, cardH, 14);
        ctx.fillStyle = active ? '#FFF7DC' : '#F4E6CA';
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = active ? 2.8 : 2;
        ctx.strokeStyle = active ? '#382417' : '#9B7852';
        ctx.stroke();
        ctx.restore();

        const rig = g.id === 'boy' ? this.previewBoy : this.previewGirl;
        rig.x = cx + cardW * 0.5 + 4;
        rig.y = cardY + 124;
        rig.render(ctx);

        ctx.font = '900 13px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#321F13';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`${g.shortLabel} · ${g.label}`, cx + cardW * 0.5, cardY + 134);

        ui.drawWrappedText(ctx, g.desc, cx + cardW * 0.5, cardY + 154, cardW - 14, 14, {
          font: '700 10.5px "Songti SC", "PingFang SC", serif',
          color: '#6B523B',
          align: 'center',
          maxLines: 2
        });

        hitZones.add(`pick-gender-${g.id}`, cx, cardY, cardW, cardH, () => {
          const prevDef = storage.getGenderMeta(this.draftGender).defaultName;
          const nextDef = g.defaultName;
          if (!this.draftNickname || this.draftNickname === prevDef) {
            this.draftNickname = nextDef;
          }
          this.draftGender = g.id;
          rig.playCast();
          if (audio) audio.playTap();
        });
      });

      // 学徒名讳点击输入栏
      const nameY = cardY + cardH + 14;
      ui.roundRectPath(ctx, px + 14, nameY, pw - 28, 42, 11);
      ctx.fillStyle = '#FFFDF7';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#4A3120';
      ctx.stroke();

      ctx.font = '900 12.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#5A3D26';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('学徒名讳', px + 26, nameY + 21);

      ctx.font = '900 15px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#2E1B0E';
      ctx.fillText(this.draftNickname || '星露', px + 94, nameY + 21);

      ctx.font = '700 11px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#8C6C4E';
      ctx.textAlign = 'right';
      ctx.fillText('点击修改', px + pw - 26, nameY + 21);

      hitZones.add('edit-nickname', px + 14, nameY, pw - 28, 42, () => {
        if (audio) audio.playTap();
        bridge.promptNickname(this.draftNickname, 8, (val) => {
          this.draftNickname = val;
        });
      });

      // 分龄试炼境界选择
      const ageY = nameY + 54;
      const pillW = (pw - 28 - 12) / 3;
      storage.AGE_TIERS.forEach((t, i) => {
        const ax = px + 14 + i * (pillW + 6);
        const on = this.draftAgeTier === t.id;
        ui.roundRectPath(ctx, ax, ageY, pillW, 42, 10);
        ctx.fillStyle = on ? '#7A512D' : '#EAD8B7';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = on ? '#382417' : '#8E6A45';
        ctx.stroke();

        ctx.font = '900 12px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = on ? '#FFF6E3' : '#4E3723';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(t.label, ax + pillW * 0.5, ageY + 7);
        ctx.font = '700 10px "Songti SC", "PingFang SC", serif';
        ctx.fillText(t.badge, ax + pillW * 0.5, ageY + 23);

        hitZones.add(`draft-age-${t.id}`, ax, ageY, pillW, 42, () => {
          this.draftAgeTier = t.id;
          if (audio) audio.playTap();
        });
      });

      // 缔结契约按钮
      const btnY = ageY + 56;
      ui.drawGoldButton(ctx, px + 14, btnY, pw - 28, 46, '缔结契约 · 踏入奇幻大陆', {
        fontSize: 15,
        pressed: hitZones.isPressed('confirm-creator')
      });
      hitZones.add('confirm-creator', px + 14, btnY, pw - 28, 46, () => {
        storage.completeCharacterCreation({
          gender: this.draftGender,
          nickname: this.draftNickname,
          ageTier: this.draftAgeTier
        });
        this.app.worldScene.mage.setGender(this.draftGender);
        this.app.worldScene.mage.playWin();
        if (audio) {
          audio.playCreate();
          audio.playBgm('world');
        }
        this.close();
        this.app.showToast(`欢迎踏入大陆，${this.draftNickname}！`);
      });
    }

    _renderNotebook(ctx, hitZones, W, H) {
      const { storage, audio } = this.app;
      const profile = storage.loadProfile();
      const pw = W - 24;
      const ph = Math.min(610, H - 48);
      const px = 12;
      const py = (H - ph) * 0.5;

      ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);

      ctx.font = '900 18px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#321F13';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('魔导错题手札', px + 18, py + 16);

      ui.drawGoldButton(ctx, px + pw - 74, py + 12, 58, 30, '关闭', {
        secondary: true,
        fontSize: 12,
        pressed: hitZones.isPressed('close-nb')
      });
      hitZones.add('close-nb', px + pw - 74, py + 12, 58, 30, () => {
        if (audio) audio.playTap();
        this.close();
      });

      // 学科筛选签
      const tabs = [
        { id: 'all', label: '全部' },
        { id: 'english', label: '语灵' },
        { id: 'math', label: '数理' },
        { id: 'general', label: '文史' }
      ];
      const tw = (pw - 36 - 18) / 4;
      tabs.forEach((t, i) => {
        const tx = px + 18 + i * (tw + 6);
        const on = this.nbSubject === t.id;
        ui.roundRectPath(ctx, tx, py + 50, tw, 30, 9);
        ctx.fillStyle = on ? '#7A512D' : '#EAD8B7';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#3B2516';
        ctx.stroke();

        ctx.font = '800 12px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = on ? '#FFF7E5' : '#4E3723';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.label, tx + tw * 0.5, py + 65);

        hitZones.add(`nb-tab-${t.id}`, tx, py + 50, tw, 30, () => {
          this.nbSubject = t.id;
          this.nbPage = 0;
          if (audio) audio.playTap();
        });
      });

      const list = profile.mistakes.filter(
        (m) => this.nbSubject === 'all' || m.subject === this.nbSubject
      );

      if (list.length === 0) {
        ctx.font = '800 14px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#6E543C';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('当前分卷清澈无暇，没有待净化的迷雾错题！', W * 0.5, py + ph * 0.5);
        return;
      }

      const pageSize = 3;
      const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
      if (this.nbPage >= totalPages) this.nbPage = totalPages - 1;
      const pageItems = list.slice(this.nbPage * pageSize, (this.nbPage + 1) * pageSize);

      let cy = py + 92;
      for (const item of pageItems) {
        const cardH = 122;
        ui.roundRectPath(ctx, px + 16, cy, pw - 32, cardH, 13);
        ctx.fillStyle = '#FFFDF8';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#8C6A46';
        ctx.stroke();

        ui.drawWrappedText(ctx, item.stem || item.prompt || '秘境题目', px + 26, cy + 10, pw - 118, 17, {
          font: '900 13px "Songti SC", "PingFang SC", serif',
          color: '#321F13',
          maxLines: 2
        });

        ctx.font = '800 12px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#2F6E41';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`正解：${item.answerText || ''}`, px + 26, cy + 48);

        ui.drawWrappedText(ctx, `解析：${item.explain || item.explanation || '熟记规律即可破障'}`, px + 26, cy + 68, pw - 52, 15, {
          font: '700 11px "Songti SC", "PingFang SC", serif',
          color: '#6E543C',
          maxLines: 3
        });

        // 火漆封印移除按钮
        ui.drawGoldButton(ctx, px + pw - 86, cy + 10, 60, 28, '封印', {
          secondary: true,
          fontSize: 11.5,
          pressed: hitZones.isPressed(`seal-${item.id}`)
        });
        hitZones.add(`seal-${item.id}`, px + pw - 86, cy + 10, 60, 28, () => {
          storage.removeMistake(item.id);
          if (audio) audio.playMatch();
          this.app.showToast('已施加火漆封印！');
        });

        cy += cardH + 10;
      }

      // 分页与发起错题讨伐战
      const botY = py + ph - 54;
      if (totalPages > 1) {
        ui.drawGoldButton(ctx, px + 16, botY, 64, 38, '上一页', {
          secondary: true,
          fontSize: 12
        });
        hitZones.add('nb-prev', px + 16, botY, 64, 38, () => {
          this.nbPage = Math.max(0, this.nbPage - 1);
          if (audio) audio.playTap();
        });

        ui.drawGoldButton(ctx, px + 86, botY, 64, 38, '下一页', {
          secondary: true,
          fontSize: 12
        });
        hitZones.add('nb-next', px + 86, botY, 64, 38, () => {
          this.nbPage = Math.min(totalPages - 1, this.nbPage + 1);
          if (audio) audio.playTap();
        });
      }

      const battleBtnX = totalPages > 1 ? px + 158 : px + 16;
      const battleBtnW = pw - (battleBtnX - px) - 16;
      ui.drawGoldButton(ctx, battleBtnX, botY, battleBtnW, 38, `讨伐错题 (${list.length})`, {
        fontSize: 13.5,
        pressed: hitZones.isPressed('nb-battle')
      });
      hitZones.add('nb-battle', battleBtnX, botY, battleBtnW, 38, () => {
        this.close();
        this.app.startTrial('quiz', { subject: this.nbSubject, reviewOnly: true });
      });
    }

    _renderCamp(ctx, hitZones, W, H) {
      const { storage, audio } = this.app;
      const profile = storage.loadProfile();
      const rank = storage.getRankInfo(profile.xp);
      const pw = W - 24;
      const ph = Math.min(590, H - 48);
      const px = 12;
      const py = (H - ph) * 0.5;

      ui.drawParchmentPanel(ctx, px, py, pw, ph, 20);

      ctx.font = '900 18px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#321F13';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('魔导学徒营地', px + 18, py + 16);

      ui.drawGoldButton(ctx, px + pw - 74, py + 12, 58, 30, '关闭', {
        secondary: true,
        fontSize: 12
      });
      hitZones.add('close-camp', px + pw - 74, py + 12, 58, 30, () => {
        if (audio) audio.playTap();
        this.close();
      });

      // 顶部角色骨骼立绘与信息卡
      ui.drawWoodPlaque(ctx, px + 16, py + 52, pw - 32, 132, 15);
      this.campMage.x = px + 68;
      this.campMage.y = py + 172;
      this.campMage.render(ctx);

      ctx.font = '900 16px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFF8E8';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`${profile.nickname} · Lv.${rank.level}`, px + 124, py + 66);

      const totalCorrect =
        ((profile.subjectStats.english && profile.subjectStats.english.correct) || 0) +
        ((profile.subjectStats.math && profile.subjectStats.math.correct) || 0) +
        ((profile.subjectStats.general && profile.subjectStats.general.correct) || 0);
      ctx.font = '800 12px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#F7DFB2';
      ctx.fillText(`${rank.title}  |  连续修行 ${profile.streakDays} 天`, px + 124, py + 90);
      ctx.fillText(`累计答对 ${totalCorrect} 题  |  总经验 ${profile.xp} XP`, px + 124, py + 110);

      // 一键切换男女形象按钮
      const otherGender = profile.gender === 'boy' ? 'girl' : 'boy';
      const switchLabel = profile.gender === 'boy' ? '切换为小女孩' : '切换为小男孩';
      ui.drawGoldButton(ctx, px + 124, py + 136, 134, 34, switchLabel, {
        fontSize: 12
      });
      hitZones.add('camp-switch-gender', px + 124, py + 136, 134, 34, () => {
        storage.setGender(otherGender);
        this.campMage.setGender(otherGender);
        this.campMage.playCast();
        this.app.worldScene.mage.setGender(otherGender);
        if (this.app.regionScene) this.app.regionScene.mage.setGender(otherGender);
        if (audio) audio.playCreate();
        this.app.showToast('已切换小法师形象！');
      });

      // 三科掌握度
      const subjects = [
        { key: 'english', label: '语灵真言（英语）', col: '#8E62C7' },
        { key: 'math', label: '数理符文（数学）', col: '#3B9FB3' },
        { key: 'general', label: '云梦博物（语文百科）', col: '#4E9A5B' }
      ];
      let sy = py + 198;
      for (const s of subjects) {
        const st = profile.subjectStats[s.key] || { correct: 0, answered: 0 };
        const pct = st.answered > 0 ? Math.round((st.correct / st.answered) * 100) : 0;
        ctx.font = '800 12px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = '#382314';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`${s.label}：答对 ${st.correct} 题 (${pct}%)`, px + 20, sy);

        ui.roundRectPath(ctx, px + 20, sy + 18, pw - 40, 10, 5);
        ctx.fillStyle = '#E3D1B2';
        ctx.fill();
        if (pct > 0) {
          ui.roundRectPath(ctx, px + 20, sy + 18, Math.max(10, ((pw - 40) * pct) / 100), 10, 5);
          ctx.fillStyle = s.col;
          ctx.fill();
        }
        sy += 38;
      }

      // 6 枚火漆荣誉勋章墙
      ctx.font = '900 13.5px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#321F13';
      ctx.fillText('秘境荣誉勋章墙', px + 20, sy + 4);

      const badgeW = (pw - 44) / 3;
      const badgeY = sy + 26;
      storage.ACHIEVEMENTS.forEach((ach, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const bx = px + 16 + col * (badgeW + 6);
        const by = badgeY + row * 68;
        const unlockedList = profile.unlockedAchievements || [];
        const unlocked = unlockedList.indexOf(ach.id) !== -1;

        ui.roundRectPath(ctx, bx, by, badgeW, 60, 10);
        ctx.fillStyle = unlocked ? '#FFF5D6' : '#E7DAC2';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = unlocked ? '#4A3120' : '#A68E72';
        ctx.stroke();

        ui.drawIcon(ctx, `assets/ui/${ach.iconKey}.png`, bx + 8, by + 10, 22, 22);
        ctx.font = '900 11px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = unlocked ? '#382314' : '#8A755D';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(ach.title, bx + 33, by + 12);

        ctx.font = '700 9.5px "Songti SC", "PingFang SC", serif';
        ctx.fillStyle = unlocked ? '#7A542E' : '#9B8770';
        ctx.fillText(unlocked ? '已授予' : '未解锁', bx + 33, by + 29);
      });

      // 重铸档案按钮
      const rstY = py + ph - 46;
      ui.drawGoldButton(ctx, px + 16, rstY, 118, 32, '重铸学习档案', {
        secondary: true,
        fontSize: 11.5
      });
      hitZones.add('camp-reset', px + 16, rstY, 118, 32, () => {
        storage.resetProfile();
        this.close();
        this.app.openCreatorModal();
        this.app.showToast('档案已重铸');
      });

      ui.drawGoldButton(ctx, px + pw - 144, rstY, 128, 32, '修改名讳与境界', {
        fontSize: 11.5
      });
      hitZones.add('camp-edit', px + pw - 144, rstY, 128, 32, () => {
        this.openCreator();
      });
    }

    _renderSettlement(ctx, hitZones, W, H) {
      const data = this.settlementData;
      if (!data) return;
      const pw = W - 36;
      const ph = 420;
      const px = 18;
      const py = (H - ph) * 0.5;

      ui.drawParchmentPanel(ctx, px, py, pw, ph, 22);

      ctx.font = '900 20px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#321F13';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(data.title || '试炼圆满完成！', W * 0.5, py + 18);

      // 三枚木雕星辉
      for (let i = 0; i < 3; i++) {
        const starPath = i < data.stars ? 'assets/ui/star-wood-on.png' : 'assets/ui/star-wood-off.png';
        ui.drawIcon(ctx, starPath, W * 0.5 - 62 + i * 44, py + 48, 36, 36);
      }

      // 动态欢呼跳跃小法师
      this.settleMage.x = W * 0.5 + 4;
      this.settleMage.y = py + 214;
      this.settleMage.render(ctx);

      // 战果统计木匾
      ui.drawWoodPlaque(ctx, px + 18, py + 226, pw - 36, 86, 13);
      ctx.font = '900 14px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFF8E8';
      ctx.textAlign = 'center';
      ctx.fillText(
        `试炼得分 ${data.score}  |  答对 ${data.correctCount} 题  |  最高连击 ${data.maxCombo}`,
        W * 0.5,
        py + 244
      );

      const res = data.settlement || { earnedXp: 0, earnedCoins: 0 };
      const xpGain = res.earnedXp !== undefined ? res.earnedXp : (res.xpGain || 0);
      const coinsGain = res.earnedCoins !== undefined ? res.earnedCoins : (res.coinsGain || 0);
      ctx.font = '800 13px "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = '#FFE38E';
      ctx.fillText(
        `奖励：+${xpGain} 魔导资历 XP   +${coinsGain} 魔力水晶`,
        W * 0.5,
        py + 270
      );

      if (res.newlyUnlockedStage) {
        ctx.fillStyle = '#A8F5B8';
        ctx.font = '900 12px "Songti SC", "PingFang SC", serif';
        ctx.fillText(`新关卡已解锁：第 ${res.newlyUnlockedStage} 关已点亮！`, W * 0.5, py + 292);
      } else if (res.rankUp) {
        ctx.fillStyle = '#A8F5B8';
        ctx.font = '900 12px "Songti SC", "PingFang SC", serif';
        ctx.fillText(`晋升新阶位：${res.rankUp.title}！`, W * 0.5, py + 292);
      } else if (res.newlyUnlockedBadges && res.newlyUnlockedBadges.length > 0) {
        ctx.fillStyle = '#A8F5B8';
        ctx.font = '900 12px "Songti SC", "PingFang SC", serif';
        ctx.fillText(`解锁新勋章：${res.newlyUnlockedBadges[0].title}！`, W * 0.5, py + 292);
      }

      // 底部双按钮
      const btnW = (pw - 46) * 0.5;
      const btnY = py + ph - 64;
      const backLabel = data.regionId ? '返回秘境地图' : '返回奇幻大陆';
      ui.drawGoldButton(ctx, px + 18, btnY, btnW, 44, backLabel, {
        secondary: true,
        fontSize: 13.5
      });
      hitZones.add('settle-home', px + 18, btnY, btnW, 44, () => {
        if (this.app.audio) this.app.audio.playTap();
        this.close();
        if (data.regionId) {
          this.app.openRegionMap(data.regionId, {
            focusStage: res.newlyUnlockedStage || data.stageIndex || 1,
            walkFromStage: data.stageIndex || 1
          });
        } else {
          this.app.switchScene('world');
        }
      });

      const canNext = Boolean(data.onNextStage && data.stars >= 1);
      const rightLabel = canNext ? '挑战下一关' : '再次挑战试炼';
      ui.drawGoldButton(ctx, px + 28 + btnW, btnY, btnW, 44, rightLabel, {
        fontSize: 13.5
      });
      hitZones.add('settle-replay', px + 28 + btnW, btnY, btnW, 44, () => {
        if (this.app.audio) this.app.audio.playTap();
        const nextFn = canNext ? data.onNextStage : data.onReplay;
        this.close();
        if (nextFn) nextFn();
      });
    }
  }

  const exported = { StorybookModals };
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.modals = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
