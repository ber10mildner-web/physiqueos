import { describe, expect, it } from "vitest";
import { LESSONS, LESSON_TOPICS } from "./lessons";
import { allLessons, dailyIndex, disciplines, fits, lessonList } from "./pick";

describe("lessons", () => {
  it("has enough lessons per topic, unique ids and short texts in both languages", () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(60);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    for (const topic of LESSON_TOPICS) expect(LESSONS.filter((l) => l.topic === topic).length, topic).toBeGreaterThanOrEqual(10);
    for (const l of LESSONS) {
      for (const lang of ["de", "en"] as const) {
        expect(l[lang].title.trim(), l.id).not.toBe("");
        expect(l[lang].text.length, `${l.id} ${lang}`).toBeLessThan(400);
      }
    }
  });

  it("every kind of sport and goal gets a good number of lessons", () => {
    for (const sport of ["gym", "endurance", "hybrid", "team", "general", null] as const)
      for (const goal of ["fat_loss", "recomp", "muscle_gain", "maintain", null] as const)
        expect(lessonList({ sport, goal, text: "" }).length, `${sport} ${goal}`).toBeGreaterThanOrEqual(30);
  });
});

describe("picking lessons", () => {
  it("spots triathlon, running, cycling and swimming in the user's words", () => {
    expect(disciplines("Ironman 70.3 im Juni")).toEqual(["tri", "run", "bike", "swim"]);
    expect(disciplines("Halbmarathon unter 2 Stunden")).toEqual(["run"]);
    expect(disciplines("Ich will 50 km laufen")).toEqual(["run"]);
    expect(disciplines("Rennrad: 100 km am Stück")).toEqual(["bike"]);
    expect(disciplines("Bauch weg und stärker werden")).toEqual([]);
  });

  it("gives a triathlete triathlon lessons and a runner none of them", () => {
    const tri = lessonList({ sport: "endurance", goal: null, text: "Erster Triathlon (Olympische Distanz)" }).map((l) => l.id);
    expect(tri).toContain("brick");
    expect(tri).toContain("swim-technique");
    const run = lessonList({ sport: "endurance", goal: null, text: "Marathon im Herbst" }).map((l) => l.id);
    expect(run).not.toContain("brick");
    expect(run).toContain("cadence");
    expect(lessonList({ sport: "gym", goal: "fat_loss", text: "" }).map((l) => l.id)).not.toContain("brick");
  });

  it("keeps goal lessons to users with that goal", () => {
    const cut = LESSONS.find((l) => l.id === "deficit-pace")!;
    expect(fits(cut, { sport: "gym", goal: "fat_loss", text: "" })).toBe(true);
    expect(fits(cut, { sport: "gym", goal: "muscle_gain", text: "" })).toBe(false);
    expect(fits(cut, { sport: "gym", goal: null, text: "" })).toBe(false);
  });

  it("filters by topic in the shared mixed order", () => {
    const all = allLessons().map((l) => l.id);
    const strength = lessonList({ sport: null, goal: null, text: "" }, "strength").map((l) => l.id);
    expect(strength.every((id) => LESSONS.find((l) => l.id === id)!.topic === "strength")).toBe(true);
    expect(strength).toEqual(all.filter((id) => strength.includes(id)));
  });

  it("shows a new lesson each day and repeats only after the whole list", () => {
    const n = 7;
    const days = Array.from({ length: n }, (_, i) => dailyIndex(`2026-12-${String(i + 1).padStart(2, "0")}`, n));
    expect(new Set(days).size).toBe(n);
    expect(dailyIndex("2026-12-01", n)).toBe(dailyIndex("2026-12-08", n));
    expect(dailyIndex("2026-12-01", 0)).toBe(0);
  });
});
