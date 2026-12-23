import { describe, expect, it } from 'vitest';

import {
  buttonFillColor,
  buttonTextColor,
  createSwarmInsects,
  isInsideButton,
  stepSwarmInsects,
  swarmFillAmount,
  swarmHasEntered,
  swarmHasLeft,
} from './submit-swarm';

const button = { x: 76, y: 76, width: 240, height: 48 };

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
  it('starts insects outside the button and walks them in', () => {
    const random = mulberry32(7);
    const insects = createSwarmInsects(button, 76, 8, random);

    expect(insects).toHaveLength(8);
    expect(
      insects.every((insect) => !isInsideButton(insect.x, insect.y, button)),
    ).toBe(true);

    for (let step = 0; step < 80; step += 1) {
      stepSwarmInsects(insects, button, 'enter', 0.05, random);
    }

    expect(swarmHasEntered(insects)).toBe(true);
    expect(swarmFillAmount(insects)).toBe(1);
  });

  it('walks insects back out of the button', () => {
    const random = mulberry32(11);
    const insects = createSwarmInsects(button, 76, 8, random);

    for (let step = 0; step < 80; step += 1) {
      stepSwarmInsects(insects, button, 'enter', 0.05, random);
    }

    for (let step = 0; step < 80; step += 1) {
      stepSwarmInsects(insects, button, 'leave', 0.05, random);
    }

    expect(swarmHasLeft(insects, button)).toBe(true);
    expect(swarmFillAmount(insects)).toBe(0);
  });

  it('shifts the button toward the page green as insects enter', () => {
    expect(buttonFillColor(0)).toBe('rgb(159 232 112)');
    expect(buttonFillColor(1)).toBe('rgb(13 31 0)');
    expect(buttonTextColor(0)).toBe('rgb(22 51 0)');
    expect(buttonTextColor(1)).toBe('rgb(226 246 213)');
  });
});
