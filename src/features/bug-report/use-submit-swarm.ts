import { type RefObject, useEffect, useRef, useState } from 'react';

import { drawInsect } from '@/features/insects/draw';

import {
  buttonFillColor,
  buttonTextColor,
  createSwarmInsects,
  SWARM_IN_MS,
  SWARM_OUT_MS,
  SWARM_PAD,
  type SwarmInsect,
  type SwarmRect,
  stepSwarmInsects,
  swarmFillAmount,
  swarmHasEntered,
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

function placeInside(insects: SwarmInsect[]) {
  insects.forEach((insect) => {
    insect.x = insect.targetX;
    insect.y = insect.targetY;
    insect.inside = true;
  });
}

function fillForPhase(phase: SubmitPhase, animatedFill: number) {
  if (phase === 'idle' || phase === 'failed') return 0;
  if (phase === 'success' || phase === 'loading') return 1;
  return animatedFill;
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
    const width = button!.clientWidth + SWARM_PAD * 2;
    const height = button!.clientHeight + SWARM_PAD * 2;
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
      if (phase === 'loading' || phase === 'leaving') {
        placeInside(insectsRef.current);
      }
    }

    let frame = 0;
    let previousTime: number | null = null;
    let elapsedMs = 0;
    let finished = false;

    function render() {
      context!.clearRect(0, 0, width, height);
      insectsRef.current.forEach((insect) => {
        drawInsect(context!, {
          ...insect,
          progress: 0,
          direction: 1,
          trailIndex: 0,
        });
      });
    }

    function finishSwarm() {
      if (finished) return;
      finished = true;
      placeInside(insectsRef.current);
      setAnimatedFill(1);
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
      elapsedMs += seconds * 1000;
      const current = phaseRef.current;
      const insects = insectsRef.current;
      const rect = buttonRectRef.current ?? buttonRect;

      if (current === 'swarming') {
        stepSwarmInsects(insects, rect, 'enter', seconds);
        setAnimatedFill(swarmFillAmount(insects));
        if (swarmHasEntered(insects) || elapsedMs >= SWARM_IN_MS) {
          render();
          finishSwarm();
          return;
        }
      } else if (current === 'loading') {
        stepSwarmInsects(insects, rect, 'wander', seconds);
      } else if (current === 'leaving') {
        stepSwarmInsects(insects, rect, 'leave', seconds);
        setAnimatedFill(swarmFillAmount(insects));
        if (swarmHasLeft(insects, rect) || elapsedMs >= SWARM_OUT_MS) {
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
