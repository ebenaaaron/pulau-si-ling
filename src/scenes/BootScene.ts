import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/config.js';
import { generatePixelArtAssets } from '../game/textures/pixelArtFactory.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BOOT);
  }

  public create(): void {
    generatePixelArtAssets(this);
    this.scene.start(SCENE_KEYS.MENU);
  }
}
