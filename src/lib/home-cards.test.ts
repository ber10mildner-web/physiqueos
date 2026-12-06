import { describe, expect, it } from "vitest";
import { defaultOrder, homeOrder, layoutRows, parseHomeLayout } from "./home-cards";

describe("home cards", () => {
  it("uses Visely's order per sport without a layout", () => {
    expect(homeOrder("hybrid", null)).toEqual(defaultOrder("hybrid"));
    expect(homeOrder(null, null)[0]).toBe("summary");
  });
  it("hides cards and keeps the user's order", () => {
    const order = homeOrder("gym", { order: ["weight", "summary"], hidden: ["gaps", "claude"] });
    expect(order[0]).toBe("weight");
    expect(order.indexOf("weight")).toBeLessThan(order.indexOf("summary"));
    expect(order).not.toContain("gaps");
    expect(order).not.toContain("claude");
    expect(new Set(order).size).toBe(order.length);
  });
  it("places cards the user never placed after the card they follow", () => {
    const order = homeOrder("gym", { order: ["tips", "summary"], hidden: [] });
    // "actions" follows "tips" by default
    expect(order.indexOf("actions")).toBe(order.indexOf("tips") + 1);
  });
  it("gives the weekly check-in and plan check a fixed slot, not the top", () => {
    for (const sport of ["gym", "hybrid", "endurance", null] as const) {
      const order = homeOrder(sport, null);
      expect(order.indexOf("checkin")).toBe(order.indexOf("coach") + 1);
      expect(order.indexOf("planCheck")).toBe(order.indexOf("checkin") + 1);
    }
    // a saved layout from before these cards existed keeps its own order
    const saved = homeOrder("gym", { order: ["weight", "summary", "coach", "claude"], hidden: [] });
    expect(saved[0]).toBe("weight");
    expect(saved.indexOf("summary")).toBeLessThan(saved.indexOf("coach"));
    expect(saved.indexOf("checkin")).toBe(saved.indexOf("coach") + 1);
  });
  it("parses only known cards", () => {
    expect(parseHomeLayout({ order: ["summary", "nope", "summary"], hidden: ["gaps", 3] })).toEqual({ order: ["summary"], hidden: ["gaps"] });
    expect(parseHomeLayout(null)).toBeNull();
    expect(parseHomeLayout({})).toBeNull();
  });
  it("lists all cards with their state for the settings page", () => {
    const rows = layoutRows("gym", { order: [], hidden: ["water"] });
    expect(rows.find((r) => r.card === "water")?.shown).toBe(false);
    expect(rows).toHaveLength(defaultOrder("gym").length);
  });
});
