import Phaser from 'phaser';
import {
  ANIMAL_SPOTS,
  BASE_WORLD_H,
  BASE_WORLD_W,
  BASKET_POS,
  BUNNY_FOLLOW_SPEED,
  BUNNY_HUNGER_DECAY_PER_SEC,
  BUNNY_HUNGRY_THRESHOLD,
  BUNNY_WILD_SPEED,
  CABIN_DOOR_POS,
  CABIN_POS,
  CARRIED_FOOD_TYPES,
  CARRIED_HARVEST_TYPES,
  CHEST_POS,
  CLUTTER_TYPES,
  COOKING_POT_POS,
  DECOR_BUSHES,
  DECOR_TREES,
  FEED_BOX_POS,
  findRecipe,
  FISHING_SPOT,
  FOREST_MUSHROOMS,
  FRUIT_TREES,
  getActiveObstacles,
  HONEY_TRAP_POS,
  INTERACT_RADIUS,
  IS_SMART_TV,
  isZombieNightDay,
  LAUNCHER_FIRE_INTERVAL,
  LAUNCHER_PADS,
  LAUNCHER_RANGE,
  MAX_WATER_CHARGES,
  PALETTE,
  PLAYER_SPEED,
  PLOT_POSITIONS,
  POND_DUCKS,
  POND_POS,
  RAIN_PUDDLES,
  ROOM_BED_POS,
  ROOM_BOUNDS,
  ROOM_EXIT_POS,
  ROOM_H,
  ROOM_LAMP_POS,
  ROOM_OBSTACLES,
  ROOM_PET_BED_POS,
  ROOM_PET_CUSHION_POS,
  ROOM_RADIO_POS,
  ROOM_SHELF_POS,
  ROOM_SPAWN,
  ROOM_W,
  ROOM_WINDOW_POS,
  SEASON_THEME,
  SHOP_ITEMS,
  SHOP_POS,
  WALKABLE_BOUNDS,
  WATERMELON_CRATE_POS,
  WATERMELON_PATCHES,
  WELL_POS,
  WORLD_H,
  WORLD_W,
  ZOMBIE_MAX_HP,
  ZOMBIE_PREP_DURATION,
  ZOMBIE_SPAWNS,
  ZOMBIE_SPEED,
  ZOMBIE_STAR_PENALTY,
  ZONES,
} from '../config/gameConfig.js';
import {
  SaveManager,
  pickDailyClutter,
  pickDailyTreasure,
  pickDailyWeather,
} from '../storage/SaveManager.js';
import { soundManager } from '../audio/SoundManager.js';

export class FarmScene extends Phaser.Scene {
  constructor() {
    super('FarmScene');
    this.state = null;
    this.playerKey = 'joaquin';
    this.isTransitioning = false;
    this.modalOpen = false;
    this.joystickVector = { x: 0, y: 0 };
    this.remoteTapImpulse = { x: 0, y: 0, timer: 0 };
    this.currentContext = { type: 'idle', target: null };
    this.facing = 'down';
    this.walkTimer = 0;
    this.walkFrame = 0;
    this.plotViews = [];
    this.clutterSprites = [];
    this.treeViews = [];
    this.animalViews = [];
    this.pondDuckViews = [];
    this.gateViews = [];
    this.watermelonViews = [];
    this.mushroomViews = [];
    this.launcherPadViews = [];
    this.activeZombies = [];
    this.activeProjectiles = [];
    this.activePowerups = [];
    this.powerupSpawnTimer = 0;
    this.speedBuffTimer = 0;
    this.rapidFireTimer = 0;
    this.puddleViews = [];
    this.raindrops = [];
    this.goldButterfly = null;
    this.treasureSprite = null;
    this.lastZombieLostStars = 0;
    this.zombieWave = {
      prepTimer: 0,
      spawnTimer: 0,
      spawnedCount: 0,
      totalToSpawn: 0,
      defeatedCount: 0,
    };
    this.butterflies = [];
    this.fireflies = [];
    this.snowflakes = [];
    this.shelfStars = [];
    this.saveMoveTimer = 0;
    this.bunnyAI = {
      targetX: 635,
      targetY: 215,
      pauseTimer: 0.4,
      hopTimer: 0,
      hopFrame: 0,
      hungryAlerted: false,
      trackerTimer: 6,
    };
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

    soundManager.setBgmSeason(SEASON_THEME);
    this.state = SaveManager.load();
    this.isTransitioning = false;
    this.modalOpen = false;
    this.joystickVector = { x: 0, y: 0 };
    this.currentContext = { type: 'idle', target: null };
    this.facing = 'down';
    this.walkTimer = 0;
    this.walkFrame = 0;
    this.plotViews = [];
    this.clutterSprites = [];
    this.treeViews = [];
    this.animalViews = [];
    this.pondDuckViews = [];
    this.gateViews = [];
    this.watermelonViews = [];
    this.mushroomViews = [];
    this.launcherPadViews = [];
    this.activeZombies = [];
    this.activeProjectiles = [];
    this.activePowerups = [];
    this.powerupSpawnTimer = 6;
    this.speedBuffTimer = 0;
    this.rapidFireTimer = 0;
    this.puddleViews = [];
    this.raindrops = [];
    this.goldButterfly = null;
    this.treasureSprite = null;
    this.zombieWave = {
      prepTimer: this.state.zombieNight.status === 'prep' ? ZOMBIE_PREP_DURATION : 0,
      spawnTimer: 0,
      spawnedCount: 0,
      totalToSpawn: 0,
      defeatedCount: 0,
    };
    this.butterflies = [];
    this.fireflies = [];
    this.snowflakes = [];
    this.shelfStars = [];

    const makeLayerGroup = () => {
      const group = {
        items: [],
        add: (item) => {
          if (Array.isArray(item)) group.items.push(...item);
          else group.items.push(item);
        },
        setVisible: (visible) => {
          group.items = group.items.filter((o) => o && o.scene);
          group.items.forEach((o) => o.setVisible(visible));
        },
      };
      return group;
    };

    this.outdoorGroup = makeLayerGroup();
    this.indoorGroup = makeLayerGroup();

    this.createOutdoorWorld();
    this.createIndoorRoom();
    this.createPlayer();
    this.createBunny();
    this.createProximityIndicators();
    this.createAtmosphereOverlays();
    this.setupCamera();
    this.setupInput();

    this.applySceneLocation(this.state.inHouse, false);
    this.checkZoneUnlocks(false);
    this.syncWorldVisuals();

    window.__FARM_GAME__ = {
      getState: () => JSON.parse(JSON.stringify(this.state)),
      getContext: () => this.currentContext.type,
      getPlayerPos: () => ({ x: Math.round(this.player.x), y: Math.round(this.player.y) }),
      isInHouse: () => Boolean(this.state.inHouse),
      getZombieCount: () => this.activeZombies.length,
    };

    this.time.delayedCall(60, () => {
      this.emitHudUpdate();
      this.emitContextUpdate(true);
    });
  }

  createTargetBeacon(x, y, tintColor, arrowOffsetY, group) {
    const ring = this.add
      .image(x, y, 'target-ring')
      .setDepth(Math.max(16, y - 1))
      .setTint(tintColor)
      .setVisible(false);
    if (!IS_SMART_TV) {
      this.tweens.add({
        targets: ring,
        scaleX: 1.14,
        scaleY: 1.14,
        alpha: 0.9,
        duration: 580,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    let ripple = null;
    if (!IS_SMART_TV) {
      ripple = this.add
        .image(x, y, 'target-ripple')
        .setDepth(Math.max(15, y - 2))
        .setTint(tintColor)
        .setScale(0.92)
        .setAlpha(0.92)
        .setVisible(false);
      this.tweens.add({
        targets: ripple,
        scaleX: 1.38,
        scaleY: 1.38,
        alpha: 0,
        duration: 1150,
        repeat: -1,
        ease: 'Cubic.easeOut',
      });
    }

    let arrow = null;
    if (arrowOffsetY !== null && arrowOffsetY !== undefined) {
      arrow = this.add
        .image(x, y - arrowOffsetY, 'guide-arrow')
        .setDepth(y + 135)
        .setTint(tintColor)
        .setVisible(false);
      if (!IS_SMART_TV) {
        this.tweens.add({
          targets: arrow,
          y: y - arrowOffsetY - 12,
          duration: 500,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }

    if (group) {
      const items = [ring];
      if (ripple) items.push(ripple);
      if (arrow) items.push(arrow);
      group.add(items);
    }

    return {
      ring,
      ripple,
      arrow,
      x,
      y,
      tint: tintColor,
      setVisible(visible) {
        ring.setVisible(visible);
        if (ripple) ripple.setVisible(visible);
        if (arrow) arrow.setVisible(visible);
      },
    };
  }

  createOutdoorWorld() {
    // 1) Pasto y caminos de tierra (margen extra para evitar franjas en TV y pantallas anchas)
    const grass = this.add
      .tileSprite(WORLD_W / 2, WORLD_H / 2, WORLD_W + 260, WORLD_H + 260, 'grass-tile')
      .setDepth(0);
    this.outdoorGroup.add(grass);

    const paths = this.add.graphics().setDepth(2);
    // Suelo cálido del bosque (dibujado ANTES de los caminos para no tapar la tierra)
    paths.fillStyle(0x6fb550, 0.72);
    paths.fillRoundedRect(80, 845, 1210, 265, 36);

    paths.fillStyle(0xba9058, 1);
    paths.fillRoundedRect(175, 224, 240, 250, 34);
    paths.fillRoundedRect(240, 310, 580, 96, 34);
    paths.fillRoundedRect(475, 310, 120, 220, 34);
    paths.fillRoundedRect(745, 188, 395, 355, 38);

    paths.fillStyle(0xe5c089, 1);
    paths.fillRoundedRect(181, 230, 228, 238, 30);
    paths.fillRoundedRect(246, 316, 568, 84, 30);
    paths.fillRoundedRect(481, 316, 108, 208, 30);
    paths.fillRoundedRect(751, 194, 383, 343, 34);

    // Caminos hacia los portones de zonas nuevas
    paths.fillStyle(0xba9058, 1);
    paths.fillRoundedRect(1110, 260, 480, 64, 24); // hacia Estanque
    paths.fillRoundedRect(1110, 678, 790, 64, 24); // hacia Sandías (conectado a los parches)
    paths.fillRoundedRect(1690, 690, 64, 220, 24); // bajada al parche central de sandías
    paths.fillRoundedRect(646, 510, 68, 420, 24);  // hacia Bosque
    paths.fillStyle(0xe5c089, 1);
    paths.fillRoundedRect(1114, 266, 472, 52, 20);
    paths.fillRoundedRect(1114, 684, 782, 52, 20);
    paths.fillRoundedRect(1696, 694, 52, 210, 20);
    paths.fillRoundedRect(652, 514, 56, 412, 20);

    // Pasto interior en el huerto de 4 parcelas
    paths.fillStyle(0x88cf65, 1);
    paths.fillRoundedRect(788, 222, 310, 290, 24);
    paths.fillStyle(0xe5c089, 1);
    paths.fillRoundedRect(915, 218, 60, 298, 22);
    paths.fillRoundedRect(786, 330, 314, 62, 22);

    // Corral abierto cálido para gallina y oveja en el suroeste
    paths.fillStyle(0x9bd774, 1);
    paths.fillRoundedRect(130, 560, 310, 180, 28);
    paths.fillStyle(0xdcb982, 0.45);
    paths.fillRoundedRect(160, 595, 240, 115, 24);
    this.outdoorGroup.add(paths);

    // Florcitas decorativas
    const flowerSpots = [
      [135, 340],
      [145, 440],
      [445, 155],
      [620, 680],
      [485, 650],
      [1185, 245],
      [1185, 440],
      [675, 132],
      [945, 126],
      [945, 595],
      [1540, 195],
      [1950, 410],
      [1520, 960],
      [380, 910],
      [950, 920],
    ];
    flowerSpots.forEach(([fx, fy]) => {
      this.outdoorGroup.add(this.add.image(fx, fy, 'flower-patch').setDepth(4));
    });

    // Valla perimetral exterior
    for (let x = 76; x <= WORLD_W - 76; x += 64) {
      this.outdoorGroup.add(this.add.image(x, 38, 'fence-h').setDepth(38));
      this.outdoorGroup.add(this.add.image(x, WORLD_H - 26, 'fence-h').setDepth(WORLD_H - 20));
    }
    for (let y = 70; y <= WORLD_H - 64; y += 64) {
      this.outdoorGroup.add(this.add.image(34, y, 'fence-v').setDepth(y));
      this.outdoorGroup.add(this.add.image(WORLD_W - 34, y, 'fence-v').setDepth(y));
    }

    // Vallas divisorias internas con huecos para portones de zonas
    for (let y = 72; y <= WORLD_H - 72; y += 64) {
      const inPondGate = Math.abs(y - 290) < 62;
      const inMelonGate = Math.abs(y - 710) < 62;
      if (!inPondGate && !inMelonGate) {
        this.outdoorGroup.add(this.add.image(1345, y, 'fence-v').setDepth(y));
      }
    }
    for (let x = 1380; x <= WORLD_W - 80; x += 64) {
      if (Math.abs(x - 1760) > 64) {
        this.outdoorGroup.add(this.add.image(x, 580, 'fence-h').setDepth(580));
      }
    }
    for (let x = 76; x <= 1310; x += 64) {
      if (Math.abs(x - 680) > 62) {
        this.outdoorGroup.add(this.add.image(x, 805, 'fence-h').setDepth(805));
      }
    }

    // Portones con candado de estrella
    this.gateViews = ZONES.map((z) => {
      const sprite = this.add
        .image(z.gatePos.x, z.gatePos.y, `gate-${z.gateType}-locked`)
        .setDepth(z.gatePos.y + 10);
      const starBadge = this.add
        .image(z.gatePos.x, z.gatePos.y - 26, 'icon-star')
        .setScale(0.45)
        .setDepth(z.gatePos.y + 20);
      const starLabel = this.add
        .text(z.gatePos.x, z.gatePos.y - 26, `${z.starsRequired}`, {
          fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#5E3A24',
          stroke: '#FFF9EB',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(z.gatePos.y + 21);
      this.outdoorGroup.add([sprite, starBadge, starLabel]);
      return {
        id: z.id,
        starsRequired: z.starsRequired,
        gateType: z.gateType,
        x: z.gatePos.x,
        y: z.gatePos.y,
        sprite,
        starBadge,
        starLabel,
      };
    });

    // Cercas parciales del corral abierto
    [164, 228].forEach((fx) => {
      this.outdoorGroup.add(this.add.image(fx, 562, 'fence-h').setDepth(562));
      this.outdoorGroup.add(this.add.image(fx, 738, 'fence-h').setDepth(738));
    });
    this.outdoorGroup.add(this.add.image(348, 738, 'fence-h').setDepth(738));

    // Árboles y arbustos decorativos
    DECOR_TREES.forEach((t) => {
      this.outdoorGroup.add(this.add.image(t.x, t.y, 'tree-cozy').setDepth(t.y + 20));
    });
    DECOR_BUSHES.forEach((b) => {
      this.outdoorGroup.add(this.add.image(b.x, b.y, 'bush-cozy').setDepth(b.y + 10));
    });

    // 2) Cabaña SIN cama afuera + ventanas iluminables al anochecer + guía de luna sobre puerta
    this.cabinSprite = this.add.image(CABIN_POS.x, CABIN_POS.y, 'cabin-cozy').setDepth(CABIN_POS.y + 48);
    this.cabinGlowL = this.add
      .image(CABIN_POS.x - 54, CABIN_POS.y + 27, 'cabin-window-glow')
      .setDepth(CABIN_POS.y + 50)
      .setVisible(false);
    this.cabinGlowR = this.add
      .image(CABIN_POS.x + 54, CABIN_POS.y + 27, 'cabin-window-glow')
      .setDepth(CABIN_POS.y + 50)
      .setVisible(false);
    this.cabinDoorMat = this.add
      .image(CABIN_DOOR_POS.x, CABIN_DOOR_POS.y + 8, 'room-door-mat')
      .setScale(0.65)
      .setDepth(12);

    this.cabinMoonGuide = this.add
      .image(CABIN_DOOR_POS.x, CABIN_DOOR_POS.y - 54, 'icon-moon')
      .setDepth(CABIN_POS.y + 130)
      .setScale(0.74)
      .setVisible(false);
    this.tweens.add({
      targets: this.cabinMoonGuide,
      y: CABIN_DOOR_POS.y - 64,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.outdoorGroup.add([
      this.cabinSprite,
      this.cabinGlowL,
      this.cabinGlowR,
      this.cabinDoorMat,
      this.cabinMoonGuide,
    ]);
    this.cabinDoorBeacon = this.createTargetBeacon(
      CABIN_DOOR_POS.x,
      CABIN_DOOR_POS.y + 6,
      0xffd93b,
      null,
      this.outdoorGroup
    );

    // 2b) Toque estacional: Navidad (hasta 26 dic) o Verano (desde 27 dic)
    if (SEASON_THEME === 'christmas') {
      const garland = this.add
        .image(CABIN_POS.x, CABIN_POS.y - 2, 'cabin-garland-xmas')
        .setDepth(CABIN_POS.y + 52);
      const xmasTree = this.add
        .image(390, 172, 'xmas-tree')
        .setDepth(196);
      const snowman = this.add
        .image(110, 250, 'xmas-snowman')
        .setDepth(272);
      this.outdoorGroup.add([garland, xmasTree, snowman]);

      if (!IS_SMART_TV) {
        for (let i = 0; i < 8; i += 1) {
          const sx = Phaser.Math.Between(40, 920);
          const sy = Phaser.Math.Between(30, 520);
          const flake = this.add
            .image(sx, sy, 'snowflake')
            .setDepth(1880)
            .setScrollFactor(0)
            .setAlpha(0.75)
            .setScale(0.7 + (i % 3) * 0.2);
          this.outdoorGroup.add(flake);
          this.snowflakes.push({
            sprite: flake,
            speed: 22 + (i % 4) * 8,
            swayPhase: i * 0.9,
          });
        }
      }
    } else if (SEASON_THEME === 'summer') {
      const bunting = this.add
        .image(CABIN_POS.x, CABIN_POS.y - 4, 'cabin-garland-summer')
        .setDepth(CABIN_POS.y + 52);
      const umbrella = this.add
        .image(392, 232, 'summer-umbrella')
        .setDepth(248);
      const pool = this.add
        .image(115, 258, 'summer-pool')
        .setDepth(266);
      const sun1 = this.add.image(472, 224, 'sunflower-decor').setDepth(230);
      const sun2 = this.add.image(615, 534, 'sunflower-decor').setDepth(540);
      this.outdoorGroup.add([bunting, umbrella, pool, sun1, sun2]);
    }

    // 3) Baúl, Pozo de agua, Caja de Zanahorias, Canasta de Cosecha
    this.chestSprite = this.add.image(CHEST_POS.x, CHEST_POS.y, 'chest-closed').setDepth(CHEST_POS.y + 16);
    this.chestBeacon = this.createTargetBeacon(
      CHEST_POS.x,
      CHEST_POS.y + 8,
      0xffe600,
      68,
      this.outdoorGroup
    );

    this.wellSprite = this.add.image(WELL_POS.x, WELL_POS.y - 6, 'well-cozy').setDepth(WELL_POS.y + 18);
    this.wellBeacon = this.createTargetBeacon(
      WELL_POS.x,
      WELL_POS.y + 12,
      0x1fd6ff,
      80,
      this.outdoorGroup
    );

    this.feedBoxSprite = this.add
      .image(FEED_BOX_POS.x, FEED_BOX_POS.y, 'feed-box')
      .setDepth(FEED_BOX_POS.y + 14);
    this.feedBeacon = this.createTargetBeacon(
      FEED_BOX_POS.x,
      FEED_BOX_POS.y + 8,
      0xff8c1a,
      62,
      this.outdoorGroup
    );

    this.basketSprite = this.add
      .image(BASKET_POS.x, BASKET_POS.y, 'harvest-basket')
      .setDepth(BASKET_POS.y + 14);
    this.basketBeacon = this.createTargetBeacon(
      BASKET_POS.x,
      BASKET_POS.y + 8,
      0xff7b1c,
      62,
      this.outdoorGroup
    );

    this.outdoorGroup.add([
      this.chestSprite,
      this.wellSprite,
      this.feedBoxSprite,
      this.basketSprite,
    ]);

    // 4) Parcelas de cultivo
    this.plotViews = PLOT_POSITIONS.map((cfg, idx) => {
      const soil = this.add.image(cfg.x, cfg.y, 'plot-dry').setDepth(15);
      const crop = this.add.image(cfg.x, cfg.y - 14, 'crop-seed').setDepth(cfg.y + 12);
      this.outdoorGroup.add([soil, crop]);
      return {
        id: idx,
        x: cfg.x,
        y: cfg.y,
        cropType: cfg.cropType,
        soil,
        crop,
      };
    });

    // 5) Manzanos sacudibles
    this.treeViews = FRUIT_TREES.map((t, idx) => {
      const sprite = this.add.image(t.x, t.y, 'tree-apple-full').setDepth(t.y + 22);
      this.outdoorGroup.add(sprite);
      return { id: idx, x: t.x, y: t.y, sprite };
    });

    // 6) Animales de granja (Gallina y Oveja)
    this.animalViews = ANIMAL_SPOTS.map((a, idx) => {
      const sprite = this.add
        .image(a.x, a.y, `animal-${a.type}-0`)
        .setDepth(a.y + 10);
      const heartHint = this.add
        .image(a.x, a.y - 36, 'heart-pink')
        .setScale(0.7)
        .setAlpha(0.85)
        .setDepth(a.y + 25);
      this.tweens.add({
        targets: heartHint,
        y: a.y - 44,
        duration: 850 + idx * 140,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.outdoorGroup.add([sprite, heartHint]);
      return {
        id: idx,
        type: a.type,
        baseX: a.x,
        baseY: a.y,
        x: a.x,
        y: a.y,
        sprite,
        heartHint,
        animTimer: idx * 0.35,
        frame: 0,
      };
    });

    // 7) Objetos desordenados diarios
    this.createClutterSprites();

    // 8) Mariposas de día y luciérnagas de anochecer (omitidas en Smart TV liviano)
    if (!IS_SMART_TV) {
      [
        { x: 640, y: 205 },
        { x: 960, y: 540 },
      ].forEach((pos, idx) => {
        const sprite = this.add.image(pos.x, pos.y, 'butterfly-0').setDepth(1400);
        this.outdoorGroup.add(sprite);
        this.butterflies.push({
          sprite,
          baseX: pos.x,
          baseY: pos.y,
          x: pos.x,
          y: pos.y,
          phase: idx * 2.1,
          frameTimer: 0,
          frame: 0,
          cooldown: 0,
        });
      });

      [
        { x: 360, y: 290 },
        { x: 600, y: 420 },
        { x: 890, y: 310 },
        { x: 1090, y: 495 },
        { x: 350, y: 950 },
        { x: 640, y: 980 },
        { x: 960, y: 950 },
      ].forEach((pos, idx) => {
        const sprite = this.add
          .image(pos.x, pos.y, 'firefly-glow')
          .setDepth(1850)
          .setVisible(false);
        this.outdoorGroup.add(sprite);
        this.fireflies.push({
          sprite,
          baseX: pos.x,
          baseY: pos.y,
          x: pos.x,
          y: pos.y,
          phase: idx * 1.7,
          cooldown: 0,
        });
      });
    }

    // 9) Estanque de patos y pesca (3 estrellas)
    this.pondSprite = this.add.image(POND_POS.x, POND_POS.y, 'pond-water').setDepth(6);
    this.fishingDock = this.add.image(FISHING_SPOT.x, FISHING_SPOT.y, 'fishing-dock').setDepth(10);
    this.outdoorGroup.add([this.pondSprite, this.fishingDock]);

    this.pondDuckViews = POND_DUCKS.map((d, idx) => {
      const sprite = this.add.image(d.x, d.y, 'pond-duck-0').setDepth(d.y + 8);
      this.outdoorGroup.add(sprite);
      return {
        id: idx,
        baseX: d.x,
        baseY: d.y,
        x: d.x,
        y: d.y,
        sprite,
        phase: idx * 2.2,
        frameTimer: 0,
        frame: 0,
      };
    });

    // 10) Campo de sandías (5 estrellas)
    this.watermelonViews = WATERMELON_PATCHES.map((w, idx) => {
      const sprite = this.add
        .image(w.x, w.y, 'watermelon-vine-full')
        .setDepth(w.y + 8);
      this.outdoorGroup.add(sprite);
      return { id: idx, x: w.x, y: w.y, sprite };
    });

    // 11) Hongos mágicos del bosque (8 estrellas)
    this.mushroomViews = FOREST_MUSHROOMS.map((m, idx) => {
      const sprite = this.add
        .image(m.x, m.y, 'mushroom-glow')
        .setDepth(m.y + 6);
      if (!IS_SMART_TV) {
        this.tweens.add({
          targets: sprite,
          scaleX: 1.07,
          scaleY: 1.07,
          duration: 1100 + idx * 160,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      this.outdoorGroup.add(sprite);
      return { id: idx, x: m.x, y: m.y, sprite };
    });

    // 12) Caja de sandías y Casillas de lanzadores para defensa de zombies
    this.watermelonCrateSprite = this.add
      .image(WATERMELON_CRATE_POS.x, WATERMELON_CRATE_POS.y, 'watermelon-crate')
      .setDepth(WATERMELON_CRATE_POS.y + 14);
    this.watermelonCrateBeacon = this.createTargetBeacon(
      WATERMELON_CRATE_POS.x,
      WATERMELON_CRATE_POS.y + 8,
      0x66eb3d,
      62,
      this.outdoorGroup
    );
    this.outdoorGroup.add(this.watermelonCrateSprite);

    this.launcherPadViews = LAUNCHER_PADS.map((pad, idx) => {
      const sprite = this.add
        .image(pad.x, pad.y, 'launcher-pad-empty')
        .setDepth(pad.y + 12)
        .setVisible(false);
      const activeAura = this.add
        .image(pad.x, pad.y + 16, 'target-ring')
        .setScale(0.84)
        .setAlpha(0.55)
        .setDepth(pad.y + 1)
        .setTint(0xffe066)
        .setVisible(false);
      const beaconRing = this.add
        .image(pad.x, pad.y + 12, 'target-ring')
        .setScale(0.84)
        .setDepth(pad.y + 2)
        .setTint(0x7dff47)
        .setVisible(false);
      if (!IS_SMART_TV) {
        this.tweens.add({
          targets: beaconRing,
          scaleX: 1.0,
          scaleY: 1.0,
          alpha: 0.9,
          duration: 540,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      this.outdoorGroup.add([sprite, activeAura, beaconRing]);
      return {
        id: idx,
        x: pad.x,
        y: pad.y,
        zone: pad.zone,
        sprite,
        activeAura,
        beaconRing,
        fireCooldown: 0.4 + idx * 0.15,
      };
    });

    // 13) Tiendita visual, Olla mágica y Trampa de miel
    this.shopSprite = this.add
      .image(SHOP_POS.x, SHOP_POS.y, 'shop-stand')
      .setDepth(SHOP_POS.y + 18);
    this.cookingPotSprite = this.add
      .image(COOKING_POT_POS.x, COOKING_POT_POS.y, 'cooking-pot')
      .setDepth(COOKING_POT_POS.y + 14);
    this.honeyTrapSprite = this.add
      .image(HONEY_TRAP_POS.x, HONEY_TRAP_POS.y, 'honey-trap-empty')
      .setDepth(14)
      .setVisible(false);
    this.outdoorGroup.add([this.shopSprite, this.cookingPotSprite, this.honeyTrapSprite]);

    // 14) Charcos de lluvia con ranitas
    this.puddleViews = RAIN_PUDDLES.map((p, idx) => {
      const puddle = this.add.image(p.x, p.y, 'rain-puddle').setDepth(7).setVisible(false);
      const frog = this.add.image(p.x, p.y - 10, 'frog-happy').setDepth(p.y + 12).setVisible(false);
      if (!IS_SMART_TV) {
        this.tweens.add({
          targets: frog,
          y: p.y - 17,
          duration: 520 + idx * 60,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      this.outdoorGroup.add([puddle, frog]);
      return { id: idx, x: p.x, y: p.y, puddle, frog };
    });

    // Gotitas de lluvia ligeras (no en Smart TV)
    if (!IS_SMART_TV) {
      for (let i = 0; i < 16; i += 1) {
        const drop = this.add
          .image(Phaser.Math.Between(30, 950), Phaser.Math.Between(20, 520), 'raindrop')
          .setDepth(1875)
          .setScrollFactor(0)
          .setAlpha(0.7)
          .setVisible(false);
        this.outdoorGroup.add(drop);
        this.raindrops.push({ sprite: drop, speed: 240 + (i % 5) * 35 });
      }
    }

    // 15) Mariposa dorada diaria (+1★)
    const gbSprite = this.add
      .image(760, 320, 'butterfly-gold')
      .setDepth(1850)
      .setScale(1.05);
    this.outdoorGroup.add(gbSprite);
    this.goldButterfly = {
      x: 760,
      y: 320,
      originX: 760,
      originY: 320,
      phase: 0.4,
      sprite: gbSprite,
    };

    // 16) Marca X del tesoro diario
    const tx = this.state.treasure ? this.state.treasure.x : 855;
    const ty = this.state.treasure ? this.state.treasure.y : 150;
    this.treasureSprite = this.add.image(tx, ty, 'treasure-x').setDepth(9);
    if (!IS_SMART_TV) {
      this.tweens.add({
        targets: this.treasureSprite,
        scaleX: 1.12,
        scaleY: 1.12,
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    this.outdoorGroup.add(this.treasureSprite);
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

      this.outdoorGroup.add([shadow, sprite]);

      if (!IS_SMART_TV) {
        this.tweens.add({
          targets: sprite,
          y: item.y - 4,
          duration: 1100 + item.id * 160,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }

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

  createIndoorRoom() {
    const g = this.add.graphics().setDepth(1);
    // Fondo cálido exterior de la habitación
    g.fillStyle(0x2e231e, 1);
    g.fillRect(-160, -140, ROOM_W + 320, ROOM_H + 280);

    // Marco exterior cabaña interior
    g.fillStyle(0x6d4123, 1);
    g.fillRoundedRect(82, 44, ROOM_W - 164, ROOM_H - 76, 22);

    // Pared trasera cálida
    g.fillStyle(0xfff1d6, 1);
    g.fillRoundedRect(94, 56, ROOM_W - 188, 102, 14);
    g.fillStyle(0xc68b59, 1);
    g.fillRect(94, 148, ROOM_W - 188, 10);

    // Piso de madera
    g.fillStyle(0xd69f68, 1);
    g.fillRoundedRect(94, 158, ROOM_W - 188, 286, 14);
    g.lineStyle(2, 0xb87e49, 0.75);
    for (let y = 186; y < 440; y += 28) {
      g.lineBetween(96, y, ROOM_W - 96, y);
    }
    this.indoorGroup.add(g);

    // Ventana interior con cielo dinámico
    const winFrame = this.add.graphics().setDepth(5);
    winFrame.fillStyle(0x7a4924, 1);
    winFrame.fillRoundedRect(ROOM_WINDOW_POS.x - 46, ROOM_WINDOW_POS.y - 34, 92, 68, 10);
    this.roomWindowSky = this.add
      .rectangle(ROOM_WINDOW_POS.x, ROOM_WINDOW_POS.y, 78, 54, 0x8fd8ff)
      .setDepth(6);
    const winCross = this.add.graphics().setDepth(7);
    winCross.lineStyle(4, 0x7a4924, 1);
    winCross.lineBetween(ROOM_WINDOW_POS.x, ROOM_WINDOW_POS.y - 27, ROOM_WINDOW_POS.x, ROOM_WINDOW_POS.y + 27);
    winCross.lineBetween(ROOM_WINDOW_POS.x - 39, ROOM_WINDOW_POS.y, ROOM_WINDOW_POS.x + 39, ROOM_WINDOW_POS.y);
    // Cortinas tiernas
    winCross.fillStyle(0xe67954, 1);
    winCross.fillRoundedRect(ROOM_WINDOW_POS.x - 50, ROOM_WINDOW_POS.y - 34, 16, 66, 6);
    winCross.fillRoundedRect(ROOM_WINDOW_POS.x + 34, ROOM_WINDOW_POS.y - 34, 16, 66, 6);
    this.indoorGroup.add([winFrame, this.roomWindowSky, winCross]);

    // Póster F1 y Estante de Estrellas
    this.roomF1Poster = this.add.image(195, 104, 'room-f1-poster').setDepth(6);
    this.roomShelf = this.add.image(ROOM_SHELF_POS.x, ROOM_SHELF_POS.y, 'room-shelf').setDepth(6);
    this.roomTeddy = this.add.image(ROOM_SHELF_POS.x + 34, ROOM_SHELF_POS.y - 8, 'room-teddy').setDepth(7).setScale(0.75);
    this.indoorGroup.add([this.roomF1Poster, this.roomShelf, this.roomTeddy]);

    // Estrellas ganadas sobre el estante
    for (let i = 0; i < 4; i += 1) {
      const st = this.add
        .image(ROOM_SHELF_POS.x - 38 + i * 19, ROOM_SHELF_POS.y - 2, 'icon-star')
        .setScale(0.32)
        .setDepth(8)
        .setVisible(false);
      this.shelfStars.push(st);
      this.indoorGroup.add(st);
    }

    // Alfombra, cojín del conejo, felpudo de salida
    const rug = this.add.image(405, 292, 'room-rug').setDepth(4);
    const cushion = this.add.image(ROOM_PET_CUSHION_POS.x, ROOM_PET_CUSHION_POS.y, 'room-cushion').setDepth(6);
    const exitMat = this.add.image(ROOM_EXIT_POS.x, ROOM_EXIT_POS.y, 'room-door-mat').setDepth(6);
    this.indoorGroup.add([rug, cushion, exitMat]);

    // Cama interior y velador con lámpara
    this.indoorBed = this.add.image(ROOM_BED_POS.x, ROOM_BED_POS.y, 'bed-cozy').setDepth(ROOM_BED_POS.y + 20);
    this.indoorBedMoonGuide = this.add
      .image(ROOM_BED_POS.x, ROOM_BED_POS.y - 54, 'icon-moon')
      .setDepth(ROOM_BED_POS.y + 120)
      .setScale(0.78)
      .setVisible(false);
    this.tweens.add({
      targets: this.indoorBedMoonGuide,
      y: ROOM_BED_POS.y - 64,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.indoorBedBeacon = this.createTargetBeacon(
      ROOM_BED_POS.x,
      ROOM_BED_POS.y + 12,
      0xffd93b,
      null,
      this.indoorGroup
    );

    this.indoorLamp = this.add.image(ROOM_LAMP_POS.x, ROOM_LAMP_POS.y, 'room-lamp-on').setDepth(ROOM_LAMP_POS.y + 16);
    this.indoorLampGlow = this.add
      .image(ROOM_LAMP_POS.x, ROOM_LAMP_POS.y - 8, 'room-lamp-glow')
      .setDepth(1600);
    this.roomDimOverlay = this.add
      .rectangle(ROOM_W / 2, ROOM_H / 2, ROOM_W + 200, ROOM_H + 200, 0x181c36, 0.34)
      .setDepth(1700)
      .setVisible(false);

    this.indoorGroup.add([
      this.indoorBed,
      this.indoorBedMoonGuide,
      this.indoorLamp,
      this.indoorLampGlow,
      this.roomDimOverlay,
    ]);

    // Camita de Pana al lado de la cama de Joaquín
    this.roomPetBed = this.add
      .image(ROOM_PET_BED_POS.x, ROOM_PET_BED_POS.y, 'pet-bed')
      .setDepth(ROOM_PET_BED_POS.y + 8);
    // Tocadiscos para cambiar las 4 pistas estilo 16-bit
    this.roomRadio = this.add
      .image(ROOM_RADIO_POS.x, ROOM_RADIO_POS.y, 'room-radio')
      .setDepth(ROOM_RADIO_POS.y + 12);
    // Decoraciones comprables en la tiendita
    this.decorRugStar = this.add
      .image(405, 292, 'decor-rug-star')
      .setDepth(5)
      .setVisible(false);
    this.decorStarFrame = this.add
      .image(315, 104, 'decor-star-frame')
      .setDepth(6)
      .setVisible(false);
    this.decorWarmLamp = this.add
      .image(628, 305, 'decor-warm-lamp')
      .setDepth(310)
      .setVisible(false);
    this.indoorGroup.add([
      this.roomPetBed,
      this.roomRadio,
      this.decorRugStar,
      this.decorStarFrame,
      this.decorWarmLamp,
    ]);
  }

  createPlayer() {
    const startX = this.state.playerPos ? this.state.playerPos.x : 520;
    const startY = this.state.playerPos ? this.state.playerPos.y : 365;

    this.playerShadow = this.add.image(startX, startY + 26, 'shadow-soft').setDepth(startY - 1);
    this.player = this.add.image(startX, startY, `${this.playerKey}-down-0`).setDepth(startY + 24);

    this.carriedSprite = this.add
      .image(startX, startY - 52, 'clutter-duck')
      .setScale(0.88)
      .setDepth(startY + 40)
      .setVisible(false);

    this.swordHeldSprite = this.add
      .image(startX + 20, startY + 2, 'sword-swing')
      .setScale(0.72)
      .setDepth(startY + 26)
      .setVisible(false);

    const initialHatTex = this.getActiveHatTexture();
    this.playerHat = this.add
      .image(startX, startY - 29, initialHatTex || 'hat-crown')
      .setDepth(startY + 28)
      .setVisible(Boolean(initialHatTex));
  }

  getActiveHatTexture() {
    if (this.state && this.state.equippedHat) {
      return `hat-${this.state.equippedHat}`;
    }
    if (SEASON_THEME === 'christmas') return 'hat-santa';
    if (SEASON_THEME === 'summer') return 'hat-sun';
    return null;
  }

  createBunny() {
    const bx = this.state.bunny ? this.state.bunny.x : 635;
    const by = this.state.bunny ? this.state.bunny.y : 215;

    this.bunnyShadow = this.add.ellipse(bx, by + 20, 32, 10, 0x162e10, 0.22).setDepth(by - 2);
    this.bunnySprite = this.add.image(bx, by, 'bunny-black-idle').setDepth(by + 16);
    this.bunnyHat = this.add
      .image(bx, by - 22, 'hat-santa')
      .setScale(0.6)
      .setDepth(by + 19)
      .setVisible(false);
    this.bunnyAlertIcon = this.add
      .image(bx, by - 44, 'icon-alert')
      .setScale(0.72)
      .setDepth(1955)
      .setVisible(false);
    this.bunnyNameTag = this.add
      .text(bx, by + 28, 'Pana', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#FFF9EB',
        stroke: '#3A2618',
        strokeThickness: 3.5,
      })
      .setOrigin(0.5)
      .setDepth(by + 20);

    // Burbuja de zanahoria cuando el conejito mascota tiene hambre
    this.bunnyHungryBubble = this.add.container(bx, by - 46).setDepth(1950).setVisible(false);
    const bg = this.add.image(0, 0, 'bubble-bg').setScale(0.75);
    const icon = this.add.image(0, -4, 'icon-carrot').setScale(0.5);
    this.bunnyHungryBubble.add([bg, icon]);

    // Faro naranja cuando hay que darle zanahoria/comida a Pana
    this.bunnyGuideRing = this.add
      .image(bx, by + 10, 'target-ring')
      .setScale(0.9)
      .setDepth(by - 3)
      .setTint(0xff9f1c)
      .setVisible(false);
    this.tweens.add({
      targets: this.bunnyGuideRing,
      scaleX: 1.04,
      scaleY: 1.04,
      alpha: 0.9,
      duration: 550,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.bunnyGuideRipple = this.add
      .image(bx, by + 10, 'target-ripple')
      .setScale(0.82)
      .setAlpha(0.9)
      .setDepth(by - 4)
      .setTint(0xff9f1c)
      .setVisible(false);
    this.tweens.add({
      targets: this.bunnyGuideRipple,
      scaleX: 1.24,
      scaleY: 1.24,
      alpha: 0,
      duration: 1100,
      repeat: -1,
      ease: 'Cubic.easeOut',
    });
  }

  createProximityIndicators() {
    this.glowRing = this.add.image(0, 0, 'glow-ring').setDepth(16).setVisible(false);
    this.tweens.add({
      targets: this.glowRing,
      scaleX: 1.1,
      scaleY: 1.1,
      alpha: 0.85,
      duration: 550,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.compassArrow = this.add.image(0, 0, 'compass-arrow').setDepth(1950).setVisible(false);
    this.tweens.add({
      targets: this.compassArrow,
      scaleX: 1.15,
      scaleY: 1.15,
      duration: 480,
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

  createAtmosphereOverlays() {
    this.duskOverlay = this.add
      .rectangle(WORLD_W / 2, WORLD_H / 2, WORLD_W * 2, WORLD_H * 2, PALETTE.duskTint, 1)
      .setDepth(1900)
      .setScrollFactor(0)
      .setAlpha(0);
  }

  setupCamera() {
    const cam = this.cameras.main;
    cam.startFollow(this.player, true, 0.14, 0.14);

    const updateZoom = () => {
      const w = this.scale.width || window.innerWidth;
      const h = this.scale.height || window.innerHeight;
      let zoom;
      if (this.state && this.state.inHouse) {
        zoom = Phaser.Math.Clamp(Math.min(w / 780, h / 500), 0.78, 1.25);
      } else if (IS_SMART_TV) {
        zoom = Phaser.Math.Clamp(Math.min(w / 1080, h / 610), 0.72, 1.0);
      } else {
        zoom = Phaser.Math.Clamp(Math.min(w / 880, h / 520), 0.72, 1.15);
      }
      cam.setZoom(zoom);
    };

    this.updateCameraZoom = updateZoom;
    updateZoom();
    this.scale.on('resize', updateZoom, this);
  }

  applySceneLocation(inHouse, placeAtDoor = true) {
    this.state.inHouse = Boolean(inHouse);
    this.outdoorGroup.setVisible(!inHouse);
    this.indoorGroup.setVisible(inHouse);

    const cam = this.cameras.main;
    if (inHouse) {
      cam.setBounds(-80, -40, ROOM_W + 160, ROOM_H + 80);
      if (placeAtDoor) {
        this.player.setPosition(ROOM_SPAWN.x, ROOM_SPAWN.y);
      }
      if (this.state.bunny.status === 'pet') {
        this.bunnySprite.setPosition(
          Phaser.Math.Clamp(this.player.x + 42, ROOM_BOUNDS.minX, ROOM_BOUNDS.maxX),
          Phaser.Math.Clamp(this.player.y - 10, ROOM_BOUNDS.minY, ROOM_BOUNDS.maxY)
        );
      }
    } else {
      cam.setBounds(-70, -60, WORLD_W + 140, WORLD_H + 130);
      if (placeAtDoor) {
        this.player.setPosition(CABIN_DOOR_POS.x, CABIN_DOOR_POS.y + 18);
      }
      if (this.state.bunny.status === 'pet') {
        this.bunnySprite.setPosition(
          Phaser.Math.Clamp(this.player.x + 44, WALKABLE_BOUNDS.minX, WALKABLE_BOUNDS.maxX),
          Phaser.Math.Clamp(this.player.y + 12, WALKABLE_BOUNDS.minY, WALKABLE_BOUNDS.maxY)
        );
      }
    }

    if (this.updateCameraZoom) this.updateCameraZoom();
    this.playerShadow.setPosition(this.player.x, this.player.y + 26).setDepth(this.player.y - 1);
    this.player.setDepth(this.player.y + 24);
    this.carriedSprite.setPosition(this.player.x, this.player.y - 52).setDepth(this.player.y + 36);
    if (this.playerHat) {
      this.playerHat.setPosition(this.player.x, this.player.y - 29).setDepth(this.player.y + 26);
    }
    if (this.bunnyHat) {
      this.bunnyHat.setPosition(this.bunnySprite.x, this.bunnySprite.y - 22).setDepth(this.bunnySprite.y + 20);
    }
    if (this.bunnyNameTag) {
      this.bunnyNameTag
        .setPosition(this.bunnySprite.x, this.bunnySprite.y + 30)
        .setDepth(this.bunnySprite.y + 22);
    }
    if (this.bunnyGuideRing) {
      this.bunnyGuideRing
        .setPosition(this.bunnySprite.x, this.bunnySprite.y + 10)
        .setDepth(this.bunnySprite.y - 3);
    }
    if (this.bunnyGuideRipple) {
      this.bunnyGuideRipple
        .setPosition(this.bunnySprite.x, this.bunnySprite.y + 10)
        .setDepth(this.bunnySprite.y - 4);
    }
    this.syncWorldVisuals();
  }

  setupInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });
    this.prevGamepadAction = false;
    this.tvInputActive = IS_SMART_TV;
    this.remoteTapImpulse = { x: 0, y: 0, timer: 0 };

    const tvKeys = ['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    const moveKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];

    const onWindowKeyDown = (event) => {
      const code = event.code;
      const kc = event.keyCode;
      if (tvKeys.includes(code) || [13, 32, 37, 38, 39, 40].includes(kc)) {
        event.preventDefault();
      }
      if (moveKeys.includes(code) || [37, 38, 39, 40].includes(kc)) {
        this.setTvInputMode(true);
      }

      if (IS_SMART_TV) {
        let ix = 0;
        let iy = 0;
        if (code === 'ArrowLeft' || kc === 37) ix = -1;
        else if (code === 'ArrowRight' || kc === 39) ix = 1;
        else if (code === 'ArrowUp' || kc === 38) iy = -1;
        else if (code === 'ArrowDown' || kc === 40) iy = 1;
        if (ix !== 0 || iy !== 0) {
          this.remoteTapImpulse = { x: ix, y: iy, timer: 0.16 };
        }
      }

      if (event.repeat) return;
      if (code === 'Space' || code === 'Enter' || code === 'KeyE' || kc === 13 || kc === 32) {
        soundManager.unlock();
        this.setTvInputMode(true);
        if (this.state && this.state.zombieNight && this.state.zombieNight.status === 'lost') {
          this.retryZombieNight();
        } else {
          this.handleActionPress();
        }
      }
    };

    const onGamepadConnected = () => {
      soundManager.unlock();
      this.setTvInputMode(true);
    };

    const onTouchMode = () => {
      this.tvInputActive = false;
    };

    const onBuyShopItem = (itemId) => this.buyShopItem(itemId);
    const onCookRecipe = (payload) => this.cookRecipe(payload);
    const onOpenAlbum = () => this.openAlbumModal();
    const onModalClosed = () => {
      this.modalOpen = false;
    };

    window.addEventListener('keydown', onWindowKeyDown);
    window.addEventListener('gamepadconnected', onGamepadConnected);

    this.game.events.on('joystick-move', this.onJoystickMove, this);
    this.game.events.on('action-pressed', this.handleActionPress, this);
    this.game.events.on('retry-zombie-night', this.retryZombieNight, this);
    this.game.events.on('touch-input-mode', onTouchMode, this);
    this.game.events.on('buy-shop-item', onBuyShopItem, this);
    this.game.events.on('cook-recipe', onCookRecipe, this);
    this.game.events.on('open-album-request', onOpenAlbum, this);
    this.game.events.on('modal-closed', onModalClosed, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', onWindowKeyDown);
      window.removeEventListener('gamepadconnected', onGamepadConnected);
      this.game.events.off('joystick-move', this.onJoystickMove, this);
      this.game.events.off('action-pressed', this.handleActionPress, this);
      this.game.events.off('retry-zombie-night', this.retryZombieNight, this);
      this.game.events.off('touch-input-mode', onTouchMode, this);
      this.game.events.off('buy-shop-item', onBuyShopItem, this);
      this.game.events.off('cook-recipe', onCookRecipe, this);
      this.game.events.off('open-album-request', onOpenAlbum, this);
      this.game.events.off('modal-closed', onModalClosed, this);
    });
  }

  setTvInputMode(active) {
    if (this.tvInputActive === active) return;
    this.tvInputActive = active;
    this.game.events.emit('tv-input-mode', active);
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

  getCarriedTextureKey(type) {
    if (!type) return 'clutter-duck';
    if (CLUTTER_TYPES.includes(type)) return `clutter-${type}`;
    return `item-${type}`;
  }

  syncWorldVisuals() {
    const inHouse = Boolean(this.state.inHouse);
    const zombieStatus = this.state.zombieNight.status;
    const isZombieNight = zombieStatus !== 'idle';
    const isDusk = Boolean(this.state.bedEnabled) || isZombieNight;

    // Parcelas
    this.state.plots.forEach((p, idx) => {
      const view = this.plotViews[idx];
      if (!view) return;
      view.soil.setTexture(p.wateredToday ? 'plot-wet' : 'plot-dry');
      view.crop.setTexture(this.getCropTextureKey(p));
      view.crop.setAlpha(p.stage === 0 ? 0.7 : 1);
      view.crop.setScale(1);
    });

    // Objetos desordenados
    this.state.clutter.forEach((item, idx) => {
      const view = this.clutterSprites[idx];
      if (!view) return;
      const visible = !inHouse && !item.collected;
      view.sprite.setVisible(visible);
      view.shadow.setVisible(visible);
    });

    // Manzanos
    this.state.treesShaken.forEach((shaken, idx) => {
      const view = this.treeViews[idx];
      if (view) view.sprite.setTexture(shaken ? 'tree-apple-empty' : 'tree-apple-full');
    });

    // Portones de zonas
    this.gateViews.forEach((g) => {
      const unlocked = Boolean(this.state.unlockedZones[g.id]);
      g.sprite.setTexture(`gate-${g.gateType}-${unlocked ? 'open' : 'locked'}`);
      g.starBadge.setVisible(!inHouse && !unlocked);
      g.starLabel.setVisible(!inHouse && !unlocked);
    });

    // Campo de sandías y hongos del bosque
    this.state.watermelonsPicked.forEach((picked, idx) => {
      const view = this.watermelonViews[idx];
      if (view) view.sprite.setTexture(picked ? 'watermelon-vine-empty' : 'watermelon-vine-full');
    });
    this.state.mushroomsPicked.forEach((picked, idx) => {
      const view = this.mushroomViews[idx];
      if (view) view.sprite.setVisible(!inHouse && !picked);
    });

    // Caja de sandías y casillas de lanzadores
    const carrying = this.state.carryingItemType;
    const showDefense = zombieStatus === 'prep' || zombieStatus === 'wave';
    const hasEmptyPad = LAUNCHER_PADS.some(
      (p, idx) =>
        (p.zone === 'base' || this.state.unlockedZones[p.zone]) &&
        !this.state.zombieNight.launchers[idx]
    );
    if (this.watermelonCrateSprite) {
      this.watermelonCrateSprite.setVisible(!inHouse);
      this.watermelonCrateBeacon.setVisible(
        !inHouse &&
          showDefense &&
          this.state.zombieNight.crateStock > 0 &&
          carrying !== 'watermelon' &&
          hasEmptyPad
      );
    }
    this.launcherPadViews.forEach((pad, idx) => {
      const zoneOk = pad.zone === 'base' || this.state.unlockedZones[pad.zone];
      const planted = Boolean(this.state.zombieNight.launchers[idx]);
      pad.sprite.setVisible(!inHouse && isZombieNight && zoneOk);
      pad.sprite.setTexture(planted ? 'launcher-watermelon' : 'launcher-pad-empty');
      if (pad.activeAura) {
        pad.activeAura.setVisible(!inHouse && isZombieNight && zoneOk && planted);
      }
      pad.beaconRing.setVisible(
        !inHouse && showDefense && zoneOk && !planted && carrying === 'watermelon'
      );
    });

    // Corazones guía en animales pendientes
    this.state.animalsPetted.forEach((petted, idx) => {
      const view = this.animalViews[idx];
      if (view) view.heartHint.setVisible(!inHouse && !petted);
    });

    // Objeto sobre la cabeza y espada de defensa
    if (carrying) {
      this.carriedSprite.setTexture(this.getCarriedTextureKey(carrying));
      this.carriedSprite.setVisible(true);
    } else {
      this.carriedSprite.setVisible(false);
    }
    if (this.swordHeldSprite) {
      this.swordHeldSprite.setVisible(!inHouse && showDefense && !carrying);
    }

    // Aros y faros guía de contexto
    const carryingClutter = CLUTTER_TYPES.includes(carrying);
    const carryingHarvest = CARRIED_HARVEST_TYPES.includes(carrying) && !(showDefense && carrying === 'watermelon');
    const unwateredExists = this.state.plots.some((p) => !p.wateredToday);
    const bunnyHungry =
      this.state.bunny.status === 'pet' && this.state.bunny.hunger <= BUNNY_HUNGRY_THRESHOLD;
    const bedReady = Boolean(this.state.bedEnabled);

    this.chestBeacon.setVisible(!inHouse && carryingClutter);
    this.wellBeacon.setVisible(!inHouse && this.state.waterCharges === 0 && unwateredExists);
    this.basketBeacon.setVisible(!inHouse && carryingHarvest);
    this.feedBeacon.setVisible(!inHouse && bunnyHungry && !CARRIED_FOOD_TYPES.includes(carrying));
    this.cabinDoorBeacon.setVisible(!inHouse && bedReady);
    this.indoorBedBeacon.setVisible(inHouse && bedReady);

    // Atardecer, ventanas iluminadas, mariposas y luciérnagas
    this.cabinGlowL.setVisible(!inHouse && isDusk);
    this.cabinGlowR.setVisible(!inHouse && isDusk);
    this.cabinMoonGuide.setVisible(!inHouse && bedReady);
    this.indoorBedMoonGuide.setVisible(inHouse && bedReady);

    this.duskOverlay.setAlpha(!inHouse && isDusk ? 0.24 : this.state.weather === 'rain' && !inHouse ? 0.1 : 0);
    this.butterflies.forEach((b) => b.sprite.setVisible(!inHouse && !isDusk && b.cooldown <= 0));
    this.fireflies.forEach((f) => f.sprite.setVisible(!inHouse && isDusk && f.cooldown <= 0));
    const isRain = this.state.weather === 'rain';
    this.snowflakes.forEach((f) => f.sprite.setVisible(!inHouse && !isRain));
    this.raindrops.forEach((r) => r.sprite.setVisible(!inHouse && isRain));

    // Charcos y ranitas
    this.puddleViews.forEach((pv) => {
      const showPud = !inHouse && isRain;
      pv.puddle.setVisible(showPud);
      pv.frog.setVisible(showPud && !this.state.puddlesClaimed[pv.id]);
    });

    // Mariposa dorada y tesoro diario
    if (this.goldButterfly) {
      this.goldButterfly.sprite.setVisible(!inHouse && !this.state.goldButterflyCaughtToday);
    }
    if (this.treasureSprite && this.state.treasure) {
      this.treasureSprite
        .setPosition(this.state.treasure.x, this.state.treasure.y)
        .setTexture(this.state.treasure.found ? 'treasure-chest-open' : 'treasure-x')
        .setVisible(!inHouse);
    }

    // Trampa de miel
    if (this.honeyTrapSprite) {
      this.honeyTrapSprite
        .setTexture(this.state.honeyTrapActive ? 'honey-trap-active' : 'honey-trap-empty')
        .setVisible(!inHouse && (showDefense || this.state.honeyTrapActive));
    }

    // Sombrero equipado y espada brillante
    if (this.playerHat) {
      const hatTex = this.getActiveHatTexture();
      if (hatTex) this.playerHat.setTexture(hatTex);
      this.playerHat.setVisible(Boolean(hatTex) && !this.isTransitioning);
    }
    if (this.swordHeldSprite) {
      const hasShiny = this.state.ownedItems.includes('shiny-sword');
      this.swordHeldSprite.setTint(hasShiny ? 0x9cf0ff : 0xffffff);
    }

    // Visibilidad y aspecto del conejo negro ("Pana")
    const showBunny = !inHouse || this.state.bunny.status === 'pet';
    this.bunnySprite.setVisible(showBunny);
    this.bunnyShadow.setVisible(showBunny);
    if (this.bunnyHat) {
      const activeHat = this.getActiveHatTexture();
      this.bunnyHat.setVisible(showBunny && Boolean(activeHat) && (this.state.equippedHat || SEASON_THEME === 'christmas'));
    }
    if (this.bunnyNameTag) this.bunnyNameTag.setVisible(showBunny);
    if (!showBunny) {
      this.bunnyHungryBubble.setVisible(false);
      if (this.bunnyAlertIcon) this.bunnyAlertIcon.setVisible(false);
    }
    const showBunnyFeedGuide =
      showBunny &&
      (carrying === 'carrot-food' ||
        (CARRIED_FOOD_TYPES.includes(carrying) && (bunnyHungry || this.state.bunny.status === 'wild')));
    if (this.bunnyGuideRing) this.bunnyGuideRing.setVisible(showBunnyFeedGuide);
    if (this.bunnyGuideRipple) this.bunnyGuideRipple.setVisible(showBunnyFeedGuide);

    // Interior de la casa: lámpara, cielo en ventana, trofeos por día y decoraciones compradas
    const lampOn = Boolean(this.state.lampOn);
    this.indoorLamp.setTexture(lampOn ? 'room-lamp-on' : 'room-lamp-off');
    this.indoorLampGlow.setVisible(inHouse && lampOn);
    this.roomDimOverlay.setVisible(inHouse && !lampOn);
    this.roomWindowSky.setFillStyle(isDusk ? 0x3b3578 : isRain ? 0x7699b8 : 0x8fd8ff);
    this.roomTeddy.setVisible(inHouse && this.state.day >= 2);
    if (this.decorRugStar) this.decorRugStar.setVisible(inHouse && this.state.ownedItems.includes('cozy-rug'));
    if (this.decorStarFrame) this.decorStarFrame.setVisible(inHouse && this.state.ownedItems.includes('star-frame'));
    if (this.decorWarmLamp) this.decorWarmLamp.setVisible(inHouse && this.state.ownedItems.includes('warm-lamp'));
    this.shelfStars.forEach((st, idx) => {
      st.setVisible(inHouse && idx < Math.min(this.state.stars, this.shelfStars.length));
    });
  }

  update(time, delta) {
    if (this.isTransitioning) return;

    const dt = Math.min(delta / 1000, 0.05);
    const realDt = Math.min(delta / 1000, 0.25);

    if (this.speedBuffTimer > 0) {
      this.speedBuffTimer = Math.max(0, this.speedBuffTimer - realDt);
      if (this.speedBuffTimer === 0) this.emitHudUpdate();
    }
    if (this.rapidFireTimer > 0) {
      this.rapidFireTimer = Math.max(0, this.rapidFireTimer - realDt);
      if (this.rapidFireTimer === 0) this.emitHudUpdate();
    }

    this.updateMovement(dt);

    if (!this.state.inHouse) {
      this.updateAnimals(dt);
      this.updatePondDucks(time, dt);
      this.updateAmbientBugs(time, dt);
      this.updateZombieNight(dt, realDt);
      const isRain = this.state.weather === 'rain';
      if (!isRain && this.snowflakes.length > 0) {
        const viewW = this.scale.width || 960;
        const viewH = this.scale.height || 540;
        this.snowflakes.forEach((f) => {
          f.sprite.y += f.speed * dt;
          f.sprite.x += Math.sin(time * 0.0015 + f.swayPhase) * 12 * dt;
          if (f.sprite.y > viewH + 16) {
            f.sprite.y = -12;
            f.sprite.x = Phaser.Math.Between(30, Math.max(200, viewW - 30));
          }
        });
      }
      if (isRain && this.raindrops.length > 0) {
        const viewW = this.scale.width || 960;
        const viewH = this.scale.height || 540;
        this.raindrops.forEach((r) => {
          r.sprite.y += r.speed * dt;
          r.sprite.x -= 28 * dt;
          if (r.sprite.y > viewH + 16 || r.sprite.x < -10) {
            r.sprite.y = -14;
            r.sprite.x = Phaser.Math.Between(20, Math.max(220, viewW + 40));
          }
        });
      }
      if (this.goldButterfly && !this.state.goldButterflyCaughtToday) {
        this.goldButterfly.phase += dt * 1.15;
        this.goldButterfly.x = this.goldButterfly.originX + Math.sin(this.goldButterfly.phase) * 190;
        this.goldButterfly.y =
          this.goldButterfly.originY + Math.cos(this.goldButterfly.phase * 1.7) * 95;
        this.goldButterfly.sprite
          .setPosition(this.goldButterfly.x, this.goldButterfly.y)
          .setFlipX(Math.cos(this.goldButterfly.phase) < 0);
      }
    }

    this.updateBunny(dt);
    this.updateProximityContext(time);
    this.updateCompassGuide();

    this.saveMoveTimer += dt;
    if (this.saveMoveTimer >= 1.2) {
      this.saveMoveTimer = 0;
      this.state.playerPos = {
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
      };
      this.state.bunny.x = Math.round(this.bunnySprite.x);
      this.state.bunny.y = Math.round(this.bunnySprite.y);
      SaveManager.save(this.state);
    }
  }

  updateCompassGuide() {
    if (!this.compassArrow) return;

    const carrying = this.state.carryingItemType;
    const carryingClutter = CLUTTER_TYPES.includes(carrying);
    const zombieStatus = this.state.zombieNight.status;
    const showDefense = zombieStatus === 'prep' || zombieStatus === 'wave';
    const carryingHarvest = CARRIED_HARVEST_TYPES.includes(carrying) && !(showDefense && carrying === 'watermelon');
    const unwateredExists = this.state.plots.some((p) => !p.wateredToday);
    const bunnyHungry =
      this.state.bunny.status === 'pet' && this.state.bunny.hunger <= BUNNY_HUNGRY_THRESHOLD;

    let target = null;
    if (this.state.inHouse) {
      if (CARRIED_FOOD_TYPES.includes(carrying) && this.state.bunny.status === 'pet') {
        target = { x: this.bunnySprite.x, y: this.bunnySprite.y, tint: 0xff9f1c };
      }
    } else if (showDefense && carrying === 'watermelon') {
      const emptyPad = this.launcherPadViews.find(
        (p, idx) =>
          (p.zone === 'base' || this.state.unlockedZones[p.zone]) &&
          !this.state.zombieNight.launchers[idx]
      );
      if (emptyPad) target = { x: emptyPad.x, y: emptyPad.y, tint: 0x7dff47 };
    } else if (carryingClutter) {
      target = { x: CHEST_POS.x, y: CHEST_POS.y, tint: 0xffe600 };
    } else if (carrying === 'carrot-food') {
      target = { x: this.bunnySprite.x, y: this.bunnySprite.y, tint: 0xff9f1c };
    } else if (carryingHarvest) {
      target = { x: BASKET_POS.x, y: BASKET_POS.y, tint: 0xff7b1c };
    } else if (
      showDefense &&
      this.state.zombieNight.crateStock > 0 &&
      this.launcherPadViews.some(
        (p, idx) =>
          (p.zone === 'base' || this.state.unlockedZones[p.zone]) &&
          !this.state.zombieNight.launchers[idx]
      )
    ) {
      target = { x: WATERMELON_CRATE_POS.x, y: WATERMELON_CRATE_POS.y, tint: 0x66eb3d };
    } else if (this.state.waterCharges === 0 && unwateredExists) {
      target = { x: WELL_POS.x, y: WELL_POS.y, tint: 0x1fd6ff };
    } else if (bunnyHungry) {
      target = { x: FEED_BOX_POS.x, y: FEED_BOX_POS.y, tint: 0xff8c1a };
    } else if (this.state.bedEnabled) {
      target = { x: CABIN_DOOR_POS.x, y: CABIN_DOOR_POS.y, tint: 0xffd93b };
    }

    if (target) {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, target.x, target.y);
      if (dist > 210) {
        const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y);
        this.compassArrow
          .setPosition(this.player.x + Math.cos(angle) * 68, this.player.y + Math.sin(angle) * 56)
          .setRotation(angle)
          .setTint(target.tint)
          .setVisible(true);
        return;
      }
    }

    this.compassArrow.setVisible(false);
  }

  readGamepadInput() {
    let gx = 0;
    let gy = 0;
    let actionDown = false;

    const pads =
      typeof navigator !== 'undefined' && navigator.getGamepads
        ? navigator.getGamepads()
        : [];
    let gp = null;
    for (let i = 0; i < pads.length; i += 1) {
      if (pads[i] && pads[i].connected) {
        gp = pads[i];
        break;
      }
    }

    if (gp) {
      if (gp.axes && gp.axes.length >= 2) {
        const ax = gp.axes[0] || 0;
        const ay = gp.axes[1] || 0;
        if (Math.abs(ax) > 0.24) gx += ax;
        if (Math.abs(ay) > 0.24) gy += ay;
      }

      if (gp.buttons) {
        if (gp.buttons[12] && gp.buttons[12].pressed) gy -= 1; // D-pad Arriba
        if (gp.buttons[13] && gp.buttons[13].pressed) gy += 1; // D-pad Abajo
        if (gp.buttons[14] && gp.buttons[14].pressed) gx -= 1; // D-pad Izquierda
        if (gp.buttons[15] && gp.buttons[15].pressed) gx += 1; // D-pad Derecha

        // Botones principales A/B/X/Y o Start para que un niño de 4 años acierte fácil
        for (const idx of [0, 1, 2, 3, 9]) {
          if (gp.buttons[idx] && gp.buttons[idx].pressed) {
            actionDown = true;
            break;
          }
        }
      }

      // Soporte hat-switch (axes[9]) usado por algunos controles Bluetooth genéricos
      if (gp.axes && gp.axes.length > 9) {
        const hat = gp.axes[9];
        if (hat >= -1.05 && hat <= 1.05) {
          if (hat < -0.75 || hat > 0.85) gy -= 1;
          else if (hat > -0.65 && hat < -0.2) gx += 1;
          else if (hat >= -0.2 && hat <= 0.4) gy += 1;
          else if (hat > 0.4 && hat <= 0.85) gx -= 1;
        }
      }
    }

    if (Math.hypot(gx, gy) > 0.1) {
      this.setTvInputMode(true);
    }

    if (actionDown && !this.prevGamepadAction) {
      soundManager.unlock();
      this.setTvInputMode(true);
      if (this.state && this.state.zombieNight && this.state.zombieNight.status === 'lost') {
        this.retryZombieNight();
      } else {
        this.handleActionPress();
      }
    }
    this.prevGamepadAction = actionDown;

    return { gx, gy };
  }

  updateMovement(dt) {
    if (this.modalOpen) return;
    let vx = this.joystickVector.x;
    let vy = this.joystickVector.y;

    if (this.cursors.left.isDown || this.wasd.left.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.wasd.right.isDown) vx += 1;
    if (this.cursors.up.isDown || this.wasd.up.isDown) vy -= 1;
    if (this.cursors.down.isDown || this.wasd.down.isDown) vy += 1;

    if (this.remoteTapImpulse && this.remoteTapImpulse.timer > 0) {
      this.remoteTapImpulse.timer = Math.max(0, this.remoteTapImpulse.timer - dt);
      if (IS_SMART_TV && vx === 0 && vy === 0) {
        vx += this.remoteTapImpulse.x;
        vy += this.remoteTapImpulse.y;
      }
    }

    const { gx, gy } = this.readGamepadInput();
    vx += gx;
    vy += gy;

    const len = Math.hypot(vx, vy);
    if (len > 0.08) {
      const scale = len > 1 ? 1 / len : 1;
      const moveSpeed = this.speedBuffTimer > 0 ? PLAYER_SPEED * 1.48 : PLAYER_SPEED;
      const moveX = vx * scale * moveSpeed * dt;
      const moveY = vy * scale * moveSpeed * dt;

      this.moveWithSlide(moveX, moveY);
      soundManager.playStep();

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

    this.playerShadow.setPosition(this.player.x, this.player.y + 26).setDepth(this.player.y - 1);
    this.player.setDepth(this.player.y + 24);
    const carryBob = this.walkFrame === 1 ? -3 : 0;
    this.carriedSprite
      .setPosition(this.player.x, this.player.y - 52 + carryBob)
      .setDepth(this.player.y + 36);
    if (this.swordHeldSprite) {
      const leftFace = this.facing === 'side' && this.player.flipX;
      this.swordHeldSprite
        .setPosition(this.player.x + (leftFace ? -20 : 20), this.player.y + 2 + carryBob)
        .setFlipX(leftFace)
        .setDepth(this.facing === 'up' ? this.player.y + 18 : this.player.y + 28);
    }
    if (this.playerHat) {
      this.playerHat
        .setPosition(this.player.x, this.player.y - 29 + carryBob)
        .setFlipX(this.facing === 'side' && this.player.flipX)
        .setDepth(this.player.y + 26);
    }
  }

  moveWithSlide(dx, dy) {
    const bounds = this.state.inHouse ? ROOM_BOUNDS : WALKABLE_BOUNDS;
    const obstacles = this.state.inHouse ? ROOM_OBSTACLES : getActiveObstacles(this.state.unlockedZones);

    const nextX = Phaser.Math.Clamp(this.player.x + dx, bounds.minX, bounds.maxX);
    if (!this.collidesAny(nextX, this.player.y, obstacles)) {
      this.player.x = nextX;
    }

    const nextY = Phaser.Math.Clamp(this.player.y + dy, bounds.minY, bounds.maxY);
    if (!this.collidesAny(this.player.x, nextY, obstacles)) {
      this.player.y = nextY;
    }
  }

  collidesAny(px, py, obstacles, radius = 18) {
    for (let i = 0; i < obstacles.length; i += 1) {
      const box = obstacles[i];
      const closestX = Phaser.Math.Clamp(px, box.x, box.x + box.w);
      const closestY = Phaser.Math.Clamp(py, box.y, box.y + box.h);
      const distSq = (px - closestX) ** 2 + (py - closestY) ** 2;
      if (distSq < radius * radius) {
        return true;
      }
    }
    return false;
  }

  updateAnimals(dt) {
    this.animalViews.forEach((a) => {
      a.animTimer += dt;
      if (a.animTimer >= 0.42) {
        a.animTimer = 0;
        a.frame = a.frame === 0 ? 1 : 0;
        a.sprite.setTexture(`animal-${a.type}-${a.frame}`);
      }
    });
  }

  updatePondDucks(time, dt) {
    this.pondDuckViews.forEach((d) => {
      d.x = d.baseX + Math.sin(time * 0.0009 + d.phase) * 28;
      d.y = d.baseY + Math.cos(time * 0.0012 + d.phase) * 12;
      d.sprite.setPosition(d.x, d.y);
      d.sprite.setFlipX(Math.cos(time * 0.0009 + d.phase) < 0);
      d.frameTimer += dt;
      if (d.frameTimer >= 0.45) {
        d.frameTimer = 0;
        d.frame = d.frame === 0 ? 1 : 0;
        d.sprite.setTexture(`pond-duck-${d.frame}`);
      }
    });
  }

  updateAmbientBugs(time, dt) {
    const isDusk = Boolean(this.state.bedEnabled) || this.state.zombieNight.status !== 'idle';

    this.butterflies.forEach((b) => {
      if (b.cooldown > 0) {
        b.cooldown = Math.max(0, b.cooldown - dt);
      }
      const visible = !isDusk && b.cooldown <= 0;
      b.sprite.setVisible(visible);
      if (!visible) return;

      b.x = b.baseX + Math.sin(time * 0.0014 + b.phase) * 48;
      b.y = b.baseY + Math.cos(time * 0.002 + b.phase) * 26;
      b.sprite.setPosition(b.x, b.y);

      b.frameTimer += dt;
      if (b.frameTimer >= 0.16) {
        b.frameTimer = 0;
        b.frame = b.frame === 0 ? 1 : 0;
        b.sprite.setTexture(`butterfly-${b.frame}`);
      }
    });

    this.fireflies.forEach((f) => {
      if (f.cooldown > 0) {
        f.cooldown = Math.max(0, f.cooldown - dt);
      }
      const visible = isDusk && f.cooldown <= 0;
      f.sprite.setVisible(visible);
      if (!visible) return;

      f.x = f.baseX + Math.sin(time * 0.0013 + f.phase) * 40;
      f.y = f.baseY + Math.cos(time * 0.0018 + f.phase) * 26;
      f.sprite.setPosition(f.x, f.y);
      f.sprite.setAlpha(0.55 + Math.sin(time * 0.006 + f.phase) * 0.4);
    });
  }

  updateBunny(dt) {
    const bunny = this.state.bunny;
    const inHouse = Boolean(this.state.inHouse);

    // Si está suelto en el patio y Joaquín entró a la casa, no se mueve aquí
    if (inHouse && bunny.status !== 'pet') {
      this.bunnySprite.setVisible(false);
      this.bunnyShadow.setVisible(false);
      this.bunnyHungryBubble.setVisible(false);
      if (this.bunnyNameTag) this.bunnyNameTag.setVisible(false);
      if (this.bunnyGuideRing) this.bunnyGuideRing.setVisible(false);
      if (this.bunnyGuideRipple) this.bunnyGuideRipple.setVisible(false);
      return;
    }

    this.bunnySprite.setVisible(true);
    this.bunnyShadow.setVisible(true);
    if (this.bunnyNameTag) this.bunnyNameTag.setVisible(true);

    const bounds = inHouse
      ? { minX: ROOM_BOUNDS.minX + 10, maxX: ROOM_BOUNDS.maxX - 10, minY: ROOM_BOUNDS.minY + 10, maxY: ROOM_BOUNDS.maxY - 10 }
      : { minX: WALKABLE_BOUNDS.minX + 16, maxX: WALKABLE_BOUNDS.maxX - 16, minY: WALKABLE_BOUNDS.minY + 16, maxY: WALKABLE_BOUNDS.maxY - 16 };
    const obstacles = inHouse ? ROOM_OBSTACLES : getActiveObstacles(this.state.unlockedZones);

    if (bunny.status === 'pet') {
      // Hambre baja gradualmente
      const prevHungry = bunny.hunger <= BUNNY_HUNGRY_THRESHOLD;
      bunny.hunger = Math.max(0, bunny.hunger - dt * BUNNY_HUNGER_DECAY_PER_SEC);
      const nowHungry = bunny.hunger <= BUNNY_HUNGRY_THRESHOLD;

      if (!prevHungry && nowHungry) {
        soundManager.playAnimal('bunny');
        this.syncWorldVisuals();
        this.emitHudUpdate();
      }

      if (bunny.hunger <= 0) {
        this.escapeBunny();
        return;
      }

      // Seguir a Joaquín manteniendo distancia amigable
      const dx = this.player.x - this.bunnySprite.x;
      const dy = this.player.y + 8 - this.bunnySprite.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 64) {
        const step = Math.min(dist - 54, BUNNY_FOLLOW_SPEED * dt);
        const mx = (dx / dist) * step;
        const my = (dy / dist) * step;
        this.moveBunnyWithSlide(mx, my, bounds, obstacles);
        this.bunnySprite.setFlipX(mx < -2);
        this.animateBunnyHop(dt, true);
      } else {
        this.animateBunnyHop(dt, false);
      }

      // Burbuja de zanahoria si tiene hambre
      this.bunnyHungryBubble.setVisible(nowHungry);
      if (nowHungry) {
        const bob = Math.sin(this.time.now * 0.007) * 4;
        this.bunnyHungryBubble.setPosition(this.bunnySprite.x, this.bunnySprite.y - 48 + bob);
      }
    } else {
      // Estado 'wild': anda suelto por el patio y huye si Joaquín se acerca
      this.bunnyHungryBubble.setVisible(false);

      const dxFromPlayer = this.bunnySprite.x - this.player.x;
      const dyFromPlayer = this.bunnySprite.y - this.player.y;
      const distPlayer = Math.hypot(dxFromPlayer, dyFromPlayer);

      if (distPlayer < 175 && distPlayer > 1) {
        // Huir suavemente pero más lento que Joaquín para que un niño de 4 años pueda atraparlo
        let fx = (dxFromPlayer / distPlayer) * BUNNY_WILD_SPEED * dt;
        let fy = (dyFromPlayer / distPlayer) * BUNNY_WILD_SPEED * dt;

        // Evitar quedarse pegado contra bordes: añadir desvío lateral
        if (this.bunnySprite.x <= bounds.minX + 20 || this.bunnySprite.x >= BASE_WORLD_W - 90) {
          fy += (this.bunnySprite.y < BASE_WORLD_H / 2 ? 1 : -1) * BUNNY_WILD_SPEED * 0.65 * dt;
        }
        if (this.bunnySprite.y <= bounds.minY + 20 || this.bunnySprite.y >= BASE_WORLD_H - 90) {
          fx += (this.bunnySprite.x < BASE_WORLD_W / 2 ? 1 : -1) * BUNNY_WILD_SPEED * 0.65 * dt;
        }

        this.moveBunnyWithSlide(fx, fy, bounds, obstacles);
        this.bunnySprite.setFlipX(fx < -0.5);
        this.animateBunnyHop(dt, true);
      } else {
        // Paseo relajado por el patio
        if (this.bunnyAI.pauseTimer > 0) {
          this.bunnyAI.pauseTimer -= dt;
          this.animateBunnyHop(dt, false);
        } else {
          const tx = this.bunnyAI.targetX - this.bunnySprite.x;
          const ty = this.bunnyAI.targetY - this.bunnySprite.y;
          const td = Math.hypot(tx, ty);
          if (td < 18) {
            this.bunnyAI.pauseTimer = 0.8 + Math.random() * 1.1;
            this.bunnyAI.targetX = Phaser.Math.Between(180, BASE_WORLD_W - 180);
            this.bunnyAI.targetY = Phaser.Math.Between(160, BASE_WORLD_H - 140);
          } else {
            const wanderSpeed = 88;
            const wx = (tx / td) * wanderSpeed * dt;
            const wy = (ty / td) * wanderSpeed * dt;
            const moved = this.moveBunnyWithSlide(wx, wy, bounds, obstacles);
            this.bunnySprite.setFlipX(wx < -0.4);
            this.animateBunnyHop(dt, true);
            if (!moved) {
              this.bunnyAI.targetX = Phaser.Math.Between(180, BASE_WORLD_W - 180);
              this.bunnyAI.targetY = Phaser.Math.Between(160, BASE_WORLD_H - 140);
            }
          }
        }
      }
    }

    this.bunnyShadow
      .setPosition(this.bunnySprite.x, this.bunnySprite.y + 20)
      .setDepth(this.bunnySprite.y - 2);
    this.bunnySprite.setDepth(this.bunnySprite.y + 18);
    if (this.bunnyHat) {
      const activeHat = this.getActiveHatTexture();
      const showHat = Boolean(activeHat) && (this.state.equippedHat || SEASON_THEME === 'christmas');
      if (showHat) this.bunnyHat.setTexture(activeHat);
      this.bunnyHat
        .setPosition(this.bunnySprite.x, this.bunnySprite.y - 22)
        .setFlipX(this.bunnySprite.flipX)
        .setDepth(this.bunnySprite.y + 20)
        .setVisible(showHat);
    }
    if (this.bunnyAlertIcon) {
      const showZombieAlert =
        !inHouse &&
        this.state.bunny.status === 'pet' &&
        this.state.zombieNight.status === 'wave' &&
        this.activeZombies.length > 0;
      this.bunnyAlertIcon.setVisible(showZombieAlert);
      if (showZombieAlert) {
        const bob = Math.sin(this.time.now * 0.012) * 5;
        this.bunnyAlertIcon
          .setPosition(this.bunnySprite.x, this.bunnySprite.y - 52 + bob)
          .setDepth(1955);
      }
    }
    if (!inHouse && this.state.bunny.status === 'pet' && this.state.treasure && !this.state.treasure.found) {
      this.bunnyAI.trackerTimer -= dt;
      if (this.bunnyAI.trackerTimer <= 0) {
        this.bunnyAI.trackerTimer = 7.5;
        const dTr = Phaser.Math.Distance.Between(
          this.bunnySprite.x,
          this.bunnySprite.y,
          this.state.treasure.x,
          this.state.treasure.y
        );
        if (dTr > 90) {
          const ang = Phaser.Math.Angle.Between(
            this.bunnySprite.x,
            this.bunnySprite.y,
            this.state.treasure.x,
            this.state.treasure.y
          );
          const hint = this.add
            .image(
              this.bunnySprite.x + Math.cos(ang) * 28,
              this.bunnySprite.y + Math.sin(ang) * 28,
              'sparkle'
            )
            .setDepth(1900)
            .setScale(0.75);
          this.tweens.add({
            targets: hint,
            x: hint.x + Math.cos(ang) * 42,
            y: hint.y + Math.sin(ang) * 42,
            alpha: 0,
            duration: 900,
            onComplete: () => hint.destroy(),
          });
        }
      }
    }
    if (this.bunnyNameTag) {
      this.bunnyNameTag
        .setPosition(this.bunnySprite.x, this.bunnySprite.y + 30)
        .setDepth(this.bunnySprite.y + 22);
    }
    if (this.bunnyGuideRing) {
      this.bunnyGuideRing
        .setPosition(this.bunnySprite.x, this.bunnySprite.y + 10)
        .setDepth(this.bunnySprite.y - 3);
    }
    if (this.bunnyGuideRipple) {
      this.bunnyGuideRipple
        .setPosition(this.bunnySprite.x, this.bunnySprite.y + 10)
        .setDepth(this.bunnySprite.y - 4);
    }
  }

  moveBunnyWithSlide(dx, dy, bounds, obstacles) {
    let moved = false;
    const nx = Phaser.Math.Clamp(this.bunnySprite.x + dx, bounds.minX, bounds.maxX);
    if (!this.collidesAny(nx, this.bunnySprite.y, obstacles, 14)) {
      if (Math.abs(nx - this.bunnySprite.x) > 0.05) moved = true;
      this.bunnySprite.x = nx;
    }
    const ny = Phaser.Math.Clamp(this.bunnySprite.y + dy, bounds.minY, bounds.maxY);
    if (!this.collidesAny(this.bunnySprite.x, ny, obstacles, 14)) {
      if (Math.abs(ny - this.bunnySprite.y) > 0.05) moved = true;
      this.bunnySprite.y = ny;
    }
    return moved;
  }

  animateBunnyHop(dt, moving) {
    if (moving) {
      this.bunnyAI.hopTimer += dt;
      if (this.bunnyAI.hopTimer >= 0.16) {
        this.bunnyAI.hopTimer = 0;
        this.bunnyAI.hopFrame = this.bunnyAI.hopFrame === 0 ? 1 : 0;
      }
      this.bunnySprite.setTexture(this.bunnyAI.hopFrame === 1 ? 'bunny-black-hop' : 'bunny-black-idle');
    } else {
      this.bunnyAI.hopTimer = 0;
      this.bunnyAI.hopFrame = 0;
      this.bunnySprite.setTexture('bunny-black-idle');
    }
  }

  escapeBunny() {
    this.state.bunny.status = 'wild';
    this.state.bunny.hunger = 0;
    this.bunnyHungryBubble.setVisible(false);
    soundManager.playEscape();

    const alert = this.add
      .image(this.bunnySprite.x, this.bunnySprite.y - 44, 'alert-bubble')
      .setDepth(2200);
    const runText = this.add
      .text(this.bunnySprite.x, this.bunnySprite.y - 72, 'Pana!', {
        fontFamily: '"Trebuchet MS", "Nunito", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#FFE066',
        stroke: '#5E2E14',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(2201);

    this.tweens.add({
      targets: [alert, runText],
      y: '-=24',
      alpha: 0,
      duration: 950,
      onComplete: () => {
        alert.destroy();
        runText.destroy();
      },
    });

    if (this.state.inHouse) {
      // Si se escapó estando dentro de la casa, regresa al patio libre
      this.state.bunny.x = 640;
      this.state.bunny.y = 330;
      this.bunnySprite.setVisible(false);
      this.bunnyShadow.setVisible(false);
      if (this.bunnyNameTag) this.bunnyNameTag.setVisible(false);
      if (this.bunnyGuideRing) this.bunnyGuideRing.setVisible(false);
      if (this.bunnyGuideRipple) this.bunnyGuideRipple.setVisible(false);
    } else {
      this.bunnyAI.targetX = Phaser.Math.Between(260, WORLD_W - 220);
      this.bunnyAI.targetY = Phaser.Math.Between(180, WORLD_H - 160);
    }

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  updateProximityContext(time) {
    const px = this.player.x;
    const py = this.player.y;
    const carrying = this.state.carryingItemType;
    let nextContext = { type: 'idle', target: null };

    if (this.state.inHouse) {
      // Contexto dentro de la casa
      if (this.state.bedEnabled) {
        const dBed = Phaser.Math.Distance.Between(px, py, ROOM_BED_POS.x, ROOM_BED_POS.y);
        if (dBed <= 108) {
          nextContext = {
            type: 'sleep',
            icon: 'icon-sleep',
            target: this.indoorBed,
            x: ROOM_BED_POS.x,
            y: ROOM_BED_POS.y,
          };
        }
      }

      if (nextContext.type === 'idle') {
        const dExit = Phaser.Math.Distance.Between(px, py, ROOM_EXIT_POS.x, ROOM_EXIT_POS.y);
        if (dExit <= 94) {
          nextContext = {
            type: 'exit-house',
            icon: 'icon-door-out',
            target: ROOM_EXIT_POS,
            x: ROOM_EXIT_POS.x,
            y: ROOM_EXIT_POS.y - 12,
          };
        }
      }

      if (nextContext.type === 'idle' && this.state.bunny.status === 'pet' && CARRIED_FOOD_TYPES.includes(carrying)) {
        const dBunny = Phaser.Math.Distance.Between(px, py, this.bunnySprite.x, this.bunnySprite.y);
        if (dBunny <= 94) {
          nextContext = {
            type: 'feed-bunny',
            icon: 'icon-feed',
            target: this.bunnySprite,
            x: this.bunnySprite.x,
            y: this.bunnySprite.y,
          };
        }
      }

      if (nextContext.type === 'idle') {
        const dLamp = Phaser.Math.Distance.Between(px, py, ROOM_LAMP_POS.x, ROOM_LAMP_POS.y);
        if (dLamp <= 88) {
          nextContext = {
            type: 'toggle-lamp',
            icon: 'icon-lamp',
            target: this.indoorLamp,
            x: ROOM_LAMP_POS.x,
            y: ROOM_LAMP_POS.y,
          };
        }
      }

      if (nextContext.type === 'idle') {
        const dRadio = Phaser.Math.Distance.Between(px, py, ROOM_RADIO_POS.x, ROOM_RADIO_POS.y);
        if (dRadio <= 88) {
          nextContext = {
            type: 'toggle-radio',
            icon: 'icon-music',
            target: this.roomRadio,
            x: ROOM_RADIO_POS.x,
            y: ROOM_RADIO_POS.y,
          };
        }
      }

      if (nextContext.type === 'idle' && this.state.bunny.status === 'pet' && !carrying) {
        const dBunny = Phaser.Math.Distance.Between(px, py, this.bunnySprite.x, this.bunnySprite.y);
        if (dBunny <= 80) {
          nextContext = {
            type: 'pet-bunny',
            icon: 'icon-pet',
            target: this.bunnySprite,
            x: this.bunnySprite.x,
            y: this.bunnySprite.y,
          };
        }
      }
    } else {
      // Contexto en el patio exterior
      const carryingClutter = CLUTTER_TYPES.includes(carrying);
      const zombieStatus = this.state.zombieNight.status;
      const showDefense = zombieStatus === 'prep' || zombieStatus === 'wave';
      const carryingHarvest = CARRIED_HARVEST_TYPES.includes(carrying) && !(showDefense && carrying === 'watermelon');
      const carryingFood = CARRIED_FOOD_TYPES.includes(carrying);

      // 0) Durante oleada de zombies, Joaquín puede defenderse con su espada
      if (zombieStatus === 'wave' && this.activeZombies.length > 0 && !carrying) {
        let nearestZ = null;
        let nearestD = 112;
        this.activeZombies.forEach((z) => {
          if (z.defeated) return;
          const d = Phaser.Math.Distance.Between(px, py, z.x, z.y);
          if (d < nearestD) {
            nearestD = d;
            nearestZ = z;
          }
        });
        if (nearestZ) {
          nextContext = {
            type: 'boop-zombie',
            icon: 'icon-sword',
            target: nearestZ,
            x: nearestZ.x,
            y: nearestZ.y,
          };
        }
      }

      // 0b) Si lleva sandía durante defensa zombie -> Plantar lanzador en casilla
      if (nextContext.type === 'idle' && showDefense && carrying === 'watermelon') {
        let bestPadDist = 104;
        this.launcherPadViews.forEach((pad, idx) => {
          const zoneOk = pad.zone === 'base' || this.state.unlockedZones[pad.zone];
          if (!zoneOk || this.state.zombieNight.launchers[idx]) return;
          const d = Phaser.Math.Distance.Between(px, py, pad.x, pad.y);
          if (d <= bestPadDist) {
            bestPadDist = d;
            nextContext = {
              type: 'plant-launcher',
              icon: 'icon-launcher',
              target: pad,
              x: pad.x,
              y: pad.y,
            };
          }
        });
      }

      // 1) Si lleva un objeto desordenado -> Baúl (o puerta para entrar)
      if (nextContext.type === 'idle' && carryingClutter) {
        const dChest = Phaser.Math.Distance.Between(px, py, CHEST_POS.x, CHEST_POS.y);
        if (dChest <= 110) {
          nextContext = {
            type: 'store',
            icon: 'icon-store',
            target: this.chestSprite,
            x: CHEST_POS.x,
            y: CHEST_POS.y,
          };
        }
      } else if (nextContext.type === 'idle' && carryingFood && !(showDefense && carrying === 'watermelon')) {
        // 2) Si lleva zanahoria, manzana o cosecha -> Alimentar conejo, o Canasta si es cosecha/manzana
        const dBunny = Phaser.Math.Distance.Between(px, py, this.bunnySprite.x, this.bunnySprite.y);
        if (dBunny <= 104) {
          if (this.state.bunny.status === 'wild') {
            nextContext = {
              type: 'catch-bunny',
              icon: 'icon-catch',
              target: this.bunnySprite,
              x: this.bunnySprite.x,
              y: this.bunnySprite.y,
            };
          } else {
            nextContext = {
              type: 'feed-bunny',
              icon: 'icon-feed',
              target: this.bunnySprite,
              x: this.bunnySprite.x,
              y: this.bunnySprite.y,
            };
          }
        }
        if (nextContext.type === 'idle' && carryingHarvest) {
          const dBasket = Phaser.Math.Distance.Between(px, py, BASKET_POS.x, BASKET_POS.y);
          if (dBasket <= 106) {
            nextContext = {
              type: 'deposit-harvest',
              icon: 'icon-harvest',
              target: this.basketSprite,
              x: BASKET_POS.x,
              y: BASKET_POS.y,
            };
          }
        }
      } else if (nextContext.type === 'idle' && carryingHarvest) {
        const dBasket = Phaser.Math.Distance.Between(px, py, BASKET_POS.x, BASKET_POS.y);
        if (dBasket <= 106) {
          nextContext = {
            type: 'deposit-harvest',
            icon: 'icon-harvest',
            target: this.basketSprite,
            x: BASKET_POS.x,
            y: BASKET_POS.y,
          };
        }
      }

      // 2b) Puerta de la casa (bloqueada durante defensa zombie)
      if (nextContext.type === 'idle' && !carryingClutter && !showDefense && zombieStatus !== 'lost') {
        const dDoor = Phaser.Math.Distance.Between(px, py, CABIN_DOOR_POS.x, CABIN_DOOR_POS.y);
        if (dDoor <= 88) {
          nextContext = {
            type: 'enter-house',
            icon: 'icon-door',
            target: this.cabinSprite,
            x: CABIN_DOOR_POS.x,
            y: CABIN_DOOR_POS.y - 12,
          };
        }
      }

      // 3) Si aún no hay contexto prioritario y no lleva un objeto
      if (nextContext.type === 'idle' && !carrying) {

        // Conejo negro suelto (atrapar)
        if (nextContext.type === 'idle' && this.state.bunny.status === 'wild') {
          const dBunny = Phaser.Math.Distance.Between(px, py, this.bunnySprite.x, this.bunnySprite.y);
          if (dBunny <= 96) {
            nextContext = {
              type: 'catch-bunny',
              icon: 'icon-catch',
              target: this.bunnySprite,
              x: this.bunnySprite.x,
              y: this.bunnySprite.y,
            };
          }
        }

        if (nextContext.type === 'idle') {
          let bestDist = Infinity;

          // Caja de sandías (durante noche de zombies si hay stock)
          if (showDefense && this.state.zombieNight.crateStock > 0) {
            const dCrate = Phaser.Math.Distance.Between(px, py, WATERMELON_CRATE_POS.x, WATERMELON_CRATE_POS.y);
            if (dCrate <= 102 && dCrate < bestDist) {
              bestDist = dCrate;
              nextContext = {
                type: 'take-watermelon',
                icon: 'icon-watermelon',
                target: this.watermelonCrateSprite,
                x: WATERMELON_CRATE_POS.x,
                y: WATERMELON_CRATE_POS.y,
              };
            }
          }

          // Pozo de agua (si le faltan cargas a la regadera)
          if (this.state.waterCharges < MAX_WATER_CHARGES) {
            const dWell = Phaser.Math.Distance.Between(px, py, WELL_POS.x, WELL_POS.y);
            if (dWell <= 104 && dWell < bestDist) {
              bestDist = dWell;
              nextContext = {
                type: 'refill-water',
                icon: 'icon-refill',
                target: this.wellSprite,
                x: WELL_POS.x,
                y: WELL_POS.y,
              };
            }
          }

          // Parcelas (cosechar si etapa 3, o regar si tiene agua)
          this.state.plots.forEach((p, idx) => {
            if (p.wateredToday) return;
            const view = this.plotViews[idx];
            const d = Phaser.Math.Distance.Between(px, py, view.x, view.y);
            if (d <= INTERACT_RADIUS && d < bestDist) {
              if (p.stage === 3) {
                bestDist = d;
                nextContext = {
                  type: 'harvest',
                  icon: 'icon-harvest',
                  target: p,
                  view,
                  x: view.x,
                  y: view.y,
                };
              } else if (this.state.waterCharges > 0) {
                bestDist = d;
                nextContext = {
                  type: 'water',
                  icon: 'icon-water',
                  target: p,
                  view,
                  x: view.x,
                  y: view.y,
                };
              }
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
                icon: 'icon-pickup',
                target: item,
                view: this.clutterSprites[idx],
                x: item.x,
                y: item.y,
              };
            }
          });

          // Animales de granja (Gallina y Oveja)
          this.animalViews.forEach((a, idx) => {
            const d = Phaser.Math.Distance.Between(px, py, a.x, a.y);
            const bonus = this.state.animalsPetted[idx] ? 32 : 0;
            if (d <= INTERACT_RADIUS && d + bonus < bestDist) {
              bestDist = d + bonus;
              nextContext = {
                type: 'pet-animal',
                icon: 'icon-pet',
                target: a,
                x: a.x,
                y: a.y,
              };
            }
          });

          // Manzanos con manzanas disponibles
          this.treeViews.forEach((t, idx) => {
            if (this.state.treesShaken[idx]) return;
            const d = Phaser.Math.Distance.Between(px, py, t.x, t.y + 18);
            if (d <= INTERACT_RADIUS + 8 && d < bestDist) {
              bestDist = d;
              nextContext = {
                type: 'shake-tree',
                icon: 'icon-shake',
                target: t,
                x: t.x,
                y: t.y + 12,
              };
            }
          });

          // Pesca en el Estanque (3★)
          if (this.state.unlockedZones.pond) {
            const dFish = Phaser.Math.Distance.Between(px, py, FISHING_SPOT.x, FISHING_SPOT.y);
            if (dFish <= 98 && dFish < bestDist) {
              bestDist = dFish;
              nextContext = {
                type: 'fish',
                icon: 'icon-fish',
                target: this.fishingDock,
                x: FISHING_SPOT.x,
                y: FISHING_SPOT.y,
              };
            }
          }

          // Sandías en el Campo de Sandías (5★)
          if (this.state.unlockedZones.watermelon) {
            this.watermelonViews.forEach((w, idx) => {
              if (this.state.watermelonsPicked[idx]) return;
              const d = Phaser.Math.Distance.Between(px, py, w.x, w.y);
              if (d <= INTERACT_RADIUS && d < bestDist) {
                bestDist = d;
                nextContext = {
                  type: 'pick-watermelon',
                  icon: 'icon-watermelon',
                  target: w,
                  x: w.x,
                  y: w.y,
                };
              }
            });
          }

          // Hongos mágicos en el Bosque (8★)
          if (this.state.unlockedZones.forest) {
            this.mushroomViews.forEach((m, idx) => {
              if (this.state.mushroomsPicked[idx]) return;
              const d = Phaser.Math.Distance.Between(px, py, m.x, m.y);
              if (d <= INTERACT_RADIUS && d < bestDist) {
                bestDist = d;
                nextContext = {
                  type: 'pick-mushroom',
                  icon: 'icon-mushroom',
                  target: m,
                  x: m.x,
                  y: m.y,
                };
              }
            });
          }

          // Caja de zanahorias para alimentar al conejo
          const dFeed = Phaser.Math.Distance.Between(px, py, FEED_BOX_POS.x, FEED_BOX_POS.y);
          if (dFeed <= 96 && dFeed < bestDist) {
            bestDist = dFeed;
            nextContext = {
              type: 'take-carrot',
              icon: 'icon-carrot',
              target: this.feedBoxSprite,
              x: FEED_BOX_POS.x,
              y: FEED_BOX_POS.y,
            };
          }

          // Tiendita visual de la granja
          const dShop = Phaser.Math.Distance.Between(px, py, SHOP_POS.x, SHOP_POS.y);
          if (dShop <= 102 && dShop < bestDist) {
            bestDist = dShop;
            nextContext = {
              type: 'open-shop',
              icon: 'icon-shop',
              target: this.shopSprite,
              x: SHOP_POS.x,
              y: SHOP_POS.y,
            };
          }

          // Olla mágica de cocina
          const dPot = Phaser.Math.Distance.Between(px, py, COOKING_POT_POS.x, COOKING_POT_POS.y);
          if (dPot <= 92 && dPot < bestDist) {
            bestDist = dPot;
            nextContext = {
              type: 'open-cooking',
              icon: 'icon-pot',
              target: this.cookingPotSprite,
              x: COOKING_POT_POS.x,
              y: COOKING_POT_POS.y,
            };
          }

          // Trampa de miel frente a la puerta (durante preparación / oleada zombie)
          if (showDefense && !this.state.honeyTrapActive) {
            const dHoney = Phaser.Math.Distance.Between(px, py, HONEY_TRAP_POS.x, HONEY_TRAP_POS.y);
            if (dHoney <= 90 && dHoney < bestDist) {
              bestDist = dHoney;
              nextContext = {
                type: 'place-honey-trap',
                icon: 'icon-honey',
                target: this.honeyTrapSprite,
                x: HONEY_TRAP_POS.x,
                y: HONEY_TRAP_POS.y,
              };
            }
          }

          // Marca X del tesoro diario
          if (this.state.treasure && !this.state.treasure.found) {
            const dTr = Phaser.Math.Distance.Between(
              px,
              py,
              this.state.treasure.x,
              this.state.treasure.y
            );
            if (dTr <= 88 && dTr < bestDist) {
              bestDist = dTr;
              nextContext = {
                type: 'dig-treasure',
                icon: 'icon-star',
                target: this.treasureSprite,
                x: this.state.treasure.x,
                y: this.state.treasure.y,
              };
            }
          }

          // Charcos con ranitas en días de lluvia
          if (this.state.weather === 'rain') {
            this.puddleViews.forEach((pv) => {
              if (this.state.puddlesClaimed[pv.id]) return;
              const dPud = Phaser.Math.Distance.Between(px, py, pv.x, pv.y);
              if (dPud <= 86 && dPud < bestDist) {
                bestDist = dPud;
                nextContext = {
                  type: 'jump-puddle',
                  icon: 'frog-happy',
                  target: pv,
                  x: pv.x,
                  y: pv.y,
                };
              }
            });
          }

          // Mariposa dorada diaria (+1 estrella)
          if (this.goldButterfly && !this.state.goldButterflyCaughtToday) {
            const dGold = Phaser.Math.Distance.Between(
              px,
              py,
              this.goldButterfly.x,
              this.goldButterfly.y
            );
            if (dGold <= 88 && dGold < bestDist) {
              bestDist = dGold;
              nextContext = {
                type: 'catch-gold-butterfly',
                icon: 'butterfly-gold',
                target: this.goldButterfly,
                x: this.goldButterfly.x,
                y: this.goldButterfly.y,
              };
            }
          }

          // Mariposas / Luciérnagas (interacción amigable secundaria)
          const bugs = this.state.bedEnabled || showDefense ? this.fireflies : this.butterflies;
          bugs.forEach((bug) => {
            if (bug.cooldown > 0) return;
            const d = Phaser.Math.Distance.Between(px, py, bug.x, bug.y);
            if (d <= 82 && d + 18 < bestDist) {
              bestDist = d + 18;
              nextContext = {
                type: 'catch-bug',
                icon: 'icon-sparkle',
                target: bug,
                x: bug.x,
                y: bug.y,
              };
            }
          });
        }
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
      this.bubbleIcon.setTexture(nextContext.icon || 'icon-water');
    }

    if (changed) {
      this.emitContextUpdate();
    }
  }

  handleActionPress() {
    if (this.isTransitioning || this.modalOpen) return;
    soundManager.unlock();

    const ctx = this.currentContext;
    if (!ctx || ctx.type === 'idle') {
      if (
        !this.state.inHouse &&
        this.state.zombieNight.status === 'wave' &&
        !this.state.carryingItemType
      ) {
        this.boopZombie(null);
      }
      return;
    }

    switch (ctx.type) {
      case 'open-shop':
        this.openShopModal();
        break;
      case 'open-cooking':
        this.openCookingModal();
        break;
      case 'toggle-radio':
        this.toggleRadio();
        break;
      case 'dig-treasure':
        this.digTreasure();
        break;
      case 'jump-puddle':
        this.jumpPuddle(ctx.target);
        break;
      case 'catch-gold-butterfly':
        this.catchGoldButterfly();
        break;
      case 'place-honey-trap':
        this.placeHoneyTrap();
        break;
      case 'water':
        this.waterPlot(ctx.target, ctx.view);
        break;
      case 'refill-water':
        this.refillWater();
        break;
      case 'harvest':
        this.harvestPlot(ctx.target, ctx.view);
        break;
      case 'pickup':
        this.pickupClutter(ctx.target, ctx.view);
        break;
      case 'store':
        this.storeCarriedItem();
        break;
      case 'pet-animal':
        this.petAnimal(ctx.target);
        break;
      case 'catch-bunny':
        this.catchBunny();
        break;
      case 'take-carrot':
        this.takeCarrot();
        break;
      case 'feed-bunny':
        this.feedBunny();
        break;
      case 'pet-bunny':
        this.petBunny();
        break;
      case 'shake-tree':
        this.shakeAppleTree(ctx.target);
        break;
      case 'deposit-harvest':
        this.depositHarvest();
        break;
      case 'catch-bug':
        this.catchBug(ctx.target);
        break;
      case 'take-watermelon':
        this.takeWatermelonFromCrate();
        break;
      case 'plant-launcher':
        this.plantLauncher(ctx.target);
        break;
      case 'boop-zombie':
        this.boopZombie(ctx.target);
        break;
      case 'fish':
        this.catchFish();
        break;
      case 'pick-watermelon':
        this.pickWatermelonPatch(ctx.target);
        break;
      case 'pick-mushroom':
        this.pickMushroom(ctx.target);
        break;
      case 'enter-house':
        this.enterHouse();
        break;
      case 'exit-house':
        this.exitHouse();
        break;
      case 'toggle-lamp':
        this.toggleLamp();
        break;
      case 'sleep':
        this.sleepTransition();
        break;
      default:
        break;
    }
  }

  waterPlot(plotState, view) {
    if (plotState.wateredToday || this.state.waterCharges <= 0) return;

    this.state.waterCharges = Math.max(0, this.state.waterCharges - 1);
    plotState.wateredToday = true;
    if (plotState.stage === 0) {
      plotState.stage = 1;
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

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
    this.checkDayCompletion();
  }

  refillWater() {
    const maxWater = this.state.ownedItems.includes('golden-can')
      ? MAX_WATER_CHARGES + 2
      : MAX_WATER_CHARGES;
    if (this.state.waterCharges >= maxWater) return;
    this.state.waterCharges = maxWater;
    this.spawnWaterDroplets(WELL_POS.x, WELL_POS.y - 32);
    soundManager.playRefill();

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  harvestPlot(plotState, view) {
    if (plotState.stage !== 3 || this.state.carryingItemType) return;

    const cropItemType = `harvest-${plotState.cropType}`;
    this.state.carryingItemType = cropItemType;

    this.spawnSparkles(view.x, view.y - 24, 5);
    soundManager.playHarvest();

    plotState.stage = 0;
    plotState.wateredToday = false;
    view.soil.setTexture('plot-dry');
    view.crop.setTexture('crop-seed').setAlpha(0.7);

    this.carriedSprite.setTexture(this.getCarriedTextureKey(cropItemType)).setVisible(true).setScale(0.4);
    this.tweens.add({
      targets: this.carriedSprite,
      scaleX: 0.9,
      scaleY: 0.9,
      duration: 280,
      ease: 'Back.easeOut',
    });

    SaveManager.save(this.state);
    this.syncWorldVisuals();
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

    soundManager.playPickup();

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  storeCarriedItem() {
    if (!CLUTTER_TYPES.includes(this.state.carryingItemType)) return;

    const itemType = this.state.carryingItemType;
    this.state.carryingItemType = null;
    this.carriedSprite.setVisible(false);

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
    this.syncWorldVisuals();
    this.emitHudUpdate();
    this.checkDayCompletion();
  }

  petAnimal(animalView) {
    const idx = animalView.id;
    const firstToday = !this.state.animalsPetted[idx];
    this.state.animalsPetted[idx] = true;

    this.spawnHearts(animalView.x, animalView.y - 26, 4);
    soundManager.playAnimal(animalView.type);

    this.tweens.add({
      targets: animalView.sprite,
      y: animalView.baseY - 12,
      duration: 170,
      yoyo: true,
      ease: 'Sine.easeOut',
    });

    if (firstToday) {
      SaveManager.save(this.state);
      this.syncWorldVisuals();
      this.emitHudUpdate();
      this.checkDayCompletion();
    }
  }

  catchBunny() {
    if (this.state.bunny.status === 'pet') return;

    const fedAtCatch = CARRIED_FOOD_TYPES.includes(this.state.carryingItemType);
    if (fedAtCatch) {
      this.state.carryingItemType = null;
      this.carriedSprite.setVisible(false);
    }

    this.state.bunny.status = 'pet';
    this.state.bunny.hunger = 100;
    this.bunnyHungryBubble.setVisible(false);

    this.spawnHearts(this.bunnySprite.x, this.bunnySprite.y - 24, 5);
    this.spawnSparkles(this.bunnySprite.x, this.bunnySprite.y - 16, 4);
    const catchLabel = this.add
      .text(this.bunnySprite.x, this.bunnySprite.y - 44, 'Pana ♥', {
        fontFamily: 'Nunito, Arial, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#FFE866',
        stroke: '#5E2E14',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(9200);
    this.tweens.add({
      targets: catchLabel,
      y: '-=28',
      alpha: 0,
      duration: 900,
      ease: 'Cubic.easeOut',
      onComplete: () => catchLabel.destroy(),
    });
    soundManager.playCatch();
    if (fedAtCatch) soundManager.playFeed();

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  takeCarrot() {
    if (this.state.carryingItemType) return;
    this.state.carryingItemType = 'carrot-food';
    this.carriedSprite.setTexture('item-carrot-food').setVisible(true).setScale(0.4);
    this.tweens.add({
      targets: this.carriedSprite,
      scaleX: 0.9,
      scaleY: 0.9,
      duration: 260,
      ease: 'Back.easeOut',
    });
    soundManager.playPickup();

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  feedBunny() {
    if (!CARRIED_FOOD_TYPES.includes(this.state.carryingItemType)) return;
    this.state.carryingItemType = null;
    this.carriedSprite.setVisible(false);
    this.state.bunny.hunger = 100;
    this.bunnyHungryBubble.setVisible(false);

    this.spawnHearts(this.bunnySprite.x, this.bunnySprite.y - 24, 5);
    soundManager.playFeed();

    this.tweens.add({
      targets: this.bunnySprite,
      y: this.bunnySprite.y - 14,
      duration: 170,
      yoyo: true,
      ease: 'Sine.easeOut',
    });

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  petBunny() {
    this.spawnHearts(this.bunnySprite.x, this.bunnySprite.y - 24, 3);
    soundManager.playAnimal('bunny');
    this.tweens.add({
      targets: this.bunnySprite,
      y: this.bunnySprite.y - 10,
      duration: 150,
      yoyo: true,
      ease: 'Sine.easeOut',
    });
  }

  shakeAppleTree(treeView) {
    if (this.state.treesShaken[treeView.id] || this.state.carryingItemType) return;
    this.state.treesShaken[treeView.id] = true;
    this.state.carryingItemType = 'apple';

    treeView.sprite.setTexture('tree-apple-empty');
    this.tweens.add({
      targets: treeView.sprite,
      x: treeView.x + 6,
      duration: 70,
      yoyo: true,
      repeat: 3,
      onComplete: () => {
        treeView.sprite.x = treeView.x;
      },
    });

    this.carriedSprite.setTexture('item-apple').setVisible(true).setScale(0.4);
    this.tweens.add({
      targets: this.carriedSprite,
      scaleX: 0.9,
      scaleY: 0.9,
      duration: 280,
      ease: 'Back.easeOut',
    });

    this.addPantryItem('apple');
    soundManager.playShake();
    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  depositHarvest() {
    if (!CARRIED_HARVEST_TYPES.includes(this.state.carryingItemType)) return;

    const tex = this.getCarriedTextureKey(this.state.carryingItemType);
    this.state.carryingItemType = null;
    this.carriedSprite.setVisible(false);
    this.state.harvestDeposited += 1;

    const flying = this.add
      .image(this.player.x, this.player.y - 46, tex)
      .setDepth(1600)
      .setScale(0.85);
    this.tweens.add({
      targets: flying,
      x: BASKET_POS.x,
      y: BASKET_POS.y - 14,
      scaleX: 0.35,
      scaleY: 0.35,
      alpha: 0.2,
      duration: 260,
      onComplete: () => {
        flying.destroy();
        this.spawnSparkles(BASKET_POS.x, BASKET_POS.y - 16, 5);
      },
    });

    soundManager.playStore();

    // Cada 3 frutas/cosechas guardadas en la canasta regala una estrella extra
    if (this.state.harvestDeposited % 3 === 0) {
      this.state.stars += 1;
      soundManager.playCelebration();
      this.game.events.emit('show-star-celebration');
      this.checkZoneUnlocks(true);
    }

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  catchFish() {
    if (this.state.carryingItemType || !this.state.unlockedZones.pond) return;
    this.state.carryingItemType = 'fish';
    this.addPantryItem('fish');
    this.unlockAlbumItem('fish');
    this.carriedSprite.setTexture('item-fish').setVisible(true).setScale(0.4);
    this.tweens.add({
      targets: this.carriedSprite,
      scaleX: 0.9,
      scaleY: 0.9,
      duration: 280,
      ease: 'Back.easeOut',
    });
    this.spawnWaterDroplets(FISHING_SPOT.x + 28, FISHING_SPOT.y - 16);
    soundManager.playFishSplash();

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  pickWatermelonPatch(patchView) {
    if (this.state.carryingItemType || this.state.watermelonsPicked[patchView.id]) return;
    this.state.watermelonsPicked[patchView.id] = true;
    this.state.carryingItemType = 'watermelon';
    this.addPantryItem('watermelon');
    patchView.sprite.setTexture('watermelon-vine-empty');

    this.carriedSprite.setTexture('item-watermelon').setVisible(true).setScale(0.4);
    this.tweens.add({
      targets: this.carriedSprite,
      scaleX: 0.9,
      scaleY: 0.9,
      duration: 280,
      ease: 'Back.easeOut',
    });
    this.spawnSparkles(patchView.x, patchView.y - 14, 4);
    soundManager.playHarvest();

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  pickMushroom(mushroomView) {
    if (this.state.carryingItemType || this.state.mushroomsPicked[mushroomView.id]) return;
    this.state.mushroomsPicked[mushroomView.id] = true;
    this.state.carryingItemType = 'mushroom';
    this.addPantryItem('mushroom');
    mushroomView.sprite.setVisible(false);

    this.carriedSprite.setTexture('item-mushroom').setVisible(true).setScale(0.4);
    this.tweens.add({
      targets: this.carriedSprite,
      scaleX: 0.9,
      scaleY: 0.9,
      duration: 280,
      ease: 'Back.easeOut',
    });
    this.spawnSparkles(mushroomView.x, mushroomView.y - 14, 5);
    soundManager.playSparkle();

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  addPantryItem(key) {
    if (!this.state.pantry) this.state.pantry = { apple: 0, watermelon: 0, mushroom: 0, fish: 0 };
    if (this.state.pantry[key] !== undefined) {
      this.state.pantry[key] = Math.min(99, this.state.pantry[key] + 1);
    }
  }

  unlockAlbumItem(id) {
    if (!Array.isArray(this.state.album)) this.state.album = [];
    if (!this.state.album.includes(id)) {
      this.state.album.push(id);
      return true;
    }
    return false;
  }

  openShopModal() {
    this.modalOpen = true;
    this.game.events.emit('open-shop', {
      stars: this.state.stars,
      ownedItems: [...this.state.ownedItems],
      equippedHat: this.state.equippedHat,
    });
  }

  buyShopItem(itemId) {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    if (this.state.ownedItems.includes(item.id)) {
      if (item.category === 'hat') {
        this.state.equippedHat = this.state.equippedHat === item.id ? null : item.id;
        soundManager.playSparkle();
        SaveManager.save(this.state);
        this.syncWorldVisuals();
        this.game.events.emit('open-shop', {
          stars: this.state.stars,
          ownedItems: [...this.state.ownedItems],
          equippedHat: this.state.equippedHat,
        });
      }
      return;
    }
    if (this.state.stars < item.cost) return;
    this.state.stars -= item.cost;
    this.state.ownedItems.push(item.id);
    if (item.category === 'hat') {
      this.state.equippedHat = item.id;
      this.unlockAlbumItem(`hat-${item.id}`);
    } else if (item.id === 'golden-can') {
      this.state.waterCharges = MAX_WATER_CHARGES + 2;
    }
    soundManager.playBuy();
    this.spawnSparkles(this.player.x, this.player.y - 24, 6);
    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
    this.game.events.emit('open-shop', {
      stars: this.state.stars,
      ownedItems: [...this.state.ownedItems],
      equippedHat: this.state.equippedHat,
    });
  }

  openCookingModal() {
    this.modalOpen = true;
    this.game.events.emit('open-cooking', {
      pantry: { ...this.state.pantry },
      album: [...this.state.album],
    });
  }

  cookRecipe({ a, b }) {
    if (!a || !b || !this.state.pantry) return;
    if (a === b && this.state.pantry[a] < 2) return;
    if (a !== b && (this.state.pantry[a] < 1 || this.state.pantry[b] < 1)) return;

    this.state.pantry[a] -= 1;
    this.state.pantry[b] -= 1;
    const recipe = findRecipe(a, b);
    const isNew = this.unlockAlbumItem(recipe.id);
    soundManager.playBubble();
    this.spawnSparkles(COOKING_POT_POS.x, COOKING_POT_POS.y - 24, 6);

    if (recipe.effect === 'speed' || recipe.effect === 'pana_speed') {
      this.speedBuffTimer = 14;
    }
    if (recipe.effect === 'pana' || recipe.effect === 'pana_speed') {
      this.state.bunny.hunger = 100;
      this.spawnHearts(this.bunnySprite.x, this.bunnySprite.y - 24, 4);
    }
    if (recipe.effect === 'hearts') {
      this.spawnHearts(this.player.x, this.player.y - 24, 5);
      this.spawnHearts(this.bunnySprite.x, this.bunnySprite.y - 24, 4);
    }
    if (isNew) {
      this.state.stars += 1;
      soundManager.playCelebration();
      this.game.events.emit('show-star-celebration');
      this.checkZoneUnlocks(true);
    }

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
    this.game.events.emit('open-cooking', {
      pantry: { ...this.state.pantry },
      album: [...this.state.album],
      lastRecipe: recipe.icon,
      isNew,
    });
  }

  openAlbumModal() {
    this.modalOpen = true;
    this.game.events.emit('open-album', {
      album: [...this.state.album],
      stars: this.state.stars,
    });
  }

  toggleRadio() {
    soundManager.nextBgmTrack();
    const note = this.add
      .image(ROOM_RADIO_POS.x, ROOM_RADIO_POS.y - 28, 'icon-music')
      .setDepth(1650)
      .setScale(0.75);
    this.tweens.add({
      targets: note,
      y: note.y - 34,
      alpha: 0,
      duration: 750,
      ease: 'Sine.easeOut',
      onComplete: () => note.destroy(),
    });
  }

  digTreasure() {
    if (!this.state.treasure || this.state.treasure.found) return;
    this.state.treasure.found = true;
    this.state.stars += 1;
    this.unlockAlbumItem('treasure');
    if (this.treasureSprite) {
      this.treasureSprite.setTexture('treasure-chest-open');
    }
    this.spawnSparkles(this.state.treasure.x, this.state.treasure.y - 14, 7);
    soundManager.playTreasure();
    this.game.events.emit('show-star-celebration');
    this.checkZoneUnlocks(true);

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  jumpPuddle(puddleView) {
    if (!puddleView || this.state.puddlesClaimed[puddleView.id]) return;
    this.state.puddlesClaimed[puddleView.id] = true;
    this.state.stars += 1;
    this.unlockAlbumItem('frog');
    soundManager.playFrog();
    this.spawnWaterDroplets(puddleView.x, puddleView.y - 8);
    this.spawnSparkles(puddleView.x, puddleView.y - 16, 5);
    this.game.events.emit('show-star-celebration');
    this.checkZoneUnlocks(true);

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  catchGoldButterfly() {
    if (this.state.goldButterflyCaughtToday || !this.goldButterfly) return;
    this.state.goldButterflyCaughtToday = true;
    this.state.stars += 1;
    this.unlockAlbumItem('gold-butterfly');
    soundManager.playCelebration();
    this.spawnSparkles(this.goldButterfly.x, this.goldButterfly.y, 7);
    this.game.events.emit('show-star-celebration');
    this.checkZoneUnlocks(true);

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  placeHoneyTrap() {
    if (this.state.honeyTrapActive) return;
    this.state.honeyTrapActive = true;
    soundManager.playStore();
    this.spawnSparkles(HONEY_TRAP_POS.x, HONEY_TRAP_POS.y - 8, 5);
    SaveManager.save(this.state);
    this.syncWorldVisuals();
  }

  checkZoneUnlocks(withEffects = true) {
    let newlyUnlocked = false;
    ZONES.forEach((z) => {
      if (!this.state.unlockedZones[z.id] && this.state.stars >= z.starsRequired) {
        this.state.unlockedZones[z.id] = true;
        newlyUnlocked = true;
        if (withEffects) {
          this.spawnSparkles(z.gatePos.x, z.gatePos.y, 8);
        }
      }
    });
    if (newlyUnlocked) {
      if (withEffects) {
        soundManager.playGateUnlock();
      }
      SaveManager.save(this.state);
      this.syncWorldVisuals();
    }
  }

  catchBug(bug) {
    bug.cooldown = 6;
    bug.sprite.setVisible(false);
    this.spawnSparkles(bug.x, bug.y, 5);
    soundManager.playSparkle();
  }

  enterHouse() {
    if (this.isTransitioning || this.state.inHouse) return;
    this.isTransitioning = true;
    this.glowRing.setVisible(false);
    this.bubbleContainer.setVisible(false);
    if (this.compassArrow) this.compassArrow.setVisible(false);
    this.emitContextUpdate(true);

    this.state.outdoorPos = {
      x: Math.round(this.player.x),
      y: Math.round(this.player.y),
    };
    soundManager.playDoor();

    const cam = this.cameras.main;
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.applySceneLocation(true, true);
      this.state.playerPos = { x: Math.round(this.player.x), y: Math.round(this.player.y) };
      SaveManager.save(this.state);
      this.emitHudUpdate();
      cam.fadeIn(220, 20, 16, 14);
      cam.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, () => {
        this.isTransitioning = false;
        this.emitContextUpdate(true);
      });
    });
    cam.fadeOut(220, 20, 16, 14);
  }

  exitHouse() {
    if (this.isTransitioning || !this.state.inHouse) return;
    this.isTransitioning = true;
    this.glowRing.setVisible(false);
    this.bubbleContainer.setVisible(false);
    if (this.compassArrow) this.compassArrow.setVisible(false);
    this.emitContextUpdate(true);

    soundManager.playDoor();

    const cam = this.cameras.main;
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.applySceneLocation(false, true);
      this.state.playerPos = { x: Math.round(this.player.x), y: Math.round(this.player.y) };
      SaveManager.save(this.state);
      this.emitHudUpdate();
      cam.fadeIn(220, 20, 16, 14);
      cam.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, () => {
        this.isTransitioning = false;
        this.emitContextUpdate(true);
      });
    });
    cam.fadeOut(220, 20, 16, 14);
  }

  toggleLamp() {
    this.state.lampOn = !this.state.lampOn;
    soundManager.playPickup();
    SaveManager.save(this.state);
    this.syncWorldVisuals();
  }

  getMissionCounts() {
    const wateredCount = this.state.plots.filter((p) => p.wateredToday).length;
    const pickedUpCount = this.state.clutter.filter((c) => c.collected).length;
    const carryingClutter = CLUTTER_TYPES.includes(this.state.carryingItemType) ? 1 : 0;
    const storedCount = Math.max(0, pickedUpCount - carryingClutter);
    const animalsCount = this.state.animalsPetted.filter(Boolean).length;
    return { wateredCount, storedCount, animalsCount };
  }

  checkDayCompletion() {
    const { wateredCount, storedCount, animalsCount } = this.getMissionCounts();
    if (wateredCount === 4 && storedCount === 3 && animalsCount === 2 && !this.state.dayCelebrated) {
      this.state.dayCelebrated = true;
      this.state.stars += 1;

      if (isZombieNightDay(this.state.day) && this.state.zombieNight.status === 'idle') {
        this.state.bedEnabled = false;
        this.startZombieNightPrep();
      } else {
        this.state.bedEnabled = true;
      }

      SaveManager.save(this.state);
      this.checkZoneUnlocks(true);
      this.syncWorldVisuals();
      this.emitHudUpdate();

      soundManager.playCelebration();
      this.game.events.emit('show-star-celebration');
    }
  }

  sleepTransition() {
    if (!this.state.bedEnabled || !this.state.inHouse || this.isTransitioning) return;

    this.isTransitioning = true;
    this.glowRing.setVisible(false);
    this.bubbleContainer.setVisible(false);
    if (this.compassArrow) this.compassArrow.setVisible(false);
    this.emitContextUpdate(true);

    // Joaquín se mete en la cama interior y se apaga la lámpara
    this.player.setVisible(false);
    this.playerShadow.setVisible(false);
    this.carriedSprite.setVisible(false);
    if (this.playerHat) this.playerHat.setVisible(false);
    this.indoorBed.setTexture(`bed-sleeping-${this.playerKey}`);
    this.indoorLamp.setTexture('room-lamp-off');
    this.indoorLampGlow.setVisible(false);

    if (this.state.bunny.status === 'pet') {
      this.bunnyHungryBubble.setVisible(false);
      if (this.bunnyHat) this.bunnyHat.setVisible(false);
      if (this.bunnyAlertIcon) this.bunnyAlertIcon.setVisible(false);
      if (this.bunnyNameTag) this.bunnyNameTag.setVisible(false);
      if (this.bunnyGuideRing) this.bunnyGuideRing.setVisible(false);
      if (this.bunnyGuideRipple) this.bunnyGuideRipple.setVisible(false);
      this.bunnySprite.setPosition(ROOM_PET_BED_POS.x, ROOM_PET_BED_POS.y - 6);
      this.bunnySprite.setTexture('bunny-black-sleep');
      this.bunnyShadow.setPosition(ROOM_PET_BED_POS.x, ROOM_PET_BED_POS.y + 12);
    }

    soundManager.setBgmDucked(true);
    soundManager.playSleep();

    // Burbujas Zzz sobre la cama durante la noche
    [0, 900, 1800, 2700].forEach((delayMs, idx) => {
      this.time.delayedCall(delayMs, () => {
        if (!this.isTransitioning) return;
        const zzz = this.add
          .image(ROOM_BED_POS.x + 12 + (idx % 2) * 14, ROOM_BED_POS.y - 30, 'zzz-bubble')
          .setDepth(5005)
          .setScale(0.75);
        this.tweens.add({
          targets: zzz,
          y: zzz.y - 44,
          alpha: 0,
          scaleX: 1.05,
          scaleY: 1.05,
          duration: 1300,
          ease: 'Sine.easeOut',
          onComplete: () => zzz.destroy(),
        });
      });
    });

    // Noche más larga y mágica (~5.6 segundos totales)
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
      .image(cx - 70, cy - 38, 'icon-moon')
      .setDepth(5001)
      .setScrollFactor(0)
      .setScale(1.65)
      .setAlpha(0);

    const stars = [
      this.add.image(cx - 140, cy - 72, 'sparkle').setDepth(5001).setScrollFactor(0).setAlpha(0),
      this.add.image(cx + 145, cy - 58, 'sparkle').setDepth(5001).setScrollFactor(0).setAlpha(0),
      this.add.image(cx - 95, cy + 52, 'sparkle').setDepth(5001).setScrollFactor(0).setAlpha(0),
      this.add.image(cx + 105, cy + 48, 'sparkle').setDepth(5001).setScrollFactor(0).setAlpha(0),
      this.add.image(cx + 10, cy - 92, 'sparkle').setDepth(5001).setScrollFactor(0).setAlpha(0),
    ];

    this.tweens.add({
      targets: nightOverlay,
      alpha: 0.85,
      duration: 1200,
      ease: 'Sine.easeInOut',
    });

    this.tweens.add({
      targets: [moon, ...stars],
      alpha: 1,
      duration: 1000,
      delay: 300,
      ease: 'Sine.easeOut',
    });

    this.tweens.add({
      targets: moon,
      x: cx + 70,
      y: cy - 52,
      duration: 3400,
      delay: 300,
      ease: 'Sine.easeInOut',
    });

    // A mitad de la noche (~2.9s), avanza el día y crecen las plantas
    this.time.delayedCall(2900, () => {
      this.advanceToNextDay();
    });

    // Amanecer suave (~4.1s -> 5.6s)
    this.time.delayedCall(4100, () => {
      this.tweens.add({
        targets: [nightOverlay, moon, ...stars],
        alpha: 0,
        duration: 1450,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          nightOverlay.destroy();
          moon.destroy();
          stars.forEach((s) => s.destroy());

          this.indoorBed.setTexture('bed-cozy');
          this.player.setPosition(ROOM_BED_POS.x + 62, ROOM_BED_POS.y + 52);
          this.player.setVisible(true);
          if (this.playerHat) {
            this.playerHat
              .setPosition(this.player.x, this.player.y - 29)
              .setDepth(this.player.y + 26)
              .setVisible(true);
          }
          this.playerShadow
            .setPosition(this.player.x, this.player.y + 26)
            .setDepth(this.player.y - 1)
            .setVisible(true);
          this.player.setDepth(this.player.y + 24);
          this.facing = 'down';
          this.player.setFlipX(false);
          this.player.setTexture(`${this.playerKey}-down-0`);

          if (this.state.bunny.status === 'pet') {
            this.bunnySprite.setTexture('bunny-black-idle');
            if (this.bunnyHat) this.bunnyHat.setVisible(true);
            if (this.bunnyNameTag) this.bunnyNameTag.setVisible(true);
          }

          soundManager.setBgmDucked(false);
          this.state.playerPos = { x: Math.round(this.player.x), y: Math.round(this.player.y) };
          SaveManager.save(this.state);
          this.syncWorldVisuals();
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
    this.state.waterCharges = this.state.ownedItems.includes('golden-can')
      ? MAX_WATER_CHARGES + 2
      : MAX_WATER_CHARGES;
    this.state.carryingItemType = null;
    this.state.lampOn = true;
    this.state.weather = pickDailyWeather(this.state.day);
    this.state.goldButterflyCaughtToday = false;
    this.state.puddlesClaimed = [false, false, false];
    this.state.treasure = pickDailyTreasure(this.state.day, this.state.unlockedZones);
    this.state.honeyTrapActive = false;
    this.speedBuffTimer = 0;
    this.rapidFireTimer = 0;

    const rainDay = this.state.weather === 'rain';
    this.state.plots.forEach((p) => {
      if (p.wateredToday && p.stage < 3) {
        p.stage += 1;
      }
      if (rainDay) {
        p.wateredToday = true;
        if (p.stage === 0) p.stage = 1;
      } else {
        p.wateredToday = false;
      }
    });

    this.state.animalsPetted = ANIMAL_SPOTS.map(() => false);
    this.state.treesShaken = FRUIT_TREES.map(() => false);
    this.state.watermelonsPicked = WATERMELON_PATCHES.map(() => false);
    this.state.mushroomsPicked = FOREST_MUSHROOMS.map(() => false);
    this.state.clutter = pickDailyClutter(this.state.day);
    this.state.zombieNight = {
      status: 'idle',
      crateStock: this.state.unlockedZones.watermelon ? 6 : 3,
      launchers: LAUNCHER_PADS.map(() => false),
    };
    this.clearZombieActors();

    SaveManager.save(this.state);
    this.createClutterSprites();
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  takeWatermelonFromCrate() {
    if (this.state.carryingItemType || this.state.zombieNight.crateStock <= 0) return;
    this.state.zombieNight.crateStock -= 1;
    this.state.carryingItemType = 'watermelon';

    this.carriedSprite.setTexture('item-watermelon').setVisible(true).setScale(0.4);
    this.tweens.add({
      targets: this.carriedSprite,
      scaleX: 0.9,
      scaleY: 0.9,
      duration: 260,
      ease: 'Back.easeOut',
    });
    soundManager.playPickup();

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  plantLauncher(padView) {
    if (this.state.carryingItemType !== 'watermelon') return;
    if (this.state.zombieNight.launchers[padView.id]) return;

    this.state.carryingItemType = null;
    this.carriedSprite.setVisible(false);
    this.state.zombieNight.launchers[padView.id] = true;
    padView.sprite.setTexture('launcher-watermelon').setScale(0.5);
    this.tweens.add({
      targets: padView.sprite,
      scaleX: 1,
      scaleY: 1,
      duration: 280,
      ease: 'Back.easeOut',
    });
    this.spawnSparkles(padView.x, padView.y - 16, 4);
    soundManager.playStore();

    // Si ya plantó todas las casillas disponibles durante preparación, iniciamos la oleada antes
    const allUnlockedPlanted = this.launcherPadViews.every(
      (p, idx) =>
        !(p.zone === 'base' || this.state.unlockedZones[p.zone]) ||
        this.state.zombieNight.launchers[idx]
    );
    if (this.state.zombieNight.status === 'prep' && allUnlockedPlanted) {
      this.zombieWave.prepTimer = Math.min(this.zombieWave.prepTimer, 1.5);
    }

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  boopZombie(z) {
    if (this.state.zombieNight.status !== 'wave') return;
    soundManager.playSwordSwing();

    // Dirección del espadazo hacia el zombie o hacia donde mira Joaquín
    let angle = 0;
    if (z && !z.defeated) {
      angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, z.x, z.y);
    } else if (this.facing === 'up') {
      angle = -Math.PI / 2;
    } else if (this.facing === 'down') {
      angle = Math.PI / 2;
    } else if (this.player.flipX) {
      angle = Math.PI;
    }

    if (this.swordHeldSprite && this.swordHeldSprite.visible) {
      this.tweens.add({
        targets: this.swordHeldSprite,
        angle: this.player.flipX ? -75 : 75,
        scaleX: 0.96,
        scaleY: 0.96,
        duration: 110,
        yoyo: true,
        ease: 'Sine.easeOut',
      });
    }

    const arc = this.add
      .image(
        this.player.x + Math.cos(angle) * 34,
        this.player.y + Math.sin(angle) * 34,
        'sword-arc'
      )
      .setRotation(angle)
      .setDepth(this.player.y + 40)
      .setScale(0.85);
    this.tweens.add({
      targets: arc,
      scaleX: 1.25,
      scaleY: 1.25,
      alpha: 0,
      duration: 210,
      ease: 'Cubic.easeOut',
      onComplete: () => arc.destroy(),
    });

    // Golpea a zombies cercanos al alcance de la espada (espada brillante hace más daño y empuje)
    const hasShinySword = this.state.ownedItems.includes('shiny-sword');
    const swordDmg = hasShinySword ? 3 : 2;
    const swordPush = hasShinySword ? 92 : 64;
    this.activeZombies.forEach((az) => {
      if (az.defeated) return;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, az.x, az.y);
      if (az === z || d <= (hasShinySword ? 132 : 118)) {
        const dx = az.x - CABIN_DOOR_POS.x;
        const dy = az.y - CABIN_DOOR_POS.y;
        const distDoor = Math.max(1, Math.hypot(dx, dy));
        az.x += (dx / distDoor) * swordPush;
        az.y += (dy / distDoor) * swordPush;
        az.sprite.setPosition(az.x, az.y);
        this.spawnSparkles(az.x, az.y - 12, 5);
        this.hitZombie(az, swordDmg);
      }
    });
  }

  startZombieNightPrep() {
    this.clearZombieActors();
    this.lastZombieLostStars = 0;
    this.state.zombieNight.status = 'prep';
    this.state.zombieNight.crateStock = this.state.unlockedZones.watermelon ? 6 : 4;
    this.zombieWave = {
      prepTimer: ZOMBIE_PREP_DURATION,
      spawnTimer: 0,
      spawnedCount: 0,
      totalToSpawn: 0,
      defeatedCount: 0,
    };
  }

  startZombieWave() {
    this.clearZombieActors();
    this.lastZombieLostStars = 0;
    this.powerupSpawnTimer = 6.5;
    const total = 6 + Math.min(6, Math.floor(this.state.day / 3) * 2);
    this.state.zombieNight.status = 'wave';
    this.zombieWave = {
      prepTimer: 0,
      spawnTimer: 0.5,
      spawnedCount: 0,
      totalToSpawn: total,
      defeatedCount: 0,
    };
    soundManager.playZombieYawn();
    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  spawnZombiePowerup() {
    if (this.activePowerups.length >= 2) return;
    const type = Math.random() < 0.5 ? 'melon' : 'wings';
    const px = Phaser.Math.Between(390, 920);
    const py = Phaser.Math.Between(290, 620);
    const sprite = this.add
      .image(px, py, type === 'melon' ? 'powerup-melon' : 'powerup-wings')
      .setDepth(py + 22);
    if (!IS_SMART_TV) {
      this.tweens.add({
        targets: sprite,
        y: py - 8,
        duration: 500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    this.outdoorGroup.add(sprite);
    this.activePowerups.push({ type, x: px, y: py, life: 12, sprite });
  }

  updateZombieNight(dt, realDt = dt) {
    const status = this.state.zombieNight.status;
    if (status === 'prep') {
      const prevSec = Math.ceil(this.zombieWave.prepTimer);
      this.zombieWave.prepTimer = Math.max(0, this.zombieWave.prepTimer - realDt);
      const nextSec = Math.ceil(this.zombieWave.prepTimer);
      if (nextSec !== prevSec) {
        this.emitHudUpdate();
      }
      if (this.zombieWave.prepTimer <= 0) {
        this.startZombieWave();
      }
      return;
    }

    if (status !== 'wave') return;

    // 0) Power-ups temporales durante la oleada
    this.powerupSpawnTimer -= dt;
    if (this.powerupSpawnTimer <= 0) {
      this.powerupSpawnTimer = 9.5;
      this.spawnZombiePowerup();
    }
    for (let i = this.activePowerups.length - 1; i >= 0; i -= 1) {
      const pw = this.activePowerups[i];
      pw.life -= dt;
      const dPlayer = Phaser.Math.Distance.Between(this.player.x, this.player.y, pw.x, pw.y);
      if (dPlayer <= 44) {
        if (pw.type === 'melon') {
          this.rapidFireTimer = 7.5;
        } else {
          this.speedBuffTimer = 7.5;
        }
        soundManager.playPowerup();
        this.spawnSparkles(pw.x, pw.y - 10, 6);
        pw.sprite.destroy();
        this.activePowerups.splice(i, 1);
        this.emitHudUpdate();
      } else if (pw.life <= 0) {
        pw.sprite.destroy();
        this.activePowerups.splice(i, 1);
      }
    }

    // 1) Generar zombies escalonados (oleada más larga y emocionante)
    if (this.zombieWave.spawnedCount < this.zombieWave.totalToSpawn) {
      this.zombieWave.spawnTimer -= dt;
      if (this.zombieWave.spawnTimer <= 0) {
        this.spawnZombie();
        this.zombieWave.spawnedCount += 1;
        this.zombieWave.spawnTimer = 2.3;
        this.emitHudUpdate();
      }
    }

    // 2) Mover zombies hacia la puerta de la cabaña (trampa de miel los frena)
    for (let i = 0; i < this.activeZombies.length; i += 1) {
      const z = this.activeZombies[i];
      if (z.defeated) continue;

      const dx = CABIN_DOOR_POS.x - z.x;
      const dy = CABIN_DOOR_POS.y + 10 - z.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= 30) {
        this.loseZombieNight();
        return;
      }

      const inHoney =
        this.state.honeyTrapActive &&
        Phaser.Math.Distance.Between(z.x, z.y, HONEY_TRAP_POS.x, HONEY_TRAP_POS.y) <= 58;
      const speedMult = inHoney ? 0.36 : 1;
      const step = (z.speed || ZOMBIE_SPEED) * speedMult * dt;
      z.x += (dx / dist) * step;
      z.y += (dy / dist) * step;
      z.animTimer += dt;
      if (z.variant === 'normal' && z.animTimer >= 0.24) {
        z.animTimer = 0;
        z.frame = z.frame === 0 ? 1 : 0;
        z.sprite.setTexture(`zombie-pajama-${z.frame}`);
      }
      z.sprite.setPosition(z.x, z.y).setDepth(z.y + 20);
      z.sprite.setFlipX(dx < -2);
    }

    // 3) Lanzadores de sandías disparan automáticamente (más rápido con Sandía Dorada)
    const fireInterval = this.rapidFireTimer > 0 ? LAUNCHER_FIRE_INTERVAL * 0.45 : LAUNCHER_FIRE_INTERVAL;
    this.launcherPadViews.forEach((pad, idx) => {
      const zoneOk = pad.zone === 'base' || this.state.unlockedZones[pad.zone];
      if (!zoneOk || !this.state.zombieNight.launchers[idx]) return;

      pad.fireCooldown -= dt;
      if (pad.fireCooldown > 0) return;

      let bestZ = null;
      let bestDist = LAUNCHER_RANGE;
      this.activeZombies.forEach((z) => {
        if (z.defeated) return;
        const d = Phaser.Math.Distance.Between(pad.x, pad.y, z.x, z.y);
        if (d <= bestDist) {
          bestDist = d;
          bestZ = z;
        }
      });

      if (bestZ) {
        pad.fireCooldown = fireInterval;
        this.fireLauncher(pad, bestZ);
      }
    });

    // 4) Verificar victoria
    if (
      this.zombieWave.spawnedCount >= this.zombieWave.totalToSpawn &&
      this.zombieWave.defeatedCount >= this.zombieWave.totalToSpawn
    ) {
      this.winZombieNight();
    }
  }

  spawnZombie() {
    const validSpawns = ZOMBIE_SPAWNS.filter(
      (s) => s.zone === 'base' || this.state.unlockedZones[s.zone]
    );
    const idx = this.zombieWave.spawnedCount;
    const spot = validSpawns[idx % validSpawns.length] || ZOMBIE_SPAWNS[0];
    const isBossDay = this.state.day % 9 === 0;
    let variant = 'normal';
    let tex = 'zombie-pajama-0';
    let hp = ZOMBIE_MAX_HP + Math.min(2, Math.floor(this.state.day / 6));
    let speed = ZOMBIE_SPEED;

    if (isBossDay && idx === this.zombieWave.totalToSpawn - 1) {
      variant = 'king';
      tex = 'zombie-king';
      hp = ZOMBIE_MAX_HP * 2 + 4;
      speed = ZOMBIE_SPEED * 0.72;
    } else if (idx % 4 === 2) {
      variant = 'fast';
      tex = 'zombie-fast';
      hp = Math.max(2, ZOMBIE_MAX_HP - 1);
      speed = ZOMBIE_SPEED * 1.38;
    } else if (idx % 5 === 4) {
      variant = 'big';
      tex = 'zombie-big';
      hp = ZOMBIE_MAX_HP + 3;
      speed = ZOMBIE_SPEED * 0.78;
    }

    const sprite = this.add.image(spot.x, spot.y, tex).setDepth(spot.y + 20);
    this.outdoorGroup.add(sprite);
    this.activeZombies.push({
      x: spot.x,
      y: spot.y,
      hp,
      speed,
      variant,
      defeated: false,
      animTimer: 0,
      frame: 0,
      sprite,
    });
    if (idx % 2 === 0 || variant === 'king') {
      soundManager.playZombieYawn();
    }
  }

  fireLauncher(pad, targetZombie) {
    soundManager.playLaunch();
    this.tweens.add({
      targets: pad.sprite,
      scaleX: 1.16,
      scaleY: 0.88,
      duration: 120,
      yoyo: true,
    });

    const shots = this.state.ownedItems.includes('double-catapult') ? 2 : 1;
    for (let sIdx = 0; sIdx < shots; sIdx += 1) {
      const delay = sIdx * 110;
      const launchShot = () => {
        if (!pad.sprite || !pad.sprite.scene) return;
        const startX = pad.x + 8;
        const startY = pad.y - 26;
        const endX = targetZombie.x + (sIdx === 1 ? 14 : 0);
        const endY = targetZombie.y - 12;

        const proj = this.add
          .image(startX, startY, 'watermelon-proj')
          .setDepth(1920)
          .setScale(1.1);
        this.activeProjectiles.push(proj);

        this.tweens.addCounter({
          from: 0,
          to: 1,
          duration: 420,
          ease: 'Linear',
          onUpdate: (tween) => {
            if (!proj.scene) return;
            const t = tween.getValue();
            const arcHeight = Math.sin(t * Math.PI) * 62;
            proj.x = Phaser.Math.Linear(startX, endX, t);
            proj.y = Phaser.Math.Linear(startY, endY, t) - arcHeight;
            proj.angle += 10;
            const sc = 1.05 + Math.sin(t * Math.PI) * 0.3;
            proj.setScale(sc);
          },
          onComplete: () => {
            const pIdx = this.activeProjectiles.indexOf(proj);
            if (pIdx >= 0) this.activeProjectiles.splice(pIdx, 1);
            proj.destroy();
            if (!targetZombie.defeated && this.state.zombieNight.status === 'wave') {
              this.hitZombie(targetZombie, 1);
            }
          },
        });
      };
      if (delay > 0) this.time.delayedCall(delay, launchShot);
      else launchShot();
    }
  }

  hitZombie(z, dmg) {
    if (z.defeated) return;
    z.hp -= dmg;
    soundManager.playSplat();

    const splat = this.add.image(z.x, z.y - 12, 'watermelon-splat').setDepth(1820).setScale(0.8);
    this.tweens.add({
      targets: splat,
      scaleX: 1.15,
      scaleY: 1.15,
      alpha: 0,
      duration: 320,
      onComplete: () => splat.destroy(),
    });

    if (z.hp <= 0) {
      this.defeatZombie(z);
    } else {
      z.sprite.setTint(0xffb3c1);
      this.time.delayedCall(140, () => {
        if (z.sprite && z.sprite.scene) z.sprite.clearTint();
      });
    }
  }

  defeatZombie(z) {
    if (z.defeated) return;
    z.defeated = true;
    this.zombieWave.defeatedCount += 1;
    z.sprite.clearTint();
    if (z.variant === 'normal') {
      z.sprite.setTexture('zombie-pajama-laugh');
    }
    if (z.variant === 'king') {
      this.state.stars += 2;
      soundManager.playCelebration();
      this.game.events.emit('show-star-celebration');
    } else {
      soundManager.playZombieLaugh();
    }
    this.spawnHearts(z.x, z.y - 24, z.variant === 'king' ? 6 : 3);

    this.tweens.add({
      targets: z.sprite,
      x: z.x + 80,
      y: z.y - 24,
      alpha: 0,
      duration: 750,
      ease: 'Quad.easeOut',
      onComplete: () => {
        const idx = this.activeZombies.indexOf(z);
        if (idx >= 0) this.activeZombies.splice(idx, 1);
        z.sprite.destroy();
      },
    });
    this.emitHudUpdate();
  }

  loseZombieNight() {
    if (this.state.zombieNight.status === 'lost') return;
    this.state.zombieNight.status = 'lost';
    const lostStars = Math.min(ZOMBIE_STAR_PENALTY, this.state.stars);
    this.state.stars = Math.max(0, this.state.stars - lostStars);
    this.lastZombieLostStars = lostStars;
    this.clearZombieActors();
    soundManager.playNightLose();

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  winZombieNight() {
    if (this.state.zombieNight.status === 'won') return;
    this.state.zombieNight.status = 'won';
    this.state.bedEnabled = true;
    this.state.stars += 1;
    this.lastZombieLostStars = 0;
    this.clearZombieActors();

    SaveManager.save(this.state);
    this.checkZoneUnlocks(true);
    this.syncWorldVisuals();
    this.emitHudUpdate();

    soundManager.playCelebration();
    this.game.events.emit('show-star-celebration');
  }

  retryZombieNight() {
    if (this.state.zombieNight.status !== 'lost') return;
    this.clearZombieActors();
    this.lastZombieLostStars = 0;
    this.state.zombieNight.status = 'prep';
    this.state.zombieNight.crateStock = Math.max(this.state.zombieNight.crateStock, 4);
    this.zombieWave = {
      prepTimer: 14,
      spawnTimer: 0,
      spawnedCount: 0,
      totalToSpawn: 0,
      defeatedCount: 0,
    };

    SaveManager.save(this.state);
    this.syncWorldVisuals();
    this.emitHudUpdate();
  }

  clearZombieActors() {
    this.activeZombies.forEach((z) => {
      if (z.sprite && z.sprite.scene) z.sprite.destroy();
    });
    this.activeZombies = [];
    this.activeProjectiles.forEach((p) => {
      if (p && p.scene) p.destroy();
    });
    this.activeProjectiles = [];
    this.activePowerups.forEach((pw) => {
      if (pw.sprite && pw.sprite.scene) pw.sprite.destroy();
    });
    this.activePowerups = [];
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

  spawnHearts(x, y, count = 4) {
    for (let i = 0; i < count; i += 1) {
      const dx = (i - (count - 1) / 2) * 18;
      const heart = this.add
        .image(x + dx, y, 'heart-pink')
        .setDepth(1700)
        .setScale(0.7);
      this.tweens.add({
        targets: heart,
        y: y - 34 - (i % 2) * 10,
        alpha: 0,
        scaleX: 0.95,
        scaleY: 0.95,
        duration: 620,
        delay: i * 55,
        ease: 'Sine.easeOut',
        onComplete: () => heart.destroy(),
      });
    }
  }

  emitHudUpdate() {
    const { wateredCount, storedCount, animalsCount } = this.getMissionCounts();
    const zRemaining = Math.max(0, this.zombieWave.totalToSpawn - this.zombieWave.defeatedCount);
    const maxWater = this.state.ownedItems.includes('golden-can')
      ? MAX_WATER_CHARGES + 2
      : MAX_WATER_CHARGES;
    this.game.events.emit('hud-update', {
      day: this.state.day,
      stars: this.state.stars,
      watered: wateredCount,
      waterCharges: this.state.waterCharges,
      maxWaterCharges: maxWater,
      stored: storedCount,
      animals: animalsCount,
      bedEnabled: this.state.bedEnabled,
      carrying: this.state.carryingItemType,
      inHouse: this.state.inHouse,
      weather: this.state.weather,
      bunnyStatus: this.state.bunny.status,
      bunnyHungry: this.state.bunny.hunger <= BUNNY_HUNGRY_THRESHOLD,
      zombieStatus: this.state.zombieNight.status,
      zombiePrepSec: Math.ceil(this.zombieWave.prepTimer || 0),
      zombieRemaining: zRemaining,
      crateStock: this.state.zombieNight.crateStock,
      zombieLostStars: this.lastZombieLostStars,
      speedBuff: this.speedBuffTimer > 0,
      rapidFire: this.rapidFireTimer > 0,
      albumCount: this.state.album.length,
    });
  }

  emitContextUpdate(force = false) {
    const type = this.isTransitioning ? 'idle' : this.currentContext.type;
    this.game.events.emit('context-changed', { type, force });
  }
}
