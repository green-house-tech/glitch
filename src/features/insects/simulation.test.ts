import { describe, expect, it } from 'vitest';

import {
  createInsect,
  createTrail,
  createTrails,
  getInsectCount,
  isInCenterFormZone,
  pointOnTrail,
  stepInsect,
} from './simulation';

const bounds = { width: 1280, height: 800 };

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

describe('insect trails', () => {
  it('keeps the insect count in the requested range', () => {
    expect(getInsectCount(bounds)).toBeGreaterThanOrEqual(8);
    expect(getInsectCount(bounds)).toBeLessThanOrEqual(14);
  });

  it('builds winding trails instead of a grid', () => {
    const random = mulberry32(7);
    const trails = createTrails(bounds, 10, random);

    expect(trails).toHaveLength(10);
    trails.forEach((trail) => {
      expect(trail.points.length).toBeGreaterThan(20);
      expect(trail.length).toBeGreaterThan(200);

      const headings = trail.points.slice(1).map((point, index) => {
        const previous = trail.points[index];
        return Math.atan2(point.y - previous.y, point.x - previous.x);
      });
      const uniqueHeadings = new Set(
        headings.map((heading) => heading.toFixed(2)),
      );
      expect(uniqueHeadings.size).toBeGreaterThan(8);
    });
  });

  it('places insects on their trail and keeps them there', () => {
    const random = mulberry32(11);
    const trail = createTrail(bounds, 0, random);
    const insect = createInsect(trail, 0, bounds, random);
    const start = pointOnTrail(trail, insect.progress);

    expect(insect.x).toBeCloseTo(start.x);
    expect(insect.y).toBeCloseTo(start.y);
    expect(isInCenterFormZone(insect.x, insect.y, bounds)).toBe(false);
    expect(insect.speed).toBeGreaterThanOrEqual(4);
    expect(insect.speed).toBeLessThanOrEqual(8);

    for (let i = 0; i < 80; i += 1) stepInsect(insect, trail, 0.05);

    const current = pointOnTrail(trail, insect.progress);
    expect(insect.x).toBeCloseTo(current.x);
    expect(insect.y).toBeCloseTo(current.y);
    expect(insect.progress).toBeGreaterThanOrEqual(0);
    expect(insect.progress).toBeLessThanOrEqual(trail.length);
  });
});
