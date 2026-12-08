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
require('./utils/storage');
require('./utils/stageCampaign');
require('./utils/audioManager');
require('./utils/gameEngine');

require('./src/platform/bridge');
require('./src/core/cameraAndVfx');
require('./src/actors/rigManifest');
require('./src/actors/magePuppet');
require('./src/ui/storybookUi');
require('./src/ui/modals');
require('./src/scenes/worldMapScene');
require('./src/scenes/regionMapScene');
require('./src/scenes/inkBattleScene');
require('./src/scenes/astrolabeMatchScene');
require('./src/scenes/alchemyWorkshopScene');
const { GameApp } = require('./src/core/gameApp');

const app = new GameApp({ assetPrefix: '' });
app.start();
