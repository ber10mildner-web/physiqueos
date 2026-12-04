/**
 * Which lesson the start page shows today. Pure (tested).
 * "For you" keeps the lessons that fit the user's sport, body goal and
 * endurance discipline, mixed in a fixed order so topics alternate; the day
 * picks one, and the list only repeats after every lesson came once.
 */
import type { SportType } from "@/lib/sport";
import type { GoalType } from "@/lib/body/goals";
import { LESSONS, type Discipline, type Lesson, type LessonTopic } from "./lessons";

export interface LearnProfile {
  sport: SportType | null;
  goal: GoalType | null;
  /** The user's own words (sport goal + details), used to spot triathlon, running, cycling or swimming. */
  text: string;
}

const DISCIPLINE_WORDS: [Discipline, RegExp][] = [
  ["tri", /triath|ironman|duathlon|70\.3/i],
  ["run", /\blauf|\bläuf|marathon|jogg|\brun|\btrail/i],
  ["bike", /\brad|fahrrad|rennrad|bike|cycl|gravel|\bvelo/i],
  ["swim", /schwimm|swim|kraul/i],
];

/** Endurance disciplines the user names in their goal or details. */
export function disciplines(text: string): Discipline[] {
  const found = DISCIPLINE_WORDS.filter(([, re]) => re.test(text)).map(([d]) => d);
  // a triathlete does all three
  return found.includes("tri") ? ["tri", "run", "bike", "swim"] : found;
}

/** Whether a lesson fits the user. Lessons without a list fit everyone; no sport or goal set means no filter on it. */
export function fits(lesson: Lesson, p: LearnProfile, found: Discipline[] = disciplines(p.text)): boolean {
  if (lesson.sports && p.sport && !lesson.sports.includes(p.sport)) return false;
  if (lesson.goals && (!p.goal || !lesson.goals.includes(p.goal))) return false;
  // discipline lessons only when the user named one of them (or named none at all, then they may fit)
  if (lesson.disciplines) {
    if (!p.sport || p.sport === "gym" || p.sport === "team") return false;
    if (found.length && !lesson.disciplines.some((d) => found.includes(d))) return false;
  }
  return true;
}

/** Small stable hash so the mixed order is the same for everyone and every day. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Lessons in a fixed mixed order. */
function mixed(list: Lesson[]): Lesson[] {
  return [...list].sort((a, b) => hash(a.id) - hash(b.id));
}

/** Every lesson in the fixed mixed order (topic lists keep this order when filtered). */
export function allLessons(all: Lesson[] = LESSONS): Lesson[] {
  return mixed(all);
}

/** The lessons for the user's "for you" list, or all lessons of one topic. */
export function lessonList(p: LearnProfile, topic: LessonTopic | null = null, all: Lesson[] = LESSONS): Lesson[] {
  if (topic) return mixed(all.filter((l) => l.topic === topic));
  const found = disciplines(p.text);
  return mixed(all.filter((l) => fits(l, p, found)));
}

/** Days since 1970 for a YYYY-MM-DD date. */
export function dayNumber(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
}

/** Index of today's lesson in a list of `n` lessons. */
export function dailyIndex(date: string, n: number): number {
  if (n <= 0) return 0;
  return ((dayNumber(date) % n) + n) % n;
}
