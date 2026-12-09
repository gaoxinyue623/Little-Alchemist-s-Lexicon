# 小法师炼词记 (Little Alchemist's Lexicon)

<p align="center"><img src="assets/logo/app-logo-512.png" width="200" alt="小法师炼词记"></p>

吉卜力水墨山水手绘绘本风的 **60fps 微信小游戏 + H5 网页双端同源** 多学科边玩边学游戏，面向 6~15 岁儿童，覆盖英语、数学、语文文史、生活百科、自然科学五大领域。

- 游戏玩法与世界观详见：[游戏介绍 docs/GAME_GUIDE.md](docs/GAME_GUIDE.md)
- 版本：2.0.0　|　零第三方依赖，仅需 Node.js

## 核心特性

- **单一 2D Canvas 引擎双端输出**：一套源码同时产出微信小游戏 (`dist-wxgame/`) 与独立 H5 站点 (`dist-h5/`)。
- **原画拆件骨骼小法师 (`MagePuppetRig`)**：小女孩（默认）/小男孩两套形象，支持呼吸、眨眼、吊坠物理摆动、寻路小跑、挥杖施法、受挫与欢呼等动作。
- **全景山水大世界地图**：手势拖拽、缩放、视差云雾，点击路标后小法师沿山径跑动前往。
- **六大秘境 60 关战役**：每秘境 10 关递进，含中章与终极守关 Boss。
- **三大试炼玩法**：水墨吟唱战（答题对战）、星盘共鸣阵（配对）、树屋炼金台（拖拽拼词）。
- **分龄题库**：6-8 / 9-11 / 12-15 岁三档难度，静态精选题库 + 数学动态出题。
- **成长系统**：阶位、勋章、怪兽图鉴、商店道具、错题手札、每日体力与护眼时长。

## 快速开始

环境要求：Node.js 14+（无需 `npm install`）。

```bash
# 启动 H5 本地预览服务器（默认 http://localhost:5173，可用 PORT 环境变量修改）
npm run h5

# 一键构建双端产物
npm run build          # 同时构建 dist-wxgame/ 与 dist-h5/
npm run build:wxgame   # 仅构建微信小游戏
npm run build:h5       # 仅构建 H5

# 资源预处理（图片/图标/音频等）
npm run prepare:assets

# 双端无头仿真与包体校验
npm test
```

### 在微信开发者工具中运行

1. 打开 **微信开发者工具** → 导入项目；
2. 目录选择项目根目录或构建产物 `dist-wxgame/`；
3. 项目类型会自动识别为 **小游戏**（`compileType: "game"`，竖屏），即可运行与真机预览。

### 部署 H5

执行 `npm run build:h5` 后，将 `dist-h5/` 整个目录部署到任意静态服务器即可（入口 `dist-h5/index.html`）。

## 目录结构

```text
Little-Alchemist-s-Lexicon/
├── game.js / game.json        # 微信小游戏入口与配置（按依赖顺序加载所有模块）
├── web/index.html             # H5 开发入口
├── serve-h5.js                # 零依赖本地开发服务器
├── project.config.json        # 微信开发者工具项目配置
├── src/
│   ├── core/
│   │   ├── gameApp.js         # 游戏主控：主循环、场景切换、关卡调度
│   │   └── cameraAndVfx.js    # 镜头、震屏、粒子与特效
│   ├── platform/
│   │   ├── bridge.js          # 微信 / 浏览器平台差异桥接（Canvas、触摸、音频、键盘、存储）
│   │   └── weapp-adapter.js   # 小游戏运行时适配
│   ├── actors/
│   │   ├── magePuppet.js      # 小法师骨骼木偶
│   │   └── rigManifest.js     # 骨骼部件清单
│   ├── scenes/
│   │   ├── worldMapScene.js        # 大世界地图
│   │   ├── regionMapScene.js       # 秘境关卡地图
│   │   ├── inkBattleScene.js       # 水墨吟唱战（选择/判断/填空/Boss）
│   │   ├── astrolabeMatchScene.js  # 星盘共鸣阵（配对）
│   │   └── alchemyWorkshopScene.js # 树屋炼金台（拼词排序）
│   └── ui/
│       ├── storybookUi.js     # 绘本风 UI 组件
│       └── modals.js          # 缔约 / 手札 / 营地 / 结算 / 商店等弹层
├── utils/
│   ├── gameEngine.js          # 出题引擎：按学科、年龄、题型抽题去重
│   ├── stageCampaign.js       # 六大秘境 60 关战役配置
│   ├── storage.js             # 玩家档案、分龄、成就、商店、错题本、体力
│   └── audioManager.js        # BGM 与音效管理
├── data/                      # 题库
│   ├── englishBank.js / mathBank.js / generalBank.js
│   ├── richQuestionExpansion.js   # 判断 / 填空等扩展题型
│   ├── megaQuestionBank.js        # 大题库与数学动态生成
│   ├── lifeAndScienceBank.js      # 生活百科与自然科学
│   └── importedCuratedBank.js     # 外部精选导入题库
├── assets/                    # 原画、音频、图标、Logo、骨骼部件、精灵图
├── scripts/                   # 构建、资源处理、校验脚本
├── dist-wxgame/               # 构建产物：微信小游戏
├── dist-h5/                   # 构建产物：H5（已 gitignore）
└── legacy-miniprogram/        # 旧版小程序实现（仅供参考）
```

## 架构说明

```mermaid
flowchart TD
  Entry["game.js / web/index.html"] --> Bridge["platform/bridge 平台桥接"]
  Entry --> App["core/gameApp 主循环与场景管理"]
  App --> World["WorldMapScene 大地图"]
  World --> Region["RegionMapScene 秘境关卡"]
  Region -->|quiz| Battle["InkBattleScene"]
  Region -->|match| Match["AstrolabeMatchScene"]
  Region -->|spell| Spell["AlchemyWorkshopScene"]
  Battle & Match & Spell --> Engine["utils/gameEngine 出题"]
  Engine --> Data["data/* 题库"]
  Battle & Match & Spell --> Storage["utils/storage 档案与结算"]
  Region --> Campaign["utils/stageCampaign 关卡配置"]
```

- **模块加载**：每个模块是自执行函数，同时导出到 `module.exports`（Node / 小游戏）和 `globalThis.FLA_MODULES`（H5），因此无需打包工具即可双端运行。新增模块时需在 `game.js` 与 `web/index.html` 中按依赖顺序加入。
- **场景流转**：`GameApp.switchScene(key, params)` 在 `world / region / quiz / match / spell` 之间切换；关卡的 `mode` 字段决定进入哪个玩法场景。
- **数据持久化**：`storage.js` 自动选择 `wx.setStorageSync`、`localStorage` 或内存兜底，键名 `FUN_LEARN_ARCADE_PROFILE_V1`。

## 扩展指南

### 新增题目

题目统一字段如下（不同题库可能使用 `prompt`/`stem`、`explain`/`explanation` 别名，引擎会自动归一）：

```js
{
  id: 'en_001',
  subject: 'english',        // english | math | general | life | science
  qType: 'choice',           // choice | judge | cloze
  ageTier: 'junior',         // junior | middle | senior
  prompt: 'apple 的中文意思是？',
  subPrompt: '词义小判官 · 初级',  // 可选：题目副标题
  options: ['苹果', '香蕉', '橙子', '葡萄'],
  answerText: '苹果',
  explain: 'apple 意为苹果。'
}
```

将题目加入 `data/` 下对应题库即可，`gameEngine.js` 会按学科、年龄与题型自动抽取并去重。

### 新增 / 调整关卡

编辑 `utils/stageCampaign.js` 中对应秘境的 `stages` 数组，每关可配置 `name`、`mode`（quiz / match / spell）、`questionStyle`（choice / judge / cloze / match / spell / boss_gauntlet）、`count`、`bossType`、`bossName`、`isBoss` 等字段。

## 测试与校验

`npm test` 运行 `scripts/verify-minigame.js`，包含：

1. 全项目 **零 Emoji** 审计（新增的文档与代码中请勿使用 Emoji）；
2. 微信小游戏包体需 **< 4096 KB**，并校验骨骼部件、UI 纹理与音频完整性；
3. 在模拟 `wx.*` 运行时中完整跑通主循环：创建角色、大地图寻路、三大玩法、角色切换等；
4. 在浏览器 VM 沙箱中启动 `web/index.html` 与 `dist-h5/index.html`。

> 提交前请先执行 `npm run build` 再执行 `npm test`，确保产物与源码同步。
