import { describe, expect, it } from "vitest";
import { dailyTips, type TipInput } from "./tips";

const base: TipInput = { sport: "endurance", recovery: "green", weightKg: 70, yesterdayCardio: [], todayPlanned: [], yesterday: null, shortNights: 0, daysToGoal: null, daysSinceTraining: 1 };

describe("daily tips", () => {
  it("suggests more carbs after a long run", () => {
    const tips = dailyTips({ ...base, yesterdayCardio: [{ activity: "run", minutes: 110, distance_km: 18 }] });
    expect(tips[0]).toEqual({ key: "carbsAfterLong", params: { what: "18 km", activity: "run", g: 60 } });
    expect(tips.map((t) => t.key)).toContain("electrolytes");
  });

  it("puts easing off first when recovery is red and a hard session is planned", () => {
    const tips = dailyTips({ ...base, recovery: "red", todayPlanned: [{ activity: "run", intensity: "hard", minutes: 60 }], shortNights: 3 });
    expect(tips[0].key).toBe("recoveryEaseOff");
  });

  it("suggests a lighter strength session after short nights", () => {
    const tips = dailyTips({ ...base, sport: "gym", todayPlanned: [{ activity: "strength", intensity: null, minutes: null }], shortNights: 2 });
    expect(tips[0].key).toBe("sleepLighterStrength");
  });

  it("only nags about protein for strength-focused sports", () => {
    const y = { protein: 90, proteinGoal: 150, carbs: 300, carbsGoal: 300, fiber: 30, fiberGoal: 30 };
    expect(dailyTips({ ...base, sport: "gym", yesterday: y }).map((t) => t.key)).toContain("proteinLow");
    expect(dailyTips({ ...base, sport: "endurance", yesterday: y }).map((t) => t.key)).not.toContain("proteinLow");
  });

  it("talks about tapering close to an endurance goal", () => {
    expect(dailyTips({ ...base, daysToGoal: 10 })[0].key).toBe("taper");
    expect(dailyTips({ ...base, sport: "gym", daysToGoal: 10 }).map((t) => t.key)).not.toContain("taper");
  });

  it("returns at most three tips", () => {
    const tips = dailyTips({
      ...base,
      recovery: "red",
      yesterdayCardio: [{ activity: "bike", minutes: 180, distance_km: 80 }],
      shortNights: 3,
      daysToGoal: 1,
      yesterday: { protein: 50, proteinGoal: 150, carbs: 100, carbsGoal: 400, fiber: 5, fiberGoal: 30 },
    });
    expect(tips).toHaveLength(3);
  });

  it("treats a long easy run as long, not hard", () => {
    const y = { protein: 150, proteinGoal: 150, carbs: 150, carbsGoal: 300, fiber: 30, fiberGoal: 30 };
    const keys = dailyTips({ ...base, todayPlanned: [{ activity: "run", intensity: "easy", minutes: 90 }], yesterday: y }).map((t) => t.key);
    expect(keys).toContain("carbsBeforeLong");
    expect(keys).toContain("longEasy");
    expect(keys).not.toContain("carbsBeforeHard");
  });

  it("skips the fibre tip when too few foods had a fibre value", () => {
    const y = { protein: 150, proteinGoal: 150, carbs: 300, carbsGoal: 300, fiber: null, fiberGoal: 30 };
    expect(dailyTips({ ...base, yesterday: y }).map((t) => t.key)).not.toContain("fiberLow");
    expect(dailyTips({ ...base, yesterday: { ...y, fiber: 10 } }).map((t) => t.key)).toContain("fiberLow");
  });
});
