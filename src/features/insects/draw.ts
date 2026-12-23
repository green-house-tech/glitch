import type { Insect, Trail } from './simulation';

const BODY_COLOR = '#9FE870';
const TRAIL_COLOR = '#CDFFAD';

export function drawTrails(context: CanvasRenderingContext2D, trails: Trail[]) {
  context.lineWidth = 2;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = TRAIL_COLOR;

  trails.forEach((trail) => {
    if (trail.points.length < 2) return;

    context.globalAlpha = 0.55;
    context.setLineDash(trail.dash);
    context.beginPath();
    context.moveTo(trail.points[0].x, trail.points[0].y);
    for (const { x, y } of trail.points.slice(1)) context.lineTo(x, y);
    context.stroke();
  });

  context.setLineDash([]);
  context.globalAlpha = 1;
}

function drawBody(context: CanvasRenderingContext2D, insect: Insect) {
  const { x, y, heading, size, distance } = insect;

  context.save();
  context.translate(x, y);
  context.rotate(heading);
  context.globalAlpha = 0.7;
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
