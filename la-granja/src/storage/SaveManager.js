import {
  CLUTTER_SPOTS,
  CLUTTER_TYPES,
  PLAYER_SPAWN,
  PLOT_POSITIONS,
  SAVE_STORAGE_KEY,
} from '../config/gameConfig.js';

function clampInt(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function pickDailyClutter(day = 1) {
  const spots = [...CLUTTER_SPOTS];
  const types = [...CLUTTER_TYPES];

  // Rotar determinísticamente + un toque aleatorio para variedad cada día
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
    version: 1,
    day: 1,
    stars: 0,
    dayCelebrated: false,
    bedEnabled: false,
    carryingItemType: null,
    playerPos: { x: PLAYER_SPAWN.x, y: PLAYER_SPAWN.y },
    plots: PLOT_POSITIONS.map((p) => ({
      id: p.id,
      cropType: p.cropType,
      stage: 0, // 0: vacía, 1: brote, 2: planta, 3: fruto/flor madura
      wateredToday: false,
    })),
    clutter: pickDailyClutter(1),
  };
}

function sanitizeState(raw) {
  if (!raw || typeof raw !== 'object') return createDefaultState();

  const fallback = createDefaultState();
  const day = clampInt(raw.day, 1, 9999, 1);
  const stars = clampInt(raw.stars, 0, 99999, 0);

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
        x: clampInt(item && item.x, 80, 1040, spotFallback.x),
        y: clampInt(item && item.y, 80, 600, spotFallback.y),
        collected: Boolean(item && item.collected),
      };
    });
  }

  const carryingItemType =
    typeof raw.carryingItemType === 'string' && CLUTTER_TYPES.includes(raw.carryingItemType)
      ? raw.carryingItemType
      : null;

  const playerPos = {
    x: clampInt(raw.playerPos && raw.playerPos.x, 70, 1050, PLAYER_SPAWN.x),
    y: clampInt(raw.playerPos && raw.playerPos.y, 80, 610, PLAYER_SPAWN.y),
  };

  const allWatered = plots.every((p) => p.wateredToday);
  const allStored = clutter.every((c) => c.collected) && !carryingItemType;
  const dayCelebrated = Boolean(raw.dayCelebrated) && allWatered && allStored;
  const bedEnabled = Boolean(raw.bedEnabled) || (allWatered && allStored);

  return {
    version: 1,
    day,
    stars,
    dayCelebrated,
    bedEnabled,
    carryingItemType,
    playerPos,
    plots,
    clutter,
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
