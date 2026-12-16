/**
 * 微信小游戏主入口 (game.js)
 */
require('./src/platform/weapp-adapter');

require('./data/englishBank');
require('./data/mathBank');
require('./data/generalBank');
require('./data/richQuestionExpansion');
require('./data/megaQuestionBank');
require('./data/lifeAndScienceBank');
require('./data/importedCuratedBank');
require('./data/omniverseExpansionBank');
require('./data/diverseQuestionBank');
require('./data/battleFeedbackConfig');
require('./data/settlementConfig');
require('./data/worldExploreConfig');
require('./data/purifyConfig');
require('./data/bossPhaseConfig');
require('./data/stageEventConfig');
require('./data/campHomeConfig');
require('./data/dailyCommissionConfig');
require('./data/trialFeedbackConfig');
require('./data/stageStoryConfig');
require('./data/voicePackManifest');
require('./data/themeEditionConfig');
require('./utils/storage');
require('./utils/stageCampaign');
require('./utils/gridPuzzles');
require('./utils/mindPuzzles');
require('./utils/audioManager');
require('./utils/gameEngine');

require('./src/platform/bridge');
require('./src/core/cameraAndVfx');
require('./src/actors/rigManifest');
require('./src/actors/magePuppet');
require('./src/ui/storybookUi');
require('./src/ui/eggyWorldArt');
require('./src/ui/settlementTheater');
require('./src/ui/purifyNotebook');
require('./src/ui/campHome');
require('./src/ui/modals');
require('./src/scenes/livingMapFx');
require('./src/scenes/worldExploreLayer');
require('./src/scenes/worldMapScene');
require('./src/scenes/regionMapScene');
require('./src/scenes/inkBattleScene');
require('./src/scenes/astrolabeMatchScene');
require('./src/scenes/alchemyWorkshopScene');
require('./src/scenes/mindTrialScene');
const { GameApp } = require('./src/core/gameApp');

const app = new GameApp({ assetPrefix: '' });
app.start();
