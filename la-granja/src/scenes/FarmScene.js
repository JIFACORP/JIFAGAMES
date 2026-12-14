import Phaser from 'phaser';
import {
  BED_POS,
  CABIN_POS,
  CHEST_POS,
  DECOR_BUSHES,
  DECOR_TREES,
  INTERACT_RADIUS,
  PALETTE,
  PLAYER_SPEED,
  PLOT_POSITIONS,
  SOLID_OBSTACLES,
  WALKABLE_BOUNDS,
  WORLD_H,
  WORLD_W,
} from '../config/gameConfig.js';
import { SaveManager, pickDailyClutter } from '../storage/SaveManager.js';
import { soundManager } from '../audio/SoundManager.js';

export class FarmScene extends Phaser.Scene {
  constructor() {
    super('FarmScene');
    this.state = null;
    this.isTransitioning = false;
    this.joystickVector = { x: 0, y: 0 };
    this.currentContext = { type: 'idle', target: null };
    this.facing = 'down';
    this.walkTimer = 0;
    this.walkFrame = 0;
    this.plotViews = [];
    this.clutterSprites = [];
    this.saveMoveTimer = 0;
  }

  create() {
    let chosen = 'joaquin';
    try {
      const urlPlayer = new URLSearchParams(window.location.search).get('player');
      const saved = window.localStorage ? window.localStorage.getItem('jifa_selected_rider') : null;
      const candidate = urlPlayer || saved;
      if (candidate === 'ignacio' || candidate === 'joaquin') chosen = candidate;
    } catch (_) {}
    this.playerKey = chosen;
    if (typeof document !== 'undefined' && this.playerKey === 'ignacio') {
      document.title = 'La Granja de Ignacio';
    }

    this.state = SaveManager.load();
    this.isTransitioning = false;
    this.joystickVector = { x: 0, y: 0 };
    this.currentContext = { type: 'idle', target: null };
    this.facing = 'down';
    this.walkTimer = 0;
    this.walkFrame = 0;
    this.plotViews = [];
    this.clutterSprites = [];

    this.createWorldEnvironment();
    this.createStructures();
    this.createPlots();
    this.createClutterSprites();
    this.createPlayer();
    this.createProximityIndicators();
    this.setupCamera();
    this.setupInput();
    this.syncWorldVisuals();

    // Exponer estado de solo lectura/diagnóstico ligero si se necesita verificar desde navegador
    window.__FARM_GAME__ = {
      getState: () => JSON.parse(JSON.stringify(this.state)),
      getContext: () => this.currentContext.type,
      getPlayerPos: () => ({ x: Math.round(this.player.x), y: Math.round(this.player.y) }),
    };

    // Emitir estado inicial apenas UIScene esté lista
    this.time.delayedCall(60, () => {
      this.emitHudUpdate();
      this.emitContextUpdate(true);
    });
  }

  createWorldEnvironment() {
    // Pasto base en TileSprite (1 sola llamada de dibujo)
    this.add.tileSprite(WORLD_W / 2, WORLD_H / 2, WORLD_W, WORLD_H, 'grass-tile').setDepth(0);

    // Caminos de tierra acogedores dibujados una sola vez en Graphics estático
    const paths = this.add.graphics().setDepth(2);
    // Borde suave tierra
    paths.fillStyle(0xba9058, 1);
    paths.fillRoundedRect(200, 224, 240, 232, 34);
    paths.fillRoundedRect(240, 294, 480, 92, 34);
    paths.fillRoundedRect(610, 175, 345, 330, 38);

    // Relleno cálido del camino
    paths.fillStyle(0xe5c089, 1);
    paths.fillRoundedRect(206, 230, 228, 220, 30);
    paths.fillRoundedRect(246, 300, 468, 80, 30);
    paths.fillRoundedRect(616, 181, 333, 318, 34);

    // Zona verde interior en el cruce de parcelas para enmarcarlas bonito
    paths.fillStyle(0x88cf65, 1);
    paths.fillRoundedRect(644, 206, 276, 268, 24);

    // Centro del camino entre las 4 parcelas
    paths.fillStyle(0xe5c089, 1);
    paths.fillRoundedRect(752, 204, 60, 272, 22);
    paths.fillRoundedRect(642, 310, 280, 60, 22);

    // Florcitas decorativas sobre el pasto
    const flowerSpots = [
      [140, 330],
      [155, 480],
      [480, 150],
      [540, 565],
      [405, 565],
      [985, 245],
      [980, 420],
      [615, 122],
      [880, 120],
    ];
    flowerSpots.forEach(([fx, fy]) => {
      this.add.image(fx, fy, 'flower-patch').setDepth(4);
    });

    // Valla perimetral
    for (let x = 76; x <= WORLD_W - 76; x += 64) {
      this.add.image(x, 38, 'fence-h').setDepth(38);
      this.add.image(x, WORLD_H - 26, 'fence-h').setDepth(WORLD_H - 20);
    }
    for (let y = 70; y <= WORLD_H - 64; y += 64) {
      this.add.image(34, y, 'fence-v').setDepth(y);
      this.add.image(WORLD_W - 34, y, 'fence-v').setDepth(y);
    }

    // Árboles y arbustos acogedores
    DECOR_TREES.forEach((t) => {
      this.add.image(t.x, t.y, 'tree-cozy').setDepth(t.y + 20);
    });
    DECOR_BUSHES.forEach((b) => {
      this.add.image(b.x, b.y, 'bush-cozy').setDepth(b.y + 10);
    });
  }

  createStructures() {
    // Porche de madera junto a la cabaña
    this.add.image(BED_POS.x, BED_POS.y + 4, 'porch-deck').setDepth(8);

    // Cabaña acogedora
    this.cabinSprite = this.add.image(CABIN_POS.x, CABIN_POS.y, 'cabin-cozy').setDepth(CABIN_POS.y + 48);

    // Cama accesible sobre el porche
    this.bedSprite = this.add.image(BED_POS.x, BED_POS.y, 'bed-cozy').setDepth(BED_POS.y + 20);

    // Indicador de luna brillante sobre la cama cuando ya se puede dormir
    this.bedMoonGuide = this.add
      .image(BED_POS.x, BED_POS.y - 54, 'icon-moon')
      .setDepth(BED_POS.y + 120)
      .setScale(0.75)
      .setVisible(false);

    this.tweens.add({
      targets: this.bedMoonGuide,
      y: BED_POS.y - 64,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Baúl de guardado
    this.chestSprite = this.add.image(CHEST_POS.x, CHEST_POS.y, 'chest-closed').setDepth(CHEST_POS.y + 16);

    // Aro guía pulsante en el baúl cuando Joaquín lleva un objeto en la cabeza
    this.chestGuideRing = this.add
      .image(CHEST_POS.x, CHEST_POS.y + 8, 'glow-ring')
      .setDepth(CHEST_POS.y - 1)
      .setTint(0x6be065)
      .setVisible(false);

    this.tweens.add({
      targets: this.chestGuideRing,
      scaleX: 1.12,
      scaleY: 1.12,
      alpha: 0.55,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  createPlots() {
    this.plotViews = PLOT_POSITIONS.map((cfg, idx) => {
      const soil = this.add.image(cfg.x, cfg.y, 'plot-dry').setDepth(15);
      const crop = this.add.image(cfg.x, cfg.y - 14, 'crop-seed').setDepth(cfg.y + 12);

      return {
        id: idx,
        x: cfg.x,
        y: cfg.y,
        cropType: cfg.cropType,
        soil,
        crop,
      };
    });
  }

  createClutterSprites() {
    this.clutterSprites.forEach((s) => s.destroy());
    this.clutterSprites = this.state.clutter.map((item) => {
      const shadow = this.add
        .ellipse(item.x, item.y + 14, 34, 12, 0x224418, 0.22)
        .setDepth(item.y - 2);
      const sprite = this.add
        .image(item.x, item.y, `clutter-${item.type}`)
        .setDepth(item.y + 2);

      this.tweens.add({
        targets: sprite,
        y: item.y - 4,
        duration: 1100 + item.id * 160,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      return {
        id: item.id,
        shadow,
        sprite,
        destroy() {
          shadow.destroy();
          sprite.destroy();
        },
      };
    });
  }

  createPlayer() {
    const startX = this.state.playerPos ? this.state.playerPos.x : 485;
    const startY = this.state.playerPos ? this.state.playerPos.y : 340;

    this.playerShadow = this.add.image(startX, startY + 26, 'shadow-soft').setDepth(startY - 1);
    this.player = this.add.image(startX, startY, `${this.playerKey}-down-0`).setDepth(startY + 24);

    // Objeto que Joaquín lleva sobre la cabeza
    this.carriedSprite = this.add
      .image(startX, startY - 50, 'clutter-duck')
      .setScale(0.88)
      .setDepth(startY + 40)
      .setVisible(false);
  }

  createProximityIndicators() {
    this.glowRing = this.add.image(0, 0, 'glow-ring').setDepth(16).setVisible(false);
    this.tweens.add({
      targets: this.glowRing,
      scaleX: 1.09,
      scaleY: 1.09,
      alpha: 0.72,
      duration: 550,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.bubbleContainer = this.add.container(0, 0).setDepth(2000).setVisible(false);
    this.bubbleBg = this.add.image(0, 0, 'bubble-bg');
    this.bubbleIcon = this.add.image(0, -5, 'icon-water').setScale(0.68);
    this.bubbleContainer.add([this.bubbleBg, this.bubbleIcon]);

    this.tweens.add({
      targets: this.bubbleContainer,
      scaleX: 1.06,
      scaleY: 1.06,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  setupCamera() {
    const cam = this.cameras.main;
    cam.setBounds(-70, -60, WORLD_W + 140, WORLD_H + 130);
    cam.startFollow(this.player, true, 0.14, 0.14);

    const updateZoom = () => {
      const w = this.scale.width || window.innerWidth;
      const h = this.scale.height || window.innerHeight;
      const zoom = Phaser.Math.Clamp(Math.min(w / 840, h / 490), 0.74, 1.15);
      cam.setZoom(zoom);
    };

    updateZoom();
    this.scale.on('resize', updateZoom, this);
  }

  setupInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      action: Phaser.Input.Keyboard.KeyCodes.SPACE,
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
      eKey: Phaser.Input.Keyboard.KeyCodes.E,
    });

    this.input.keyboard.on('keydown-SPACE', () => {
      soundManager.unlock();
      this.handleActionPress();
    });
    this.input.keyboard.on('keydown-ENTER', () => {
      soundManager.unlock();
      this.handleActionPress();
    });
    this.input.keyboard.on('keydown-E', () => {
      soundManager.unlock();
      this.handleActionPress();
    });

    // Eventos desde UIScene
    this.game.events.on('joystick-move', this.onJoystickMove, this);
    this.game.events.on('action-pressed', this.handleActionPress, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('joystick-move', this.onJoystickMove, this);
      this.game.events.off('action-pressed', this.handleActionPress, this);
    });
  }

  onJoystickMove(vec) {
    this.joystickVector.x = vec ? vec.x : 0;
    this.joystickVector.y = vec ? vec.y : 0;
  }

  getCropTextureKey(plotState) {
    if (plotState.stage === 0) return 'crop-seed';
    if (plotState.stage === 1) return 'crop-sprout';
    if (plotState.stage === 2) return 'crop-plant';
    return `crop-ripe-${plotState.cropType}`;
  }

  syncWorldVisuals() {
    // Parcelas
    this.state.plots.forEach((p, idx) => {
      const view = this.plotViews[idx];
      if (!view) return;
      view.soil.setTexture(p.wateredToday ? 'plot-wet' : 'plot-dry');
      view.crop.setTexture(this.getCropTextureKey(p));
      view.crop.setAlpha(p.stage === 0 ? 0.7 : 1);
      view.crop.setScale(1);
    });

    // Objetos desordenados en el suelo
    this.state.clutter.forEach((item, idx) => {
      const view = this.clutterSprites[idx];
      if (!view) return;
      const visible = !item.collected;
      view.sprite.setVisible(visible);
      view.shadow.setVisible(visible);
    });

    // Objeto sobre la cabeza de Joaquín
    if (this.state.carryingItemType) {
      this.carriedSprite.setTexture(`clutter-${this.state.carryingItemType}`);
      this.carriedSprite.setVisible(true);
      this.chestGuideRing.setVisible(true);
    } else {
      this.carriedSprite.setVisible(false);
      this.chestGuideRing.setVisible(false);
    }

    // Luna sobre la cama
    this.bedMoonGuide.setVisible(Boolean(this.state.bedEnabled));
  }

  update(time, delta) {
    if (this.isTransitioning) return;

    const dt = Math.min(delta / 1000, 0.05);
    this.updateMovement(dt);
    this.updateProximityContext(time);

    // Guardado periódico suave de la posición de Joaquín
    this.saveMoveTimer += dt;
    if (this.saveMoveTimer >= 1.2) {
      this.saveMoveTimer = 0;
      this.state.playerPos = {
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
      };
      SaveManager.save(this.state);
    }
  }

  updateMovement(dt) {
    let vx = this.joystickVector.x;
    let vy = this.joystickVector.y;

    if (this.cursors.left.isDown || this.wasd.left.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.wasd.right.isDown) vx += 1;
    if (this.cursors.up.isDown || this.wasd.up.isDown) vy -= 1;
    if (this.cursors.down.isDown || this.wasd.down.isDown) vy += 1;

    const len = Math.hypot(vx, vy);
    if (len > 0.08) {
      const scale = len > 1 ? 1 / len : 1;
      const moveX = vx * scale * PLAYER_SPEED * dt;
      const moveY = vy * scale * PLAYER_SPEED * dt;

      this.moveWithSlide(moveX, moveY);
      soundManager.playStep();

      // Orientación y animación de pasos
      if (Math.abs(vx) > Math.abs(vy) * 1.1) {
        this.facing = 'side';
        this.player.setFlipX(vx < 0);
      } else if (vy < 0) {
        this.facing = 'up';
        this.player.setFlipX(false);
      } else {
        this.facing = 'down';
        this.player.setFlipX(false);
      }

      this.walkTimer += dt;
      if (this.walkTimer >= 0.17) {
        this.walkTimer = 0;
        this.walkFrame = this.walkFrame === 0 ? 1 : 0;
      }
      this.player.setTexture(`${this.playerKey}-${this.facing}-${this.walkFrame}`);
    } else {
      this.walkTimer = 0;
      if (this.walkFrame !== 0) {
        this.walkFrame = 0;
        this.player.setTexture(`${this.playerKey}-${this.facing}-0`);
      }
    }

    // Actualizar sombra, profundidad y objeto sobre la cabeza
    this.playerShadow.setPosition(this.player.x, this.player.y + 26).setDepth(this.player.y - 1);
    this.player.setDepth(this.player.y + 24);
    const carryBob = this.walkFrame === 1 ? -3 : 0;
    this.carriedSprite
      .setPosition(this.player.x, this.player.y - 52 + carryBob)
      .setDepth(this.player.y + 36);
  }

  moveWithSlide(dx, dy) {
    const nextX = Phaser.Math.Clamp(this.player.x + dx, WALKABLE_BOUNDS.minX, WALKABLE_BOUNDS.maxX);
    if (!this.collidesAny(nextX, this.player.y)) {
      this.player.x = nextX;
    }

    const nextY = Phaser.Math.Clamp(this.player.y + dy, WALKABLE_BOUNDS.minY, WALKABLE_BOUNDS.maxY);
    if (!this.collidesAny(this.player.x, nextY)) {
      this.player.y = nextY;
    }
  }

  collidesAny(px, py) {
    const radius = 18;
    for (let i = 0; i < SOLID_OBSTACLES.length; i += 1) {
      const box = SOLID_OBSTACLES[i];
      const closestX = Phaser.Math.Clamp(px, box.x, box.x + box.w);
      const closestY = Phaser.Math.Clamp(py, box.y, box.y + box.h);
      const distSq = (px - closestX) ** 2 + (py - closestY) ** 2;
      if (distSq < radius * radius) {
        return true;
      }
    }
    return false;
  }

  updateProximityContext(time) {
    const px = this.player.x;
    const py = this.player.y;
    let nextContext = { type: 'idle', target: null };

    if (this.state.carryingItemType) {
      const dChest = Phaser.Math.Distance.Between(px, py, CHEST_POS.x, CHEST_POS.y);
      if (dChest <= 110) {
        nextContext = {
          type: 'store',
          target: this.chestSprite,
          x: CHEST_POS.x,
          y: CHEST_POS.y,
        };
      }
    } else {
      // Si ya cumplió ambas misiones, priorizar dormir al acercarse a la cama
      if (this.state.bedEnabled) {
        const dBed = Phaser.Math.Distance.Between(px, py, BED_POS.x, BED_POS.y);
        if (dBed <= 108) {
          nextContext = {
            type: 'sleep',
            target: this.bedSprite,
            x: BED_POS.x,
            y: BED_POS.y,
          };
        }
      }

      if (nextContext.type === 'idle') {
        let bestDist = Infinity;

        // Parcelas
        this.state.plots.forEach((p, idx) => {
          if (p.wateredToday) return;
          const view = this.plotViews[idx];
          const d = Phaser.Math.Distance.Between(px, py, view.x, view.y);
          if (d <= INTERACT_RADIUS && d < bestDist) {
            bestDist = d;
            nextContext = {
              type: p.stage === 3 ? 'harvest' : 'water',
              target: p,
              view,
              x: view.x,
              y: view.y,
            };
          }
        });

        // Objetos desordenados
        this.state.clutter.forEach((item, idx) => {
          if (item.collected) return;
          const d = Phaser.Math.Distance.Between(px, py, item.x, item.y);
          if (d <= INTERACT_RADIUS - 4 && d < bestDist) {
            bestDist = d;
            nextContext = {
              type: 'pickup',
              target: item,
              view: this.clutterSprites[idx],
              x: item.x,
              y: item.y,
            };
          }
        });
      }
    }

    const changed =
      nextContext.type !== this.currentContext.type ||
      nextContext.target !== this.currentContext.target;

    this.currentContext = nextContext;

    if (nextContext.type === 'idle') {
      this.glowRing.setVisible(false);
      this.bubbleContainer.setVisible(false);
    } else {
      const floatOffset = Math.sin(time * 0.006) * 5;
      this.glowRing.setPosition(nextContext.x, nextContext.y + 8).setVisible(true);
      this.bubbleContainer
        .setPosition(nextContext.x, nextContext.y - 58 + floatOffset)
        .setVisible(true);
      this.bubbleIcon.setTexture(`icon-${nextContext.type}`);
    }

    if (changed) {
      this.emitContextUpdate();
    }
  }

  handleActionPress() {
    if (this.isTransitioning) return;
    soundManager.unlock();

    const ctx = this.currentContext;
    if (!ctx || ctx.type === 'idle') return;

    if (ctx.type === 'water') {
      this.waterPlot(ctx.target, ctx.view);
    } else if (ctx.type === 'harvest') {
      this.harvestPlot(ctx.target, ctx.view);
    } else if (ctx.type === 'pickup') {
      this.pickupClutter(ctx.target, ctx.view);
    } else if (ctx.type === 'store') {
      this.storeCarriedItem();
    } else if (ctx.type === 'sleep') {
      this.sleepTransition();
    }
  }

  waterPlot(plotState, view) {
    if (plotState.wateredToday) return;
    plotState.wateredToday = true;
    if (plotState.stage === 0) {
      plotState.stage = 1; // Brota inmediatamente el brote verde alegre
    }

    view.soil.setTexture('plot-wet');
    view.crop.setTexture(this.getCropTextureKey(plotState));
    view.crop.setAlpha(1);
    view.crop.setScale(0.35);

    this.tweens.add({
      targets: view.crop,
      scaleX: 1,
      scaleY: 1,
      duration: 360,
      ease: 'Back.easeOut',
    });

    this.spawnWaterDroplets(view.x, view.y - 26);
    soundManager.playWater();

    this.state.playerPos = { x: Math.round(this.player.x), y: Math.round(this.player.y) };
    SaveManager.save(this.state);
    this.emitHudUpdate();
    this.checkDayCompletion();
  }

  harvestPlot(plotState, view) {
    if (plotState.stage !== 3) return;

    // Pequeño fruto saltando feliz hacia arriba
    const flyingCrop = this.add
      .image(view.x, view.y - 18, `crop-ripe-${plotState.cropType}`)
      .setDepth(1500)
      .setScale(0.95);

    this.tweens.add({
      targets: flyingCrop,
      y: view.y - 76,
      scaleX: 1.2,
      scaleY: 1.2,
      alpha: 0,
      duration: 550,
      ease: 'Cubic.easeOut',
      onComplete: () => flyingCrop.destroy(),
    });

    this.spawnSparkles(view.x, view.y - 24, 5);
    soundManager.playHarvest();

    // Dejar lista la tierra seca con semillas para poder regarla
    plotState.stage = 0;
    plotState.wateredToday = false;
    view.soil.setTexture('plot-dry');
    view.crop.setTexture('crop-seed').setAlpha(0.7);

    SaveManager.save(this.state);
    this.emitHudUpdate();
  }

  pickupClutter(itemState, view) {
    if (itemState.collected || this.state.carryingItemType) return;

    itemState.collected = true;
    this.state.carryingItemType = itemState.type;

    view.sprite.setVisible(false);
    view.shadow.setVisible(false);

    this.carriedSprite.setTexture(`clutter-${itemState.type}`).setVisible(true).setScale(0.4);
    this.tweens.add({
      targets: this.carriedSprite,
      scaleX: 0.9,
      scaleY: 0.9,
      duration: 280,
      ease: 'Back.easeOut',
    });

    this.chestGuideRing.setVisible(true);
    soundManager.playPickup();

    SaveManager.save(this.state);
    this.emitHudUpdate();
  }

  storeCarriedItem() {
    if (!this.state.carryingItemType) return;

    const itemType = this.state.carryingItemType;
    this.state.carryingItemType = null;
    this.carriedSprite.setVisible(false);
    this.chestGuideRing.setVisible(false);

    // Abrir el baúl brevemente
    this.chestSprite.setTexture('chest-open');
    const dropItem = this.add
      .image(this.player.x, this.player.y - 46, `clutter-${itemType}`)
      .setDepth(1600)
      .setScale(0.85);

    this.tweens.add({
      targets: dropItem,
      x: CHEST_POS.x,
      y: CHEST_POS.y - 16,
      scaleX: 0.35,
      scaleY: 0.35,
      alpha: 0.2,
      duration: 280,
      ease: 'Quad.easeIn',
      onComplete: () => {
        dropItem.destroy();
        this.spawnSparkles(CHEST_POS.x, CHEST_POS.y - 18, 5);
      },
    });

    this.time.delayedCall(380, () => {
      if (this.chestSprite && this.chestSprite.active) {
        this.chestSprite.setTexture('chest-closed');
      }
    });

    soundManager.playStore();

    SaveManager.save(this.state);
    this.emitHudUpdate();
    this.checkDayCompletion();
  }

  getMissionCounts() {
    const wateredCount = this.state.plots.filter((p) => p.wateredToday).length;
    const pickedUpCount = this.state.clutter.filter((c) => c.collected).length;
    const storedCount = Math.max(0, pickedUpCount - (this.state.carryingItemType ? 1 : 0));
    return { wateredCount, storedCount };
  }

  checkDayCompletion() {
    const { wateredCount, storedCount } = this.getMissionCounts();
    if (wateredCount === 4 && storedCount === 3 && !this.state.dayCelebrated) {
      this.state.dayCelebrated = true;
      this.state.bedEnabled = true;
      this.state.stars += 1;

      SaveManager.save(this.state);
      this.bedMoonGuide.setVisible(true);
      this.emitHudUpdate();

      soundManager.playCelebration();
      this.game.events.emit('show-star-celebration');
    }
  }

  sleepTransition() {
    if (!this.state.bedEnabled || this.isTransitioning) return;

    this.isTransitioning = true;
    this.glowRing.setVisible(false);
    this.bubbleContainer.setVisible(false);
    this.emitContextUpdate(true);

    soundManager.playSleep();

    // Capa nocturna fija en cámara con luna y estrellitas (ligera para Android)
    const cam = this.cameras.main;
    const cx = cam.width / 2;
    const cy = cam.height / 2;

    const nightOverlay = this.add
      .rectangle(0, 0, WORLD_W * 2, WORLD_H * 2, PALETTE.nightOverlay, 1)
      .setDepth(5000)
      .setScrollFactor(0)
      .setOrigin(0.5)
      .setAlpha(0);
    nightOverlay.setPosition(cx, cy);

    const moon = this.add
      .image(cx, cy - 28, 'icon-moon')
      .setDepth(5001)
      .setScrollFactor(0)
      .setScale(1.6)
      .setAlpha(0);

    const stars = [
      this.add.image(cx - 120, cy - 70, 'sparkle').setDepth(5001).setScrollFactor(0).setAlpha(0),
      this.add.image(cx + 125, cy - 55, 'sparkle').setDepth(5001).setScrollFactor(0).setAlpha(0),
      this.add.image(cx - 85, cy + 50, 'sparkle').setDepth(5001).setScrollFactor(0).setAlpha(0),
      this.add.image(cx + 95, cy + 45, 'sparkle').setDepth(5001).setScrollFactor(0).setAlpha(0),
    ];

    this.tweens.add({
      targets: nightOverlay,
      alpha: 0.88,
      duration: 950,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        // Avanza el día mientras está de noche
        this.advanceToNextDay();
      },
    });

    this.tweens.add({
      targets: [moon, ...stars],
      alpha: 1,
      duration: 850,
      delay: 150,
      ease: 'Sine.easeOut',
    });

    // Amanecer suave
    this.time.delayedCall(1550, () => {
      this.tweens.add({
        targets: [nightOverlay, moon, ...stars],
        alpha: 0,
        duration: 950,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          nightOverlay.destroy();
          moon.destroy();
          stars.forEach((s) => s.destroy());
          this.isTransitioning = false;
          this.emitContextUpdate(true);
        },
      });
    });
  }

  advanceToNextDay() {
    this.state.day += 1;
    this.state.dayCelebrated = false;
    this.state.bedEnabled = false;
    this.state.carryingItemType = null;

    this.state.plots.forEach((p) => {
      if (p.wateredToday && p.stage < 3) {
        p.stage += 1;
      }
      p.wateredToday = false;
    });

    this.state.clutter = pickDailyClutter(this.state.day);

    // Ubicar a Joaquín descansado junto a la cabaña
    this.player.setPosition(392, 272);
    this.facing = 'down';
    this.player.setFlipX(false);
    this.player.setTexture('joaquin-down-0');
    this.playerShadow.setPosition(this.player.x, this.player.y + 26).setDepth(this.player.y - 1);
    this.player.setDepth(this.player.y + 24);

    this.state.playerPos = { x: Math.round(this.player.x), y: Math.round(this.player.y) };
    SaveManager.save(this.state);

    this.createClutterSprites();
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  spawnWaterDroplets(x, y) {
    const offsets = [-22, -7, 8, 22];
    offsets.forEach((dx, idx) => {
      const drop = this.add
        .image(x + dx, y - 10, 'droplet')
        .setDepth(1600)
        .setScale(0.85);
      this.tweens.add({
        targets: drop,
        y: y + 26,
        alpha: 0,
        duration: 420,
        delay: idx * 45,
        ease: 'Quad.easeIn',
        onComplete: () => drop.destroy(),
      });
    });
  }

  spawnSparkles(x, y, count = 4) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i * Math.PI * 2) / count + 0.3;
      const dist = 24 + (i % 2) * 14;
      const sp = this.add
        .image(x, y, 'sparkle')
        .setDepth(1650)
        .setScale(0.75);
      this.tweens.add({
        targets: sp,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 14,
        scaleX: 0.2,
        scaleY: 0.2,
        alpha: 0,
        duration: 480,
        ease: 'Cubic.easeOut',
        onComplete: () => sp.destroy(),
      });
    }
  }

  emitHudUpdate() {
    const { wateredCount, storedCount } = this.getMissionCounts();
    this.game.events.emit('hud-update', {
      day: this.state.day,
      stars: this.state.stars,
      watered: wateredCount,
      stored: storedCount,
      bedEnabled: this.state.bedEnabled,
      carrying: this.state.carryingItemType,
    });
  }

  emitContextUpdate(force = false) {
    const type = this.isTransitioning ? 'idle' : this.currentContext.type;
    this.game.events.emit('context-changed', { type, force });
  }
}
