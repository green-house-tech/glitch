import { describe, expect, it } from 'vitest';

import {
  createGrid,
  createInsect,
  createTrail,
  createTrails,
  getInsectCount,
  isInCenterFormZone,
  isInLogoZone,
  pointOnTrail,
  segmentHitsRect,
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

function isRightAngleOrDiagonal(dx: number, dy: number) {
  const axisAligned = Math.abs(dx) < 0.01 || Math.abs(dy) < 0.01;
  const diagonal = Math.abs(Math.abs(dx) - Math.abs(dy)) < 0.5;
  return axisAligned || diagonal;
}

describe('insect trails', () => {
  it('keeps the insect count in the requested range', () => {
    expect(getInsectCount(bounds)).toBeGreaterThanOrEqual(3);
    expect(getInsectCount(bounds)).toBeLessThanOrEqual(5);
    expect(getInsectCount({ width: 1920, height: 1080 })).toBeLessThanOrEqual(
      5,
    );
  });

  it('builds a right-angle grid with optional diagonals', () => {
    const grid = createGrid(bounds);

    expect(grid.xs.length).toBeGreaterThan(4);
    expect(grid.ys.length).toBeGreaterThan(4);
    expect(grid.diagonals.length).toBeGreaterThan(0);

    grid.diagonals.forEach((diagonal) => {
      expect(
        isRightAngleOrDiagonal(
          diagonal.to.x - diagonal.from.x,
          diagonal.to.y - diagonal.from.y,
        ),
      ).toBe(true);
      expect(
        isInLogoZone(diagonal.from.x, diagonal.from.y, bounds) ||
          isInLogoZone(diagonal.to.x, diagonal.to.y, bounds),
      ).toBe(false);
    });
  });

  it('keeps insect routes on right-angle or diagonal segments', () => {
    const random = mulberry32(7);
    const grid = createGrid(bounds);
    const trails = createTrails(grid, bounds, 10, random);

    expect(trails).toHaveLength(10);
    trails.forEach((trail) => {
      expect(trail.points.length).toBeGreaterThan(10);
      expect(trail.length).toBeGreaterThan(200);

      trail.points.forEach((point) => {
        expect(isInCenterFormZone(point.x, point.y, bounds)).toBe(false);
        expect(isInLogoZone(point.x, point.y, bounds)).toBe(false);
      });

      trail.points.slice(1).forEach((point, index) => {
        const previous = trail.points[index];
        expect(
          isRightAngleOrDiagonal(point.x - previous.x, point.y - previous.y),
        ).toBe(true);
        expect(segmentHitsRect(previous, point, grid.logoZone)).toBe(false);
      });
    });
  });

  it('places insects on their trail and keeps them there', () => {
    const random = mulberry32(11);
    const grid = createGrid(bounds);
    const trail = createTrail(grid, bounds, 0, random);
    const insect = createInsect(trail, 0, bounds, random);
    const start = pointOnTrail(trail, insect.progress);

    expect(insect.x).toBeCloseTo(start.x);
    expect(insect.y).toBeCloseTo(start.y);
    expect(isInCenterFormZone(insect.x, insect.y, bounds)).toBe(false);
    expect(isInLogoZone(insect.x, insect.y, bounds)).toBe(false);
    expect(insect.speed).toBeGreaterThanOrEqual(4);
    expect(insect.speed).toBeLessThanOrEqual(8);

    for (let i = 0; i < 80; i += 1) {
      stepInsect(insect, trail, 0.05);
      expect(isInCenterFormZone(insect.x, insect.y, bounds)).toBe(false);
      expect(isInLogoZone(insect.x, insect.y, bounds)).toBe(false);
    }

    const current = pointOnTrail(trail, insect.progress);
    expect(insect.x).toBeCloseTo(current.x);
    expect(insect.y).toBeCloseTo(current.y);
    expect(insect.progress).toBeGreaterThanOrEqual(0);
    expect(insect.progress).toBeLessThanOrEqual(trail.length);
  });
});
