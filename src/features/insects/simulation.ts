export interface Point {
  x: number;
  y: number;
}

export interface Trail {
  points: Point[];
  distances: number[];
  length: number;
  dash: number[];
}

export interface Insect {
  x: number;
  y: number;
  heading: number;
  speed: number;
  size: number;
  distance: number;
  progress: number;
  direction: 1 | -1;
  trailIndex: number;
}

export interface Bounds {
  width: number;
  height: number;
}

const SAMPLE_STEP = 8;
const EDGE_INSET = 18;
const CENTER_INSET_X = 0.22;
const CENTER_INSET_Y = 0.16;
const TRAIL_STYLES = [
  [1, 7],
  [7, 7],
];

function between(min: number, max: number, random: () => number) {
  return min + random() * (max - min);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function wrapAngle(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function getInsectCount({ width, height }: Bounds) {
  return Math.min(14, Math.max(8, Math.round((width * height) / 90_000)));
}

export function isInCenterFormZone(
  x: number,
  y: number,
  { width, height }: Bounds,
) {
  return (
    x > width * CENTER_INSET_X &&
    x < width * (1 - CENTER_INSET_X) &&
    y > height * CENTER_INSET_Y &&
    y < height * (1 - CENTER_INSET_Y)
  );
}

function spawnOnEdge(bounds: Bounds, random: () => number): Point {
  const band = Math.min(bounds.width, bounds.height) * 0.12;
  const edge = Math.floor(random() * 4);

  if (edge === 0) {
    return {
      x: between(EDGE_INSET, bounds.width - EDGE_INSET, random),
      y: between(EDGE_INSET, band, random),
    };
  }
  if (edge === 1) {
    return {
      x: between(EDGE_INSET, bounds.width - EDGE_INSET, random),
      y: between(bounds.height - band, bounds.height - EDGE_INSET, random),
    };
  }
  if (edge === 2) {
    return {
      x: between(EDGE_INSET, band, random),
      y: between(EDGE_INSET, bounds.height - EDGE_INSET, random),
    };
  }
  return {
    x: between(bounds.width - band, bounds.width - EDGE_INSET, random),
    y: between(EDGE_INSET, bounds.height - EDGE_INSET, random),
  };
}

function headingAlongEdge(point: Point, bounds: Bounds, random: () => number) {
  const fromLeft = point.x;
  const fromRight = bounds.width - point.x;
  const fromTop = point.y;
  const fromBottom = bounds.height - point.y;
  const nearest = Math.min(fromLeft, fromRight, fromTop, fromBottom);
  const along = between(-0.7, 0.7, random);

  if (nearest === fromTop) return Math.PI / 2 + along;
  if (nearest === fromBottom) return -Math.PI / 2 + along;
  if (nearest === fromLeft) return along;
  return Math.PI + along;
}

function steerTrail(
  point: Point,
  heading: number,
  bounds: Bounds,
  random: () => number,
) {
  let next = heading + between(-0.28, 0.28, random);
  const nearEdge =
    point.x < EDGE_INSET * 2 ||
    point.y < EDGE_INSET * 2 ||
    point.x > bounds.width - EDGE_INSET * 2 ||
    point.y > bounds.height - EDGE_INSET * 2;

  if (nearEdge) {
    const inward = Math.atan2(
      bounds.height / 2 - point.y,
      bounds.width / 2 - point.x,
    );
    next += wrapAngle(inward - next) * 0.35;
  } else if (isInCenterFormZone(point.x, point.y, bounds)) {
    const outward = Math.atan2(
      point.y - bounds.height / 2,
      point.x - bounds.width / 2,
    );
    next += wrapAngle(outward - next) * 0.22;
  }

  return next;
}

function withDistances(points: Point[]): Pick<Trail, 'distances' | 'length'> {
  const distances = [0];
  let length = 0;

  for (let i = 1; i < points.length; i += 1) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    length += Math.hypot(dx, dy);
    distances.push(length);
  }

  return { distances, length };
}

export function createTrail(
  bounds: Bounds,
  index: number,
  random: () => number = Math.random,
): Trail {
  let point = spawnOnEdge(bounds, random);
  for (let attempt = 0; attempt < 12; attempt += 1) {
    if (!isInCenterFormZone(point.x, point.y, bounds)) break;
    point = spawnOnEdge(bounds, random);
  }

  let heading = headingAlongEdge(point, bounds, random);
  const points: Point[] = [{ ...point }];
  const steps = Math.round(
    between(70, 120, random) + Math.min(bounds.width, bounds.height) / 18,
  );

  for (let i = 0; i < steps; i += 1) {
    heading = steerTrail(point, heading, bounds, random);
    point = {
      x: clamp(
        point.x + Math.cos(heading) * SAMPLE_STEP,
        EDGE_INSET,
        bounds.width - EDGE_INSET,
      ),
      y: clamp(
        point.y + Math.sin(heading) * SAMPLE_STEP,
        EDGE_INSET,
        bounds.height - EDGE_INSET,
      ),
    };
    points.push(point);
  }

  return {
    points,
    ...withDistances(points),
    dash: TRAIL_STYLES[index % TRAIL_STYLES.length],
  };
}

export function createTrails(
  bounds: Bounds,
  count: number,
  random: () => number = Math.random,
) {
  return Array.from({ length: count }, (_, index) =>
    createTrail(bounds, index, random),
  );
}

export function pointOnTrail(trail: Trail, distance: number) {
  const target = clamp(distance, 0, trail.length);
  let low = 0;
  let high = trail.distances.length - 1;

  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (trail.distances[mid] < target) low = mid;
    else high = mid - 1;
  }

  const startIndex = Math.min(low, trail.points.length - 2);
  const start = trail.points[startIndex];
  const end = trail.points[startIndex + 1] ?? start;
  const span =
    (trail.distances[startIndex + 1] ?? trail.length) -
    trail.distances[startIndex];
  const t = span === 0 ? 0 : (target - trail.distances[startIndex]) / span;

  return {
    x: start.x + (end.x - start.x) * t,
    y: start.y + (end.y - start.y) * t,
    heading: Math.atan2(end.y - start.y, end.x - start.x),
  };
}

function visibleProgress(trail: Trail, bounds: Bounds, random: () => number) {
  for (let attempt = 0; attempt < 16; attempt += 1) {
    const progress = between(0, trail.length, random);
    const point = pointOnTrail(trail, progress);
    if (!isInCenterFormZone(point.x, point.y, bounds)) return progress;
  }

  return 0;
}

export function createInsect(
  trail: Trail,
  trailIndex: number,
  bounds: Bounds,
  random: () => number = Math.random,
): Insect {
  const progress = visibleProgress(trail, bounds, random);
  const point = pointOnTrail(trail, progress);
  const direction: 1 | -1 = random() < 0.5 ? 1 : -1;

  return {
    x: point.x,
    y: point.y,
    heading: point.heading + (direction < 0 ? Math.PI : 0),
    speed: between(4, 8, random),
    size: between(4, 6.5, random),
    distance: 0,
    progress,
    direction,
    trailIndex,
  };
}

export function stepInsect(insect: Insect, trail: Trail, seconds: number) {
  const travel = insect.speed * seconds;
  insect.progress += insect.direction * travel;
  insect.distance += travel;

  if (insect.progress <= 0) {
    insect.progress = 0;
    insect.direction = 1;
  } else if (insect.progress >= trail.length) {
    insect.progress = trail.length;
    insect.direction = -1;
  }

  const point = pointOnTrail(trail, insect.progress);
  insect.x = point.x;
  insect.y = point.y;
  insect.heading = point.heading + (insect.direction < 0 ? Math.PI : 0);
}
