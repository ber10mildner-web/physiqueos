import { describe, expect, it } from "vitest";
import { formatKg } from "./format";

describe("formatKg", () => {
  it("keeps two decimals without rounding to one", () => {
    expect(formatKg(13.75, "de")).toBe("13,75");
    expect(formatKg(22.5, "de")).toBe("22,5");
    expect(formatKg(25, "de")).toBe("25");
    expect(formatKg(13.75, "en")).toBe("13.75");
  });
});
