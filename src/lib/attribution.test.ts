import { describe, expect, it } from "vitest";
import { attributionFromParams, landingAttribution, sourceFromReferrer, utmLink } from "./attribution";

const phone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Instagram 350.0";
const h = (extra: Record<string, string> = {}) => new Headers({ "user-agent": phone, "sec-fetch-dest": "document", ...extra });

describe("landingAttribution", () => {
  it("turns utm parameters into src/cmp", () => {
    const r = landingAttribution(new URL("https://www.visely.de/?utm_source=Pinterest&utm_medium=social&utm_campaign=pin-03"), h());
    expect(r?.attribution).toEqual({ source: "pinterest", campaign: "pin-03" });
    expect(r?.landing).toBe("app");
    expect(r?.next.toString()).toBe("https://www.visely.de/?src=pinterest&cmp=pin-03");
  });

  it("uses the referring website when there are no utm parameters", () => {
    const r = landingAttribution(new URL("https://www.visely.de/login"), h({ referer: "https://l.instagram.com/?u=x" }));
    expect(r?.attribution).toEqual({ source: "instagram", campaign: undefined });
    expect(r?.landing).toBe("login");
  });

  it("keeps the old ?ref= waitlist links working", () => {
    expect(landingAttribution(new URL("https://www.visely.de/warteliste?ref=tiktok"), h())?.attribution.source).toBe("tiktok");
  });

  it("ignores own navigation, already tagged requests, other paths, prefetches and bots", () => {
    expect(landingAttribution(new URL("https://www.visely.de/"), h({ referer: "https://www.visely.de/login" }))).toBeUndefined();
    expect(landingAttribution(new URL("https://www.visely.de/"), h())).toBeUndefined();
    expect(landingAttribution(new URL("https://www.visely.de/login?src=pinterest"), h({ referer: "https://pin.it/x" }))).toBeUndefined();
    expect(landingAttribution(new URL("https://www.visely.de/nutrition?utm_source=pinterest"), h())).toBeUndefined();
    expect(landingAttribution(new URL("https://www.visely.de/?utm_source=pinterest"), h({ rsc: "1" }))).toBeUndefined();
    expect(landingAttribution(new URL("https://www.visely.de/?utm_source=pinterest"), h({ "user-agent": "Pinterestbot/1.0 (+http://www.pinterest.com/bot.html)" }))).toBeUndefined();
    expect(landingAttribution(new URL("https://www.visely.de/?utm_source=pinterest"), h({ "user-agent": "facebookexternalhit/1.1" }))).toBeUndefined();
  });

  it("drops invalid values", () => {
    expect(landingAttribution(new URL("https://www.visely.de/?utm_source=%3Cscript%3E"), h())).toBeUndefined();
    expect(landingAttribution(new URL("https://www.visely.de/?utm_source=tiktok&utm_campaign=a%20b"), h())?.attribution).toEqual({ source: "tiktok", campaign: undefined });
  });
});

describe("sourceFromReferrer", () => {
  it("maps known sites", () => {
    expect(sourceFromReferrer("https://pin.it/abc", "visely.de")).toBe("pinterest");
    expect(sourceFromReferrer("https://www.pinterest.de/pin/1", "visely.de")).toBe("pinterest");
    expect(sourceFromReferrer("https://www.tiktok.com/", "visely.de")).toBe("tiktok");
    expect(sourceFromReferrer("https://www.google.de/", "visely.de")).toBe("google");
    expect(sourceFromReferrer("https://example.org/", "visely.de")).toBe("andere-seite");
    expect(sourceFromReferrer("https://visely.de/", "www.visely.de")).toBeUndefined();
    expect(sourceFromReferrer("nonsense", "visely.de")).toBeUndefined();
  });
});

describe("attributionFromParams", () => {
  it("prefers src/cmp and falls back to utm and ref", () => {
    expect(attributionFromParams({ src: "instagram", cmp: "karussell-1" })).toEqual({ source: "instagram", campaign: "karussell-1" });
    expect(attributionFromParams({ utm_source: "tiktok", utm_campaign: "bio" })).toEqual({ source: "tiktok", campaign: "bio" });
    expect(attributionFromParams({ ref: ["pinterest", "x"] })).toEqual({ source: "pinterest", campaign: undefined });
    expect(attributionFromParams({})).toBeUndefined();
  });
});

it("utmLink builds a post link", () => {
  expect(utmLink("pinterest", "pin-01")).toBe("https://visely.de/?utm_source=pinterest&utm_campaign=pin-01");
});
