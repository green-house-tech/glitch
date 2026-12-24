import { describe, expect, it } from 'vitest';

import {
  buttonFillColor,
  buttonTextColor,
  createSwarmInsects,
  isInsideButton,
  stepSwarmInsects,
  SWARM_CROSS_MS,
  SWARM_EXIT_MS,
  SWARM_INSECT_COLOR,
  SWARM_REST_MS,
  swarmCountFor,
  swarmHasArrived,
  swarmHasLeft,
  swarmHasOverlap,
  swarmRevealAmount,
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
  it('crosses to the right, rests in place, then leaves through the right', () => {
    const random = mulberry32(7);
    const count = swarmCountFor(button);
    const insects = createSwarmInsects(button, count, random);
    const startMaxX = Math.max(...insects.map((insect) => insect.x));

    expect(insects).toHaveLength(count);
    expect(count).toBeGreaterThan(26);
    expect(count).toBeLessThan(80);
    expect(
      insects.every((insect) => isInsideButton(insect.x, insect.y, button)),
    ).toBe(true);
    expect(insects.every((insect) => insect.x < button.width / 2)).toBe(true);
    expect(swarmHasOverlap(insects)).toBe(false);
    expect(SWARM_INSECT_COLOR).toBe('#0D1F00');
    expect(SWARM_CROSS_MS).toBe(2000);
    expect(SWARM_REST_MS).toBe(1000);
    expect(SWARM_EXIT_MS).toBe(2000);

    const crossSteps = Math.round(SWARM_CROSS_MS / 50);
    for (let step = 0; step < crossSteps; step += 1) {
      stepSwarmInsects(insects, button, 'cross', 0.05, random, step * 50);
      expect(swarmHasOverlap(insects)).toBe(false);
    }

    expect(Math.max(...insects.map((insect) => insect.x))).toBeGreaterThan(
      startMaxX,
    );
    expect(Math.max(...insects.map((insect) => insect.x))).toBeGreaterThan(
      button.width * 0.7,
    );
    expect(Math.min(...insects.map((insect) => insect.x))).toBeLessThan(
      button.width * 0.3,
    );
    expect(swarmHasArrived(insects)).toBe(true);
    expect(swarmHasOverlap(insects)).toBe(false);
    expect(insects.every((insect) => insect.spawned && insect.settled)).toBe(
      true,
    );
    expect(
      insects.filter((insect) => insect.x < button.width * 0.33).length,
    ).toBeGreaterThan(count * 0.15);
    expect(
      insects.filter(
        (insect) =>
          insect.x >= button.width * 0.33 && insect.x < button.width * 0.66,
      ).length,
    ).toBeGreaterThan(count * 0.15);
    expect(
      insects.filter((insect) => insect.x >= button.width * 0.66).length,
    ).toBeGreaterThan(count * 0.15);

    const restX = insects.map((insect) => insect.x);
    const restY = insects.map((insect) => insect.y);
    const restDistance = insects.map((insect) => insect.distance);
    const restSteps = Math.round(SWARM_REST_MS / 50);

    for (let step = 0; step < restSteps; step += 1) {
      stepSwarmInsects(insects, button, 'rest', 0.05, random);
      expect(swarmHasOverlap(insects)).toBe(false);
    }

    insects.forEach((insect, index) => {
      expect(insect.x).toBe(restX[index]);
      expect(insect.y).toBe(restY[index]);
      expect(insect.distance).toBeGreaterThan(restDistance[index]);
    });

    const exitSteps = Math.round(SWARM_EXIT_MS / 50) + 8;
    for (let step = 0; step < exitSteps; step += 1) {
      const before = insects
        .filter((insect) => !insect.gone)
        .map((insect) => insect.x);
      stepSwarmInsects(insects, button, 'leave', 0.05, random);
      insects.forEach((insect) => {
        if (insect.gone) return;
        expect(insect.x).toBeGreaterThanOrEqual(Math.min(...before) - 0.01);
      });
    }

    expect(swarmHasLeft(insects)).toBe(true);
  });

  it('lets insects leave without staying visible inside', () => {
    const random = mulberry32(11);
    const insects = createSwarmInsects(button, 12, random);

    for (let step = 0; step < 40; step += 1) {
      stepSwarmInsects(insects, button, 'cross', 0.05, random, step * 50);
    }

    for (let step = 0; step < 50; step += 1) {
      stepSwarmInsects(insects, button, 'leave', 0.05, random);
    }

    expect(swarmHasLeft(insects)).toBe(true);
  });

  it('reveals more of the result as insects leave through the right', () => {
    const random = mulberry32(11);
    const insects = createSwarmInsects(button, swarmCountFor(button), random);

    for (let step = 0; step < 40; step += 1) {
      stepSwarmInsects(insects, button, 'cross', 0.05, random, step * 50);
    }

    const startReveal = swarmRevealAmount(insects, button);
    expect(startReveal).toBeLessThan(0.2);

    for (let step = 0; step < 20; step += 1) {
      stepSwarmInsects(insects, button, 'leave', 0.05, random);
    }

    const midReveal = swarmRevealAmount(insects, button);
    expect(midReveal).toBeGreaterThan(startReveal);
    expect(midReveal).toBeLessThan(1);

    for (let step = 0; step < 30; step += 1) {
      stepSwarmInsects(insects, button, 'leave', 0.05, random);
    }

    expect(swarmHasLeft(insects)).toBe(true);
    expect(swarmRevealAmount(insects, button)).toBe(1);
  });

  it('shifts the button toward the page green and uses white text when filled', () => {
    expect(buttonFillColor(0)).toBe('rgb(159 232 112)');
    expect(buttonFillColor(1)).toBe('rgb(13 31 0)');
    expect(buttonTextColor(0)).toBe('rgb(22 51 0)');
    expect(buttonTextColor(1)).toBe('rgb(255 255 255)');
  });
});
