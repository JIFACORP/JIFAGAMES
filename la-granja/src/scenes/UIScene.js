import Phaser from 'phaser';
import { soundManager } from '../audio/SoundManager.js';
import {
  ALBUM_ITEMS,
  COOKING_INGREDIENTS,
  IS_SMART_TV,
  SHOP_ITEMS,
} from '../config/gameConfig.js';

const ACTION_THEME = {
  idle: { fill: 0x99b898, stroke: 0x627d61, icon: 'icon-idle', active: false },
  'open-shop': { fill: 0xff6b81, stroke: 0x992338, icon: 'icon-shop', active: true },
  'open-cooking': { fill: 0xff9f43, stroke: 0x9c450b, icon: 'icon-pot', active: true },
  'toggle-radio': { fill: 0xffd166, stroke: 0x8c5208, icon: 'icon-music', active: true },
  'dig-treasure': { fill: 0xffd447, stroke: 0xa66e0c, icon: 'icon-star', active: true },
  'jump-puddle': { fill: 0x62cc47, stroke: 0x256b1e, icon: 'frog-happy', active: true },
  'catch-gold-butterfly': { fill: 0xffd447, stroke: 0xa66e0c, icon: 'butterfly-gold', active: true },
  'place-honey-trap': { fill: 0xffc22e, stroke: 0x9c620c, icon: 'icon-honey', active: true },
  water: { fill: 0x4dbdf2, stroke: 0x1d709c, icon: 'icon-water', active: true },
  'refill-water': { fill: 0x3fa9f5, stroke: 0x165e8a, icon: 'icon-refill', active: true },
  pickup: { fill: 0xffb84d, stroke: 0x9c5b10, icon: 'icon-pickup', active: true },
  store: { fill: 0x66cc5a, stroke: 0x266e1e, icon: 'icon-store', active: true },
  harvest: { fill: 0xff6b81, stroke: 0x992338, icon: 'icon-harvest', active: true },
  'deposit-harvest': { fill: 0xff6b81, stroke: 0x992338, icon: 'icon-harvest', active: true },
  'pet-animal': { fill: 0xff7aa2, stroke: 0xa8264c, icon: 'icon-pet', active: true },
  'pet-bunny': { fill: 0xff7aa2, stroke: 0xa8264c, icon: 'icon-pet', active: true },
  'catch-bunny': { fill: 0x5d576b, stroke: 0x26242c, icon: 'icon-catch', active: true },
  'take-carrot': { fill: 0xff9f43, stroke: 0x9c450b, icon: 'icon-carrot', active: true },
  'feed-bunny': { fill: 0xff9f43, stroke: 0x9c450b, icon: 'icon-feed', active: true },
  'shake-tree': { fill: 0xf45d48, stroke: 0x8f1919, icon: 'icon-shake', active: true },
  'catch-bug': { fill: 0xffd447, stroke: 0xa66e0c, icon: 'icon-sparkle', active: true },
  'enter-house': { fill: 0xb67b49, stroke: 0x5e3418, icon: 'icon-door', active: true },
  'exit-house': { fill: 0xb67b49, stroke: 0x5e3418, icon: 'icon-door-out', active: true },
  'toggle-lamp': { fill: 0xf4c542, stroke: 0x8c6212, icon: 'icon-lamp', active: true },
  sleep: { fill: 0x7b8cde, stroke: 0x35438a, icon: 'icon-sleep', active: true },
  'take-watermelon': { fill: 0x66cc5a, stroke: 0x1f631d, icon: 'icon-watermelon', active: true },
  'plant-launcher': { fill: 0x58cf48, stroke: 0x1f631d, icon: 'icon-launcher', active: true },
  'boop-zombie': { fill: 0x4dbdf2, stroke: 0x1e5c82, icon: 'icon-sword', active: true },
  fish: { fill: 0x4dbdf2, stroke: 0x1b5e85, icon: 'icon-fish', active: true },
  'pick-watermelon': { fill: 0x66cc5a, stroke: 0x1f631d, icon: 'icon-watermelon', active: true },
  'pick-mushroom': { fill: 0xff6b81, stroke: 0x8f1d2b, icon: 'icon-mushroom', active: true },
};

export class UIScene extends Phaser.Scene {
  constructor() {
    super('UIScene');
    this.hudState = {
      day: 1,
      stars: 0,
      watered: 0,
      waterCharges: 2,
      maxWaterCharges: 2,
      stored: 0,
      animals: 0,
      bedEnabled: false,
      carrying: null,
      inHouse: false,
      weather: 'sunny',
      bunnyStatus: 'wild',
      bunnyHungry: false,
      zombieStatus: 'idle',
      zombiePrepSec: 0,
      zombieRemaining: 0,
      crateStock: 0,
      speedBuff: false,
      rapidFire: false,
      albumCount: 0,
    };
    this.actionType = 'idle';
    this.tvInputMode = IS_SMART_TV;
    this.joyPointerId = null;
    this.joyBasePos = { x: 110, y: 400 };
    this.joyMaxRadius = 46;
    this.activeModal = null;
    this.cookingSelection = [];
  }

  create() {
    this.createTopHud();
    this.createZombieHud();
    this.createJoystick();
    this.createActionButton();
    this.layoutUI();
    if (this.tvInputMode) {
      this.onTvInputMode(true);
    }
    if (IS_SMART_TV && this.orientLockBtn) {
      this.orientLockBtn.setVisible(false);
    }

    const onKeyClose = (e) => {
      if ((e.code === 'Escape' || e.keyCode === 27) && this.activeModal) {
        this.closeActiveModal();
      }
    };
    window.addEventListener('keydown', onKeyClose);

    this.scale.on('resize', this.layoutUI, this);
    this.game.events.on('hud-update', this.onHudUpdate, this);
    this.game.events.on('context-changed', this.onContextChanged, this);
    this.game.events.on('show-star-celebration', this.showStarCelebration, this);
    this.game.events.on('tv-input-mode', this.onTvInputMode, this);
    this.game.events.on('open-shop', this.renderShopModal, this);
    this.game.events.on('open-cooking', this.renderCookingModal, this);
    this.game.events.on('open-album', this.renderAlbumModal, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', onKeyClose);
      this.scale.off('resize', this.layoutUI, this);
      this.game.events.off('hud-update', this.onHudUpdate, this);
      this.game.events.off('context-changed', this.onContextChanged, this);
      this.game.events.off('show-star-celebration', this.showStarCelebration, this);
      this.game.events.off('tv-input-mode', this.onTvInputMode, this);
      this.game.events.off('open-shop', this.renderShopModal, this);
      this.game.events.off('open-cooking', this.renderCookingModal, this);
      this.game.events.off('open-album', this.renderAlbumModal, this);
    });
  }

  onTvInputMode(active) {
    this.tvInputMode = Boolean(active);
    if (this.joyContainer) this.joyContainer.setVisible(!this.tvInputMode);
    if (this.actionContainer) this.actionContainer.setVisible(!this.tvInputMode);
  }

  createTopHud() {
    // 1) Píldora izquierda: Día y Estrellas
    this.leftPill = this.add.container(0, 0).setDepth(100);
    this.leftBg = this.add.graphics();
    this.sunIcon = this.add.image(-58, 0, 'icon-sun').setScale(0.56);
    this.dayText = this.add
      .text(-28, 0, '1', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '25px',
        fontStyle: 'bold',
        color: '#5E3A24',
      })
      .setOrigin(0.5);

    this.starIcon = this.add.image(20, 0, 'icon-star').setScale(0.54);
    this.starText = this.add
      .text(52, 0, '0', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '25px',
        fontStyle: 'bold',
        color: '#8C5208',
      })
      .setOrigin(0.5);

    this.leftBg.fillStyle(0xfff8e6, 0.94);
    this.leftBg.lineStyle(4, 0xd8a85a, 1);
    this.leftBg.fillRoundedRect(-86, -26, 172, 52, 26);
    this.leftBg.strokeRoundedRect(-86, -26, 172, 52, 26);
    this.leftPill.add([this.leftBg, this.sunIcon, this.dayText, this.starIcon, this.starText]);

    // 2) Insignia discreta del Conejo Negro ("Pana") debajo de la píldora izquierda
    this.bunnyBadge = this.add.container(0, 0).setDepth(100);
    const bunnyBg = this.add.graphics();
    bunnyBg.fillStyle(0xfff8e6, 0.94);
    bunnyBg.lineStyle(3.5, 0xd8a85a, 1);
    bunnyBg.fillRoundedRect(-72, -20, 144, 40, 20);
    bunnyBg.strokeRoundedRect(-72, -20, 144, 40, 20);
    this.bunnyBadgeIcon = this.add.image(-46, 0, 'icon-bunny').setScale(0.46);
    this.bunnyNameText = this.add
      .text(0, 0, 'Pana', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#5E3A24',
      })
      .setOrigin(0.5);
    this.bunnyStatusIcon = this.add.image(46, 0, 'icon-check').setScale(0.68).setVisible(false);
    this.bunnyHungryIcon = this.add.image(46, 0, 'icon-carrot').setScale(0.44).setVisible(false);
    this.bunnyWildDot = this.add.circle(46, 0, 7, 0xffb84d).setStrokeStyle(2, 0x9c5b10);
    this.bunnyBadge.add([
      bunnyBg,
      this.bunnyBadgeIcon,
      this.bunnyNameText,
      this.bunnyStatusIcon,
      this.bunnyHungryIcon,
      this.bunnyWildDot,
    ]);

    // 3) Píldora central: 3 misiones diarias + 2 gotitas de agua
    this.centerPill = this.add.container(0, 0).setDepth(100);
    this.centerBg = this.add.graphics();
    this.centerBg.fillStyle(0xfff8e6, 0.94);
    this.centerBg.lineStyle(4, 0xd8a85a, 1);
    this.centerBg.fillRoundedRect(-182, -28, 364, 56, 28);
    this.centerBg.strokeRoundedRect(-182, -28, 364, 56, 28);

    // Misión Regadera (0/4) + gotitas de carga (2 normal / 4 regadera dorada)
    this.canIcon = this.add.image(-146, -4, 'icon-can').setScale(0.56);
    this.drop1 = this.add.image(-152, 17, 'drop-full').setScale(0.62);
    this.drop2 = this.add.image(-138, 17, 'drop-full').setScale(0.62);
    this.drop3 = this.add.image(-124, 17, 'drop-full').setScale(0.62).setVisible(false);
    this.drop4 = this.add.image(-110, 17, 'drop-full').setScale(0.62).setVisible(false);
    this.waterCountText = this.add
      .text(-102, 0, '0/4', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#1E709E',
      })
      .setOrigin(0.5);
    this.waterCheck = this.add.image(-70, -14, 'icon-check').setScale(0.64).setVisible(false);

    // Misión Baúl (0/3)
    this.chestIcon = this.add.image(-24, 0, 'icon-chest').setScale(0.56);
    this.storeCountText = this.add
      .text(20, 0, '0/3', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#8C4E1B',
      })
      .setOrigin(0.5);
    this.storeCheck = this.add.image(50, -14, 'icon-check').setScale(0.64).setVisible(false);

    // Misión Animales (0/2)
    this.animalIcon = this.add.image(96, 0, 'icon-animal').setScale(0.56);
    this.animalCountText = this.add
      .text(140, 0, '0/2', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#A8264C',
      })
      .setOrigin(0.5);
    this.animalCheck = this.add.image(168, -14, 'icon-check').setScale(0.64).setVisible(false);

    this.centerPill.add([
      this.centerBg,
      this.canIcon,
      this.drop1,
      this.drop2,
      this.drop3,
      this.drop4,
      this.waterCountText,
      this.waterCheck,
      this.chestIcon,
      this.storeCountText,
      this.storeCheck,
      this.animalIcon,
      this.animalCountText,
      this.animalCheck,
    ]);

    // Indicador de cama/luna al completar las 3 misiones
    this.bedBadge = this.add.container(0, 0).setDepth(101).setVisible(false);
    const bedBadgeBg = this.add.graphics();
    bedBadgeBg.fillStyle(0x5264b8, 0.95);
    bedBadgeBg.lineStyle(4, 0xffe066, 1);
    bedBadgeBg.fillCircle(0, 0, 24);
    bedBadgeBg.strokeCircle(0, 0, 24);
    const bedBadgeIcon = this.add.image(0, 0, 'icon-moon').setScale(0.62);
    this.bedBadge.add([bedBadgeBg, bedBadgeIcon]);

    this.tweens.add({
      targets: this.bedBadge,
      scaleX: 1.12,
      scaleY: 1.12,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 4) Botones discretos arriba derecha: Sonido, Bloqueo de Orientación, Pantalla Completa y Home
    this.orientationLocked = false;
    try {
      this.orientationLocked = window.localStorage.getItem('granja_lock_orientation') === '1';
    } catch (_) {}

    this.soundBtn = this.makeMiniTopButton('icon-sound-on', () => {
      soundManager.unlock();
      const muted = soundManager.toggleMute();
      this.soundBtn.icon.setTexture(muted ? 'icon-sound-off' : 'icon-sound-on');
    });

    this.albumBtn = this.makeMiniTopButton('icon-album', () => {
      soundManager.unlock();
      this.game.events.emit('open-album-request');
    });

    this.orientLockBtn = this.makeMiniTopButton(
      this.orientationLocked ? 'icon-lock-on' : 'icon-lock-off',
      () => {
        soundManager.unlock();
        this.toggleOrientationLock();
      }
    );

    this.fullscreenBtn = this.makeMiniTopButton('icon-fullscreen', () => {
      soundManager.unlock();
      if (!document.fullscreenElement) {
        document.documentElement
          .requestFullscreen()
          .then(() => {
            if (this.orientationLocked) this.applyOrientationLock();
          })
          .catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });

    this.showHomeBtn = window.location.pathname.includes('/granja');
    if (this.showHomeBtn) {
      this.homeBtn = this.makeMiniTopButton('icon-home', () => {
        if (this.orientationLocked && screen.orientation && screen.orientation.unlock) {
          try {
            screen.orientation.unlock();
          } catch (_) {}
        }
        window.location.href = '../';
      });
    }
  }

  createZombieHud() {
    // Píldora de Noche de Zombies (arriba al centro, debajo de misiones)
    this.zombiePill = this.add.container(0, 0).setDepth(102).setVisible(false);
    const zBg = this.add.graphics();
    zBg.fillStyle(0x2f254f, 0.92);
    zBg.lineStyle(3.5, 0x9be082, 1);
    zBg.fillRoundedRect(-115, -22, 230, 44, 22);
    zBg.strokeRoundedRect(-115, -22, 230, 44, 22);

    this.zombieHudIcon = this.add.image(-82, 0, 'icon-zombie').setScale(0.52);
    this.zombieHudText = this.add
      .text(-34, 0, '20s', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#FFF9EB',
      })
      .setOrigin(0.5);

    this.zombieCrateIcon = this.add.image(34, 0, 'icon-watermelon').setScale(0.48);
    this.zombieCrateText = this.add
      .text(72, 0, '3', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#B8FF57',
      })
      .setOrigin(0.5);

    this.zombiePill.add([
      zBg,
      this.zombieHudIcon,
      this.zombieHudText,
      this.zombieCrateIcon,
      this.zombieCrateText,
    ]);

    // Overlay amigable cuando un zombie llega a la cama (botón grande Reintentar)
    this.retryOverlay = this.add.container(0, 0).setDepth(260).setVisible(false);
    this.retryBackdrop = this.add.rectangle(0, 0, 2000, 1400, 0x162447, 0.65).setInteractive();

    const card = this.add.graphics();
    card.fillStyle(0xfff8e6, 0.98);
    card.lineStyle(5, 0xffd447, 1);
    card.fillRoundedRect(-150, -110, 300, 220, 30);
    card.strokeRoundedRect(-150, -110, 300, 220, 30);

    const sleepyMoon = this.add.image(-54, -58, 'icon-moon').setScale(0.85);
    const sleepyZombie = this.add.image(54, -58, 'icon-zombie').setScale(0.9);
    this.retryPenaltyStar = this.add.image(-20, -14, 'icon-star').setScale(0.5);
    this.retryPenaltyText = this.add
      .text(14, -14, '-2', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#D63838',
      })
      .setOrigin(0.5);

    const retryBtnBg = this.add.circle(0, 48, 44, 0x58cf48).setStrokeStyle(5, 0xffffff);
    const retryIcon = this.add.image(0, 48, 'icon-retry').setScale(0.9);
    const retryHit = this.add.circle(0, 48, 52, 0xffffff, 0.001).setInteractive({ useHandCursor: true });

    retryHit.on('pointerdown', () => {
      soundManager.unlock();
      retryBtnBg.setScale(0.92);
      retryIcon.setScale(0.84);
      this.game.events.emit('retry-zombie-night');
    });
    retryHit.on('pointerup', () => {
      retryBtnBg.setScale(1);
      retryIcon.setScale(0.9);
    });
    retryHit.on('pointerout', () => {
      retryBtnBg.setScale(1);
      retryIcon.setScale(0.9);
    });

    this.retryOverlay.add([
      this.retryBackdrop,
      card,
      sleepyMoon,
      sleepyZombie,
      this.retryPenaltyStar,
      this.retryPenaltyText,
      retryBtnBg,
      retryIcon,
      retryHit,
    ]);
  }

  async applyOrientationLock() {
    if (typeof screen === 'undefined' || !screen.orientation || !screen.orientation.lock) {
      return false;
    }
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen().catch(() => {});
      }
      await screen.orientation.lock('landscape');
      return true;
    } catch (_) {
      return false;
    }
  }

  async toggleOrientationLock() {
    this.orientationLocked = !this.orientationLocked;
    try {
      window.localStorage.setItem('granja_lock_orientation', this.orientationLocked ? '1' : '0');
    } catch (_) {}

    this.orientLockBtn.icon.setTexture(this.orientationLocked ? 'icon-lock-on' : 'icon-lock-off');

    if (this.orientationLocked) {
      const ok = await this.applyOrientationLock();
      this.showMiniToast(ok ? '🔒 Orientación bloqueada' : '🔒 Modo horizontal fijado');
    } else {
      if (typeof screen !== 'undefined' && screen.orientation && screen.orientation.unlock) {
        try {
          screen.orientation.unlock();
        } catch (_) {}
      }
      this.showMiniToast('🔓 Orientación libre');
    }
  }

  showMiniToast(message) {
    const w = this.scale.width || window.innerWidth;
    const h = this.scale.height || window.innerHeight;
    const hudScale = Phaser.Math.Clamp(Math.min(w / 980, h / 540), 0.68, 1.04);
    const toastY = Math.round(78 * hudScale + 12);

    if (this.miniToast) {
      this.miniToast.destroy();
      this.miniToast = null;
    }

    const container = this.add.container(w / 2, toastY).setDepth(210);
    const label = this.add
      .text(0, 0, message, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: `${Math.round(16 * hudScale)}px`,
        fontStyle: 'bold',
        color: '#5E3A24',
      })
      .setOrigin(0.5);

    const padX = 16;
    const boxW = Math.max(150, label.width + padX * 2);
    const boxH = Math.round(32 * hudScale);
    const bg = this.add.graphics();
    bg.fillStyle(0xfff9eb, 0.96);
    bg.lineStyle(3, 0xffd447, 1);
    bg.fillRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, boxH / 2);
    bg.strokeRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, boxH / 2);

    container.add([bg, label]);
    this.miniToast = container;

    this.tweens.add({
      targets: container,
      alpha: 0,
      y: toastY - 8,
      delay: 1300,
      duration: 380,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (this.miniToast === container) this.miniToast = null;
        container.destroy();
      },
    });
  }

  makeMiniTopButton(iconKey, onClick) {
    const container = this.add.container(0, 0).setDepth(100);
    const bg = this.add.graphics();
    bg.fillStyle(0xfff8e6, 0.94);
    bg.lineStyle(3.5, 0xd8a85a, 1);
    bg.fillCircle(0, 0, 24);
    bg.strokeCircle(0, 0, 24);

    const icon = this.add.image(0, 0, iconKey).setScale(0.75);
    const hit = this.add.circle(0, 0, 26, 0xffffff, 0.001).setInteractive({ useHandCursor: true });

    hit.on('pointerdown', () => {
      container.setScale(0.9);
      onClick();
    });
    hit.on('pointerup', () => container.setScale(1));
    hit.on('pointerout', () => container.setScale(1));

    container.add([bg, icon, hit]);
    container.icon = icon;
    return container;
  }

  createJoystick() {
    this.joyContainer = this.add.container(0, 0).setDepth(110);

    this.joyBase = this.add.graphics();
    this.joyBase.fillStyle(0xfff8e6, 0.42);
    this.joyBase.lineStyle(4, 0xffffff, 0.85);
    this.joyBase.fillCircle(0, 0, 62);
    this.joyBase.strokeCircle(0, 0, 62);

    this.joyKnob = this.add.graphics();
    this.joyKnob.fillStyle(0xffd447, 0.94);
    this.joyKnob.lineStyle(4, 0x7a5134, 1);
    this.joyKnob.fillCircle(0, 0, 28);
    this.joyKnob.strokeCircle(0, 0, 28);

    this.joyContainer.add([this.joyBase, this.joyKnob]);

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('pointercancel', this.onPointerUp, this);
  }

  onPointerDown(pointer) {
    soundManager.unlock();
    if (pointer.wasTouch && this.tvInputMode) {
      this.onTvInputMode(false);
      this.game.events.emit('touch-input-mode');
    }
    if (this.activeModal || this.joyPointerId !== null) return;

    const w = this.scale.width || window.innerWidth;
    const h = this.scale.height || window.innerHeight;

    if (pointer.x < w * 0.46 && pointer.y > h * 0.38) {
      this.joyPointerId = pointer.id;
      this.updateJoystickFromPointer(pointer);
    }
  }

  onPointerMove(pointer) {
    if (this.joyPointerId !== pointer.id) return;
    this.updateJoystickFromPointer(pointer);
  }

  onPointerUp(pointer) {
    if (this.joyPointerId !== pointer.id) return;
    this.joyPointerId = null;
    this.joyKnob.setPosition(0, 0);
    this.game.events.emit('joystick-move', { x: 0, y: 0 });
  }

  updateJoystickFromPointer(pointer) {
    const dx = pointer.x - this.joyBasePos.x;
    const dy = pointer.y - this.joyBasePos.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 4) {
      this.joyKnob.setPosition(0, 0);
      this.game.events.emit('joystick-move', { x: 0, y: 0 });
      return;
    }

    const clamped = Math.min(dist, this.joyMaxRadius);
    const nx = dx / dist;
    const ny = dy / dist;

    this.joyKnob.setPosition(nx * clamped, ny * clamped);
    const strength = clamped / this.joyMaxRadius;
    this.game.events.emit('joystick-move', {
      x: nx * strength,
      y: ny * strength,
    });
  }

  createActionButton() {
    this.actionContainer = this.add.container(0, 0).setDepth(115);

    this.actionPulseRing = this.add.circle(0, 0, 62, 0xffe066, 0.35).setVisible(false);
    this.tweens.add({
      targets: this.actionPulseRing,
      scaleX: 1.18,
      scaleY: 1.18,
      alpha: 0.08,
      duration: 620,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.actionBg = this.add.graphics();
    this.actionIcon = this.add.image(0, 0, 'icon-idle').setScale(1.08);
    this.actionHit = this.add.circle(0, 0, 60, 0xffffff, 0.001).setInteractive({ useHandCursor: true });

    this.actionHit.on('pointerdown', () => {
      soundManager.unlock();
      this.actionContainer.setScale(0.9);
      this.game.events.emit('action-pressed');
    });
    this.actionHit.on('pointerup', () => {
      this.actionContainer.setScale(1);
    });
    this.actionHit.on('pointerout', () => {
      this.actionContainer.setScale(1);
    });

    this.actionContainer.add([this.actionPulseRing, this.actionBg, this.actionIcon, this.actionHit]);
    this.redrawActionButton('idle');
  }

  redrawActionButton(type) {
    const theme = ACTION_THEME[type] || ACTION_THEME.idle;
    this.actionBg.clear();
    this.actionBg.fillStyle(0x000000, 0.18);
    this.actionBg.fillCircle(0, 5, 56);
    this.actionBg.fillStyle(theme.fill, theme.active ? 0.98 : 0.78);
    this.actionBg.lineStyle(5, 0xffffff, 1);
    this.actionBg.fillCircle(0, 0, 54);
    this.actionBg.strokeCircle(0, 0, 54);

    this.actionBg.lineStyle(2.5, theme.stroke, 0.9);
    this.actionBg.strokeCircle(0, 0, 48);

    this.actionIcon.setTexture(theme.icon);
    this.actionIcon.setAlpha(theme.active ? 1 : 0.75);
    this.actionPulseRing.setVisible(theme.active);
  }

  onContextChanged({ type }) {
    this.actionType = type || 'idle';
    this.redrawActionButton(this.actionType);
  }

  onHudUpdate(data) {
    this.hudState = { ...this.hudState, ...data };
    this.dayText.setText(`${this.hudState.day}`);
    this.starText.setText(`${this.hudState.stars}`);
    this.waterCountText.setText(`${this.hudState.watered}/4`);
    this.storeCountText.setText(`${this.hudState.stored}/3`);
    this.animalCountText.setText(`${this.hudState.animals}/2`);

    const maxWater = Number(this.hudState.maxWaterCharges) || 2;
    this.drop1.setTexture(this.hudState.waterCharges >= 1 ? 'drop-full' : 'drop-empty');
    this.drop2.setTexture(this.hudState.waterCharges >= 2 ? 'drop-full' : 'drop-empty');
    if (this.drop3) {
      this.drop3.setVisible(maxWater >= 3);
      this.drop3.setTexture(this.hudState.waterCharges >= 3 ? 'drop-full' : 'drop-empty');
    }
    if (this.drop4) {
      this.drop4.setVisible(maxWater >= 4);
      this.drop4.setTexture(this.hudState.waterCharges >= 4 ? 'drop-full' : 'drop-empty');
    }

    this.waterCheck.setVisible(this.hudState.watered >= 4);
    this.storeCheck.setVisible(this.hudState.stored >= 3);
    this.animalCheck.setVisible(this.hudState.animals >= 2);
    this.bedBadge.setVisible(Boolean(this.hudState.bedEnabled));

    const isPet = this.hudState.bunnyStatus === 'pet';
    const isHungry = isPet && Boolean(this.hudState.bunnyHungry);
    this.bunnyWildDot.setVisible(!isPet);
    this.bunnyStatusIcon.setVisible(isPet && !isHungry);
    this.bunnyHungryIcon.setVisible(isHungry);

    const zStatus = this.hudState.zombieStatus || 'idle';
    const showZombiePill = zStatus === 'prep' || zStatus === 'wave';
    if (this.zombiePill) {
      this.zombiePill.setVisible(showZombiePill);
      if (showZombiePill) {
        this.zombieHudText.setText(
          zStatus === 'prep' ? `${this.hudState.zombiePrepSec}s` : `${this.hudState.zombieRemaining}`
        );
        this.zombieCrateText.setText(`${this.hudState.crateStock}`);
      }
    }
    if (this.retryOverlay) {
      const lost = zStatus === 'lost';
      this.retryOverlay.setVisible(lost);
      const lostStars = Number(this.hudState.zombieLostStars) || 0;
      if (this.retryPenaltyStar && this.retryPenaltyText) {
        const showPenalty = lost && lostStars > 0;
        this.retryPenaltyStar.setVisible(showPenalty);
        this.retryPenaltyText.setVisible(showPenalty);
        if (showPenalty) {
          this.retryPenaltyText.setText(`-${lostStars}`);
        }
      }
    }
  }

  showStarCelebration() {
    const w = this.scale.width || window.innerWidth;
    const h = this.scale.height || window.innerHeight;
    const cx = w / 2;
    const cy = h / 2 - 12;

    const star = this.add.image(cx, cy, 'big-star').setDepth(220).setScale(0.15);
    for (let i = 0; i < 6; i += 1) {
      const sp = this.add.image(cx, cy, 'sparkle').setDepth(219).setScale(0.9);
      const a = (i * Math.PI * 2) / 6;
      this.tweens.add({
        targets: sp,
        x: cx + Math.cos(a) * 118,
        y: cy + Math.sin(a) * 118,
        alpha: 0,
        scaleX: 0.3,
        scaleY: 0.3,
        duration: 1200,
        ease: 'Cubic.easeOut',
        onComplete: () => sp.destroy(),
      });
    }

    this.tweens.add({
      targets: star,
      scaleX: 1.15,
      scaleY: 1.15,
      duration: 420,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: star,
          y: cy - 36,
          scaleX: 0.2,
          scaleY: 0.2,
          alpha: 0,
          delay: 850,
          duration: 420,
          ease: 'Quad.easeIn',
          onComplete: () => star.destroy(),
        });
      },
    });
  }

  layoutUI() {
    const w = this.scale.width || window.innerWidth;
    const h = this.scale.height || window.innerHeight;
    const safePad = IS_SMART_TV ? 14 : 0;

    const hudScale = Phaser.Math.Clamp(Math.min(w / 1020, h / 540), 0.68, 1.02);
    const topY = Math.round(34 * hudScale + 6 + safePad);

    const leftX = Math.round(92 * hudScale + 12 + safePad);
    this.leftPill.setScale(hudScale).setPosition(leftX, topY);
    this.bunnyBadge
      .setScale(hudScale)
      .setPosition(Math.round(78 * hudScale + 12 + safePad), Math.round(topY + 52 * hudScale));

    const centerX = Math.round(w / 2 - 22 * hudScale);
    this.centerPill.setScale(hudScale).setPosition(centerX, topY);
    if (this.zombiePill) {
      this.zombiePill
        .setScale(hudScale)
        .setPosition(centerX, Math.round(topY + 56 * hudScale));
    }
    this.bedBadge
      .setScale(hudScale)
      .setPosition(Math.round(centerX + 212 * hudScale), topY);

    if (this.retryOverlay) {
      this.retryOverlay.setScale(hudScale).setPosition(w / 2, h / 2);
      if (this.retryBackdrop) {
        this.retryBackdrop.setSize(w / hudScale + 40, h / hudScale + 40);
      }
    }

    const rightEdge = w - Math.round(30 * hudScale + 10 + safePad);
    const btnStep = Math.round(50 * hudScale);
    this.fullscreenBtn.setScale(hudScale).setPosition(rightEdge, topY);
    if (IS_SMART_TV) {
      this.soundBtn.setScale(hudScale).setPosition(rightEdge - btnStep, topY);
      if (this.albumBtn) this.albumBtn.setScale(hudScale).setPosition(rightEdge - btnStep * 2, topY);
      if (this.homeBtn) {
        this.homeBtn.setScale(hudScale).setPosition(rightEdge - btnStep * 3, topY);
      }
    } else {
      this.orientLockBtn.setScale(hudScale).setPosition(rightEdge - btnStep, topY);
      this.soundBtn.setScale(hudScale).setPosition(rightEdge - btnStep * 2, topY);
      if (this.albumBtn) this.albumBtn.setScale(hudScale).setPosition(rightEdge - btnStep * 3, topY);
      if (this.homeBtn) {
        this.homeBtn.setScale(hudScale).setPosition(rightEdge - btnStep * 4, topY);
      }
    }

    const ctrlScale = Phaser.Math.Clamp(Math.min(w / 900, h / 500), 0.76, 1.12);
    const joyX = Math.round(86 * ctrlScale + 16);
    const joyY = Math.round(h - (82 * ctrlScale + 14));
    this.joyContainer.setScale(ctrlScale).setPosition(joyX, joyY);
    this.joyBasePos = { x: joyX, y: joyY };

    const actX = Math.round(w - (84 * ctrlScale + 18));
    const actY = Math.round(h - (82 * ctrlScale + 14));
    this.actionContainer.setScale(ctrlScale).setPosition(actX, actY);

    if (this.activeModal) {
      this.activeModal.setScale(hudScale).setPosition(w / 2, h / 2);
      if (this.activeModal.backdrop) {
        this.activeModal.backdrop.setSize(w / hudScale + 60, h / hudScale + 60);
      }
    }
  }

  closeActiveModal() {
    if (this.activeModal) {
      this.activeModal.destroy();
      this.activeModal = null;
    }
    this.cookingSelection = [];
    this.game.events.emit('modal-closed');
  }

  createModalShell(titleIcon, boxW = 500, boxH = 340, extraRight = null) {
    if (this.activeModal) {
      this.activeModal.destroy();
      this.activeModal = null;
    }
    const w = this.scale.width || window.innerWidth;
    const h = this.scale.height || window.innerHeight;
    const hudScale = Phaser.Math.Clamp(Math.min(w / 1020, h / 540), 0.68, 1.02);

    const container = this.add.container(w / 2, h / 2).setScale(hudScale).setDepth(300);
    const backdrop = this.add
      .rectangle(0, 0, w / hudScale + 60, h / hudScale + 60, 0x1a1e33, 0.62)
      .setInteractive();
    backdrop.on('pointerdown', () => this.closeActiveModal());

    const card = this.add.graphics();
    card.fillStyle(0xfff8e6, 0.98);
    card.lineStyle(5, 0xd8a85a, 1);
    card.fillRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 30);
    card.strokeRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 30);
    // Absorber clics dentro de la tarjeta
    const cardHit = this.add
      .rectangle(0, 0, boxW, boxH, 0xffffff, 0.001)
      .setInteractive();

    const headerIcon = this.add.image(-boxW / 2 + 46, -boxH / 2 + 38, titleIcon).setScale(0.75);

    const closeBg = this.add.circle(boxW / 2 - 36, -boxH / 2 + 36, 22, 0xff6b81).setStrokeStyle(3.5, 0xffffff);
    const closeTxt = this.add
      .text(boxW / 2 - 36, -boxH / 2 + 35, '✕', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    const closeHit = this.add
      .circle(boxW / 2 - 36, -boxH / 2 + 36, 26, 0xffffff, 0.001)
      .setInteractive({ useHandCursor: true });
    closeHit.on('pointerdown', () => {
      soundManager.unlock();
      this.closeActiveModal();
    });

    container.add([backdrop, card, cardHit, headerIcon]);
    if (extraRight) container.add(extraRight);
    container.add([closeBg, closeTxt, closeHit]);
    container.backdrop = backdrop;
    this.activeModal = container;
    return container;
  }

  renderShopModal({ stars = 0, ownedItems = [], equippedHat = null }) {
    const starBadge = this.add.container(0, -132);
    const sIcon = this.add.image(-20, 0, 'icon-star').setScale(0.55);
    const sTxt = this.add
      .text(14, 0, `${stars}`, {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#8C5208',
      })
      .setOrigin(0.5);
    starBadge.add([sIcon, sTxt]);

    const modal = this.createModalShell('icon-shop', 560, 340, starBadge);
    const cols = 3;
    const cellW = 158;
    const cellH = 82;
    const startX = -cellW;
    const startY = -58;

    SHOP_ITEMS.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = startX + col * cellW;
      const cy = startY + row * cellH;
      const owned = ownedItems.includes(item.id);
      const equipped = equippedHat === item.id;
      const canBuy = !owned && stars >= item.cost;

      const slot = this.add.graphics();
      slot.fillStyle(equipped ? 0xfff0b3 : owned ? 0xdcf7d8 : canBuy ? 0xffffff : 0xede6d6, 1);
      slot.lineStyle(3.5, equipped ? 0xffa502 : owned ? 0x58cf48 : canBuy ? 0xd8a85a : 0xc4b8a1, 1);
      slot.fillRoundedRect(cx - 66, cy - 32, 132, 64, 18);
      slot.strokeRoundedRect(cx - 66, cy - 32, 132, 64, 18);

      const icon = this.add.image(cx - 26, cy, item.icon).setScale(item.category === 'decor' ? 0.56 : 0.92);
      if (icon.width > 80) icon.setScale(0.45);
      modal.add([slot, icon]);

      if (owned) {
        const chk = this.add.image(cx + 30, cy, 'icon-check').setScale(0.8);
        modal.add(chk);
      } else {
        const priceStar = this.add.image(cx + 16, cy, 'icon-star').setScale(0.42);
        const priceTxt = this.add
          .text(cx + 40, cy, `${item.cost}`, {
            fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
            fontSize: '21px',
            fontStyle: 'bold',
            color: canBuy ? '#8C5208' : '#8E8271',
          })
          .setOrigin(0.5);
        modal.add([priceStar, priceTxt]);
      }

      const hit = this.add
        .rectangle(cx, cy, 132, 64, 0xffffff, 0.001)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        soundManager.unlock();
        if (owned || canBuy) {
          this.game.events.emit('buy-shop-item', item.id);
        }
      });
      modal.add(hit);
    });
  }

  renderCookingModal({ pantry = {}, lastRecipe = null, isNew = false }) {
    const modal = this.createModalShell('icon-pot', 500, 320);

    // 4 botones grandes de ingredientes
    const startX = -150;
    const ingY = -44;
    const ingKeyMap = {
      apple: 'item-apple',
      watermelon: 'item-watermelon',
      mushroom: 'item-mushroom',
      fish: 'item-fish',
    };

    COOKING_INGREDIENTS.forEach((ing, idx) => {
      const ix = startX + idx * 100;
      const count = Number(pantry[ing]) || 0;
      const selectedCount = this.cookingSelection.filter((k) => k === ing).length;
      const available = count - selectedCount;

      const bg = this.add.graphics();
      bg.fillStyle(selectedCount > 0 ? 0xffeaa7 : count > 0 ? 0xffffff : 0xe8e0d1, 1);
      bg.lineStyle(3.5, selectedCount > 0 ? 0xff9f43 : 0xd8a85a, 1);
      bg.fillRoundedRect(ix - 38, ingY - 38, 76, 76, 20);
      bg.strokeRoundedRect(ix - 38, ingY - 38, 76, 76, 20);

      const icon = this.add.image(ix, ingY - 6, ingKeyMap[ing]).setScale(0.9).setAlpha(count > 0 ? 1 : 0.35);
      const cntTxt = this.add
        .text(ix, ingY + 24, `${count}`, {
          fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#5E3A24',
        })
        .setOrigin(0.5);

      const hit = this.add.rectangle(ix, ingY, 76, 76, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        soundManager.unlock();
        if (available <= 0) return;
        this.cookingSelection.push(ing);
        if (this.cookingSelection.length >= 2) {
          const [a, b] = this.cookingSelection;
          this.cookingSelection = [];
          this.game.events.emit('cook-recipe', { a, b });
        } else {
          this.renderCookingModal({ pantry });
        }
      });

      modal.add([bg, icon, cntTxt, hit]);
    });

    // Ranuras de mezcla (2 ingredientes)
    [0, 1].forEach((slotIdx) => {
      const sx = slotIdx === 0 ? -56 : 56;
      const sy = 68;
      const ring = this.add.circle(sx, sy, 32, 0xfff3d6).setStrokeStyle(3.5, 0xc99652);
      modal.add(ring);
      const picked = this.cookingSelection[slotIdx];
      if (picked) {
        modal.add(this.add.image(sx, sy, ingKeyMap[picked]).setScale(0.8));
      }
    });
    const plus = this.add
      .text(0, 68, '+', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#8C5208',
      })
      .setOrigin(0.5);
    modal.add(plus);

    if (lastRecipe) {
      const resIcon = this.add.image(155, 68, lastRecipe).setScale(1.05);
      modal.add(resIcon);
      if (isNew) {
        const star = this.add.image(186, 42, 'icon-star').setScale(0.55);
        modal.add(star);
      }
      this.tweens.add({
        targets: resIcon,
        scaleX: 1.25,
        scaleY: 1.25,
        duration: 280,
        yoyo: true,
        ease: 'Back.easeOut',
      });
    }
  }

  renderAlbumModal({ album = [] }) {
    const countTxt = this.add
      .text(0, -138, `${album.length}/${ALBUM_ITEMS.length}`, {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#5B45B0',
      })
      .setOrigin(0.5);
    const modal = this.createModalShell('icon-album', 560, 350, countTxt);

    const cols = 5;
    const cellW = 94;
    const cellH = 82;
    const startX = -((cols - 1) * cellW) / 2;
    const startY = -66;

    ALBUM_ITEMS.forEach((entry, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = startX + col * cellW;
      const cy = startY + row * cellH;
      const unlocked = album.includes(entry.id);

      const tile = this.add.graphics();
      tile.fillStyle(unlocked ? 0xffffff : 0xdfd8c8, 1);
      tile.lineStyle(3, unlocked ? 0xffd447 : 0xbdb39f, 1);
      tile.fillRoundedRect(cx - 38, cy - 34, 76, 68, 16);
      tile.strokeRoundedRect(cx - 38, cy - 34, 76, 68, 16);

      const icon = this.add.image(cx, cy, entry.icon);
      const maxDim = Math.max(icon.width || 40, icon.height || 40);
      icon.setScale(Math.min(1.05, 44 / maxDim));
      if (!unlocked) {
        icon.setTint(0x4a453c);
        icon.setAlpha(0.32);
      }
      modal.add([tile, icon]);
    });
  }
}
