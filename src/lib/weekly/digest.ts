/**
 * Weekly summary ("Wöchentliche Zusammenfassung"): turns the numbers Visely already
 * computes for the week page and the Sunday check-in into a few short lines for a
 * push notification and the start page. Plain arithmetic, no AI. Pure (tested).
 */
import { addDays, startOfWeek } from "@/lib/dates";
import { fmt, type Dictionary } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import type { Progress } from "@/lib/body/progress";

export interface DigestInput {
  monday: string;
  sunday: string;
  loggedDays: number;
  avgKcal: number | null;
  avgTarget: number | null;
  avgProtein: number | null;
  proteinGoal: number | null;
  avgFiber: number | null;
  fiberGoal: number | null;
  /** Change of the 7-day average weight over the week (kg). */
  weightChange: number | null;
  workouts: number;
  cardioSessions: number;
  verdict: Progress["verdict"] | null;
  /** Planned strength days and sessions of the week and how many were done (0/0 without a plan). */
  plan?: { planned: number; done: number };
}

export interface Digest {
  title: string;
  /** One short line for the notification. */
  body: string;
  /** Details for the start page card. */
  lines: string[];
  verdict: string | null;
}

/**
 * The week the summary is about: on Sunday the week ending today, on any other day
 * the last complete week (Monday to Sunday).
 */
export function digestWeekStart(today: string): string {
  const monday = startOfWeek(today);
  return today === addDays(monday, 6) ? monday : addDays(monday, -7);
}

const withGoal = (value: string, goal: string | null, t: Dictionary) => (goal ? `${value} (${fmt(t.weekly.goal, { value: goal })})` : value);

export function buildDigest(d: DigestInput, t: Dictionary, locale: string): Digest {
  const n = (v: number, dec = 0) => formatNumber(v, locale, dec);
  const title = t.weekly.pushTitle;
  if (d.loggedDays === 0 && d.workouts === 0 && d.cardioSessions === 0 && d.weightChange === null) {
    return { title, body: t.weekly.empty, lines: [], verdict: null };
  }
  const lines: string[] = [];
  const short: string[] = [];
  if (d.avgKcal !== null) {
    lines.push(`${t.weekly.kcal}: ${withGoal(`Ø ${n(d.avgKcal)} kcal`, d.avgTarget !== null ? `${n(d.avgTarget)} kcal` : null, t)} · ${fmt(t.weekly.days, { n: d.loggedDays })}`);
    short.push(`Ø ${n(d.avgKcal)} kcal`);
  }
  if (d.avgProtein !== null) {
    lines.push(`${t.weekly.protein}: ${withGoal(`Ø ${n(d.avgProtein)} g`, d.proteinGoal ? `${n(d.proteinGoal)} g` : null, t)}`);
    short.push(fmt(t.weekly.proteinShort, { g: n(d.avgProtein) }));
  }
  if (d.avgFiber !== null) lines.push(`${t.weekly.fiber}: ${withGoal(`Ø ${n(d.avgFiber)} g`, d.fiberGoal ? `${n(d.fiberGoal)} g` : null, t)}`);
  if (d.weightChange !== null) {
    const kg = `${d.weightChange > 0 ? "+" : d.weightChange < 0 ? "−" : "±"}${n(Math.abs(d.weightChange), 1)} kg`;
    lines.push(`${t.weekly.weight}: ${kg} ${t.weekly.weightBasis}`);
    short.push(kg);
  } else lines.push(`${t.weekly.weight}: ${t.weekly.noWeight}`);
  if (d.workouts || d.cardioSessions) {
    const training = fmt(t.weekly.training, { gym: d.workouts, cardio: d.cardioSessions });
    lines.push(`${t.weekly.trainingLabel}: ${training}`);
    if (d.workouts) short.push(fmt(t.weekly.gymShort, { n: d.workouts }));
  }
  if (d.plan && d.plan.planned > 0) {
    lines.push(`${t.weekly.planLabel}: ${fmt(t.weekly.plan, { done: d.plan.done, planned: d.plan.planned })}`);
    short.push(fmt(t.weekly.planShort, { done: d.plan.done, planned: d.plan.planned }));
  }
  const verdict = d.verdict ? t.checkin.verdict[d.verdict] : null;
  return { title, body: short.join(" · ") || t.weekly.empty, lines, verdict };
}
