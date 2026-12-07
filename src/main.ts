import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './game/config.js';
import { initGameState } from './game/gameState.js';
import { ArcheryScene } from './scenes/ArcheryScene.js';
import { BootScene } from './scenes/BootScene.js';
import { BossDuelScene } from './scenes/BossDuelScene.js';
import { CalligraphyScene } from './scenes/CalligraphyScene.js';
import { CujuScene } from './scenes/CujuScene.js';
import { DragonGateEndingScene } from './scenes/DragonGateEndingScene.js';
import { DragonGateQuizScene } from './scenes/DragonGateQuizScene.js';
import { HudScene } from './scenes/HudScene.js';
import { IslandScene } from './scenes/IslandScene.js';
import { KongziJourneyScene } from './scenes/KongziJourneyScene.js';
import { LiRitualScene } from './scenes/LiRitualScene.js';
import { MathAbacusScene } from './scenes/MathAbacusScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { MountTaiScene } from './scenes/MountTaiScene.js';
import { YuChariotScene } from './scenes/YuChariotScene.js';
import { YueMusicScene } from './scenes/YueMusicScene.js';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#0f2d34',
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  render: {
    pixelArt: true,
    antialias: false,
    antialiasGL: false,
    roundPixels: true,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [
    BootScene,
    MenuScene,
    IslandScene,
    HudScene,
    ArcheryScene,
    LiRitualScene,
    MountTaiScene,
    YuChariotScene,
    YueMusicScene,
    KongziJourneyScene,
    CujuScene,
    CalligraphyScene,
    MathAbacusScene,
    DragonGateQuizScene,
    BossDuelScene,
    DragonGateEndingScene,
  ],
};

const game = new Phaser.Game(config);
initGameState(game);
