import { describe, expect, it } from "vitest";
import { balanceTone } from "./balance-tone";

describe("balanceTone", () => {
  it("is good near the planned deficit", () => {
    expect(balanceTone(-600, -550)).toBe("good");
    expect(balanceTone(-2200, -2200, 4)).toBe("good");
  });
  it("warns when the deficit is much bigger than planned", () => {
    expect(balanceTone(-4968, -2200, 4)).toBe("deficit");
    expect(balanceTone(-1365, -550)).toBe("deficit");
  });
  it("flags a clear surplus over the plan", () => {
    expect(balanceTone(400, 0)).toBe("surplus");
    expect(balanceTone(-100, -550)).toBe("surplus");
  });
  it("falls back to the sign without a plan", () => {
    expect(balanceTone(-2000, null)).toBe("good");
    expect(balanceTone(200, null)).toBe("surplus");
  });
});
