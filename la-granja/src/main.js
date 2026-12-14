import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene.js';
import { FarmScene } from './scenes/FarmScene.js';
import { UIScene } from './scenes/UIScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#7BB661',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  input: {
    activePointers: 3,
  },
  render: {
    antialias: true,
    roundPixels: true,
    powerPreference: 'low-power',
  },
  scene: [BootScene, FarmScene, UIScene],
};

// Iniciar juego Phaser 3
new Phaser.Game(config);

// Registrar Service Worker para PWA offline y pantalla completa en Android
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
