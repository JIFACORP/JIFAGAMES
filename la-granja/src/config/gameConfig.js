export const WORLD_W = 1120;
export const WORLD_H = 680;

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
  nightOverlay: 0x162447,
};

export const PLAYER_SPAWN = { x: 485, y: 340 };
export const PLAYER_SPEED = 235;
export const INTERACT_RADIUS = 88;

export const CABIN_POS = { x: 215, y: 175 };
export const BED_POS = { x: 372, y: 208 };
export const CHEST_POS = { x: 270, y: 435 };

export const PLOT_POSITIONS = [
  { id: 0, x: 690, y: 245, cropType: 'strawberry' },
  { id: 1, x: 875, y: 245, cropType: 'sunflower' },
  { id: 2, x: 690, y: 425, cropType: 'carrot' },
  { id: 3, x: 875, y: 425, cropType: 'tomato' },
];

export const CLUTTER_TYPES = [
  'branch',
  'leaf',
  'duck',
  'ball',
  'pinecone',
  'block',
];

export const CLUTTER_SPOTS = [
  { x: 465, y: 200 },
  { x: 555, y: 285 },
  { x: 425, y: 475 },
  { x: 565, y: 495 },
  { x: 782, y: 335 },
  { x: 968, y: 335 },
  { x: 350, y: 340 },
  { x: 782, y: 148 },
];

// Rectángulos suaves de colisión para cabaña, cama y baúl (paddings amigables)
export const SOLID_OBSTACLES = [
  { x: 122, y: 112, w: 186, h: 118 }, // Cabaña
  { x: 340, y: 182, w: 64, h: 48 },   // Cama en porche
  { x: 236, y: 410, w: 68, h: 48 },   // Baúl de guardado
];

export const WALKABLE_BOUNDS = {
  minX: 66,
  maxX: WORLD_W - 66,
  minY: 74,
  maxY: WORLD_H - 64,
};

export const DECOR_TREES = [
  { x: 86, y: 92 },
  { x: 1030, y: 96 },
  { x: 94, y: 590 },
  { x: 1024, y: 586 },
  { x: 540, y: 74 },
];

export const DECOR_BUSHES = [
  { x: 352, y: 84 },
  { x: 970, y: 160 },
  { x: 162, y: 556 },
  { x: 965, y: 505 },
  { x: 678, y: 576 },
  { x: 882, y: 576 },
];
