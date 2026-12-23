export interface TrailPoint {
  x: number;
  y: number;
  distance: number;
}

export interface Insect {
  x: number;
  y: number;
  heading: number;
  turnRate: number;
  speed: number;
  size: number;
  distance: number;
  dash: number[];
  trail: TrailPoint[];
}

export interface Bounds {
  width: number;
  height: number;
}

const TRAIL_SPACING = 6;
const TRAIL_POINTS = 40;
const EDGE_MARGIN = 40;
const MAX_TURN_RATE = 0.45;
const TRAIL_STYLES = [
  [1, 7],
  [7, 7],
];

function between(min: number, max: number, random: () => number) {
  return min + random() * (max - min);
}

export function getInsectCount({ width, height }: Bounds) {
  return Math.min(5, Math.max(2, Math.round((width * height) / 280_000)));
}

export function createInsect(
  bounds: Bounds,
  index: number,
  random: () => number = Math.random,
): Insect {
  return {
    x: between(0, bounds.width, random),
    y: between(0, bounds.height, random),
    heading: between(0, Math.PI * 2, random),
    turnRate: 0,
    speed: between(4, 8, random),
    size: between(4, 6.5, random),
    distance: 0,
    dash: TRAIL_STYLES[index % TRAIL_STYLES.length],
    trail: [],
  };
}

export function stepInsect(
  insect: Insect,
  bounds: Bounds,
  seconds: number,
  random: () => number = Math.random,
) {
  const isNearEdge =
    insect.x < EDGE_MARGIN ||
    insect.y < EDGE_MARGIN ||
    insect.x > bounds.width - EDGE_MARGIN ||
    insect.y > bounds.height - EDGE_MARGIN;

  if (isNearEdge) {
    const toCenter = Math.atan2(
      bounds.height / 2 - insect.y,
      bounds.width / 2 - insect.x,
    );
    const offset = Math.atan2(
      Math.sin(toCenter - insect.heading),
      Math.cos(toCenter - insect.heading),
    );
    insect.turnRate = Math.sign(offset) * MAX_TURN_RATE;
  } else {
    insect.turnRate += between(-1.4, 1.4, random) * seconds;
    insect.turnRate = Math.max(
      -MAX_TURN_RATE,
      Math.min(MAX_TURN_RATE, insect.turnRate),
    );
  }

  const travel = insect.speed * seconds;
  insect.heading += insect.turnRate * seconds;
  insect.x += Math.cos(insect.heading) * travel;
  insect.y += Math.sin(insect.heading) * travel;
  insect.distance += travel;

  const last = insect.trail.at(-1);
  if (last && insect.distance - last.distance < TRAIL_SPACING) return;

  insect.trail.push({ x: insect.x, y: insect.y, distance: insect.distance });
  if (insect.trail.length > TRAIL_POINTS) insect.trail.shift();
}
