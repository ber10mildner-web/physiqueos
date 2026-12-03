import { describe, expect, it } from "vitest";
import { paceLabel } from "./pace";

describe("paceLabel", () => {
  it("formats minutes per km", () => {
    expect(paceLabel(8, 45)).toBe("5:38");
    expect(paceLabel(10, 50)).toBe("5:00");
    expect(paceLabel(21.1, 110)).toBe("5:13");
  });
  it("needs distance and time and a plausible value", () => {
    expect(paceLabel(null, 45)).toBeNull();
    expect(paceLabel(8, null)).toBeNull();
    expect(paceLabel(0, 30)).toBeNull();
    expect(paceLabel(30, 30)).toBeNull();
  });
});
