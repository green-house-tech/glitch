import { describe, expect, it } from 'vitest';

import {
  buttonFillColor,
  buttonTextColor,
  createSwarmInsects,
  isInsideButton,
  stepSwarmInsects,
  swarmFillAmount,
  swarmHasLeft,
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
  it('starts insects inside the button and keeps them there', () => {
    const random = mulberry32(7);
    const insects = createSwarmInsects(button, 8, random);

    expect(insects).toHaveLength(8);
    expect(
      insects.every((insect) => isInsideButton(insect.x, insect.y, button)),
    ).toBe(true);

    for (let step = 0; step < 80; step += 1) {
      stepSwarmInsects(insects, button, 'wander', 0.05, random);
    }

    expect(
      insects.every((insect) => isInsideButton(insect.x, insect.y, button)),
    ).toBe(true);
    expect(swarmFillAmount(insects)).toBe(1);
  });

  it('lets insects leave without staying visible inside', () => {
    const random = mulberry32(11);
    const insects = createSwarmInsects(button, 8, random);

    for (let step = 0; step < 80; step += 1) {
      stepSwarmInsects(insects, button, 'leave', 0.05, random);
    }

    expect(swarmHasLeft(insects)).toBe(true);
    expect(swarmFillAmount(insects)).toBe(0);
  });

  it('shifts the button toward the page green as insects enter', () => {
    expect(buttonFillColor(0)).toBe('rgb(159 232 112)');
    expect(buttonFillColor(1)).toBe('rgb(13 31 0)');
    expect(buttonTextColor(0)).toBe('rgb(22 51 0)');
    expect(buttonTextColor(1)).toBe('rgb(226 246 213)');
  });
});
