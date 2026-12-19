import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene.js';
import { FarmScene } from './scenes/FarmScene.js';
import { UIScene } from './scenes/UIScene.js';
import { IS_SMART_TV } from './config/gameConfig.js';

const getViewportSize = () => {
  const vv = window.visualViewport;
  return {
    w: Math.max(1, Math.round(vv ? vv.width : window.innerWidth)),
    h: Math.max(1, Math.round(vv ? vv.height : window.innerHeight)),
  };
};

const initialSize = getViewportSize();

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#7BB661',
  scale: IS_SMART_TV
    ? {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 960,
        height: 540,
      }
    : {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: initialSize.w,
        height: initialSize.h,
      },
  input: {
    activePointers: IS_SMART_TV ? 1 : 3,
    gamepad: true,
  },
  render: {
    antialias: !IS_SMART_TV,
    roundPixels: true,
    powerPreference: 'low-power',
  },
  scene: [BootScene, FarmScene, UIScene],
};

// Iniciar juego Phaser 3
const game = new Phaser.Game(config);

if (IS_SMART_TV) {
  // En Smart TV (LG webOS), mantener el foco en el juego para que el Magic Remote no pierda las flechas
  const keepFocusOnGame = () => {
    try {
      window.focus();
      const canvas = document.querySelector('#game-container canvas');
      if (canvas) {
        if (!canvas.hasAttribute('tabindex')) canvas.setAttribute('tabindex', '0');
        canvas.focus({ preventScroll: true });
      }
    } catch (_) {}
  };
  window.addEventListener('load', () => setTimeout(keepFocusOnGame, 120));
  window.addEventListener('blur', () => setTimeout(keepFocusOnGame, 60));
  document.addEventListener('pointerdown', keepFocusOnGame, true);
} else {
  // Sincronizar tamaño real al girar el teléfono o cambiar pantalla completa (evita imagen estirada)
  const syncViewportSize = () => {
    if (!game || !game.scale) return;
    const { w, h } = getViewportSize();
    if (game.scale.width !== w || game.scale.height !== h) {
      game.scale.resize(w, h);
    }
  };

  const scheduleSettleResize = () => {
    syncViewportSize();
    setTimeout(syncViewportSize, 80);
    setTimeout(syncViewportSize, 220);
    setTimeout(syncViewportSize, 450);
  };

  window.addEventListener('resize', syncViewportSize);
  window.addEventListener('orientationchange', scheduleSettleResize);
  document.addEventListener('fullscreenchange', scheduleSettleResize);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', scheduleSettleResize);
  }
}

// Registrar Service Worker para PWA offline y pantalla completa en Android
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
