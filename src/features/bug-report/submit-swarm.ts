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
}

export const SWARM_PAD = 76;
export const SWARM_COUNT = 11;
export const SWARM_IN_MS = 1400;
export const SWARM_OUT_MS = 1000;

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
  inset = 6,
) {
  return (
    x >= button.x + inset &&
    x <= button.x + button.width - inset &&
    y >= button.y + inset &&
    y <= button.y + button.height - inset
  );
}

function pointInside(button: SwarmRect, random: () => number): SwarmPoint {
  return {
    x: between(button.x + 10, button.x + button.width - 10, random),
    y: between(button.y + 8, button.y + button.height - 8, random),
  };
}

function spawnAround(
  button: SwarmRect,
  pad: number,
  index: number,
  count: number,
  random: () => number,
): SwarmPoint {
  const angle = (index / count) * Math.PI * 2 + between(-0.25, 0.25, random);
  const cx = button.x + button.width / 2;
  const cy = button.y + button.height / 2;
  const radiusX = button.width / 2 + pad * 0.72;
  const radiusY = button.height / 2 + pad * 0.72;

  return {
    x: cx + Math.cos(angle) * radiusX,
    y: cy + Math.sin(angle) * radiusY,
  };
}

export function createSwarmInsects(
  button: SwarmRect,
  pad: number = SWARM_PAD,
  count: number = SWARM_COUNT,
  random: () => number = Math.random,
): SwarmInsect[] {
  return Array.from({ length: count }, (_, index) => {
    const start = spawnAround(button, pad, index, count, random);
    const target = pointInside(button, random);

    return {
      x: start.x,
      y: start.y,
      heading: Math.atan2(target.y - start.y, target.x - start.x),
      size: between(3.6, 5.4, random),
      distance: 0,
      speed: between(90, 140, random),
      targetX: target.x,
      targetY: target.y,
      exitX: start.x,
      exitY: start.y,
      inside: false,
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
  mode: 'enter' | 'wander' | 'leave',
  seconds: number,
  random: () => number = Math.random,
) {
  insects.forEach((insect) => {
    if (mode === 'leave') {
      stepToward(insect, insect.exitX, insect.exitY, seconds);
      insect.inside = isInsideButton(insect.x, insect.y, button);
      return;
    }

    const arrived = stepToward(insect, insect.targetX, insect.targetY, seconds);
    insect.inside = isInsideButton(insect.x, insect.y, button);

    if ((mode === 'wander' || insect.inside) && arrived) {
      const next = pointInside(button, random);
      insect.targetX = next.x;
      insect.targetY = next.y;
    }
  });
}

export function swarmFillAmount(insects: SwarmInsect[]) {
  if (insects.length === 0) return 0;
  const inside = insects.filter((insect) => insect.inside).length;
  return inside / insects.length;
}

export function swarmHasEntered(insects: SwarmInsect[]) {
  return insects.length > 0 && insects.every((insect) => insect.inside);
}

export function swarmHasLeft(insects: SwarmInsect[], button: SwarmRect) {
  return insects.every(
    (insect) => !isInsideButton(insect.x, insect.y, button, 0),
  );
}
