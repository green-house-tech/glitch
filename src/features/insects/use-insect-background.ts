import { useEffect, useRef } from 'react';

import { drawGrid, drawInsect } from './draw';
import {
  createGrid,
  createInsect,
  createTrails,
  getInsectCount,
  type Grid,
  type Insect,
  stepInsect,
  type Trail,
} from './simulation';

const MAX_FRAME_SECONDS = 0.05;

export function useInsectBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const bounds = { width: 0, height: 0 };
    let grid: Grid = {
      xs: [],
      ys: [],
      diagonals: [],
      logoZone: { left: 0, top: 0, right: 0, bottom: 0 },
    };
    let trails: Trail[] = [];
    let insects: Insect[] = [];
    let frame = 0;
    let previousTime: number | null = null;

    function render() {
      context!.clearRect(0, 0, bounds.width, bounds.height);
      drawGrid(context!, grid);
      insects.forEach((insect) => drawInsect(context!, insect));
    }

    function step(seconds: number) {
      insects.forEach((insect) => {
        const trail = trails[insect.trailIndex];
        if (trail) stepInsect(insect, trail, seconds);
      });
    }

    function animate(time: number) {
      const elapsed = previousTime === null ? 0 : (time - previousTime) / 1000;
      previousTime = time;
      step(Math.min(elapsed, MAX_FRAME_SECONDS));
      render();
      frame = requestAnimationFrame(animate);
    }

    function start() {
      cancelAnimationFrame(frame);
      previousTime = null;
      if (reducedMotion.matches) render();
      else frame = requestAnimationFrame(animate);
    }

    function resize() {
      const ratio = window.devicePixelRatio || 1;
      bounds.width = canvas!.clientWidth;
      bounds.height = canvas!.clientHeight;
      canvas!.width = bounds.width * ratio;
      canvas!.height = bounds.height * ratio;
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);

      const count = getInsectCount(bounds);
      grid = createGrid(bounds);
      trails = createTrails(grid, bounds, count);
      insects = trails.map((trail, index) =>
        createInsect(trail, index, bounds),
      );
      render();
    }

    resize();
    start();
    window.addEventListener('resize', resize);
    reducedMotion.addEventListener('change', start);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      reducedMotion.removeEventListener('change', start);
    };
  }, []);

  return canvasRef;
}
