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

export function drawGrid(context: CanvasRenderingContext2D, grid: Grid) {
  context.lineWidth = 1.15;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = TRAIL_COLOR;
  context.globalAlpha = 0.22;

  grid.ys.forEach((y, index) => {
    strokeDashed(
      context,
      [
        { x: grid.xs[0], y },
        { x: grid.xs[grid.xs.length - 1], y },
      ],
      index % 2 === 0 ? [2, 8] : [6, 8],
    );
  });

  grid.xs.forEach((x, index) => {
    strokeDashed(
      context,
      [
        { x, y: grid.ys[0] },
        { x, y: grid.ys[grid.ys.length - 1] },
      ],
      index % 2 === 0 ? [6, 8] : [2, 8],
    );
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

function drawBody(context: CanvasRenderingContext2D, insect: Insect) {
  const { x, y, heading, size, distance } = insect;

  context.save();
  context.translate(x, y);
  context.rotate(heading);
  context.globalAlpha = 0.95;
  context.fillStyle = BODY_COLOR;
  context.strokeStyle = BODY_COLOR;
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

export function drawInsect(context: CanvasRenderingContext2D, insect: Insect) {
  drawBody(context, insect);
}
