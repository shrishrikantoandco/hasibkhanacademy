import { describe, expect, it } from "vitest";
import {
  distributeAcrossAllQuestions,
  distributeAcrossSectionsEqually,
  distributeSectionTotal,
  splitTotalEvenly,
} from "@/lib/mark-distribution";

function sum(nums: number[]): number {
  return Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100;
}

describe("mark-distribution", () => {
  it("splits awkward totals evenly to 2 decimals with exact sum preservation", () => {
    const shares = splitTotalEvenly(250, 37);
    expect(shares).toHaveLength(37);
    expect(sum(shares)).toBe(250);
    expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(0.011);
  });

  it("handles zero count and zero total safely", () => {
    expect(splitTotalEvenly(100, 0)).toEqual([]);
    expect(splitTotalEvenly(0, 4)).toEqual([0, 0, 0, 0]);
  });

  it("distributes total evenly across all questions", () => {
    const sections = [
      { id: "s1", questionIds: ["q1", "q2"] },
      { id: "s2", questionIds: ["q3", "q4", "q5"] },
    ];
    const map = distributeAcrossAllQuestions(sections, 100);
    expect(Object.values(map)).toEqual([20, 20, 20, 20, 20]);
    expect(sum(Object.values(map))).toBe(100);
  });

  it("distributes total equally across non-empty sections, then per question", () => {
    const sections = [
      { id: "s1", questionIds: ["q1", "q2"] },
      { id: "s2", questionIds: [] },
      { id: "s3", questionIds: ["q3", "q4", "q5"] },
      { id: "s4", questionIds: ["q6"] },
    ];
    const map = distributeAcrossSectionsEqually(sections, 250);
    expect(sum(Object.values(map))).toBe(250);
    // 3 non-empty sections: ~83.34, 83.33, 83.33
    expect(sum([map.q1, map.q2])).toBe(83.34);
    expect(sum([map.q3, map.q4, map.q5])).toBe(83.33);
    expect(map.q6).toBe(83.33);
  });

  it("distributes a custom section total across its questions", () => {
    const map = distributeSectionTotal(["q1", "q2", "q3"], 50);
    expect(sum(Object.values(map))).toBe(50);
    expect(map.q1).toBe(16.67);
    expect(map.q2).toBe(16.67);
    expect(map.q3).toBe(16.66);
  });
});
