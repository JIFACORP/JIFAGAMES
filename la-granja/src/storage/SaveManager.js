import {
  ALL_CARRY_TYPES,
  ANIMAL_SPOTS,
  BUNNY_SPAWN,
  CLUTTER_SPOTS,
  CLUTTER_TYPES,
  COOKING_INGREDIENTS,
  FOREST_MUSHROOMS,
  FRUIT_TREES,
  isZombieNightDay,
  LAUNCHER_PADS,
  MAX_WATER_CHARGES,
  PLAYER_SPAWN,
  PLOT_POSITIONS,
  ROOM_SPAWN,
  SAVE_STORAGE_KEY,
  TREASURE_SPOTS,
  WATERMELON_PATCHES,
  WORLD_H,
  WORLD_W,
  ZONES,
} from '../config/gameConfig.js';

function clampInt(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function clampFloat(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

export function pickDailyWeather(day = 1) {
  if (day <= 1) return 'sunny';
  return day % 4 === 2 ? 'rain' : 'sunny';
}

export function pickDailyTreasure(day = 1, unlockedZones = {}) {
  const candidates = TREASURE_SPOTS.filter(
    (s) => s.zone === 'base' || unlockedZones[s.zone]
  );
  const pool = candidates.length > 0 ? candidates : TREASURE_SPOTS.slice(0, 3);
  const spot = pool[(Math.max(1, day) * 2) % pool.length];
  return { x: spot.x, y: spot.y, found: false };
}

export function pickDailyClutter(day = 1) {
  const spots = [...CLUTTER_SPOTS];
  const types = [...CLUTTER_TYPES];

  const offset = (Math.max(1, day) * 3) % spots.length;
  const rotatedSpots = [...spots.slice(offset), ...spots.slice(0, offset)];

  for (let i = rotatedSpots.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [rotatedSpots[i], rotatedSpots[j]] = [rotatedSpots[j], rotatedSpots[i]];
  }
  for (let i = types.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [types[i], types[j]] = [types[j], types[i]];
  }

  return [0, 1, 2].map((idx) => ({
    id: idx,
    type: types[idx],
    x: rotatedSpots[idx].x,
    y: rotatedSpots[idx].y,
    collected: false,
  }));
}

export function createDefaultState() {
  return {
    version: 4,
    day: 1,
    stars: 0,
    dayCelebrated: false,
    bedEnabled: false,
    waterCharges: MAX_WATER_CHARGES,
    carryingItemType: null,
    inHouse: false,
    lampOn: true,
    weather: 'sunny',
    goldButterflyCaughtToday: false,
    puddlesClaimed: [false, false, false],
    treasure: pickDailyTreasure(1, {}),
    honeyTrapActive: false,
    equippedHat: null,
    ownedItems: [],
    pantry: {
      apple: 1,
      watermelon: 0,
      mushroom: 0,
      fish: 0,
    },
    album: [],
    playerPos: { x: PLAYER_SPAWN.x, y: PLAYER_SPAWN.y },
    outdoorPos: { x: PLAYER_SPAWN.x, y: PLAYER_SPAWN.y },
    plots: PLOT_POSITIONS.map((p) => ({
      id: p.id,
      cropType: p.cropType,
      stage: 0, // 0: vacía, 1: brote, 2: planta, 3: fruto/flor madura
      wateredToday: false,
    })),
    clutter: pickDailyClutter(1),
    animalsPetted: ANIMAL_SPOTS.map(() => false),
    treesShaken: FRUIT_TREES.map(() => false),
    watermelonsPicked: WATERMELON_PATCHES.map(() => false),
    mushroomsPicked: FOREST_MUSHROOMS.map(() => false),
    harvestDeposited: 0,
    unlockedZones: {
      pond: false,
      watermelon: false,
      forest: false,
    },
    zombieNight: {
      status: 'idle', // 'idle' | 'prep' | 'wave' | 'won' | 'lost'
      crateStock: 3,
      launchers: LAUNCHER_PADS.map(() => false),
    },
    bunny: {
      status: 'wild', // 'wild' | 'pet'
      hunger: 100,
      x: BUNNY_SPAWN.x,
      y: BUNNY_SPAWN.y,
    },
  };
}

function sanitizeState(raw) {
  if (!raw || typeof raw !== 'object') return createDefaultState();

  const fallback = createDefaultState();
  const day = clampInt(raw.day, 1, 9999, 1);
  const stars = clampInt(raw.stars, 0, 99999, 0);
  const ownedItems = Array.isArray(raw.ownedItems)
    ? [...new Set(raw.ownedItems.filter((x) => typeof x === 'string'))]
    : [];
  const maxWater = ownedItems.includes('golden-can') ? MAX_WATER_CHARGES + 2 : MAX_WATER_CHARGES;
  const waterCharges = clampInt(raw.waterCharges, 0, maxWater, maxWater);
  const harvestDeposited = clampInt(raw.harvestDeposited, 0, 99999, 0);

  const plots = PLOT_POSITIONS.map((template, idx) => {
    const saved = Array.isArray(raw.plots) ? raw.plots[idx] : null;
    const validType =
      saved && ['strawberry', 'sunflower', 'carrot', 'tomato'].includes(saved.cropType)
        ? saved.cropType
        : template.cropType;
    return {
      id: template.id,
      cropType: validType,
      stage: saved ? clampInt(saved.stage, 0, 3, 0) : 0,
      wateredToday: Boolean(saved && saved.wateredToday),
    };
  });

  let clutter = fallback.clutter;
  if (Array.isArray(raw.clutter) && raw.clutter.length === 3) {
    clutter = raw.clutter.map((item, idx) => {
      const type =
        item && CLUTTER_TYPES.includes(item.type)
          ? item.type
          : CLUTTER_TYPES[idx % CLUTTER_TYPES.length];
      const spotFallback = CLUTTER_SPOTS[idx % CLUTTER_SPOTS.length];
      return {
        id: idx,
        type,
        x: clampInt(item && item.x, 80, WORLD_W - 80, spotFallback.x),
        y: clampInt(item && item.y, 85, WORLD_H - 75, spotFallback.y),
        collected: Boolean(item && item.collected),
      };
    });
  }

  const animalsPetted = ANIMAL_SPOTS.map((_, idx) =>
    Boolean(Array.isArray(raw.animalsPetted) && raw.animalsPetted[idx])
  );

  const treesShaken = FRUIT_TREES.map((_, idx) =>
    Boolean(Array.isArray(raw.treesShaken) && raw.treesShaken[idx])
  );

  const watermelonsPicked = WATERMELON_PATCHES.map((_, idx) =>
    Boolean(Array.isArray(raw.watermelonsPicked) && raw.watermelonsPicked[idx])
  );

  const mushroomsPicked = FOREST_MUSHROOMS.map((_, idx) =>
    Boolean(Array.isArray(raw.mushroomsPicked) && raw.mushroomsPicked[idx])
  );

  const carryingItemType =
    typeof raw.carryingItemType === 'string' && ALL_CARRY_TYPES.includes(raw.carryingItemType)
      ? raw.carryingItemType
      : null;

  const inHouse = Boolean(raw.inHouse);
  const lampOn = raw.lampOn === undefined ? true : Boolean(raw.lampOn);
  const weather = raw.weather === 'rain' ? 'rain' : 'sunny';
  const goldButterflyCaughtToday = Boolean(raw.goldButterflyCaughtToday);
  const puddlesClaimed = [0, 1, 2].map((i) =>
    Boolean(Array.isArray(raw.puddlesClaimed) && raw.puddlesClaimed[i])
  );
  const rawTreasure = raw.treasure && typeof raw.treasure === 'object' ? raw.treasure : null;
  const rawZones = raw.unlockedZones && typeof raw.unlockedZones === 'object' ? raw.unlockedZones : {};
  const unlockedZones = {
    pond: Boolean(rawZones.pond) || stars >= ZONES[0].starsRequired,
    watermelon: Boolean(rawZones.watermelon) || stars >= ZONES[1].starsRequired,
    forest: Boolean(rawZones.forest) || stars >= ZONES[2].starsRequired,
  };
  const treasureFallback = pickDailyTreasure(day, unlockedZones);
  const treasure = rawTreasure
    ? {
        x: clampInt(rawTreasure.x, 80, WORLD_W - 80, treasureFallback.x),
        y: clampInt(rawTreasure.y, 90, WORLD_H - 80, treasureFallback.y),
        found: Boolean(rawTreasure.found),
      }
    : treasureFallback;
  const honeyTrapActive = Boolean(raw.honeyTrapActive);
  const equippedHat =
    typeof raw.equippedHat === 'string' && ownedItems.includes(raw.equippedHat)
      ? raw.equippedHat
      : null;
  const rawPantry = raw.pantry && typeof raw.pantry === 'object' ? raw.pantry : {};
  const pantry = {};
  COOKING_INGREDIENTS.forEach((k) => {
    pantry[k] = clampInt(rawPantry[k], 0, 99, k === 'apple' ? 1 : 0);
  });
  const album = Array.isArray(raw.album)
    ? [...new Set(raw.album.filter((x) => typeof x === 'string'))]
    : [];

  const playerPos = inHouse
    ? {
        x: clampInt(raw.playerPos && raw.playerPos.x, 120, 640, ROOM_SPAWN.x),
        y: clampInt(raw.playerPos && raw.playerPos.y, 165, 422, ROOM_SPAWN.y),
      }
    : {
        x: clampInt(raw.playerPos && raw.playerPos.x, 75, WORLD_W - 75, PLAYER_SPAWN.x),
        y: clampInt(raw.playerPos && raw.playerPos.y, 80, WORLD_H - 70, PLAYER_SPAWN.y),
      };

  const outdoorPos = {
    x: clampInt(raw.outdoorPos && raw.outdoorPos.x, 75, WORLD_W - 75, PLAYER_SPAWN.x),
    y: clampInt(raw.outdoorPos && raw.outdoorPos.y, 80, WORLD_H - 70, PLAYER_SPAWN.y),
  };

  const rawZombie = raw.zombieNight && typeof raw.zombieNight === 'object' ? raw.zombieNight : {};
  const validStatuses = ['idle', 'prep', 'wave', 'won', 'lost'];
  let zombieStatus = validStatuses.includes(rawZombie.status) ? rawZombie.status : 'idle';
  if (!isZombieNightDay(day) && zombieStatus !== 'idle') {
    zombieStatus = 'idle';
  }
  // Si recargó en medio de la oleada, volvemos a fase de preparación para que sea justo
  if (zombieStatus === 'wave') {
    zombieStatus = 'prep';
  }
  const zombieNight = {
    status: zombieStatus,
    crateStock: clampInt(rawZombie.crateStock, 0, 12, 3),
    launchers: LAUNCHER_PADS.map((_, idx) =>
      Boolean(Array.isArray(rawZombie.launchers) && rawZombie.launchers[idx])
    ),
  };

  const rawBunny = raw.bunny && typeof raw.bunny === 'object' ? raw.bunny : {};
  const bunnyStatus = rawBunny.status === 'pet' ? 'pet' : 'wild';
  const bunny = {
    status: bunnyStatus,
    hunger: clampFloat(rawBunny.hunger, 0, 100, 100),
    x: clampInt(rawBunny.x, 85, WORLD_W - 85, BUNNY_SPAWN.x),
    y: clampInt(rawBunny.y, 90, WORLD_H - 80, BUNNY_SPAWN.y),
  };

  const carryingClutter = CLUTTER_TYPES.includes(carryingItemType);
  const allWatered = plots.every((p) => p.wateredToday);
  const allStored = clutter.every((c) => c.collected) && !carryingClutter;
  const allAnimals = animalsPetted.every(Boolean);
  const missionsDone = allWatered && allStored && allAnimals;
  const dayCelebrated = Boolean(raw.dayCelebrated) && missionsDone;
  const zombieBlockingBed = isZombieNightDay(day) && zombieNight.status !== 'won';
  const bedEnabled = zombieBlockingBed ? false : Boolean(raw.bedEnabled) || missionsDone;

  return {
    version: 4,
    day,
    stars,
    dayCelebrated,
    bedEnabled,
    waterCharges,
    carryingItemType,
    inHouse,
    lampOn,
    weather,
    goldButterflyCaughtToday,
    puddlesClaimed,
    treasure,
    honeyTrapActive,
    equippedHat,
    ownedItems,
    pantry,
    album,
    playerPos,
    outdoorPos,
    plots,
    clutter,
    animalsPetted,
    treesShaken,
    watermelonsPicked,
    mushroomsPicked,
    harvestDeposited,
    unlockedZones,
    zombieNight,
    bunny,
  };
}

export const SaveManager = {
  load() {
    try {
      const serialized = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!serialized) {
        const fresh = createDefaultState();
        this.save(fresh);
        return fresh;
      }
      const parsed = JSON.parse(serialized);
      return sanitizeState(parsed);
    } catch {
      return createDefaultState();
    }
  },

  save(state) {
    try {
      const clean = sanitizeState(state);
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(clean));
      return true;
    } catch {
      return false;
    }
  },

  reset() {
    const fresh = createDefaultState();
    this.save(fresh);
    return fresh;
  },
};
