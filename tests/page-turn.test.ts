import { describe, expect, it } from "vitest";
import { castShadow, keepLeavesInOrder, paperPose, progressForEdge, sampleMotion, shade, sheetShape } from "@/lib/page-turn";

describe("sampleMotion", () => {
  const motion = { from: 0, to: 1, velocity: 0, push: 6, durationMs: 800 };

  it("starts and ends at rest", () => {
    expect(sampleMotion(motion, 0)).toEqual({ value: 0, velocity: 0 });
    expect(sampleMotion(motion, 800)).toEqual({ value: 1, velocity: 0 });
    expect(sampleMotion(motion, 799).value).toBeCloseTo(1, 4);
  });

  it("stays continuous when a turn is reversed midway", () => {
    const mid = sampleMotion(motion, 300);
    const back = { from: mid.value, to: 0, velocity: mid.velocity, push: 0, durationMs: 800 };
    expect(sampleMotion(back, 0)).toEqual(mid);
    expect(sampleMotion(back, 1).value).toBeCloseTo(mid.value, 1);
  });
});

describe("paperPose", () => {
  it("lies flat at both ends", () => {
    for (const p of [0, 1]) {
      const pose = paperPose(p, 0);
      expect(pose.root).toBeCloseTo(p);
      expect(pose.tip).toBeCloseTo(p);
    }
  });

  it("lifts the free edge first and lands it last", () => {
    expect(paperPose(0.2, 0).tip).toBeGreaterThan(paperPose(0.2, 0).root);
    expect(paperPose(0.8, 0).tip).toBeLessThan(paperPose(0.8, 0).root);
  });
});

describe("sheetShape", () => {
  it("never stretches the paper or pushes it through the page below", () => {
    for (let p = 0; p <= 1; p += 0.05) {
      const s = sheetShape(paperPose(p, 1.5), 398, 10);
      for (let i = 0; i < 10; i++) {
        expect(Math.hypot(s.x[i + 1]! - s.x[i]!, s.z[i + 1]! - s.z[i]!)).toBeCloseTo(39.8);
        expect(s.z[i + 1]!).toBeGreaterThanOrEqual(-1e-6);
      }
    }
  });
});

describe("progressForEdge", () => {
  it("puts the free edge under the hand", () => {
    const pose = (p: number) => paperPose(p, 0);
    for (const x of [390, 200, 0, -200, -390]) {
      const p = progressForEdge(x, 400, pose);
      expect(Math.abs(sheetShape(pose(p), 400, 8).x[8]! - x)).toBeLessThan(2);
    }
  });
});

describe("keepLeavesInOrder", () => {
  it("holds a faster leaf against the one in front of it", () => {
    const [a, b] = keepLeavesInOrder([{ root: 0.4, tip: 0.4 }, { root: 0.5, tip: 0.7 }], [1, 1]);
    expect(a).toEqual({ root: 0.4, tip: 0.4 });
    expect(b).toEqual({ root: 0.4, tip: 0.4 });
  });

  it("pushes the leaf in front when turning back", () => {
    const [a] = keepLeavesInOrder([{ root: 0.2, tip: 0.2 }, { root: 0.5, tip: 0.6 }], [0, 0]);
    expect(a).toEqual({ root: 0.5, tip: 0.6 });
  });
});

describe("light", () => {
  it("adds nothing to a page at rest", () => {
    expect(shade(0, "front")).toBeCloseTo(0);
    expect(shade(Math.PI, "back")).toBeCloseTo(0);
    expect(castShadow(sheetShape({ root: 0, tip: 0 }, 398, 10), 398).opacity).toBe(0);
  });
});
