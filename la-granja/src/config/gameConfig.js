export const WORLD_W = 2160;
export const WORLD_H = 1160;
export const BASE_WORLD_W = 1360;
export const BASE_WORLD_H = 820;

export function detectSmartTV() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  try {
    const tvParam = new URLSearchParams(window.location.search).get('tv');
    if (tvParam === '1') return true;
    if (tvParam === '0') return false;
  } catch (_) {}
  const ua = navigator.userAgent || '';
  return /web0s|webos|smarttv|lg browser|netcast|tizen|viera|bravia|aftb|aftm|android tv|googletv|hbbtv/i.test(
    ua
  );
}

export const IS_SMART_TV = detectSmartTV();

export function getSeasonTheme(date = new Date()) {
  if (typeof window !== 'undefined') {
    try {
      const sParam = new URLSearchParams(window.location.search).get('season');
      if (sParam === 'christmas' || sParam === 'summer' || sParam === 'normal') return sParam;
    } catch (_) {}
  }
  const month = date.getMonth();
  const day = date.getDate();
  if (month === 11 && day <= 26) return 'christmas';
  if ((month === 11 && day >= 27) || month === 0 || month === 1 || (month === 2 && day <= 20)) {
    return 'summer';
  }
  return 'normal';
}

export const SEASON_THEME = getSeasonTheme();

export const SAVE_STORAGE_KEY = 'la_granja_de_joaquin_v1';

export const PALETTE = {
  grassLight: '#8AD066',
  grassMid: '#7BBF59',
  grassDark: '#69AC49',
  dirtLight: '#E8C58E',
  dirtMid: '#D8B178',
  dirtBorder: '#BA9058',
  soilDry: '#B98758',
  soilWet: '#6B4226',
  woodLight: '#C68B59',
  woodMid: '#9E643B',
  woodDark: '#6D4123',
  cabinWall: '#FFF3DA',
  cabinRoof: '#E67954',
  cream: '#FFF9EB',
  gold: '#FFD447',
  skyBlue: '#84D2F6',
  duskTint: 0x3b2c68,
  nightOverlay: 0x162447,
};

export const PLAYER_SPAWN = { x: 520, y: 365 };
export const PLAYER_SPEED = 235;
export const INTERACT_RADIUS = 88;
export const MAX_WATER_CHARGES = 2;

export const CABIN_POS = { x: 235, y: 175 };
export const CABIN_DOOR_POS = { x: 235, y: 248 };
export const CHEST_POS = { x: 305, y: 440 };
export const WELL_POS = { x: 535, y: 500 };
export const FEED_BOX_POS = { x: 710, y: 255 };
export const BASKET_POS = { x: 710, y: 465 };
export const WATERMELON_CRATE_POS = { x: 415, y: 445 };

export const PLOT_POSITIONS = [
  { id: 0, x: 845, y: 265, cropType: 'strawberry' },
  { id: 1, x: 1045, y: 265, cropType: 'sunflower' },
  { id: 2, x: 845, y: 455, cropType: 'carrot' },
  { id: 3, x: 1045, y: 455, cropType: 'tomato' },
];

export const FRUIT_TREES = [
  { id: 0, x: 535, y: 165 },
  { id: 1, x: 1165, y: 620 },
];

export const ANIMAL_SPOTS = [
  { id: 0, type: 'hen', x: 205, y: 635 },
  { id: 1, type: 'sheep', x: 355, y: 650 },
];

export const CLUTTER_TYPES = [
  'branch',
  'leaf',
  'duck',
  'ball',
  'pinecone',
  'block',
];

export const CARRIED_FOOD_TYPES = [
  'carrot-food',
  'apple',
  'watermelon',
  'harvest-strawberry',
  'harvest-sunflower',
  'harvest-carrot',
  'harvest-tomato',
];

export const CARRIED_HARVEST_TYPES = [
  'apple',
  'watermelon',
  'fish',
  'mushroom',
  'harvest-strawberry',
  'harvest-sunflower',
  'harvest-carrot',
  'harvest-tomato',
];

export const ALL_CARRY_TYPES = [...CLUTTER_TYPES, ...CARRIED_FOOD_TYPES, 'fish', 'mushroom'];

export const CLUTTER_SPOTS = [
  { x: 410, y: 235 },
  { x: 615, y: 360 },
  { x: 425, y: 515 },
  { x: 625, y: 595 },
  { x: 945, y: 360 },
  { x: 1175, y: 360 },
  { x: 385, y: 355 },
  { x: 945, y: 165 },
  { x: 945, y: 620 },
  { x: 750, y: 145 },
];

// Zonas desbloqueables por estrellas
export const ZONES = [
  {
    id: 'pond',
    starsRequired: 3,
    gatePos: { x: 1345, y: 290 },
    gateType: 'v',
  },
  {
    id: 'watermelon',
    starsRequired: 5,
    gatePos: { x: 1345, y: 710 },
    gateType: 'v',
  },
  {
    id: 'forest',
    starsRequired: 8,
    gatePos: { x: 680, y: 805 },
    gateType: 'h',
  },
];

export const POND_POS = { x: 1760, y: 280 };
export const FISHING_SPOT = { x: 1555, y: 285 };
export const POND_DUCKS = [
  { id: 0, x: 1710, y: 255 },
  { id: 1, x: 1835, y: 315 },
];

export const WATERMELON_PATCHES = [
  { id: 0, x: 1610, y: 755 },
  { id: 1, x: 1835, y: 765 },
  { id: 2, x: 1720, y: 945 },
];

export const FOREST_MUSHROOMS = [
  { id: 0, x: 320, y: 960 },
  { id: 1, x: 540, y: 1020 },
  { id: 2, x: 860, y: 990 },
  { id: 3, x: 1120, y: 945 },
];

// Configuración de Noche de Zombies y Lanzadores de Sandías
export const ZOMBIE_FIRST_DAY = 3;
export const ZOMBIE_NIGHT_EVERY = 3;
export const ZOMBIE_PREP_DURATION = 16;
export const ZOMBIE_MAX_HP = 4;
export const ZOMBIE_SPEED = 56;
export const ZOMBIE_STAR_PENALTY = 2;
export const LAUNCHER_FIRE_INTERVAL = 1.65;
export const LAUNCHER_RANGE = 430;

export const LAUNCHER_PADS = [
  { id: 0, x: 465, y: 245, zone: 'base' },
  { id: 1, x: 465, y: 365, zone: 'base' },
  { id: 2, x: 645, y: 355, zone: 'base' },
  { id: 3, x: 345, y: 555, zone: 'base' },
  { id: 4, x: 1470, y: 395, zone: 'pond' },
  { id: 5, x: 680, y: 895, zone: 'forest' },
];

export const ZOMBIE_SPAWNS = [
  { x: 1250, y: 260, zone: 'base' },
  { x: 960, y: 145, zone: 'base' },
  { x: 1250, y: 515, zone: 'base' },
  { x: 540, y: 740, zone: 'base' },
  { x: 960, y: 715, zone: 'base' },
  { x: 1960, y: 390, zone: 'pond' },
  { x: 1960, y: 840, zone: 'watermelon' },
  { x: 680, y: 1080, zone: 'forest' },
];

// Rectángulos suaves de colisión en el patio exterior
export const SOLID_OBSTACLES = [
  { x: 140, y: 112, w: 190, h: 120 }, // Cabaña
  { x: 271, y: 414, w: 68, h: 48 },   // Baúl de guardado
  { x: 383, y: 421, w: 64, h: 44 },   // Caja de sandías
  { x: 499, y: 472, w: 72, h: 52 },   // Pozo de agua
  { x: 678, y: 231, w: 64, h: 44 },   // Caja de zanahorias
  { x: 678, y: 441, w: 64, h: 44 },   // Canasta de cosecha
  { x: 515, y: 178, w: 40, h: 28 },   // Tronco manzano 1
  { x: 1145, y: 632, w: 40, h: 28 },  // Tronco manzano 2
  { x: 1605, y: 205, w: 310, h: 155 }, // Estanque de patos
];

export const WALKABLE_BOUNDS = {
  minX: 72,
  maxX: WORLD_W - 72,
  minY: 78,
  maxY: WORLD_H - 68,
};

export function getActiveObstacles(unlockedZones = {}) {
  const obs = [...SOLID_OBSTACLES];
  // Valla divisoria este (x = 1345)
  obs.push({ x: 1326, y: 40, w: 38, h: 185 });
  obs.push({ x: 1326, y: 355, w: 38, h: 295 });
  obs.push({ x: 1326, y: 775, w: 38, h: 345 });
  if (!unlockedZones.pond) {
    obs.push({ x: 1322, y: 225, w: 46, h: 130 });
  }
  if (!unlockedZones.watermelon) {
    obs.push({ x: 1322, y: 650, w: 46, h: 125 });
  }
  // Valla divisoria entre Estanque y Campo de Sandías (y = 580)
  obs.push({ x: 1345, y: 562, w: 345, h: 36 });
  obs.push({ x: 1830, y: 562, w: 300, h: 36 });
  if (!(unlockedZones.pond && unlockedZones.watermelon)) {
    obs.push({ x: 1690, y: 562, w: 140, h: 36 });
  }
  // Valla divisoria sur hacia el Bosque (y = 805)
  obs.push({ x: 40, y: 788, w: 575, h: 36 });
  obs.push({ x: 745, y: 788, w: 600, h: 36 });
  if (!unlockedZones.forest) {
    obs.push({ x: 615, y: 784, w: 130, h: 44 });
  }
  return obs;
}

export function isZombieNightDay(day) {
  return day >= ZOMBIE_FIRST_DAY && day % ZOMBIE_NIGHT_EVERY === 0;
}

export const DECOR_TREES = [
  { x: 90, y: 94 },
  { x: 1270, y: 96 },
  { x: 94, y: 735 },
  { x: 1265, y: 735 },
  { x: 760, y: 72 },
  // Zona Estanque
  { x: 2050, y: 115 },
  { x: 2040, y: 475 },
  // Zona Sandías
  { x: 2045, y: 1055 },
  { x: 1465, y: 1050 },
  // Zona Bosque
  { x: 145, y: 930 },
  { x: 430, y: 1060 },
  { x: 980, y: 1065 },
  { x: 1235, y: 925 },
];

export const DECOR_BUSHES = [
  { x: 382, y: 84 },
  { x: 1205, y: 168 },
  { x: 145, y: 490 },
  { x: 1210, y: 485 },
  { x: 845, y: 695 },
  { x: 1045, y: 695 },
  { x: 1520, y: 145 },
  { x: 1960, y: 210 },
  { x: 1510, y: 880 },
  { x: 1970, y: 910 },
  { x: 250, y: 1045 },
  { x: 730, y: 1055 },
];

// Constantes del Conejo Negro mascota
export const BUNNY_SPAWN = { x: 635, y: 215 };
export const BUNNY_WILD_SPEED = 142;
export const BUNNY_FOLLOW_SPEED = 205;
export const BUNNY_HUNGER_DECAY_PER_SEC = 1.45;
export const BUNNY_HUNGRY_THRESHOLD = 45;

// Constantes del Interior de la Casa
export const ROOM_W = 760;
export const ROOM_H = 500;
export const ROOM_SPAWN = { x: 380, y: 375 };
export const ROOM_BED_POS = { x: 200, y: 225 };
export const ROOM_PET_BED_POS = { x: 200, y: 315 };
export const ROOM_LAMP_POS = { x: 295, y: 185 };
export const ROOM_WINDOW_POS = { x: 430, y: 108 };
export const ROOM_SHELF_POS = { x: 575, y: 122 };
export const ROOM_RADIO_POS = { x: 585, y: 175 };
export const ROOM_PET_CUSHION_POS = { x: 560, y: 245 };
export const ROOM_EXIT_POS = { x: 380, y: 428 };

export const ROOM_BOUNDS = {
  minX: 118,
  maxX: 642,
  minY: 162,
  maxY: 425,
};

export const ROOM_OBSTACLES = [
  { x: 158, y: 190, w: 84, h: 66 }, // Cama interior
  { x: 273, y: 164, w: 44, h: 42 }, // Velador con lámpara
  { x: 561, y: 154, w: 48, h: 36 }, // Tocadiscos
];

// === Nuevas actividades: Tiendita, Cocina, Eventos, Trampa y Álbum ===
export const SHOP_POS = { x: 1080, y: 152 };
export const COOKING_POT_POS = { x: 172, y: 365 };
export const HONEY_TRAP_POS = { x: 356, y: 278 };

export const RAIN_PUDDLES = [
  { id: 0, x: 590, y: 298 },
  { id: 1, x: 945, y: 356 },
  { id: 2, x: 640, y: 662 },
];

export const TREASURE_SPOTS = [
  { x: 1190, y: 465, zone: 'base' },
  { x: 475, y: 690, zone: 'base' },
  { x: 855, y: 150, zone: 'base' },
  { x: 1480, y: 175, zone: 'pond' },
  { x: 1945, y: 695, zone: 'watermelon' },
  { x: 470, y: 985, zone: 'forest' },
];

export const SHOP_ITEMS = [
  { id: 'crown', category: 'hat', cost: 2, icon: 'hat-crown' },
  { id: 'knight', category: 'hat', cost: 3, icon: 'hat-knight' },
  { id: 'chef', category: 'hat', cost: 2, icon: 'hat-chef' },
  { id: 'golden-can', category: 'upgrade', cost: 3, icon: 'icon-golden-can' },
  { id: 'shiny-sword', category: 'upgrade', cost: 4, icon: 'icon-shiny-sword' },
  { id: 'double-catapult', category: 'upgrade', cost: 5, icon: 'icon-double-launcher' },
  { id: 'cozy-rug', category: 'decor', cost: 2, icon: 'decor-rug-star' },
  { id: 'star-frame', category: 'decor', cost: 2, icon: 'decor-star-frame' },
  { id: 'warm-lamp', category: 'decor', cost: 3, icon: 'decor-warm-lamp' },
];

export const COOKING_INGREDIENTS = ['apple', 'watermelon', 'mushroom', 'fish'];

export const RECIPES = [
  { id: 'recipe-juice', pair: ['apple', 'apple'], icon: 'recipe-juice', effect: 'speed' },
  { id: 'recipe-smoothie', pair: ['apple', 'watermelon'], icon: 'recipe-smoothie', effect: 'pana' },
  { id: 'recipe-tart', pair: ['apple', 'mushroom'], icon: 'recipe-tart', effect: 'hearts' },
  { id: 'recipe-feast', pair: ['apple', 'fish'], icon: 'recipe-feast', effect: 'pana_speed' },
  { id: 'recipe-stew', pair: ['mushroom', 'fish'], icon: 'recipe-stew', effect: 'speed' },
  { id: 'recipe-soup', pair: ['watermelon', 'mushroom'], icon: 'recipe-soup', effect: 'pana_speed' },
];

export function findRecipe(a, b) {
  const key = [a, b].sort().join('+');
  const exact = RECIPES.find((r) => [...r.pair].sort().join('+') === key);
  if (exact) return exact;
  return { id: 'recipe-smoothie', pair: [a, b], icon: 'recipe-smoothie', effect: 'pana' };
}

export const ALBUM_ITEMS = [
  { id: 'fish', icon: 'item-fish' },
  { id: 'frog', icon: 'frog-happy' },
  { id: 'gold-butterfly', icon: 'butterfly-gold' },
  { id: 'treasure', icon: 'treasure-chest-open' },
  { id: 'recipe-juice', icon: 'recipe-juice' },
  { id: 'recipe-smoothie', icon: 'recipe-smoothie' },
  { id: 'recipe-tart', icon: 'recipe-tart' },
  { id: 'recipe-feast', icon: 'recipe-feast' },
  { id: 'recipe-stew', icon: 'recipe-stew' },
  { id: 'recipe-soup', icon: 'recipe-soup' },
  { id: 'hat-crown', icon: 'hat-crown' },
  { id: 'hat-knight', icon: 'hat-knight' },
  { id: 'hat-chef', icon: 'hat-chef' },
];

// Añadir obstáculos para tienda y olla mágica
SOLID_OBSTACLES.push({ x: 1030, y: 126, w: 100, h: 52 });
SOLID_OBSTACLES.push({ x: 146, y: 344, w: 52, h: 42 });

