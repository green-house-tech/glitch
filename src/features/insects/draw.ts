import type { Grid, Insect } from './simulation';

const BODY_COLOR = '#9FE870';
const TRAIL_COLOR = '#4F6F32';

function strokeDashed(
  context: CanvasRenderingContext2D,
  points: { x: number; y: number }[],
  dash: number[],
) {
  if (points.length < 2) return;

  context.setLineDash(dash);
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (const { x, y } of points.slice(1)) context.lineTo(x, y);
  context.stroke();
}

function clipRange(
  start: number,
  end: number,
  gapStart: number,
  gapEnd: number,
) {
  if (end <= gapStart || start >= gapEnd) return [[start, end]] as const;
  const parts: Array<readonly [number, number]> = [];
  if (start < gapStart) parts.push([start, gapStart]);
  if (end > gapEnd) parts.push([gapEnd, end]);
  return parts;
}

export function drawGrid(context: CanvasRenderingContext2D, grid: Grid) {
  if (grid.xs.length < 2 || grid.ys.length < 2) return;

  context.lineWidth = 1.15;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = TRAIL_COLOR;
  context.globalAlpha = 0.22;

  const left = grid.xs[0];
  const right = grid.xs[grid.xs.length - 1];
  const top = grid.ys[0];
  const bottom = grid.ys[grid.ys.length - 1];
  const logo = grid.logoZone;

  grid.ys.forEach((y, index) => {
    const dash = index % 2 === 0 ? [2, 8] : [6, 8];
    const ranges =
      y >= logo.top && y <= logo.bottom
        ? clipRange(left, right, logo.left, logo.right)
        : ([[left, right]] as const);

    ranges.forEach(([from, to]) => {
      strokeDashed(
        context,
        [
          { x: from, y },
          { x: to, y },
        ],
        dash,
      );
    });
  });

  grid.xs.forEach((x, index) => {
    const dash = index % 2 === 0 ? [6, 8] : [2, 8];
    const ranges =
      x >= logo.left && x <= logo.right
        ? clipRange(top, bottom, logo.top, logo.bottom)
        : ([[top, bottom]] as const);

    ranges.forEach(([from, to]) => {
      strokeDashed(
        context,
        [
          { x, y: from },
          { x, y: to },
        ],
        dash,
      );
    });
  });

  grid.diagonals.forEach((diagonal, index) => {
    strokeDashed(
      context,
      [diagonal.from, diagonal.to],
      index % 2 === 0 ? [2, 8] : [6, 8],
    );
  });

  context.setLineDash([]);
  context.globalAlpha = 1;
}

function drawBody(
  context: CanvasRenderingContext2D,
  insect: Insect,
  color: string,
  alpha: number,
) {
  const { x, y, heading, size, distance } = insect;

  context.save();
  context.translate(x, y);
  context.rotate(heading);
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.strokeStyle = color;
  context.lineWidth = 1.2;

  context.beginPath();
  [-1, 0, 1].forEach((leg) => {
    [-1, 1].forEach((side) => {
      const swing =
        Math.sin(distance * 0.9 + (leg + side) * Math.PI) * size * 0.3;
      context.moveTo(leg * size * 0.5, 0);
      context.lineTo(leg * size * 0.9 + swing, side * size * 1.2);
    });
  });
  [-1, 1].forEach((side) => {
    context.moveTo(size * 1.4, 0);
    context.lineTo(size * 2.2, side * size * 0.7);
  });
  context.stroke();

  context.beginPath();
  context.ellipse(-size * 0.2, 0, size, size * 0.65, 0, 0, Math.PI * 2);
  context.arc(size * 1.1, 0, size * 0.4, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

export function drawInsect(
  context: CanvasRenderingContext2D,
  insect: Insect,
  color = BODY_COLOR,
  alpha = 0.95,
) {
  drawBody(context, insect, color, alpha);
}
