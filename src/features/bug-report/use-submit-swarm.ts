import { type RefObject, useEffect, useRef, useState } from 'react';

import { drawInsect } from '@/features/insects/draw';

import {
  buttonFillColor,
  buttonTextColor,
  createSwarmInsects,
  SWARM_IN_MS,
  SWARM_INSECT_COLOR,
  SWARM_MIN_MS,
  SWARM_OUT_MS,
  type SwarmInsect,
  type SwarmRect,
  stepSwarmInsects,
  swarmFillAmount,
  swarmHasFilled,
  swarmHasLeft,
} from './submit-swarm';

export type SubmitPhase =
  'idle' | 'swarming' | 'loading' | 'leaving' | 'success' | 'failed';

interface UseSubmitSwarmOptions {
  buttonRef: RefObject<HTMLButtonElement | null>;
  phase: SubmitPhase;
  onSwarmComplete: () => void;
  onLeaveComplete: () => void;
}

const MAX_FRAME_SECONDS = 0.05;
const FILL_DARKEN_CAP = 0.38;

function readButtonRect(
  button: HTMLButtonElement,
  canvas: HTMLCanvasElement,
): SwarmRect {
  const buttonBox = button.getBoundingClientRect();
  const canvasBox = canvas.getBoundingClientRect();

  return {
    x: buttonBox.left - canvasBox.left,
    y: buttonBox.top - canvasBox.top,
    width: buttonBox.width,
    height: buttonBox.height,
  };
}

function fillForPhase(phase: SubmitPhase, animatedFill: number) {
  if (phase === 'idle' || phase === 'failed') return 0;
  if (phase === 'success') return 1;
  if (phase === 'loading') return FILL_DARKEN_CAP;
  return animatedFill;
}

function clipToButton(context: CanvasRenderingContext2D, button: SwarmRect) {
  const radius = button.height / 2;
  context.beginPath();
  context.roundRect(button.x, button.y, button.width, button.height, radius);
  context.clip();
}

export function useSubmitSwarm({
  buttonRef,
  phase,
  onSwarmComplete,
  onLeaveComplete,
}: UseSubmitSwarmOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const insectsRef = useRef<SwarmInsect[]>([]);
  const buttonRectRef = useRef<SwarmRect | null>(null);
  const [animatedFill, setAnimatedFill] = useState(0);
  const phaseRef = useRef(phase);
  const onSwarmCompleteRef = useRef(onSwarmComplete);
  const onLeaveCompleteRef = useRef(onLeaveComplete);

  useEffect(() => {
    phaseRef.current = phase;
    onSwarmCompleteRef.current = onSwarmComplete;
    onLeaveCompleteRef.current = onLeaveComplete;
  }, [phase, onSwarmComplete, onLeaveComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    const context = canvas?.getContext('2d');
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const canAnimate = Boolean(canvas && button && context) && !reducedMotion;

    if (!canAnimate) {
      if (phase === 'swarming') onSwarmCompleteRef.current();
      if (phase === 'leaving') onLeaveCompleteRef.current();
      if (phase === 'success' || phase === 'idle' || phase === 'failed') {
        context?.clearRect(0, 0, canvas?.width ?? 0, canvas?.height ?? 0);
      }
      return;
    }

    const ratio = window.devicePixelRatio || 1;
    const width = button!.clientWidth;
    const height = button!.clientHeight;
    canvas!.style.width = `${width}px`;
    canvas!.style.height = `${height}px`;
    canvas!.width = width * ratio;
    canvas!.height = height * ratio;
    context!.setTransform(ratio, 0, 0, ratio, 0, 0);

    const buttonRect = readButtonRect(button!, canvas!);
    buttonRectRef.current = buttonRect;

    if (phase === 'idle' || phase === 'failed' || phase === 'success') {
      insectsRef.current = [];
      context!.clearRect(0, 0, width, height);
      return;
    }

    if (phase === 'swarming' || insectsRef.current.length === 0) {
      insectsRef.current = createSwarmInsects(buttonRect);
    }

    let frame = 0;
    let previousTime: number | null = null;
    let elapsedMs = 0;
    const startedAt = performance.now();
    let finished = false;

    function render() {
      context!.clearRect(0, 0, width, height);
      context!.save();
      clipToButton(context!, buttonRectRef.current ?? buttonRect);
      insectsRef.current.forEach((insect) => {
        if (insect.gone || !insect.spawned) return;
        drawInsect(
          context!,
          {
            ...insect,
            progress: 0,
            direction: 1,
            trailIndex: 0,
          },
          SWARM_INSECT_COLOR,
        );
      });
      context!.restore();
    }

    function finishSwarm() {
      if (finished) return;
      finished = true;
      setAnimatedFill(FILL_DARKEN_CAP);
      onSwarmCompleteRef.current();
    }

    function finishLeave() {
      if (finished) return;
      finished = true;
      insectsRef.current = [];
      setAnimatedFill(0);
      context!.clearRect(0, 0, width, height);
      onLeaveCompleteRef.current();
    }

    function animate(time: number) {
      const elapsed = previousTime === null ? 0 : (time - previousTime) / 1000;
      previousTime = time;
      const seconds = Math.min(elapsed, MAX_FRAME_SECONDS);
      elapsedMs = performance.now() - startedAt;
      const current = phaseRef.current;
      const insects = insectsRef.current;
      const rect = buttonRectRef.current ?? buttonRect;

      if (current === 'swarming') {
        stepSwarmInsects(
          insects,
          rect,
          'fill',
          seconds,
          Math.random,
          elapsedMs,
        );
        setAnimatedFill(
          Math.min(FILL_DARKEN_CAP, swarmFillAmount(insects, rect)),
        );
        const filled = swarmHasFilled(insects, rect);
        const waited = elapsedMs >= SWARM_MIN_MS;
        if ((filled && waited) || elapsedMs >= SWARM_IN_MS) {
          render();
          finishSwarm();
          return;
        }
      } else if (current === 'loading') {
        stepSwarmInsects(
          insects,
          rect,
          'fill',
          seconds,
          Math.random,
          Math.max(elapsedMs, 2200),
        );
      } else if (current === 'leaving') {
        stepSwarmInsects(insects, rect, 'leave', seconds);
        setAnimatedFill(
          Math.min(FILL_DARKEN_CAP, swarmFillAmount(insects, rect)),
        );
        if (swarmHasLeft(insects) || elapsedMs >= SWARM_OUT_MS) {
          finishLeave();
          return;
        }
      }

      render();
      frame = requestAnimationFrame(animate);
    }

    render();
    frame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [buttonRef, phase]);

  const fill = fillForPhase(phase, animatedFill);

  return {
    canvasRef,
    buttonBg: buttonFillColor(fill),
    buttonColor: buttonTextColor(fill),
  };
}
