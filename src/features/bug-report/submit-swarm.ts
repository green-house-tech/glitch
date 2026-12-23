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

export const SWARM_COUNT = 156;
export const SWARM_IN_MS = 3200;
export const SWARM_MIN_MS = 2000;
export const SWARM_OUT_MS = 1000;
export const SWARM_INSET = 8;
export const SWARM_INSECT_COLOR = '#0D1F00';

const PAGE_GREEN = { r: 0x0d, g: 0x1f, b: 0x00 };
const BRIGHT_GREEN = { r: 0x9f, g: 0xe8, b: 0x70 };
const FOREST = { r: 0x16, g: 0x33, b: 0x00 };
const WHITE = { r: 0xff, g: 0xff, b: 0xff };
const FILL_BINS = 16;
const TURN_RATE = 5.2;
const SEPARATION_GAP = 1.72;
const SIZE_MIN = 2.1;
const SIZE_MAX = 2.5;
const SPAWN_WINDOW_MS = 500;
const HASH_CELL = 12;
const SLOT_SPACING = SIZE_MAX * 2 * SEPARATION_GAP + 0.4;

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

function wrapAngle(angle: number) {
  let wrapped = angle;
  while (wrapped > Math.PI) wrapped -= Math.PI * 2;
  while (wrapped < -Math.PI) wrapped += Math.PI * 2;
  return wrapped;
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
  const insetY = Math.min(6, button.height / 6);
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
  ignore?: SwarmInsect,
  spawnedOnly = false,
) {
  return insects.some((other) => {
    if (other.gone || other === ignore) return false;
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
  const leftBand = bounds.left + (bounds.right - bounds.left) * 0.34;

  for (let attempt = 0; attempt < 80; attempt += 1) {
    const point = {
      x: between(bounds.left, leftBand, random),
      y: between(bounds.top, bounds.bottom, random),
    };
    if (!overlapsAny(point, size, insects, undefined, true)) return point;
  }

  for (let attempt = 0; attempt < 80; attempt += 1) {
    const point = {
      x: between(bounds.left, bounds.right, random),
      y: between(bounds.top, bounds.bottom, random),
    };
    if (!overlapsAny(point, size, insects, undefined, true)) return point;
  }

  for (let y = bounds.top; y <= bounds.bottom; y += 3) {
    for (let x = bounds.left; x <= bounds.right; x += 3) {
      const point = { x, y };
      if (!overlapsAny(point, size, insects, undefined, true)) return point;
    }
  }

  return null;
}

function pointOnLeftFallback(
  button: SwarmRect,
  random: () => number,
): SwarmPoint {
  const bounds = walkBounds(button);
  return {
    x: bounds.left,
    y: between(bounds.top, bounds.bottom, random),
  };
}

function pointInside(button: SwarmRect, random: () => number): SwarmPoint {
  const bounds = walkBounds(button);
  return {
    x: between(bounds.left, bounds.right, random),
    y: between(bounds.top, bounds.bottom, random),
  };
}

function packHomes(button: SwarmRect): SwarmPoint[] {
  const bounds = walkBounds(button);
  const spanX = Math.max(bounds.right - bounds.left, 1);
  const spanY = Math.max(bounds.bottom - bounds.top, 1);
  const rows = Math.max(1, Math.floor(spanY / SLOT_SPACING) + 1);
  const rowGap = rows === 1 ? 0 : spanY / (rows - 1);
  const safeRows = rowGap > 0 && rowGap < SLOT_SPACING * 0.92 ? rows - 1 : rows;
  const homes: SwarmPoint[] = [];

  for (let row = 0; row < safeRows; row += 1) {
    const y =
      safeRows === 1
        ? (bounds.top + bounds.bottom) / 2
        : bounds.top + (row * spanY) / (safeRows - 1);
    const offset = row % 2 === 1 ? SLOT_SPACING / 2 : 0;
    const usable = Math.max(spanX - offset, 0);
    const cols = Math.max(1, Math.floor(usable / SLOT_SPACING) + 1);
    const colGap = cols === 1 ? 0 : usable / (cols - 1);

    for (let col = 0; col < cols; col += 1) {
      homes.push({
        x: bounds.left + offset + col * colGap,
        y,
      });
    }
  }

  return homes;
}

function homeForIndex(
  index: number,
  homes: SwarmPoint[],
  button: SwarmRect,
  random: () => number,
): SwarmPoint {
  const home = homes[index] ?? homes[homes.length - 1];
  const bounds = walkBounds(button);

  return {
    x: clamp(home.x + between(-0.6, 0.6, random), bounds.left, bounds.right),
    y: clamp(home.y + between(-0.4, 0.4, random), bounds.top, bounds.bottom),
  };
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

  for (let pass = 0; pass < 60; pass += 1) {
    neighborPairs(visible).forEach(([a, b]) => {
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let distance = Math.hypot(dx, dy);
      const min = separationDistance(a, b);
      if (distance >= min) return;

      if (distance < 0.001) {
        dx = 1;
        dy = 0;
        distance = 1;
      }

      const push = (min - distance) / 2;
      const nx = dx / distance;
      const ny = dy / distance;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;
    });

    visible.forEach((insect) => keepInside(insect, button));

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

      const bounds = walkBounds(button);
      const push = min - distance;
      const nx = dx / distance;
      const ny = dy / distance;
      const moveX = Math.abs(dx) >= Math.abs(dy);
      const aRoom = moveX
        ? dx > 0
          ? a.x - bounds.left
          : bounds.right - a.x
        : dy > 0
          ? a.y - bounds.top
          : bounds.bottom - a.y;
      const bRoom = moveX
        ? dx > 0
          ? bounds.right - b.x
          : b.x - bounds.left
        : dy > 0
          ? bounds.bottom - b.y
          : b.y - bounds.top;

      if (aRoom >= push || aRoom >= bRoom) {
        if (moveX) a.x -= Math.sign(dx || 1) * push;
        else {
          a.x -= nx * push;
          a.y -= ny * push;
        }
      } else if (moveX) b.x += Math.sign(dx || 1) * push;
      else {
        b.x += nx * push;
        b.y += ny * push;
      }
    });

    visible.forEach((insect) => keepInside(insect, button));

    if (!swarmHasOverlap(insects)) return;
  }

  const bounds = walkBounds(button);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (!swarmHasOverlap(insects)) return;

    visible.forEach((insect) => {
      const blocked = visible.some((other) => {
        if (other === insect) return false;
        return (
          Math.hypot(insect.x - other.x, insect.y - other.y) + 0.4 <
          separationDistance(insect, other)
        );
      });
      if (!blocked) return;

      for (let ring = 1; ring <= 16; ring += 1) {
        for (let angleStep = 0; angleStep < 16; angleStep += 1) {
          const angle = (angleStep / 16) * Math.PI * 2;
          const candidate = {
            x: clamp(
              insect.x + Math.cos(angle) * ring * 2.5,
              bounds.left,
              bounds.right,
            ),
            y: clamp(
              insect.y + Math.sin(angle) * ring * 2.5,
              bounds.top,
              bounds.bottom,
            ),
          };
          const free = visible.every((other) => {
            if (other === insect) return true;
            return (
              Math.hypot(candidate.x - other.x, candidate.y - other.y) >=
              separationDistance(insect, other)
            );
          });
          if (!free) continue;
          insect.x = candidate.x;
          insect.y = candidate.y;
          return;
        }
      }

      for (let y = bounds.top; y <= bounds.bottom; y += 2.5) {
        for (let x = bounds.left; x <= bounds.right; x += 2.5) {
          const free = visible.every((other) => {
            if (other === insect) return true;
            return (
              Math.hypot(x - other.x, y - other.y) >=
              separationDistance(insect, other)
            );
          });
          if (!free) continue;
          insect.x = x;
          insect.y = y;
          return;
        }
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
  const packed = packHomes(button).length;
  if (button.width < 320) return clamp(packed, 48, 80);
  if (button.width < 420) return clamp(packed, 64, 110);
  return clamp(packed, 80, 420);
}

export function createSwarmInsects(
  button: SwarmRect,
  count: number = swarmCountFor(button),
  random: () => number = Math.random,
): SwarmInsect[] {
  const insects: SwarmInsect[] = [];
  const homes = packHomes(button);

  for (let index = 0; index < count; index += 1) {
    const size = between(SIZE_MIN, SIZE_MAX, random);
    const start =
      pointOnLeft(button, size, insects, random) ??
      pointOnLeftFallback(button, random);
    const homeIndex =
      count >= homes.length
        ? index
        : Math.round((index * (homes.length - 1)) / Math.max(count - 1, 1));
    const home = homeForIndex(homeIndex, homes, button, random);
    const spawnAt =
      ((count - 1 - index) / Math.max(count, 1)) * SPAWN_WINDOW_MS;

    insects.push({
      x: start.x,
      y: start.y,
      heading: between(-0.35, 0.35, random),
      size,
      distance: 0,
      speed: button.width / between(1.9, 2.15, random),
      targetX: home.x,
      targetY: home.y,
      homeX: home.x,
      homeY: home.y,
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

function steerToward(
  insect: SwarmInsect,
  targetX: number,
  targetY: number,
  seconds: number,
  random: () => number,
) {
  const dx = targetX - insect.x;
  const dy = targetY - insect.y;
  const distance = Math.hypot(dx, dy);
  insect.wander += between(-1.8, 1.8, random) * seconds;
  const desired =
    distance < 1
      ? insect.heading
      : Math.atan2(dy, dx) + Math.sin(insect.wander) * 0.18;
  const turn = clamp(
    wrapAngle(desired - insect.heading),
    -TURN_RATE * seconds,
    TURN_RATE * seconds,
  );
  insect.heading = wrapAngle(insect.heading + turn);

  const travel = insect.speed * seconds;
  insect.distance += travel;
  insect.x += Math.cos(insect.heading) * travel;
  insect.y += Math.sin(insect.heading) * travel;

  return distance <= Math.max(travel, 6);
}

export function stepSwarmInsects(
  insects: SwarmInsect[],
  button: SwarmRect,
  mode: 'fill' | 'wander' | 'leave',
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
      steerToward(insect, insect.exitX, insect.exitY, seconds * 0.55, random);
      insect.inside = isInsideButton(insect.x, insect.y, button);
      if (!insect.inside) insect.gone = true;
      return;
    }

    const arrived = steerToward(
      insect,
      insect.targetX,
      insect.targetY,
      seconds,
      random,
    );

    if (mode === 'fill' && elapsedMs >= 1600) {
      const settle = Math.min(1, (elapsedMs - 1600) / 500);
      insect.x += (insect.homeX - insect.x) * settle;
      insect.y += (insect.homeY - insect.y) * settle;
    }

    keepInside(insect, button);

    if (!arrived) return;

    if (mode === 'fill') {
      insect.settled = true;
      insect.targetX = insect.homeX;
      insect.targetY = insect.homeY;
      return;
    }

    const next = pointInside(button, random);
    insect.targetX = next.x;
    insect.targetY = next.y;
  });

  if (mode !== 'leave') separateInsects(insects, button);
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
  if (visible.length < insects.length) return false;

  const bounds = walkBounds(button);
  const reachedRight = visible.some((insect) => insect.x >= bounds.right - 22);
  return reachedRight && swarmFillAmount(insects, button) >= 0.9;
}

export function swarmHasLeft(insects: SwarmInsect[]) {
  return insects.every((insect) => insect.gone || !insect.spawned);
}
