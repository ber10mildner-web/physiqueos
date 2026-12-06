import { describe, expect, it } from "vitest";
import { SourceUnavailableError } from "@/lib/food-sources/types";
import { sourceErrorMessage } from "./source-errors";

describe("sourceErrorMessage", () => {
  it("tells Claude a rate limit is external, nothing was saved, how long to wait and how to go on", () => {
    const m = sourceErrorMessage(new SourceUnavailableError("usda", "HTTP 429", 429, 3600), "ingredient usda 171688");
    expect(m).toContain("USDA FoodData Central");
    expect(m).toContain("not a Visely limit");
    expect(m).toContain("nothing was saved");
    expect(m).toContain("retry_after_seconds: 3600");
    expect(m).toContain("manual");
  });

  it("defaults to 60 seconds and handles plain outages", () => {
    expect(sourceErrorMessage(new SourceUnavailableError("openfoodfacts", "HTTP 429", 429))).toContain("about 60 seconds");
    expect(sourceErrorMessage(new SourceUnavailableError("openfoodfacts", "HTTP 503", 503))).toContain("not reachable");
  });
});
