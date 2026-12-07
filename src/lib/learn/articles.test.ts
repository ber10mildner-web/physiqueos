import { describe, expect, it } from "vitest";
import { ARTICLES, articleForLesson, getArticle } from "./articles";
import { LESSONS } from "./lessons";

describe("articles", () => {
  it("link only to lessons that exist, each lesson to at most one article", () => {
    const ids = new Set(LESSONS.map((l) => l.id));
    const seen = new Set<string>();
    for (const a of ARTICLES) {
      for (const id of a.lessons) {
        expect(ids.has(id), `${a.slug}: ${id}`).toBe(true);
        expect(seen.has(id), `${id} twice`).toBe(false);
        seen.add(id);
      }
    }
  });

  it("give every lesson a 'learn more' article", () => {
    expect(LESSONS.filter((l) => !articleForLesson(l.id)).map((l) => l.id)).toEqual([]);
  });

  it("have unique slugs and the same number of sections in both languages", () => {
    expect(new Set(ARTICLES.map((a) => a.slug)).size).toBe(ARTICLES.length);
    for (const a of ARTICLES) {
      expect(a.de.sections.length, a.slug).toBe(a.en.sections.length);
      expect(getArticle(a.slug)).toBe(a);
    }
  });

  it("name no real athletes or brands", () => {
    const text = JSON.stringify(ARTICLES);
    expect(text).not.toMatch(/saat[cç]i|schwarzenegger|cbum|bumstead|hyrox/i);
  });
});
