import { type RefObject, useEffect, useRef, useState } from 'react';

import { drawInsect } from '@/features/insects/draw';

import {
  buttonFillColor,
  buttonTextColor,
  createSwarmInsects,
  SWARM_FADE_MS,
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

type SwarmStepMode = 'fill' | 'hold';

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
  if (phase === 'loading') return Math.max(animatedFill, FILL_DARKEN_CAP);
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
  const swarmStartedAtRef = useRef<number | null>(null);
  const filledRef = useRef(false);
  const fillRef = useRef(0);
  const [animatedFill, setAnimatedFill] = useState(0);
  const [fadeDone, setFadeDone] = useState(false);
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
        fillRef.current = 1;
        context?.clearRect(0, 0, canvas?.width ?? 0, canvas?.height ?? 0);
        const frame = requestAnimationFrame(() => {
          setAnimatedFill(1);
          setFadeDone(true);
        });
        return () => cancelAnimationFrame(frame);
      }
      if (phase === 'idle' || phase === 'failed') {
        insectsRef.current = [];
        swarmStartedAtRef.current = null;
        filledRef.current = false;
        fillRef.current = 0;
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
      filledRef.current = false;
      fillRef.current = 0;
      context!.clearRect(0, 0, width, height);
      return;
    }

    if (phase === 'success' && insectsRef.current.length === 0) {
      fillRef.current = 1;
      context!.clearRect(0, 0, width, height);
      const frame = requestAnimationFrame(() => {
        setAnimatedFill(1);
        setFadeDone(true);
      });
      return () => cancelAnimationFrame(frame);
    }

    if (phase === 'swarming' || insectsRef.current.length === 0) {
      insectsRef.current = createSwarmInsects(buttonRect);
      swarmStartedAtRef.current = performance.now();
      filledRef.current = false;
    }

    let frame = 0;
    let previousTime: number | null = null;
    let elapsedMs = 0;
    let phaseElapsedMs = 0;
    let fadeMs = 0;
    const phaseStartedAt = performance.now();
    const fadeFrom = fillRef.current;
    let finished = false;

    function render(alpha = 0.95) {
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
          alpha,
        );
      });
      context!.restore();
    }

    function finishSwarm() {
      if (finished) return;
      finished = true;
      fillRef.current = FILL_DARKEN_CAP;
      setAnimatedFill(FILL_DARKEN_CAP);
      onSwarmCompleteRef.current();
    }

    function finishLeave() {
      if (finished) return;
      finished = true;
      insectsRef.current = [];
      fillRef.current = 0;
      setAnimatedFill(0);
      context!.clearRect(0, 0, width, height);
      onLeaveCompleteRef.current();
    }

    function animate(time: number) {
      const elapsed = previousTime === null ? 0 : (time - previousTime) / 1000;
      previousTime = time;
      const seconds = Math.min(elapsed, MAX_FRAME_SECONDS);
      elapsedMs =
        swarmStartedAtRef.current === null
          ? 0
          : performance.now() - swarmStartedAtRef.current;
      phaseElapsedMs = performance.now() - phaseStartedAt;
      const current = phaseRef.current;
      const insects = insectsRef.current;
      const rect = buttonRectRef.current ?? buttonRect;

      if (current === 'swarming') {
        const mode: SwarmStepMode = filledRef.current ? 'hold' : 'fill';
        stepSwarmInsects(insects, rect, mode, seconds, Math.random, elapsedMs);
        const nextFill = Math.min(
          FILL_DARKEN_CAP,
          swarmFillAmount(insects, rect),
        );
        fillRef.current = nextFill;
        setAnimatedFill(nextFill);
        const filled = filledRef.current || swarmHasFilled(insects, rect);
        const waited = elapsedMs >= SWARM_MIN_MS;
        if (filled) filledRef.current = true;
        if (filled && waited) {
          render();
          finishSwarm();
          return;
        }
      } else if (current === 'loading') {
        const mode: SwarmStepMode = filledRef.current ? 'hold' : 'fill';
        stepSwarmInsects(insects, rect, mode, seconds, Math.random, elapsedMs);
        if (!filledRef.current && swarmHasFilled(insects, rect)) {
          filledRef.current = true;
        }
      } else if (current === 'leaving') {
        stepSwarmInsects(insects, rect, 'leave', seconds);
        const nextFill = Math.min(
          FILL_DARKEN_CAP,
          swarmFillAmount(insects, rect),
        );
        fillRef.current = nextFill;
        setAnimatedFill(nextFill);
        if (swarmHasLeft(insects) || phaseElapsedMs >= SWARM_OUT_MS) {
          finishLeave();
          return;
        }
      } else if (current === 'success') {
        fadeMs += seconds * 1000;
        stepSwarmInsects(
          insects,
          rect,
          filledRef.current ? 'hold' : 'fill',
          seconds,
          Math.random,
          elapsedMs,
        );
        const amount = Math.min(1, fadeMs / SWARM_FADE_MS);
        const nextFill = fadeFrom + (1 - fadeFrom) * amount;
        fillRef.current = nextFill;
        setAnimatedFill(nextFill);
        render(0.95 * (1 - amount));
        if (amount >= 1) {
          insectsRef.current = [];
          fillRef.current = 1;
          setAnimatedFill(1);
          setFadeDone(true);
          context!.clearRect(0, 0, width, height);
          return;
        }
        frame = requestAnimationFrame(animate);
        return;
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

  const fill =
    phase === 'success' && fadeDone ? 1 : fillForPhase(phase, animatedFill);

  return {
    canvasRef,
    buttonBg: buttonFillColor(fill),
    buttonColor: buttonTextColor(fill),
    showSent: phase === 'success' && fadeDone,
  };
}
