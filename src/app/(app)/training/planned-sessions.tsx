"use client";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { formatDate } from "@/lib/dates";
import { formatNumber } from "@/lib/format";
import type { PlannedSession } from "@/lib/sport";
import { cx } from "@/components/ui";
import { deletePlannedSessionAction } from "./actions";

/** The training plan's upcoming sessions (written by Claude through the connector). */
export function PlannedSessions({ sessions }: { sessions: PlannedSession[] }) {
  const { t, locale } = useI18n();
  const [pending, start] = useTransition();
  if (!sessions.length) return <p className="text-sm text-muted">{t.plan.upcomingEmpty}</p>;
  return (
    <ul className="space-y-2">
      {sessions.map((s) => {
        const sub = [
          formatDate(s.session_date, locale, { weekday: "short", day: "numeric", month: "short" }),
          s.distance_km !== null ? `${formatNumber(s.distance_km, locale, 1)} km` : null,
          s.duration_min !== null ? `${formatNumber(s.duration_min, locale)} min` : null,
          s.intensity ? t.plan.intensities[s.intensity] : null,
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <li key={s.id} className={cx("flex items-start gap-3 rounded-2xl bg-surface-2 px-4 py-2.5", s.activity === "rest" && "opacity-70")}>
            <div className="min-w-0 flex-1">
              <div className="font-medium leading-snug">
                {s.title} <span className="text-xs font-normal text-faint">· {t.plan.activities[s.activity]}</span>
              </div>
              <div className="num text-xs text-muted">{sub}</div>
              {s.details && <p className="mt-1 text-xs leading-snug text-muted">{s.details}</p>}
            </div>
            <button
              type="button"
              aria-label={t.plan.deleteOne}
              disabled={pending}
              onClick={() => start(async () => void (await deletePlannedSessionAction(s.id)))}
              className="grid size-9 shrink-0 place-items-center rounded-xl text-faint transition hover:bg-surface-3 hover:text-danger"
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
