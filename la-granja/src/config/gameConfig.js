export const WORLD_W = 1360;
export const WORLD_H = 820;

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
  'harvest-strawberry',
  'harvest-sunflower',
  'harvest-carrot',
  'harvest-tomato',
];

export const CARRIED_HARVEST_TYPES = [
  'apple',
  'harvest-strawberry',
  'harvest-sunflower',
  'harvest-carrot',
  'harvest-tomato',
];

export const ALL_CARRY_TYPES = [...CLUTTER_TYPES, ...CARRIED_FOOD_TYPES];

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

// Rectángulos suaves de colisión en el patio exterior
export const SOLID_OBSTACLES = [
  { x: 140, y: 112, w: 190, h: 120 }, // Cabaña
  { x: 271, y: 414, w: 68, h: 48 },   // Baúl de guardado
  { x: 499, y: 472, w: 72, h: 52 },   // Pozo de agua
  { x: 678, y: 231, w: 64, h: 44 },   // Caja de zanahorias
  { x: 678, y: 441, w: 64, h: 44 },   // Canasta de cosecha
  { x: 515, y: 178, w: 40, h: 28 },   // Tronco manzano 1
  { x: 1145, y: 632, w: 40, h: 28 },  // Tronco manzano 2
];

export const WALKABLE_BOUNDS = {
  minX: 72,
  maxX: WORLD_W - 72,
  minY: 78,
  maxY: WORLD_H - 68,
};

export const DECOR_TREES = [
  { x: 90, y: 94 },
  { x: 1270, y: 96 },
  { x: 94, y: 735 },
  { x: 1265, y: 735 },
  { x: 760, y: 72 },
];

export const DECOR_BUSHES = [
  { x: 382, y: 84 },
  { x: 1205, y: 168 },
  { x: 145, y: 490 },
  { x: 1210, y: 485 },
  { x: 845, y: 695 },
  { x: 1045, y: 695 },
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
export const ROOM_LAMP_POS = { x: 295, y: 185 };
export const ROOM_WINDOW_POS = { x: 430, y: 108 };
export const ROOM_SHELF_POS = { x: 575, y: 122 };
export const ROOM_PET_CUSHION_POS = { x: 560, y: 235 };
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
];
