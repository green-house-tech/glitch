import { useEffect, useRef } from 'react';

import { drawInsect } from './draw';
import {
  createInsect,
  getInsectCount,
  type Insect,
  stepInsect,
} from './simulation';

const MAX_FRAME_SECONDS = 0.05;
const WARM_UP_STEPS = 200;

export function useInsectBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const bounds = { width: 0, height: 0 };
    let insects: Insect[] = [];
    let frame = 0;
    let previousTime: number | null = null;

    function render() {
      context!.clearRect(0, 0, bounds.width, bounds.height);
      insects.forEach((insect) => drawInsect(context!, insect));
    }

    function step(seconds: number) {
      insects.forEach((insect) => stepInsect(insect, bounds, seconds));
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
      insects = insects.slice(0, count);
      const missing = Array.from({ length: count - insects.length }, (_, i) =>
        createInsect(bounds, insects.length + i),
      );
      // Gives new insects a trail already, also visible with reduced motion.
      for (let i = 0; i < WARM_UP_STEPS; i += 1) {
        missing.forEach((insect) =>
          stepInsect(insect, bounds, MAX_FRAME_SECONDS),
        );
      }
      insects.push(...missing);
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
