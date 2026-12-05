import { describe, expect, test } from "bun:test";
import { captionOpacity, chapterStop, chapterTrack, panelPose } from "../src/components/landing/motion";

const COUNT = 6;

describe("Landing story motion", () => {
  test("each chapter holds still long enough to read, then moves on", () => {
    for (let index = 0; index < COUNT; index++) {
      // The first 60% of a chapter's share of the scroll does not move the track.
      expect(chapterTrack((index + 0.1) / COUNT, COUNT)).toBe(index);
      expect(chapterTrack((index + 0.6) / COUNT, COUNT)).toBe(index);
      expect(chapterTrack(chapterStop(index, COUNT), COUNT)).toBe(index);
    }
  });

  test("the track is continuous, never runs backwards, and stays in range", () => {
    let previous = 0;
    for (let i = -20; i <= 1020; i++) {
      const position = chapterTrack(i / 1000, COUNT);
      expect(position).toBeGreaterThanOrEqual(previous);
      expect(position - previous).toBeLessThan(0.05);
      expect(position).toBeGreaterThanOrEqual(0);
      expect(position).toBeLessThanOrEqual(COUNT - 1);
      previous = position;
    }
    expect(chapterTrack(0, COUNT)).toBe(0);
    expect(chapterTrack(1, COUNT)).toBe(COUNT - 1);
  });

  test("the panel in view sits flat and fully visible", () => {
    const pose = panelPose(0);
    expect(pose.x).toBe(0);
    expect(pose.y).toBeCloseTo(0);
    expect(pose.z).toBeCloseTo(0);
    expect(pose.rotateX).toBeCloseTo(0);
    expect(pose.opacity).toBe(1);
  });

  test("upcoming panels recede behind; seen panels lift away and clear quickly", () => {
    const next = panelPose(1), later = panelPose(2), seen = panelPose(-0.5);
    expect(next.z).toBeLessThan(0);
    expect(later.z).toBeLessThan(next.z);
    expect(later.opacity).toBeLessThan(next.opacity);
    expect(next.opacity).toBeGreaterThan(0.5);
    expect(panelPose(4).opacity).toBe(0);
    expect(seen.z).toBeGreaterThan(0);
    expect(seen.opacity).toBe(0);
    // Far-off panels are clamped so nothing flies out of the scene.
    expect(panelPose(40)).toEqual(panelPose(4));
    expect(panelPose(-40)).toEqual(panelPose(-1.2));
  });

  test("only the chapter in view has readable caption text", () => {
    expect(captionOpacity(2, 2)).toBe(1);
    expect(captionOpacity(2, 2.5)).toBe(0);
    expect(captionOpacity(2, 1.5)).toBe(0);
    expect(captionOpacity(2, 2.2)).toBeGreaterThan(0.4);
  });
});
