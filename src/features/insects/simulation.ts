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

export interface Diagonal {
  from: Point;
  to: Point;
}

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Grid {
  xs: number[];
  ys: number[];
  diagonals: Diagonal[];
  logoZone: Rect;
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

interface Node {
  col: number;
  row: number;
}

const CELL = 88;
const MARGIN = 28;
const CENTER_INSET_X = 0.22;
const CENTER_INSET_Y = 0.16;
const FORM_MAX_WIDTH = 768;
const LOGO_WIDTH = 148;
const LOGO_HEIGHT = 52;
const LOGO_PAD = 10;
const TRAIL_STYLES = [
  [2, 8],
  [6, 8],
];
const ORTHOGONAL: Node[] = [
  { col: 1, row: 0 },
  { col: -1, row: 0 },
  { col: 0, row: 1 },
  { col: 0, row: -1 },
];
const DIAGONAL: Node[] = [
  { col: 1, row: 1 },
  { col: 1, row: -1 },
  { col: -1, row: 1 },
  { col: -1, row: -1 },
];

function between(min: number, max: number, random: () => number) {
  return min + random() * (max - min);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function axisPositions(size: number) {
  const span = Math.max(size - MARGIN * 2, CELL);
  const steps = Math.max(2, Math.floor(span / CELL));
  const used = steps * CELL;
  const origin = (size - used) / 2;
  return Array.from({ length: steps + 1 }, (_, index) => origin + index * CELL);
}

export function getInsectCount({ width, height }: Bounds) {
  return Math.min(5, Math.max(3, Math.round((width * height) / 280_000)));
}

export function getLogoZone({ width }: Bounds): Rect {
  const columnWidth = Math.min(width, FORM_MAX_WIDTH);
  const columnLeft = (width - columnWidth) / 2;
  const padX = width >= 768 ? 24 : 16;
  const padY = width >= 768 ? 16 : 24;

  return {
    left: columnLeft + padX - LOGO_PAD,
    top: Math.max(0, padY - LOGO_PAD),
    right: columnLeft + padX + LOGO_WIDTH,
    bottom: padY + LOGO_HEIGHT,
  };
}

export function isInLogoZone(x: number, y: number, bounds: Bounds) {
  const zone = getLogoZone(bounds);
  return x >= zone.left && x <= zone.right && y >= zone.top && y <= zone.bottom;
}

export function segmentHitsRect(from: Point, to: Point, rect: Rect) {
  const minX = Math.min(from.x, to.x);
  const maxX = Math.max(from.x, to.x);
  const minY = Math.min(from.y, to.y);
  const maxY = Math.max(from.y, to.y);

  if (
    maxX < rect.left ||
    minX > rect.right ||
    maxY < rect.top ||
    minY > rect.bottom
  ) {
    return false;
  }

  if (from.x === to.x) {
    return from.x >= rect.left && from.x <= rect.right;
  }
  if (from.y === to.y) {
    return from.y >= rect.top && from.y <= rect.bottom;
  }

  const steps = 8;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t;
    if (
      x >= rect.left &&
      x <= rect.right &&
      y >= rect.top &&
      y <= rect.bottom
    ) {
      return true;
    }
  }

  return false;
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

export function createGrid(bounds: Bounds): Grid {
  const xs = axisPositions(bounds.width);
  const ys = axisPositions(bounds.height);
  const logoZone = getLogoZone(bounds);
  const diagonals: Diagonal[] = [];

  for (let row = 0; row < ys.length - 1; row += 1) {
    for (let col = 0; col < xs.length - 1; col += 1) {
      if ((col + row) % 3 !== 0) continue;

      const diagonal =
        (col + row) % 2 === 0
          ? {
              from: { x: xs[col], y: ys[row] },
              to: { x: xs[col + 1], y: ys[row + 1] },
            }
          : {
              from: { x: xs[col + 1], y: ys[row] },
              to: { x: xs[col], y: ys[row + 1] },
            };

      if (!segmentHitsRect(diagonal.from, diagonal.to, logoZone)) {
        diagonals.push(diagonal);
      }
    }
  }

  return { xs, ys, diagonals, logoZone };
}

function nodePoint(grid: Grid, node: Node): Point {
  return { x: grid.xs[node.col], y: grid.ys[node.row] };
}

function inGrid(grid: Grid, node: Node) {
  return (
    node.col >= 0 &&
    node.row >= 0 &&
    node.col < grid.xs.length &&
    node.row < grid.ys.length
  );
}

function hasDiagonal(grid: Grid, from: Node, to: Node) {
  const start = nodePoint(grid, from);
  const end = nodePoint(grid, to);
  return grid.diagonals.some(
    (diagonal) =>
      (diagonal.from.x === start.x &&
        diagonal.from.y === start.y &&
        diagonal.to.x === end.x &&
        diagonal.to.y === end.y) ||
      (diagonal.from.x === end.x &&
        diagonal.from.y === end.y &&
        diagonal.to.x === start.x &&
        diagonal.to.y === start.y),
  );
}

function isWalkable(grid: Grid, node: Node, bounds: Bounds) {
  const point = nodePoint(grid, node);
  return (
    !isInCenterFormZone(point.x, point.y, bounds) &&
    !isInLogoZone(point.x, point.y, bounds)
  );
}

function canWalk(grid: Grid, from: Node, to: Node, bounds: Bounds) {
  return (
    isWalkable(grid, to, bounds) &&
    !segmentHitsRect(nodePoint(grid, from), nodePoint(grid, to), grid.logoZone)
  );
}

function neighbors(grid: Grid, node: Node, bounds: Bounds) {
  const next: Node[] = [];

  for (const step of ORTHOGONAL) {
    const candidate = { col: node.col + step.col, row: node.row + step.row };
    if (inGrid(grid, candidate) && canWalk(grid, node, candidate, bounds)) {
      next.push(candidate);
    }
  }

  for (const step of DIAGONAL) {
    const candidate = { col: node.col + step.col, row: node.row + step.row };
    if (
      inGrid(grid, candidate) &&
      hasDiagonal(grid, node, candidate) &&
      canWalk(grid, node, candidate, bounds)
    ) {
      next.push(candidate);
    }
  }

  return next;
}

function edgeNodes(grid: Grid) {
  const nodes: Node[] = [];
  const lastCol = grid.xs.length - 1;
  const lastRow = grid.ys.length - 1;

  for (let col = 0; col <= lastCol; col += 1) {
    nodes.push({ col, row: 0 }, { col, row: lastRow });
  }
  for (let row = 1; row < lastRow; row += 1) {
    nodes.push({ col: 0, row }, { col: lastCol, row });
  }

  return nodes;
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

function pickNeighbor(
  options: Node[],
  previous: Node | null,
  random: () => number,
) {
  const forward = previous
    ? options.filter(
        (node) => node.col !== previous.col || node.row !== previous.row,
      )
    : options;
  const pool = forward.length > 0 ? forward : options;
  return pool[Math.floor(random() * pool.length)];
}

export function createTrail(
  grid: Grid,
  bounds: Bounds,
  index: number,
  random: () => number = Math.random,
): Trail {
  const starts = edgeNodes(grid).filter((node) =>
    isWalkable(grid, node, bounds),
  );
  let node = starts[Math.floor(random() * starts.length)] ?? {
    col: 0,
    row: 0,
  };
  let previous: Node | null = null;
  const points: Point[] = [nodePoint(grid, node)];
  const steps = 18 + Math.floor(random() * 10);

  for (let i = 0; i < steps; i += 1) {
    const options = neighbors(grid, node, bounds);
    if (options.length === 0) break;
    const next = pickNeighbor(options, previous, random);
    previous = node;
    node = next;
    points.push(nodePoint(grid, node));
  }

  return {
    points,
    ...withDistances(points),
    dash: TRAIL_STYLES[index % TRAIL_STYLES.length],
  };
}

export function createTrails(
  grid: Grid,
  bounds: Bounds,
  count: number,
  random: () => number = Math.random,
) {
  return Array.from({ length: count }, (_, index) =>
    createTrail(grid, bounds, index, random),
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
    if (
      !isInCenterFormZone(point.x, point.y, bounds) &&
      !isInLogoZone(point.x, point.y, bounds)
    ) {
      return progress;
    }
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
