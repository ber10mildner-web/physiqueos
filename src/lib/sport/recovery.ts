/**
 * Recovery traffic light without AI. Pure (tested).
 *
 * Compares last night and today with the user's own baseline (median of the
 * 4 weeks before) and looks at the training load (acute:chronic workload ratio,
 * Gabbett 2016: a 7-day load more than ~1.5x the 4-week average raises injury
 * risk). Signals: sleep, resting pulse (a rise of 5+ bpm over baseline is a
 * common sign of fatigue or illness), HRV (a clear drop below baseline),
 * Garmin Body Battery and training load. Each signal is good, watch or bad;
 * the light is green, yellow or red. A rough guide, not a diagnosis.
 */
import { addDays } from "@/lib/dates";

export type Level = "green" | "yellow" | "red";
export type SignalStatus = "good" | "watch" | "bad";
export type SignalKey = "sleep" | "resting_hr" | "hrv" | "body_battery" | "load" | "streak";

export interface HealthLike {
  entry_date: string;
  sleep_score: number | null;
  sleep_minutes: number | null;
  resting_hr: number | null;
  hrv_ms: number | null;
  body_battery: number | null;
}

export interface SessionLike {
  date: string;
  minutes: number;
  /** 1–10 as rated by the user; null = unknown (counted as 6). */
  effort: number | null;
}

export interface Signal {
  key: SignalKey;
  status: SignalStatus;
  /** Today's value (sleep in minutes or score, pulse in bpm, HRV in ms, load as ratio). */
  value: number;
  /** The user's usual value, where one is compared. */
  baseline: number | null;
}

export interface Recovery {
  level: Level;
  signals: Signal[];
}

const median = (xs: number[]): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Training load of one session: minutes × effort (session RPE, Foster 2001). */
export const sessionLoad = (s: SessionLike): number => s.minutes * (s.effort ?? 6);

export function computeRecovery(today: string, health: HealthLike[], sessions: SessionLike[]): Recovery | null {
  const signals: Signal[] = [];
  const yesterday = addDays(today, -1);
  const recent = (pick: (h: HealthLike) => number | null) => {
    const row = health.filter((h) => (h.entry_date === today || h.entry_date === yesterday) && pick(h) !== null).sort((a, b) => b.entry_date.localeCompare(a.entry_date))[0];
    return row ? { date: row.entry_date, value: pick(row)! } : null;
  };
  const baseline = (pick: (h: HealthLike) => number | null, before: string) => {
    const from = addDays(before, -28);
    const xs = health.filter((h) => h.entry_date >= from && h.entry_date < before).map(pick).filter((v): v is number => v !== null);
    return xs.length >= 5 ? median(xs) : null;
  };

  // sleep: score if the watch gives one, else hours
  const score = recent((h) => h.sleep_score);
  const mins = recent((h) => h.sleep_minutes);
  if (score) signals.push({ key: "sleep", status: score.value < 60 ? "bad" : score.value < 70 ? "watch" : "good", value: score.value, baseline: null });
  else if (mins) signals.push({ key: "sleep", status: mins.value < 360 ? "bad" : mins.value < 420 ? "watch" : "good", value: mins.value, baseline: null });

  const hr = recent((h) => h.resting_hr);
  if (hr) {
    const b = baseline((h) => h.resting_hr, hr.date);
    if (b !== null) {
      const d = hr.value - b;
      signals.push({ key: "resting_hr", status: d >= 7 ? "bad" : d >= 4 ? "watch" : "good", value: hr.value, baseline: b });
    }
  }

  const hrv = recent((h) => h.hrv_ms);
  if (hrv) {
    const b = baseline((h) => h.hrv_ms, hrv.date);
    if (b !== null && b > 0) {
      const r = hrv.value / b;
      signals.push({ key: "hrv", status: r <= 0.85 ? "bad" : r <= 0.92 ? "watch" : "good", value: hrv.value, baseline: b });
    }
  }

  const bb = health.find((h) => h.entry_date === today && h.body_battery !== null);
  if (bb) signals.push({ key: "body_battery", status: bb.body_battery! < 25 ? "bad" : bb.body_battery! < 45 ? "watch" : "good", value: bb.body_battery!, baseline: null });

  // load: last 7 days against the weekly average of the last 28 (sessions before today)
  const past = sessions.filter((s) => s.date < today && s.date >= addDays(today, -28) && s.minutes > 0);
  if (past.length >= 4) {
    const acute = past.filter((s) => s.date >= addDays(today, -7)).reduce((a, s) => a + sessionLoad(s), 0);
    const chronic = past.reduce((a, s) => a + sessionLoad(s), 0) / 4;
    if (chronic > 0) {
      const ratio = Math.round((acute / chronic) * 100) / 100;
      signals.push({ key: "load", status: ratio > 1.5 ? "bad" : ratio > 1.3 ? "watch" : "good", value: ratio, baseline: 1 });
    }
  }
  // three hard days in a row without a break
  const hardDay = (d: string) => sessions.some((s) => s.date === d && ((s.effort ?? 0) >= 8 || s.minutes >= 90));
  if ([1, 2, 3].every((n) => hardDay(addDays(today, -n)))) signals.push({ key: "streak", status: "watch", value: 3, baseline: null });

  if (!signals.length) return null;
  const points = signals.reduce((a, s) => a + (s.status === "bad" ? 2 : s.status === "watch" ? 1 : 0), 0);
  const level: Level = points >= 4 ? "red" : points >= 2 ? "yellow" : "green";
  return { level, signals };
}
