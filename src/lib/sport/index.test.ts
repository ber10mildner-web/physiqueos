import { describe, expect, it } from "vitest";
import { combinedSport, daysUntil, isSportType, normalizeCustomSports, normalizeSportTypes, weeksUntil } from "./index";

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

  it("combines several sports into one type for the rest of the app", () => {
    expect(combinedSport([])).toBeNull();
    expect(combinedSport(["gym"])).toBe("gym");
    expect(combinedSport(["gym", "team"])).toBe("hybrid");
    expect(combinedSport(["gym", "endurance"])).toBe("hybrid");
    expect(combinedSport(["hybrid", "team"])).toBe("hybrid");
    expect(combinedSport(["endurance", "team"])).toBe("endurance");
    expect(combinedSport(["team", "general"])).toBe("team");
    expect(combinedSport(["general"])).toBe("general");
  });

  it("cleans the lists", () => {
    expect(normalizeSportTypes(["team", "gym", "gym", "chess"])).toEqual(["gym", "team"]);
    expect(normalizeSportTypes("endurance")).toEqual(["endurance"]);
    expect(normalizeSportTypes(null)).toEqual([]);
    expect(normalizeCustomSports([" Volleyball ", "volleyball", "", 3, "Klettern  Halle"])).toEqual(["Volleyball", "Klettern Halle"]);
  });
});
