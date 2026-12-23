import type { Insect } from './simulation';

const TRAIL_CHUNKS = 4;
const BODY_COLOR = '#163300';
const TRAIL_COLOR = '#054d28';

function drawTrail(context: CanvasRenderingContext2D, insect: Insect) {
  const points = [...insect.trail, insect];
  const chunkSize = Math.ceil(points.length / TRAIL_CHUNKS);

  context.strokeStyle = TRAIL_COLOR;
  context.lineWidth = 2;
  context.lineCap = 'round';
  context.setLineDash(insect.dash);

  for (let start = 0; start < points.length - 1; start += chunkSize) {
    const chunk = points.slice(start, start + chunkSize + 1);
    context.globalAlpha = 0.45 * ((start + chunk.length) / points.length);
    // Anchors the dashes to the ground while the tail of the trail is trimmed.
    context.lineDashOffset = chunk[0].distance;
    context.beginPath();
    for (const { x, y } of chunk) context.lineTo(x, y);
    context.stroke();
  }

  context.setLineDash([]);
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
  drawTrail(context, insect);
  drawBody(context, insect);
}
