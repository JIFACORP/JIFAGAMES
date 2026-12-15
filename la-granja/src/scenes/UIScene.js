import Phaser from 'phaser';
import { soundManager } from '../audio/SoundManager.js';

const ACTION_THEME = {
  idle: { fill: 0x99b898, stroke: 0x627d61, icon: 'icon-idle', active: false },
  water: { fill: 0x4dbdf2, stroke: 0x1d709c, icon: 'icon-water', active: true },
  pickup: { fill: 0xffb84d, stroke: 0x9c5b10, icon: 'icon-pickup', active: true },
  store: { fill: 0x66cc5a, stroke: 0x266e1e, icon: 'icon-store', active: true },
  harvest: { fill: 0xff6b81, stroke: 0x992338, icon: 'icon-harvest', active: true },
  sleep: { fill: 0x7b8cde, stroke: 0x35438a, icon: 'icon-sleep', active: true },
};

export class UIScene extends Phaser.Scene {
  constructor() {
    super('UIScene');
    this.hudState = {
      day: 1,
      stars: 0,
      watered: 0,
      stored: 0,
      bedEnabled: false,
      carrying: null,
    };
    this.actionType = 'idle';
    this.joyPointerId = null;
    this.joyBasePos = { x: 110, y: 400 };
    this.joyMaxRadius = 46;
  }

  create() {
    this.createTopHud();
    this.createJoystick();
    this.createActionButton();
    this.layoutUI();

    this.scale.on('resize', this.layoutUI, this);
    this.game.events.on('hud-update', this.onHudUpdate, this);
    this.game.events.on('context-changed', this.onContextChanged, this);
    this.game.events.on('show-star-celebration', this.showStarCelebration, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.layoutUI, this);
      this.game.events.off('hud-update', this.onHudUpdate, this);
      this.game.events.off('context-changed', this.onContextChanged, this);
      this.game.events.off('show-star-celebration', this.showStarCelebration, this);
    });
  }

  createTopHud() {
    // 1) Píldora izquierda: Día y Estrellas
    this.leftPill = this.add.container(0, 0).setDepth(100);
    this.leftBg = this.add.graphics();
    this.sunIcon = this.add.image(-58, 0, 'icon-sun').setScale(0.56);
    this.dayText = this.add
      .text(-28, 0, '1', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#5E3A24',
      })
      .setOrigin(0.5);

    this.starIcon = this.add.image(20, 0, 'icon-star').setScale(0.54);
    this.starText = this.add
      .text(52, 0, '0', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#8C5208',
      })
      .setOrigin(0.5);

    this.leftBg.fillStyle(0xfff8e6, 0.94);
    this.leftBg.lineStyle(4, 0xd8a85a, 1);
    this.leftBg.fillRoundedRect(-86, -26, 172, 52, 26);
    this.leftBg.strokeRoundedRect(-86, -26, 172, 52, 26);

    this.leftPill.add([this.leftBg, this.sunIcon, this.dayText, this.starIcon, this.starText]);

    // 2) Píldora central: 2 misiones diarias puramente visuales + luna al completar
    this.centerPill = this.add.container(0, 0).setDepth(100);
    this.centerBg = this.add.graphics();
    this.centerBg.fillStyle(0xfff8e6, 0.94);
    this.centerBg.lineStyle(4, 0xd8a85a, 1);
    this.centerBg.fillRoundedRect(-146, -28, 292, 56, 28);
    this.centerBg.strokeRoundedRect(-146, -28, 292, 56, 28);

    this.canIcon = this.add.image(-104, 0, 'icon-can').setScale(0.62);
    this.waterCountText = this.add
      .text(-52, 0, '0/4', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#1E709E',
      })
      .setOrigin(0.5);
    this.waterCheck = this.add.image(-10, -14, 'icon-check').setScale(0.68).setVisible(false);

    this.chestIcon = this.add.image(38, 0, 'icon-chest').setScale(0.62);
    this.storeCountText = this.add
      .text(92, 0, '0/3', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#8C4E1B',
      })
      .setOrigin(0.5);
    this.storeCheck = this.add.image(128, -14, 'icon-check').setScale(0.68).setVisible(false);

    this.centerPill.add([
      this.centerBg,
      this.canIcon,
      this.waterCountText,
      this.waterCheck,
      this.chestIcon,
      this.storeCountText,
      this.storeCheck,
    ]);

    // Indicador de cama/luna al terminar ambas misiones
    this.bedBadge = this.add.container(0, 0).setDepth(101).setVisible(false);
    const bedBadgeBg = this.add.graphics();
    bedBadgeBg.fillStyle(0x5264b8, 0.95);
    bedBadgeBg.lineStyle(4, 0xffe066, 1);
    bedBadgeBg.fillCircle(0, 0, 26);
    bedBadgeBg.strokeCircle(0, 0, 26);
    const bedBadgeIcon = this.add.image(0, 0, 'icon-moon').setScale(0.66);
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

    // 3) Botones discretos arriba derecha: Sonido, Bloqueo de Orientación, Pantalla Completa y Home
    this.orientationLocked = false;
    try {
      this.orientationLocked = window.localStorage.getItem('granja_lock_orientation') === '1';
    } catch (_) {}

    this.soundBtn = this.makeMiniTopButton('icon-sound-on', () => {
      soundManager.unlock();
      const muted = soundManager.toggleMute();
      this.soundBtn.icon.setTexture(muted ? 'icon-sound-off' : 'icon-sound-on');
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
    const hudScale = Phaser.Math.Clamp(Math.min(w / 960, h / 540), 0.72, 1.05);
    const toastY = Math.round(78 * hudScale + 10);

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

    // Escuchar toques globales para permitir seguimiento fluido del dedo izquierdo sin soltarse
    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('pointercancel', this.onPointerUp, this);
  }

  onPointerDown(pointer) {
    soundManager.unlock();
    if (this.joyPointerId !== null) return;

    const w = this.scale.width || window.innerWidth;
    const h = this.scale.height || window.innerHeight;

    // Cualquier toque en el cuadrante inferior izquierdo activa/mueve el joystick comodamente para niños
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

    this.waterCheck.setVisible(this.hudState.watered >= 4);
    this.storeCheck.setVisible(this.hudState.stored >= 3);
    this.bedBadge.setVisible(Boolean(this.hudState.bedEnabled));
  }

  showStarCelebration() {
    const w = this.scale.width || window.innerWidth;
    const h = this.scale.height || window.innerHeight;
    const cx = w / 2;
    const cy = h / 2 - 12;

    const star = this.add.image(cx, cy, 'big-star').setDepth(220).setScale(0.15);
    const sparkles = [];
    for (let i = 0; i < 6; i += 1) {
      const sp = this.add.image(cx, cy, 'sparkle').setDepth(219).setScale(0.9);
      sparkles.push(sp);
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

    const hudScale = Phaser.Math.Clamp(Math.min(w / 960, h / 540), 0.72, 1.05);
    const topY = Math.round(36 * hudScale + 6);

    // HUD superior
    this.leftPill.setScale(hudScale).setPosition(Math.round(98 * hudScale + 12), topY);
    this.centerPill.setScale(hudScale).setPosition(Math.round(w / 2), topY);
    this.bedBadge
      .setScale(hudScale)
      .setPosition(Math.round(w / 2 + 180 * hudScale), topY);

    const rightEdge = w - Math.round(34 * hudScale + 10);
    const btnStep = Math.round(52 * hudScale);
    this.fullscreenBtn.setScale(hudScale).setPosition(rightEdge, topY);
    this.orientLockBtn.setScale(hudScale).setPosition(rightEdge - btnStep, topY);
    this.soundBtn.setScale(hudScale).setPosition(rightEdge - btnStep * 2, topY);
    if (this.homeBtn) {
      this.homeBtn.setScale(hudScale).setPosition(rightEdge - btnStep * 3, topY);
    }

    // Joystick inferior izquierda
    const ctrlScale = Phaser.Math.Clamp(Math.min(w / 900, h / 500), 0.78, 1.12);
    const joyX = Math.round(86 * ctrlScale + 16);
    const joyY = Math.round(h - (82 * ctrlScale + 14));
    this.joyContainer.setScale(ctrlScale).setPosition(joyX, joyY);
    this.joyBasePos = { x: joyX, y: joyY };

    // Botón gigante de Acción inferior derecha
    const actX = Math.round(w - (84 * ctrlScale + 18));
    const actY = Math.round(h - (82 * ctrlScale + 14));
    this.actionContainer.setScale(ctrlScale).setPosition(actX, actY);
  }
}
