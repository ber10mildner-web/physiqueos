import { describe, expect, it } from "vitest";
import { TOUR_STEPS, TOUR_TARGETS, trainingVariant } from "./tour";

describe("app tour", () => {
  it("starts centred, visits every tab once and ends on Claude", () => {
    expect(TOUR_STEPS[0]).toEqual({ key: "intro", target: null });
    expect(TOUR_STEPS.at(-1)).toEqual({ key: "claude", target: null });
    expect(TOUR_STEPS.flatMap((s) => (s.target ? [s.target] : []))).toEqual([...TOUR_TARGETS]);
  });

  it("picks the training text by sport type", () => {
    expect(trainingVariant("gym")).toBe("gym");
    expect(trainingVariant("endurance")).toBe("endurance");
    expect(trainingVariant("hybrid")).toBe("hybrid");
    expect(trainingVariant("team")).toBe("general");
    expect(trainingVariant(null)).toBe("general");
  });
});

describe("app tour in sport mode", () => {
  it("leaves out only the nutrition step", async () => {
    const { TOUR_STEPS, TOUR_STEPS_SPORT } = await import("./tour");
    expect(TOUR_STEPS_SPORT.map((s) => s.key)).toEqual(TOUR_STEPS.map((s) => s.key).filter((k) => k !== "nutrition"));
  });
});
