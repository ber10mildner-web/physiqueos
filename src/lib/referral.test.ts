import { describe, expect, it } from "vitest";
import { invitePath, inviteUrl } from "./referral";
import { attributionFromParams, landingAttribution } from "./attribution";

describe("invite links", () => {
  it("builds a short link and a tracked sign-up path", () => {
    expect(inviteUrl("https://www.visely.de/", "abc2345")).toBe("https://visely.de/e/abc2345");
    expect(invitePath("ABC2345")).toBe("/login?utm_source=freunde&utm_campaign=r-abc2345");
    expect(invitePath("x'; drop")).toBe("/login");
  });

  it("the sign-up path is counted as a visit from friends and keeps the code", () => {
    const url = new URL(`https://visely.de${invitePath("abc2345")}`);
    const r = landingAttribution(url, new Headers({ "user-agent": "Mozilla/5.0 (iPhone)", "sec-fetch-dest": "document" }));
    expect(r?.attribution).toEqual({ source: "freunde", campaign: "r-abc2345" });
    expect(attributionFromParams(Object.fromEntries(r!.next.searchParams))).toEqual({ source: "freunde", campaign: "r-abc2345" });
  });
});
