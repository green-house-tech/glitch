import { type RefObject, useEffect, useRef } from 'react';

import { drawInsect } from '@/features/insects/draw';

import {
  buttonFillColor,
  buttonTextColor,
  createSwarmInsects,
  SWARM_CROSS_MS,
  SWARM_HOLD_MS,
  SWARM_INSECT_COLOR,
  type SwarmInsect,
  type SwarmRect,
  type SwarmStepMode,
  stepSwarmInsects,
  swarmHasLeft,
  swarmRevealAmount,
} from './submit-swarm';

export type SubmitPhase =
  'idle' | 'swarming' | 'loading' | 'leaving' | 'success' | 'failed';

interface UseSubmitSwarmOptions {
  buttonRef: RefObject<HTMLButtonElement | null>;
  revealRef: RefObject<HTMLElement | null>;
  phase: SubmitPhase;
  onSwarmComplete: () => void;
  onLeaveComplete: () => void;
}

function applyReveal(reveal: HTMLElement | null, amount: number) {
  if (!reveal) return;
  const hidden = Math.max(0, (1 - amount) * 100);
  reveal.style.clipPath = `inset(0 ${hidden}% 0 0)`;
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

function fillForPhase(phase: SubmitPhase) {
  if (phase === 'success') return 1;
  return 0;
}

function clipToButton(context: CanvasRenderingContext2D, button: SwarmRect) {
  const radius = button.height / 2;
  context.beginPath();
  context.roundRect(button.x, button.y, button.width, button.height, radius);
  context.clip();
}

function modeForElapsed(elapsedMs: number): SwarmStepMode {
  if (elapsedMs < SWARM_CROSS_MS) return 'cross';
  return 'rest';
}

export function useSubmitSwarm({
  buttonRef,
  revealRef,
  phase,
  onSwarmComplete,
  onLeaveComplete,
}: UseSubmitSwarmOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const insectsRef = useRef<SwarmInsect[]>([]);
  const buttonRectRef = useRef<SwarmRect | null>(null);
  const swarmStartedAtRef = useRef<number | null>(null);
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
      if (phase === 'success') {
        insectsRef.current = [];
        context?.clearRect(0, 0, canvas?.width ?? 0, canvas?.height ?? 0);
      }
      if (phase === 'idle' || phase === 'failed') {
        insectsRef.current = [];
        swarmStartedAtRef.current = null;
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

    if (phase === 'idle' || phase === 'failed') {
      insectsRef.current = [];
      swarmStartedAtRef.current = null;
      context!.clearRect(0, 0, width, height);
      return;
    }

    if (phase === 'success') {
      insectsRef.current = [];
      context!.clearRect(0, 0, width, height);
      return;
    }

    if (phase === 'swarming' || insectsRef.current.length === 0) {
      insectsRef.current = createSwarmInsects(buttonRect);
      swarmStartedAtRef.current = performance.now();
    }

    if (phase === 'leaving') {
      applyReveal(
        revealRef.current,
        swarmRevealAmount(insectsRef.current, buttonRect),
      );
    }

    let frame = 0;
    let previousTime: number | null = null;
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
      onSwarmCompleteRef.current();
    }

    function finishLeave() {
      if (finished) return;
      finished = true;
      insectsRef.current = [];
      context!.clearRect(0, 0, width, height);
      onLeaveCompleteRef.current();
    }

    function animate(time: number) {
      const elapsed = previousTime === null ? 0 : (time - previousTime) / 1000;
      previousTime = time;
      const seconds = Math.min(elapsed, MAX_FRAME_SECONDS);
      const elapsedMs =
        swarmStartedAtRef.current === null
          ? 0
          : performance.now() - swarmStartedAtRef.current;
      const current = phaseRef.current;
      const insects = insectsRef.current;
      const rect = buttonRectRef.current ?? buttonRect;

      if (current === 'swarming' || current === 'loading') {
        const mode = modeForElapsed(elapsedMs);
        stepSwarmInsects(insects, rect, mode, seconds, Math.random, elapsedMs);
        if (current === 'swarming' && elapsedMs >= SWARM_HOLD_MS) {
          render();
          finishSwarm();
          return;
        }
      } else if (current === 'leaving') {
        stepSwarmInsects(insects, rect, 'leave', seconds);
        applyReveal(revealRef.current, swarmRevealAmount(insects, rect));
        if (swarmHasLeft(insects)) {
          applyReveal(revealRef.current, 1);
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
  }, [buttonRef, phase, revealRef]);

  const fill = fillForPhase(phase);
  const hideLabel = phase === 'swarming' || phase === 'loading';
  const revealing = phase === 'leaving';

  return {
    canvasRef,
    buttonBg: buttonFillColor(fill),
    buttonColor: buttonTextColor(fill),
    hideLabel,
    revealing,
    showSent: phase === 'success',
  };
}
