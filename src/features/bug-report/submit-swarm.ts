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
  spawnAt: number;
  spawned: boolean;
  settled: boolean;
  inside: boolean;
  gone: boolean;
}

export const SWARM_COUNT = 48;
export const SWARM_IN_MS = 2200;
export const SWARM_OUT_MS = 1000;
export const SWARM_INSET = 12;
export const SWARM_INSECT_COLOR = '#0D1F00';

const PAGE_GREEN = { r: 0x0d, g: 0x1f, b: 0x00 };
const BRIGHT_GREEN = { r: 0x9f, g: 0xe8, b: 0x70 };
const FOREST = { r: 0x16, g: 0x33, b: 0x00 };
const LIGHT_TEXT = { r: 0xe2, g: 0xf6, b: 0xd5 };
const FILL_BINS = 12;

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
  return mixRgb(FOREST, LIGHT_TEXT, amount);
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
  const insetY = Math.min(SWARM_INSET, button.height / 4);
  return {
    left: button.x + insetX,
    right: button.x + button.width - insetX,
    top: button.y + insetY,
    bottom: button.y + button.height - insetY,
  };
}

function pointOnLeft(button: SwarmRect, random: () => number): SwarmPoint {
  const bounds = walkBounds(button);
  return {
    x: between(bounds.left, bounds.left + 16, random),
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
    x: clamp(insect.homeX + between(-8, 8, random), bounds.left, bounds.right),
    y: between(bounds.top, bounds.bottom, random),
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

export function createSwarmInsects(
  button: SwarmRect,
  count: number = SWARM_COUNT,
  random: () => number = Math.random,
): SwarmInsect[] {
  const bounds = walkBounds(button);
  const span = Math.max(bounds.right - bounds.left, 1);

  return Array.from({ length: count }, (_, index) => {
    const start = pointOnLeft(button, random);
    const homeX = clamp(
      bounds.left + ((index + 0.5) / count) * span + between(-8, 8, random),
      bounds.left,
      bounds.right,
    );
    const homeY = between(bounds.top, bounds.bottom, random);
    const spawnAt = 0;

    return {
      x: start.x,
      y: start.y,
      heading: 0,
      size: between(3.1, 4.1, random),
      distance: 0,
      speed: button.width / between(1.55, 2.05, random),
      targetX: homeX,
      targetY: homeY,
      homeX,
      homeY,
      exitX: start.x,
      exitY: start.y,
      spawnAt,
      spawned: spawnAt === 0,
      settled: false,
      inside: true,
      gone: false,
    };
  });
}

function stepToward(
  insect: SwarmInsect,
  targetX: number,
  targetY: number,
  seconds: number,
) {
  const dx = targetX - insect.x;
  const dy = targetY - insect.y;
  const distance = Math.hypot(dx, dy);
  const travel = insect.speed * seconds;

  insect.distance += travel;

  if (distance <= travel || distance === 0) {
    insect.x = targetX;
    insect.y = targetY;
    return true;
  }

  insect.x += (dx / distance) * travel;
  insect.y += (dy / distance) * travel;
  insect.heading = Math.atan2(dy, dx);
  return false;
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
      stepToward(insect, insect.exitX, insect.exitY, seconds * 0.45);
      insect.inside = isInsideButton(insect.x, insect.y, button);
      if (!insect.inside) insect.gone = true;
      return;
    }

    const arrived = stepToward(insect, insect.targetX, insect.targetY, seconds);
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
