export interface SwarmPoint {
  x: number;
  y: number;
}

export interface SwarmRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SwarmInsect {
  x: number;
  y: number;
  heading: number;
  size: number;
  distance: number;
  speed: number;
  targetX: number;
  targetY: number;
  homeX: number;
  homeY: number;
  exitX: number;
  exitY: number;
  wander: number;
  spawnAt: number;
  spawned: boolean;
  settled: boolean;
  inside: boolean;
  gone: boolean;
}

export const SWARM_COUNT = 168;
export const SWARM_IN_MS = 3200;
export const SWARM_MIN_MS = 2000;
export const SWARM_OUT_MS = 1000;
export const SWARM_FADE_MS = 560;
export const SWARM_INSET = 8;
export const SWARM_INSECT_COLOR = '#0D1F00';

const PAGE_GREEN = { r: 0x0d, g: 0x1f, b: 0x00 };
const BRIGHT_GREEN = { r: 0x9f, g: 0xe8, b: 0x70 };
const FOREST = { r: 0x16, g: 0x33, b: 0x00 };
const WHITE = { r: 0xff, g: 0xff, b: 0xff };
const FILL_BINS = 16;
const SEPARATION_GAP = 1.45;
const SIZE_MIN = 1.35;
const SIZE_MAX = 1.7;
const SPAWN_WINDOW_MS = 2100;
const CROSS_MIN_S = 2.05;
const CROSS_MAX_S = 2.35;
const SETTLE_BAND = 120;
const HASH_CELL = 10;

function between(min: number, max: number, random: () => number) {
  return min + random() * (max - min);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function mixChannel(from: number, to: number, amount: number) {
  return Math.round(from + (to - from) * amount);
}

function mixRgb(
  from: { r: number; g: number; b: number },
  to: { r: number; g: number; b: number },
  amount: number,
) {
  const t = clamp(amount, 0, 1);
  const r = mixChannel(from.r, to.r, t);
  const g = mixChannel(from.g, to.g, t);
  const b = mixChannel(from.b, to.b, t);
  return `rgb(${r} ${g} ${b})`;
}

export function buttonFillColor(amount: number) {
  return mixRgb(BRIGHT_GREEN, PAGE_GREEN, amount);
}

export function buttonTextColor(amount: number) {
  return mixRgb(FOREST, WHITE, amount);
}

export function isInsideButton(
  x: number,
  y: number,
  button: SwarmRect,
  inset = 0,
) {
  return (
    x >= button.x + inset &&
    x <= button.x + button.width - inset &&
    y >= button.y + inset &&
    y <= button.y + button.height - inset
  );
}

function walkBounds(button: SwarmRect) {
  const insetX = Math.min(SWARM_INSET, button.width / 4);
  const insetY = Math.min(4, button.height / 8);
  return {
    left: button.x + insetX,
    right: button.x + button.width - insetX,
    top: button.y + insetY,
    bottom: button.y + button.height - insetY,
  };
}

function separationDistance(a: SwarmInsect, b: SwarmInsect) {
  return (a.size + b.size) * SEPARATION_GAP;
}

function overlapsAny(
  point: SwarmPoint,
  size: number,
  insects: SwarmInsect[],
  spawnedOnly = false,
) {
  return insects.some((other) => {
    if (other.gone) return false;
    if (spawnedOnly && !other.spawned) return false;
    const min = (size + other.size) * SEPARATION_GAP;
    return Math.hypot(point.x - other.x, point.y - other.y) < min;
  });
}

function pointOnLeft(
  button: SwarmRect,
  size: number,
  insects: SwarmInsect[],
  random: () => number,
): SwarmPoint | null {
  const bounds = walkBounds(button);
  const leftBand = bounds.left + (bounds.right - bounds.left) * 0.22;

  for (let attempt = 0; attempt < 60; attempt += 1) {
    const point = {
      x: between(bounds.left, leftBand, random),
      y: between(bounds.top, bounds.bottom, random),
    };
    if (!overlapsAny(point, size, insects, true)) return point;
  }

  for (let y = bounds.top; y <= bounds.bottom; y += 2.5) {
    for (let x = bounds.left; x <= leftBand; x += 2.5) {
      if (!overlapsAny({ x, y }, size, insects, true)) return { x, y };
    }
  }

  return null;
}

function laneY(
  index: number,
  count: number,
  button: SwarmRect,
  random: () => number,
) {
  const bounds = walkBounds(button);
  const lanes = Math.max(3, Math.round((bounds.bottom - bounds.top) / 5));
  const lane = index % lanes;
  const y =
    lanes === 1
      ? (bounds.top + bounds.bottom) / 2
      : bounds.top + (lane * (bounds.bottom - bounds.top)) / (lanes - 1);
  return clamp(y + between(-1.2, 1.2, random), bounds.top, bounds.bottom);
}

function nearestExit(button: SwarmRect, point: SwarmPoint): SwarmPoint {
  const distances = [
    { x: button.x - 8, y: point.y, d: point.x - button.x },
    {
      x: button.x + button.width + 8,
      y: point.y,
      d: button.x + button.width - point.x,
    },
    { x: point.x, y: button.y - 8, d: point.y - button.y },
    {
      x: point.x,
      y: button.y + button.height + 8,
      d: button.y + button.height - point.y,
    },
  ];
  distances.sort((a, b) => a.d - b.d);
  return { x: distances[0].x, y: distances[0].y };
}

function keepInside(insect: SwarmInsect, button: SwarmRect) {
  const bounds = walkBounds(button);
  insect.x = clamp(insect.x, bounds.left, bounds.right);
  insect.y = clamp(insect.y, bounds.top, bounds.bottom);
  insect.inside = true;
}

function hashKey(x: number, y: number) {
  return `${Math.floor(x / HASH_CELL)}:${Math.floor(y / HASH_CELL)}`;
}

function neighborPairs(visible: SwarmInsect[]) {
  const buckets = new Map<string, SwarmInsect[]>();
  visible.forEach((insect) => {
    const key = hashKey(insect.x, insect.y);
    const bucket = buckets.get(key);
    if (bucket) bucket.push(insect);
    else buckets.set(key, [insect]);
  });

  const pairs: Array<[SwarmInsect, SwarmInsect]> = [];
  visible.forEach((insect) => {
    const cellX = Math.floor(insect.x / HASH_CELL);
    const cellY = Math.floor(insect.y / HASH_CELL);
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        const bucket = buckets.get(`${cellX + dx}:${cellY + dy}`);
        if (!bucket) continue;
        bucket.forEach((other) => {
          if (other === insect) return;
          if (
            insect.x < other.x ||
            (insect.x === other.x && insect.y <= other.y)
          ) {
            pairs.push([insect, other]);
          }
        });
      }
    }
  });
  return pairs;
}

function separateInsects(insects: SwarmInsect[], button: SwarmRect) {
  const visible = insects.filter((insect) => insect.spawned && !insect.gone);

  for (let pass = 0; pass < 40; pass += 1) {
    neighborPairs(visible).forEach(([a, b]) => {
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let distance = Math.hypot(dx, dy);
      const min = separationDistance(a, b);
      if (distance >= min) return;

      if (distance < 0.001) {
        dx = 0;
        dy = 1;
        distance = 1;
      }

      const push = (min - distance) / 2;
      const ny = dy / distance;
      a.y -= ny * push;
      b.y += ny * push;
      if (!a.settled && !b.settled && b.x >= a.x) {
        b.x += push * 0.45;
      }
    });

    visible.forEach((insect) => {
      keepInside(insect, button);
      if (insect.settled) insect.x = insect.homeX;
    });

    if (!swarmHasOverlap(insects)) return;
  }

  const bounds = walkBounds(button);
  visible.forEach((insect) => {
    const blocked = visible.some((other) => {
      if (other === insect) return false;
      return (
        Math.hypot(insect.x - other.x, insect.y - other.y) + 0.4 <
        separationDistance(insect, other)
      );
    });
    if (!blocked) return;

    for (let step = 1; step <= 16; step += 1) {
      for (const direction of [-1, 1]) {
        const y = clamp(
          insect.y + direction * step * 1.5,
          bounds.top,
          bounds.bottom,
        );
        const free = visible.every((other) => {
          if (other === insect) return true;
          return (
            Math.hypot(insect.x - other.x, y - other.y) >=
            separationDistance(insect, other)
          );
        });
        if (!free) continue;
        insect.y = y;
        return;
      }
    }
  });
}

function resolveOverlaps(insects: SwarmInsect[], button: SwarmRect) {
  const bounds = walkBounds(button);

  for (let pass = 0; pass < 16; pass += 1) {
    if (!swarmHasOverlap(insects)) return;
    const visible = insects.filter((insect) => insect.spawned && !insect.gone);

    visible.forEach((insect) => {
      const blocked = visible.some((other) => {
        if (other === insect) return false;
        return (
          Math.hypot(insect.x - other.x, insect.y - other.y) + 0.4 <
          separationDistance(insect, other)
        );
      });
      if (!blocked) return;

      for (let y = bounds.top; y <= bounds.bottom; y += 1.05) {
        const free = visible.every((other) => {
          if (other === insect) return true;
          return (
            Math.hypot(insect.x - other.x, y - other.y) + 0.4 >=
            separationDistance(insect, other)
          );
        });
        if (!free) continue;
        insect.y = y;
        if (insect.settled) insect.homeY = y;
        break;
      }
    });
  }
}

export function swarmHasOverlap(insects: SwarmInsect[]) {
  const visible = insects.filter((insect) => insect.spawned && !insect.gone);

  for (let i = 0; i < visible.length; i += 1) {
    for (let j = i + 1; j < visible.length; j += 1) {
      const distance = Math.hypot(
        visible[i].x - visible[j].x,
        visible[i].y - visible[j].y,
      );
      if (distance + 0.4 < separationDistance(visible[i], visible[j])) {
        return true;
      }
    }
  }

  return false;
}

export function swarmCountFor(button: SwarmRect) {
  if (button.width < 320) return 48;
  if (button.width < 420) return 96;
  return SWARM_COUNT;
}

export function createSwarmInsects(
  button: SwarmRect,
  count: number = swarmCountFor(button),
  random: () => number = Math.random,
): SwarmInsect[] {
  const insects: SwarmInsect[] = [];
  const bounds = walkBounds(button);

  for (let index = 0; index < count; index += 1) {
    const size = between(SIZE_MIN, SIZE_MAX, random);
    const start = pointOnLeft(button, size, insects, random) ?? {
      x: bounds.left,
      y: laneY(index, count, button, random),
    };
    const lane = laneY(index, count, button, random);
    const spawnAt = (index / Math.max(count, 1)) * SPAWN_WINDOW_MS;

    insects.push({
      x: start.x,
      y: start.y,
      heading: between(-0.18, 0.18, random),
      size,
      distance: 0,
      speed: button.width / between(CROSS_MIN_S, CROSS_MAX_S, random),
      targetX: bounds.right,
      targetY: lane,
      homeX: bounds.right,
      homeY: lane,
      exitX: start.x,
      exitY: start.y,
      wander: between(0, Math.PI * 2, random),
      spawnAt,
      spawned: spawnAt === 0,
      settled: false,
      inside: true,
      gone: false,
    });
  }

  separateInsects(insects, button);
  return insects;
}

function walkAcross(
  insect: SwarmInsect,
  button: SwarmRect,
  seconds: number,
  random: () => number,
  visible: SwarmInsect[],
) {
  const bounds = walkBounds(button);
  insect.wander += between(-1.4, 1.4, random) * seconds;
  insect.distance += insect.speed * seconds;

  if (insect.settled) {
    insect.x = insect.homeX;
    insect.heading = between(-0.12, 0.12, random);
    insect.y = clamp(
      insect.y + Math.sin(insect.wander) * 3 * seconds,
      bounds.top,
      bounds.bottom,
    );
    return;
  }

  const dy = insect.homeY - insect.y;
  insect.heading = clamp(
    Math.atan2(dy, 28) + Math.sin(insect.wander) * 0.16,
    -0.45,
    0.45,
  );
  const nextX = Math.max(
    insect.x,
    insect.x + Math.cos(insect.heading) * insect.speed * seconds,
  );
  const nextY = clamp(
    insect.y + Math.sin(insect.heading) * insect.speed * seconds,
    bounds.top,
    bounds.bottom,
  );

  if (
    !overlapsSettled(insect, nextX, nextY, visible) &&
    slotFree(insect, nextX, nextY, visible)
  ) {
    insect.x = nextX;
    insect.y = nextY;
    return;
  }

  if (
    !overlapsSettled(insect, insect.x, nextY, visible) &&
    slotFree(insect, insect.x, nextY, visible)
  ) {
    insect.y = nextY;
  }
}

function overlapsSettled(
  insect: SwarmInsect,
  x: number,
  y: number,
  visible: SwarmInsect[],
) {
  return visible.some((other) => {
    if (other === insect || !other.settled) return false;
    return (
      Math.hypot(x - other.x, y - other.y) < separationDistance(insect, other)
    );
  });
}

function slotFree(
  insect: SwarmInsect,
  x: number,
  y: number,
  visible: SwarmInsect[],
) {
  return visible.every((other) => {
    if (other === insect) return true;
    return (
      Math.hypot(x - other.x, y - other.y) >= separationDistance(insect, other)
    );
  });
}

function findStopSlot(
  insect: SwarmInsect,
  button: SwarmRect,
  visible: SwarmInsect[],
) {
  const bounds = walkBounds(button);
  const band = Math.min(SETTLE_BAND, (bounds.right - bounds.left) * 0.28);
  const minX = Math.max(bounds.left, bounds.right - band);
  const startX = clamp(insect.x, minX, bounds.right);

  for (let x = startX; x >= minX; x -= 2) {
    if (slotFree(insect, x, insect.y, visible)) return { x, y: insect.y };
    for (let step = 1; step <= 24; step += 1) {
      for (const direction of [-1, 1]) {
        const y = clamp(
          insect.y + direction * step * 1.2,
          bounds.top,
          bounds.bottom,
        );
        if (slotFree(insect, x, y, visible)) return { x, y };
      }
    }
  }

  return { x: startX, y: insect.y };
}

function settleInPlace(
  insect: SwarmInsect,
  button: SwarmRect,
  visible: SwarmInsect[],
) {
  const slot = findStopSlot(insect, button, visible);
  insect.x = slot.x;
  insect.y = slot.y;
  insect.homeX = slot.x;
  insect.homeY = slot.y;
  insect.settled = true;
  insect.heading = 0;
}

function stopAtFarEdge(insects: SwarmInsect[], button: SwarmRect) {
  const bounds = walkBounds(button);
  const visible = insects.filter((insect) => insect.spawned && !insect.gone);
  const band = Math.min(SETTLE_BAND, (bounds.right - bounds.left) * 0.28);

  visible.forEach((insect) => {
    if (insect.settled) {
      insect.x = insect.homeX;
      return;
    }

    const atEdge = insect.x >= bounds.right - 1;
    const inBand = insect.x >= bounds.right - band;
    const blocked =
      inBand &&
      (overlapsSettled(insect, insect.x, insect.y, visible) ||
        overlapsSettled(insect, insect.x + 1.2, insect.y, visible));
    if (!atEdge && !blocked) return;
    settleInPlace(insect, button, visible);
  });
}

export function stepSwarmInsects(
  insects: SwarmInsect[],
  button: SwarmRect,
  mode: 'fill' | 'wander' | 'leave' | 'hold',
  seconds: number,
  random: () => number = Math.random,
  elapsedMs = Number.POSITIVE_INFINITY,
) {
  insects.forEach((insect) => {
    if (insect.gone) return;

    if (!insect.spawned) {
      if (mode !== 'leave' && elapsedMs < insect.spawnAt) return;
      const start = pointOnLeft(button, insect.size, insects, random);
      if (!start) return;
      insect.x = start.x;
      insect.y = start.y;
      insect.spawned = true;
    }

    if (mode === 'leave') {
      const exit = nearestExit(button, insect);
      insect.exitX = exit.x;
      insect.exitY = exit.y;
      const dx = insect.exitX - insect.x;
      const dy = insect.exitY - insect.y;
      const distance = Math.hypot(dx, dy) || 1;
      insect.heading = Math.atan2(dy, dx);
      insect.distance += insect.speed * seconds;
      insect.x += (dx / distance) * insect.speed * seconds * 1.4;
      insect.y += (dy / distance) * insect.speed * seconds * 1.4;
      insect.inside = isInsideButton(insect.x, insect.y, button);
      if (!insect.inside) insect.gone = true;
      return;
    }

    const previousY = insect.y;
    const visible = insects.filter((other) => other.spawned && !other.gone);
    walkAcross(insect, button, seconds, random, visible);
    if (
      insect.settled &&
      insects.some((other) => {
        if (other === insect || other.gone || !other.spawned) return false;
        return (
          Math.hypot(insect.x - other.x, insect.y - other.y) <
          separationDistance(insect, other)
        );
      })
    ) {
      insect.y = previousY;
    }
  });

  if (mode === 'hold') {
    holdSwarmInsects(insects, button);
  }

  if (mode !== 'leave') {
    separateInsects(insects, button);
    if (mode !== 'hold') stopAtFarEdge(insects, button);
    separateInsects(insects, button);
    resolveOverlaps(insects, button);
  }
}

function visibleInsects(insects: SwarmInsect[]) {
  return insects.filter((insect) => insect.spawned && !insect.gone);
}

export function swarmFillAmount(insects: SwarmInsect[], button: SwarmRect) {
  const visible = visibleInsects(insects);
  if (visible.length === 0) return 0;

  const bounds = walkBounds(button);
  const span = Math.max(bounds.right - bounds.left, 1);
  const occupied = Array.from({ length: FILL_BINS }, () => false);
  let front = 0;

  visible.forEach((insect) => {
    const progress = clamp((insect.x - bounds.left) / span, 0, 1);
    front = Math.max(front, progress);
    const radius = Math.max(insect.size * 2.4, span / FILL_BINS);
    const from = clamp((insect.x - radius - bounds.left) / span, 0, 1);
    const to = clamp((insect.x + radius - bounds.left) / span, 0, 1);
    const startBin = Math.min(FILL_BINS - 1, Math.floor(from * FILL_BINS));
    const endBin = Math.min(FILL_BINS - 1, Math.floor(to * FILL_BINS));
    for (let bin = startBin; bin <= endBin; bin += 1) occupied[bin] = true;
  });

  const coverage = occupied.filter(Boolean).length / FILL_BINS;
  return Math.min(coverage, front);
}

export function swarmHasFilled(insects: SwarmInsect[], button: SwarmRect) {
  const visible = visibleInsects(insects);
  if (visible.length === 0) return false;
  if (insects.some((insect) => !insect.spawned && !insect.gone)) return false;

  const bounds = walkBounds(button);
  const span = Math.max(bounds.right - bounds.left, 1);
  const reachedRight = visible.some(
    (insect) => insect.settled || insect.x >= bounds.right - 18,
  );
  const left = visible.some((insect) => insect.x <= bounds.left + span * 0.28);
  const middle = visible.some(
    (insect) =>
      insect.x > bounds.left + span * 0.28 &&
      insect.x < bounds.left + span * 0.72,
  );

  return (
    reachedRight && left && middle && swarmFillAmount(insects, button) >= 0.98
  );
}

export function holdSwarmInsects(insects: SwarmInsect[], button: SwarmRect) {
  const bounds = walkBounds(button);
  insects.forEach((insect) => {
    if (!insect.spawned || insect.gone || insect.settled) return;
    insect.x = clamp(insect.x, bounds.left, bounds.right);
    insect.y = clamp(insect.y, bounds.top, bounds.bottom);
    insect.homeX = insect.x;
    insect.homeY = insect.y;
    insect.settled = true;
    insect.heading = 0;
  });
}

export function swarmHasLeft(insects: SwarmInsect[]) {
  return insects.every((insect) => insect.gone || !insect.spawned);
}
