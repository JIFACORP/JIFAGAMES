import Phaser from 'phaser';
import { generateAllTextures } from '../graphics/ProceduralTextures.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    generateAllTextures(this);

    this.scene.start('FarmScene');
    this.scene.launch('UIScene');
  }
}
