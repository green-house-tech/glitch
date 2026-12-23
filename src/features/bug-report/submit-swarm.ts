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

export const SWARM_COUNT = 40;
export const SWARM_IN_MS = 3200;
export const SWARM_MIN_MS = 2000;
export const SWARM_OUT_MS = 1000;
export const SWARM_INSET = 10;
export const SWARM_INSECT_COLOR = '#0D1F00';

const PAGE_GREEN = { r: 0x0d, g: 0x1f, b: 0x00 };
const BRIGHT_GREEN = { r: 0x9f, g: 0xe8, b: 0x70 };
const FOREST = { r: 0x16, g: 0x33, b: 0x00 };
const WHITE = { r: 0xff, g: 0xff, b: 0xff };
const FILL_BINS = 12;
const TURN_RATE = 5.2;
const SEPARATION_GAP = 1.9;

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
  const insetY = Math.min(8, button.height / 5);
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
) {
  return insects.some((other) => {
    if (!other.spawned || other.gone || other === ignore) return false;
    const min = (size + other.size) * SEPARATION_GAP;
    return Math.hypot(point.x - other.x, point.y - other.y) < min;
  });
}

function pointOnLeft(
  button: SwarmRect,
  size: number,
  insects: SwarmInsect[],
  random: () => number,
): SwarmPoint {
  const bounds = walkBounds(button);
  const leftBand = bounds.left + (bounds.right - bounds.left) * 0.42;

  for (let attempt = 0; attempt < 80; attempt += 1) {
    const point = {
      x: between(bounds.left, leftBand, random),
      y: between(bounds.top, bounds.bottom, random),
    };
    if (!overlapsAny(point, size, insects)) return point;
  }

  const leftHalf = bounds.left + (bounds.right - bounds.left) * 0.48;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const point = {
      x: between(bounds.left, leftHalf, random),
      y: between(bounds.top, bounds.bottom, random),
    };
    if (!overlapsAny(point, size, insects)) return point;
  }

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

function pointNearHome(
  insect: SwarmInsect,
  button: SwarmRect,
  random: () => number,
): SwarmPoint {
  const bounds = walkBounds(button);
  return {
    x: clamp(
      insect.homeX + between(-14, 14, random),
      bounds.left,
      bounds.right,
    ),
    y: clamp(insect.homeY + between(-8, 8, random), bounds.top, bounds.bottom),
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

function separateInsects(insects: SwarmInsect[], button: SwarmRect) {
  const visible = insects.filter((insect) => insect.spawned && !insect.gone);

  for (let pass = 0; pass < 40; pass += 1) {
    for (let i = 0; i < visible.length; i += 1) {
      for (let j = i + 1; j < visible.length; j += 1) {
        const a = visible[i];
        const b = visible[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let distance = Math.hypot(dx, dy);
        const min = separationDistance(a, b);
        if (distance >= min) continue;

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
      }
    }

    visible.forEach((insect) => keepInside(insect, button));

    for (let i = 0; i < visible.length; i += 1) {
      for (let j = i + 1; j < visible.length; j += 1) {
        const a = visible[i];
        const b = visible[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let distance = Math.hypot(dx, dy);
        const min = separationDistance(a, b);
        if (distance >= min) continue;

        if (distance < 0.001) {
          dx = 0;
          dy = 1;
          distance = 1;
        }

        const bounds = walkBounds(button);
        const roomA = Math.min(
          a.x - bounds.left,
          bounds.right - a.x,
          a.y - bounds.top,
          bounds.bottom - a.y,
        );
        const roomB = Math.min(
          b.x - bounds.left,
          bounds.right - b.x,
          b.y - bounds.top,
          bounds.bottom - b.y,
        );
        const push = min - distance;
        const nx = dx / distance;
        const ny = dy / distance;
        if (Math.abs(dx) >= Math.abs(dy)) {
          if (roomA >= roomB) a.x -= Math.sign(dx || 1) * push;
          else b.x += Math.sign(dx || 1) * push;
        } else if (roomA >= roomB) {
          a.x -= nx * push;
          a.y -= ny * push;
        } else {
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }

    visible.forEach((insect) => keepInside(insect, button));

    if (!swarmHasOverlap(insects)) return;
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
  if (button.width < 320) return 26;
  if (button.width < 420) return 32;
  return SWARM_COUNT;
}

export function createSwarmInsects(
  button: SwarmRect,
  count: number = swarmCountFor(button),
  random: () => number = Math.random,
): SwarmInsect[] {
  const bounds = walkBounds(button);
  const span = Math.max(bounds.right - bounds.left, 1);
  const insects: SwarmInsect[] = [];

  for (let index = 0; index < count; index += 1) {
    const size = between(2.3, 2.9, random);
    const start = pointOnLeft(button, size, insects, random);
    const homeX =
      index >= count - 2
        ? bounds.right
        : clamp(
            bounds.left +
              ((index + 0.5) / count) * span +
              between(-6, 6, random),
            bounds.left,
            bounds.right,
          );
    const homeY = between(bounds.top, bounds.bottom, random);

    insects.push({
      x: start.x,
      y: start.y,
      heading: between(-0.35, 0.35, random),
      size,
      distance: 0,
      speed: button.width / between(2.6, 3.4, random),
      targetX: homeX,
      targetY: homeY,
      homeX,
      homeY,
      exitX: start.x,
      exitY: start.y,
      wander: between(0, Math.PI * 2, random),
      spawnAt: 0,
      spawned: true,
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
      : Math.atan2(dy, dx) + Math.sin(insect.wander) * 0.32;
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
      if (elapsedMs < insect.spawnAt) return;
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
    keepInside(insect, button);

    if (!arrived) return;

    if (mode === 'fill') {
      insect.settled = true;
      const next = pointNearHome(insect, button, random);
      insect.targetX = next.x;
      insect.targetY = next.y;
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
