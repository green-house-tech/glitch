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
  exitX: number;
  exitY: number;
  inside: boolean;
  gone: boolean;
}

export const SWARM_COUNT = 11;
export const SWARM_IN_MS = 1400;
export const SWARM_OUT_MS = 1000;
export const SWARM_INSET = 12;

const PAGE_GREEN = { r: 0x0d, g: 0x1f, b: 0x00 };
const BRIGHT_GREEN = { r: 0x9f, g: 0xe8, b: 0x70 };
const FOREST = { r: 0x16, g: 0x33, b: 0x00 };
const LIGHT_TEXT = { r: 0xe2, g: 0xf6, b: 0xd5 };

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

function pointInside(button: SwarmRect, random: () => number): SwarmPoint {
  const bounds = walkBounds(button);
  return {
    x: between(bounds.left, bounds.right, random),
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
  return Array.from({ length: count }, () => {
    const start = pointInside(button, random);
    const target = pointInside(button, random);
    const exit = nearestExit(button, start);

    return {
      x: start.x,
      y: start.y,
      heading: Math.atan2(target.y - start.y, target.x - start.x),
      size: between(2.8, 3.8, random),
      distance: 0,
      speed: between(36, 58, random),
      targetX: target.x,
      targetY: target.y,
      exitX: exit.x,
      exitY: exit.y,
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
  mode: 'wander' | 'leave',
  seconds: number,
  random: () => number = Math.random,
) {
  insects.forEach((insect) => {
    if (insect.gone) return;

    if (mode === 'leave') {
      stepToward(insect, insect.exitX, insect.exitY, seconds);
      insect.inside = isInsideButton(insect.x, insect.y, button);
      if (!insect.inside) insect.gone = true;
      return;
    }

    const arrived = stepToward(insect, insect.targetX, insect.targetY, seconds);
    keepInside(insect, button);

    if (arrived) {
      const next = pointInside(button, random);
      insect.targetX = next.x;
      insect.targetY = next.y;
    }
  });
}

export function swarmFillAmount(insects: SwarmInsect[]) {
  if (insects.length === 0) return 0;
  const visible = insects.filter((insect) => !insect.gone).length;
  return visible / insects.length;
}

export function swarmHasLeft(insects: SwarmInsect[]) {
  return insects.every((insect) => insect.gone);
}
