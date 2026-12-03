import { describe, expect, it } from "vitest";
import { daysUntil, isSportType, weeksUntil } from "./index";

describe("sport", () => {
  it("knows the sport types", () => {
    expect(isSportType("hybrid")).toBe(true);
    expect(isSportType("chess")).toBe(false);
    expect(isSportType(null)).toBe(false);
  });

  it("counts days and whole weeks to the goal date", () => {
    expect(daysUntil("2026-12-03", "2027-03-03")).toBe(90);
    expect(weeksUntil("2026-12-03", "2027-03-03")).toBe(13);
    expect(weeksUntil("2026-12-03", "2026-12-04")).toBe(1);
    expect(weeksUntil("2026-12-03", "2026-12-03")).toBe(0);
    expect(weeksUntil("2026-12-03", "2026-11-20")).toBe(-2);
    expect(weeksUntil("2026-12-03", null)).toBeNull();
  });
});
