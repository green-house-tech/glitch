import { describe, expect, it } from 'vitest';

import {
  buttonFillColor,
  buttonTextColor,
  createSwarmInsects,
  isInsideButton,
  stepSwarmInsects,
  SWARM_INSECT_COLOR,
  swarmFillAmount,
  swarmHasFilled,
  swarmCountFor,
  swarmHasLeft,
  swarmHasOverlap,
} from './submit-swarm';

const button = { x: 0, y: 0, width: 240, height: 48 };

function mulberry32(seed: number) {
  let value = seed;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('submit swarm', () => {
  it('starts on the left and fills the button toward the right', () => {
    const random = mulberry32(7);
    const count = swarmCountFor(button);
    const insects = createSwarmInsects(button, count, random);

    expect(insects).toHaveLength(count);
    expect(count).toBeGreaterThan(26);
    expect(
      insects.every((insect) => isInsideButton(insect.x, insect.y, button)),
    ).toBe(true);
    expect(insects.every((insect) => insect.x < button.width / 2)).toBe(true);
    expect(swarmHasOverlap(insects)).toBe(false);
    expect(SWARM_INSECT_COLOR).toBe('#0D1F00');
    expect(swarmHasFilled(insects, button)).toBe(false);
    expect(swarmFillAmount(insects, button)).toBeLessThan(0.98);

    for (let step = 0; step < 16; step += 1) {
      stepSwarmInsects(insects, button, 'fill', 0.05, random, step * 50);
      expect(swarmHasOverlap(insects)).toBe(false);
    }

    const midXs = insects
      .filter((insect) => insect.spawned)
      .map((insect) => insect.x);
    expect(Math.max(...midXs)).toBeGreaterThan(button.width / 3);

    let filledAt = -1;
    for (let step = 16; step < 120; step += 1) {
      stepSwarmInsects(insects, button, 'fill', 0.05, random, step * 50);
      expect(swarmHasOverlap(insects)).toBe(false);
      if (filledAt < 0 && swarmHasFilled(insects, button)) filledAt = step;
    }

    expect(filledAt).toBeGreaterThan(16);
    expect(
      insects.every((insect) => isInsideButton(insect.x, insect.y, button)),
    ).toBe(true);
    expect(Math.max(...insects.map((insect) => insect.x))).toBeGreaterThan(
      button.width * 0.7,
    );
    expect(insects.some((insect) => insect.settled)).toBe(true);

    const stopped = insects.filter((insect) => insect.settled);
    expect(stopped.length).toBeGreaterThan(0);
    const stoppedDistance = stopped.map((insect) => insect.distance);

    for (let step = 0; step < 12; step += 1) {
      stepSwarmInsects(insects, button, 'fill', 0.05, random, 6000 + step * 50);
      expect(swarmHasOverlap(insects)).toBe(false);
    }

    const stoppedX = stopped.map((insect) => insect.x);
    stopped.forEach((insect, index) => {
      expect(insect.heading).toBeGreaterThan(-0.5);
      expect(insect.distance).toBeGreaterThan(stoppedDistance[index]);
      expect(insect.x).toBeGreaterThan(button.width * 0.55);
      expect(insect.x).toBe(stoppedX[index]);
    });

    const held = createSwarmInsects(button, count, mulberry32(7));
    const heldRandom = mulberry32(7);
    let heldFilled = false;
    for (let step = 0; step < 80; step += 1) {
      stepSwarmInsects(held, button, 'fill', 0.05, heldRandom, step * 50);
      if (!swarmHasFilled(held, button)) continue;
      heldFilled = true;
      break;
    }
    expect(heldFilled).toBe(true);
    const heldMinX = Math.min(...held.map((insect) => insect.x));

    for (let step = 0; step < 20; step += 1) {
      stepSwarmInsects(
        held,
        button,
        'hold',
        0.05,
        heldRandom,
        4000 + step * 50,
      );
      expect(swarmHasOverlap(held)).toBe(false);
    }

    expect(Math.min(...held.map((insect) => insect.x))).toBeGreaterThan(
      heldMinX - 1,
    );
    expect(swarmHasFilled(held, button)).toBe(true);
  });

  it('lets insects leave without staying visible inside', () => {
    const random = mulberry32(11);
    const insects = createSwarmInsects(button, 12, random);

    for (let step = 0; step < 40; step += 1) {
      stepSwarmInsects(insects, button, 'fill', 0.05, random, step * 50);
    }

    for (let step = 0; step < 80; step += 1) {
      stepSwarmInsects(insects, button, 'leave', 0.05, random);
    }

    expect(swarmHasLeft(insects)).toBe(true);
    expect(swarmFillAmount(insects, button)).toBe(0);
  });

  it('shifts the button toward the page green and uses white text when filled', () => {
    expect(buttonFillColor(0)).toBe('rgb(159 232 112)');
    expect(buttonFillColor(1)).toBe('rgb(13 31 0)');
    expect(buttonTextColor(0)).toBe('rgb(22 51 0)');
    expect(buttonTextColor(1)).toBe('rgb(255 255 255)');
  });
});
