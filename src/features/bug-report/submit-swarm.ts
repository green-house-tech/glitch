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

export const SWARM_CROSS_MS = 2000;
export const SWARM_REST_MS = 1000;
export const SWARM_EXIT_MS = 2000;
export const SWARM_SPAWN_MS = 1600;
export const SWARM_HOLD_MS = SWARM_CROSS_MS + SWARM_REST_MS;
export const SWARM_INSET = 8;
export const SWARM_INSECT_COLOR = '#0D1F00';

const PAGE_GREEN = { r: 0x0d, g: 0x1f, b: 0x00 };
const BRIGHT_GREEN = { r: 0x9f, g: 0xe8, b: 0x70 };
const FOREST = { r: 0x16, g: 0x33, b: 0x00 };
const WHITE = { r: 0xff, g: 0xff, b: 0xff };
const SEPARATION_GAP = 1.45;
const SIZE_MIN = 1.9;
const SIZE_MAX = 2.35;
const PACK_SPACING = 16;
const HASH_CELL = 10;
const REST_LEG_SPEED = 48;
const HOME_ARRIVE = 2.4;

export type SwarmStepMode = 'cross' | 'rest' | 'leave';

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

function hashVisible(visible: SwarmInsect[]) {
  const buckets = new Map<string, SwarmInsect[]>();
  visible.forEach((insect) => {
    const key = hashKey(insect.x, insect.y);
    const bucket = buckets.get(key);
    if (bucket) bucket.push(insect);
    else buckets.set(key, [insect]);
  });
  return buckets;
}

function nearbyFromHash(
  x: number,
  y: number,
  buckets: Map<string, SwarmInsect[]>,
) {
  const cellX = Math.floor(x / HASH_CELL);
  const cellY = Math.floor(y / HASH_CELL);
  const found: SwarmInsect[] = [];

  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dy = -1; dy <= 1; dy += 1) {
      const bucket = buckets.get(`${cellX + dx}:${cellY + dy}`);
      if (bucket) found.push(...bucket);
    }
  }

  return found;
}

function pointOnLeft(
  button: SwarmRect,
  size: number,
  buckets: Map<string, SwarmInsect[]>,
  homeY: number,
  scanGrid = true,
): SwarmPoint | null {
  const bounds = walkBounds(button);
  const laneY = clamp(homeY, bounds.top, bounds.bottom);

  function free(point: SwarmPoint) {
    return nearbyFromHash(point.x, point.y, buckets).every((other) => {
      const min = (size + other.size) * SEPARATION_GAP;
      return Math.hypot(point.x - other.x, point.y - other.y) >= min;
    });
  }

  const start = { x: bounds.left, y: laneY };
  if (free(start)) return start;

  for (let step = 1; step <= 16; step += 1) {
    for (const direction of [-1, 1]) {
      const point = {
        x: bounds.left,
        y: clamp(laneY + direction * step * 1.6, bounds.top, bounds.bottom),
      };
      if (free(point)) return point;
    }
  }

  if (!scanGrid) return null;

  for (let x = bounds.left; x <= bounds.left + 28; x += 3) {
    for (let y = bounds.top; y <= bounds.bottom; y += 3) {
      if (free({ x, y })) return { x, y };
    }
  }

  return null;
}

function rememberInsect(
  insect: SwarmInsect,
  buckets: Map<string, SwarmInsect[]>,
) {
  const key = hashKey(insect.x, insect.y);
  const bucket = buckets.get(key);
  if (bucket) bucket.push(insect);
  else buckets.set(key, [insect]);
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

  for (let pass = 0; pass < 12; pass += 1) {
    let moved = false;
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

      const nx = dx / distance;
      const ny = dy / distance;
      const overlap = min - distance;
      moved = true;

      if (a.settled && !b.settled) {
        b.x += nx * overlap;
        b.y += ny * overlap;
        return;
      }
      if (b.settled && !a.settled) {
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        return;
      }

      const push = overlap / 2;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;
    });

    visible.forEach((insect) => {
      keepInside(insect, button);
      if (insect.settled) {
        insect.x = insect.homeX;
        insect.y = insect.homeY;
      }
    });

    if (!moved || !swarmHasOverlap(insects)) return;
  }

  const bounds = walkBounds(button);
  const buckets = hashVisible(visible);
  visible.forEach((insect) => {
    const blocked = nearbyFromHash(insect.x, insect.y, buckets).some(
      (other) => {
        if (other === insect) return false;
        return (
          Math.hypot(insect.x - other.x, insect.y - other.y) + 0.4 <
          separationDistance(insect, other)
        );
      },
    );
    if (!blocked) return;

    for (let step = 1; step <= 16; step += 1) {
      for (const direction of [-1, 1]) {
        const y = clamp(
          insect.y + direction * step * 1.5,
          bounds.top,
          bounds.bottom,
        );
        const free = nearbyFromHash(insect.x, y, buckets).every((other) => {
          if (other === insect) return true;
          return (
            Math.hypot(insect.x - other.x, y - other.y) >=
            separationDistance(insect, other)
          );
        });
        if (!free) continue;
        insect.y = y;
        if (insect.settled) insect.homeY = y;
        return;
      }
    }
  });
}

function resolveOverlaps(insects: SwarmInsect[], button: SwarmRect) {
  const bounds = walkBounds(button);

  for (let pass = 0; pass < 8; pass += 1) {
    if (!swarmHasOverlap(insects)) return;
    const visible = insects.filter((insect) => insect.spawned && !insect.gone);
    let buckets = hashVisible(visible);

    visible.forEach((insect) => {
      const blocked = nearbyFromHash(insect.x, insect.y, buckets).some(
        (other) => {
          if (other === insect) return false;
          return (
            Math.hypot(insect.x - other.x, insect.y - other.y) + 0.4 <
            separationDistance(insect, other)
          );
        },
      );
      if (!blocked) return;

      let placed = false;
      for (let y = bounds.top; y <= bounds.bottom && !placed; y += 1.4) {
        for (let x = bounds.left; x <= bounds.right; x += 1.4) {
          const free = nearbyFromHash(x, y, buckets).every((other) => {
            if (other === insect) return true;
            return (
              Math.hypot(x - other.x, y - other.y) + 0.4 >=
              separationDistance(insect, other)
            );
          });
          if (!free) continue;
          insect.x = x;
          insect.y = y;
          if (insect.settled) {
            insect.homeX = x;
            insect.homeY = y;
          }
          placed = true;
          buckets = hashVisible(visible);
          break;
        }
      }
    });
  }
}

export function swarmHasOverlap(insects: SwarmInsect[]) {
  const visible = insects.filter((insect) => insect.spawned && !insect.gone);

  return neighborPairs(visible).some(([a, b]) => {
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    return distance + 0.4 < separationDistance(a, b);
  });
}

function packHomeSlots(button: SwarmRect): SwarmPoint[] {
  const bounds = walkBounds(button);
  const size = SIZE_MAX;
  const dx = PACK_SPACING;
  const dy = PACK_SPACING * 0.866;
  const slots: SwarmPoint[] = [];
  let row = 0;

  for (let y = bounds.top + size; y <= bounds.bottom - size + 0.01; y += dy) {
    const offset = row % 2 === 0 ? 0 : dx / 2;
    for (
      let x = bounds.left + size + offset;
      x <= bounds.right - size + 0.01;
      x += dx
    ) {
      slots.push({ x, y });
    }
    row += 1;
  }

  if (slots.length === 0) return slots;

  const minX = Math.min(...slots.map((slot) => slot.x));
  const maxX = Math.max(...slots.map((slot) => slot.x));
  const minY = Math.min(...slots.map((slot) => slot.y));
  const maxY = Math.max(...slots.map((slot) => slot.y));
  const shiftX = (bounds.left + bounds.right) / 2 - (minX + maxX) / 2;
  const shiftY = (bounds.top + bounds.bottom) / 2 - (minY + maxY) / 2;

  return slots
    .map((slot) => ({ x: slot.x + shiftX, y: slot.y + shiftY }))
    .sort((a, b) => b.x - a.x || a.y - b.y);
}

export function swarmCountFor(button: SwarmRect) {
  return packHomeSlots(button).length;
}

export function createSwarmInsects(
  button: SwarmRect,
  count: number = swarmCountFor(button),
  random: () => number = Math.random,
): SwarmInsect[] {
  const insects: SwarmInsect[] = [];
  const bounds = walkBounds(button);
  const homes = packHomeSlots(button);
  const total = Math.min(count, homes.length);
  const crossSeconds = SWARM_CROSS_MS / 1000;
  const spawnWindow = Math.min(SWARM_SPAWN_MS, SWARM_CROSS_MS * 0.85);

  for (let index = 0; index < total; index += 1) {
    const size = between(SIZE_MIN, SIZE_MAX, random);
    const home = homes[index];
    const spawnAt = (index / Math.max(total, 1)) * spawnWindow;
    const start =
      spawnAt === 0
        ? (pointOnLeft(
            button,
            size,
            hashVisible(insects.filter((insect) => insect.spawned)),
            home.y,
          ) ?? {
            x: bounds.left,
            y: home.y,
          })
        : { x: bounds.left, y: home.y };
    const travel = Math.max(home.x - start.x, 1);
    const remaining = Math.max(
      (SWARM_CROSS_MS - spawnAt) / 1000,
      crossSeconds * 0.45,
    );

    insects.push({
      x: start.x,
      y: start.y,
      heading: between(-0.12, 0.12, random),
      size,
      distance: 0,
      speed: Math.max(travel / remaining, button.width / crossSeconds),
      targetX: home.x,
      targetY: home.y,
      homeX: home.x,
      homeY: home.y,
      exitX: button.x + button.width + size * 3,
      exitY: home.y,
      wander: between(0, Math.PI * 2, random),
      spawnAt,
      spawned: spawnAt === 0,
      settled: false,
      inside: true,
      gone: false,
    });
  }

  separateInsects(
    insects.filter((insect) => insect.spawned),
    button,
  );
  return insects;
}

function slotFree(
  insect: SwarmInsect,
  x: number,
  y: number,
  buckets: Map<string, SwarmInsect[]>,
) {
  return nearbyFromHash(x, y, buckets).every((other) => {
    if (other === insect) return true;
    return (
      Math.hypot(x - other.x, y - other.y) >= separationDistance(insect, other)
    );
  });
}

function walkAcross(
  insect: SwarmInsect,
  button: SwarmRect,
  seconds: number,
  random: () => number,
  buckets: Map<string, SwarmInsect[]>,
  elapsedMs: number,
) {
  const bounds = walkBounds(button);
  insect.wander += between(-1.4, 1.4, random) * seconds;

  if (insect.settled) {
    insect.x = insect.homeX;
    insect.y = insect.homeY;
    insect.heading = 0;
    insect.distance += insect.speed * seconds;
    return;
  }

  const dx = insect.homeX - insect.x;
  const dy = insect.homeY - insect.y;
  const distance = Math.hypot(dx, dy);
  if (
    distance <= HOME_ARRIVE &&
    slotFree(insect, insect.homeX, insect.homeY, buckets)
  ) {
    insect.x = insect.homeX;
    insect.y = insect.homeY;
    insect.settled = true;
    insect.heading = 0;
    return;
  }

  const clock = Number.isFinite(elapsedMs) ? elapsedMs : 0;
  const remaining = Math.max((SWARM_CROSS_MS - clock) / 1000, seconds);
  insect.speed = Math.max(distance / remaining, 16);
  insect.distance += insect.speed * seconds;
  if (
    slotFree(insect, insect.homeX, insect.homeY, buckets) &&
    distance <= insect.speed * seconds + HOME_ARRIVE
  ) {
    insect.x = insect.homeX;
    insect.y = insect.homeY;
    insect.settled = true;
    insect.heading = 0;
    return;
  }
  insect.heading = clamp(
    Math.atan2(dy, Math.max(dx, 8)) + Math.sin(insect.wander) * 0.06,
    -0.35,
    0.35,
  );
  const step = Math.min(insect.speed * seconds, Math.max(distance, 0.01));
  const nextX = clamp(
    insect.x + Math.cos(insect.heading) * step,
    bounds.left,
    Math.max(insect.homeX, insect.x),
  );
  const nextY = clamp(
    insect.y + Math.sin(insect.heading) * step,
    bounds.top,
    bounds.bottom,
  );

  if (slotFree(insect, nextX, nextY, buckets)) {
    insect.x = Math.max(insect.x, nextX);
    insect.y = nextY;
    return;
  }

  const laneY = clamp(
    insect.y + Math.sign(dy || 1) * Math.min(Math.abs(dy), step),
    bounds.top,
    bounds.bottom,
  );
  if (slotFree(insect, insect.x, laneY, buckets)) {
    insect.y = laneY;
  }
}

function restInPlace(insect: SwarmInsect, seconds: number) {
  insect.heading = 0;
  insect.distance += REST_LEG_SPEED * seconds;
}

function leaveToRight(insect: SwarmInsect, button: SwarmRect, seconds: number) {
  const exitSpeed = button.width / (SWARM_EXIT_MS / 1000);
  insect.heading = 0;
  insect.distance += exitSpeed * seconds;
  insect.x += exitSpeed * seconds;
  insect.inside = isInsideButton(insect.x, insect.y, button);
  if (insect.x >= button.x + button.width) insect.gone = true;
}

export function stepSwarmInsects(
  insects: SwarmInsect[],
  button: SwarmRect,
  mode: SwarmStepMode,
  seconds: number,
  random: () => number = Math.random,
  elapsedMs = Number.POSITIVE_INFINITY,
) {
  const visible = insects.filter((other) => other.spawned && !other.gone);
  const buckets = hashVisible(visible);
  let scannedLeft = false;

  insects.forEach((insect) => {
    if (insect.gone) return;

    if (!insect.spawned) {
      if (mode !== 'cross' || elapsedMs < insect.spawnAt) return;
      const start = pointOnLeft(
        button,
        insect.size,
        buckets,
        insect.homeY,
        !scannedLeft,
      );
      if (!start) {
        scannedLeft = true;
        return;
      }
      insect.x = start.x;
      insect.y = start.y;
      insect.spawned = true;
      visible.push(insect);
      rememberInsect(insect, buckets);
    }

    if (mode === 'leave') {
      leaveToRight(insect, button, seconds);
      return;
    }

    if (mode === 'rest') {
      restInPlace(insect, seconds);
      return;
    }

    walkAcross(insect, button, seconds, random, buckets, elapsedMs);
  });

  if (mode === 'leave' || mode === 'rest') return;

  separateInsects(insects, button);
  if (swarmHasOverlap(insects)) resolveOverlaps(insects, button);
}

export function swarmHasLeft(insects: SwarmInsect[]) {
  return insects.every((insect) => insect.gone || !insect.spawned);
}

export function swarmRevealAmount(insects: SwarmInsect[], button: SwarmRect) {
  const remaining = insects.filter(
    (insect) =>
      insect.spawned && !insect.gone && insect.x < button.x + button.width,
  );
  if (remaining.length === 0) return 1;

  const leftmost = Math.min(...remaining.map((insect) => insect.x));
  return clamp((leftmost - button.x) / Math.max(button.width, 1), 0, 1);
}

export function swarmHasArrived(insects: SwarmInsect[]) {
  const visible = insects.filter((insect) => insect.spawned && !insect.gone);
  return visible.length > 0 && visible.every((insect) => insect.settled);
}
