import { Flame } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import type { Burn } from "@/lib/nutrition/burn";
import { formatNumber } from "@/lib/format";
import { cx } from "./ui";
import { GarminRefresh } from "./garmin-refresh";
import { balanceTone, balanceToneClass } from "@/lib/nutrition/balance-tone";

export interface BalanceDay {
  intake: number;
  /** Number of diary entries (0 = nothing logged, balance is meaningless). */
  entries: number;
  burn: Burn | null;
  /** Calorie target of that day (contains the planned deficit). */
  target?: number | null;
}

/**
 * Yesterday's finished balance (reliable, the one to judge), and below it a
 * small "today so far" line with how fresh the Garmin data is. Garmin only
 * updates when the watch syncs with the phone, so today's number lags.
 */
export function EnergyBalance({
  yesterday,
  today,
  garmin,
  t,
  locale,
}: {
  yesterday: BalanceDay;
  today: BalanceDay;
  /** null: no Garmin data. `todayLabel` says how fresh today's data is; `yesterdayIncomplete` names the last sync if it was before midnight. */
  garmin: { todayLabel: string; yesterdayIncomplete: string | null } | null;
  t: Dictionary;
  locale: string;
}) {
  const burn = yesterday.burn;
  if (!burn && !today.burn) {
    return (
      <div className="flex items-start gap-3">
        <Flame className="mt-0.5 size-5 shrink-0 text-carbs" />
        <p className="text-sm text-muted">{t.burn.missingProfile}</p>
      </div>
    );
  }
  const signed = (n: number) => `${n > 0 ? "+" : ""}${formatNumber(n, locale)}`;
  const logged = yesterday.entries > 0;
  const balance = burn && logged ? Math.round(yesterday.intake - burn.total) : null;
  const tone = balance === null || !burn ? null : balanceTone(balance, yesterday.target != null ? yesterday.target - burn.total : null);
  const todayBalance = today.burn && today.entries > 0 ? Math.round(today.intake - today.burn.total) : null;
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-muted">{t.burn.yesterday}</p>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Cell label={t.burn.eaten} value={logged ? formatNumber(yesterday.intake, locale) : "–"} />
        <Cell label={t.burn.burned} value={burn ? formatNumber(burn.total, locale) : "–"} icon />
        <Cell label={t.burn.balance} value={balance === null ? "–" : signed(balance)} tone={tone ? balanceToneClass[tone] : undefined} />
      </div>
      {tone === "deficit" && <p className="mt-2 text-xs text-warn">{t.burn.deficitTooBig}</p>}
      {!logged && <p className="mt-2 text-xs text-faint">{t.burn.yesterdayEmpty}</p>}
      {garmin?.yesterdayIncomplete && <p className="mt-2 text-xs text-warn">{fmt(t.burn.yesterdayIncomplete, { at: garmin.yesterdayIncomplete })}</p>}

      {burn && (
        <details className="group mt-3 rounded-2xl bg-surface-2 px-3 py-2 text-sm">
          <summary className="cursor-pointer list-none text-xs text-muted">
            {burn.basis === "garmin" ? t.burn.basisGarmin : t.burn.basisEstimate} <span className="text-faint group-open:hidden">· {t.burn.howCalculated}</span>
          </summary>
          <ul className="mt-2 space-y-1">
            {burn.parts.map((p) => (
              <li key={p.key} className="flex justify-between gap-3">
                <span className="text-muted">{t.burn.parts[p.key]}</span>
                <span className="num">{formatNumber(p.kcal, locale)} kcal</span>
              </li>
            ))}
          </ul>
          {burn.gymWithoutDuration > 0 && <p className="mt-2 text-xs text-warn">{fmt(t.burn.gymNoDuration, { n: burn.gymWithoutDuration })}</p>}
          <p className="mt-2 text-xs text-faint">{t.burn.note}</p>
        </details>
      )}

      {today.burn && (
        <div className="mt-3 border-t border-line pt-3 text-sm">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-muted">{t.burn.todaySoFar}</span>
            <span className="num text-muted">
              {formatNumber(today.intake, locale)} <span className="text-faint">{t.burn.eaten}</span> · {formatNumber(today.burn.total, locale)}{" "}
              <span className="text-faint">{t.burn.burned}</span>
              {todayBalance !== null && (
                <>
                  {" "}· <span className={todayBalance > 0 ? "text-carbs" : "text-fiber"}>{signed(todayBalance)}</span>
                </>
              )}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 text-xs text-faint">
            <span>{garmin ? garmin.todayLabel : t.burn.todayEstimate}</span>
            {garmin && <GarminRefresh />}
          </div>
        </div>
      )}
    </div>
  );
}

function Cell({ label, value, tone, icon }: { label: string; value: string; tone?: string; icon?: boolean }) {
  return (
    <div className="rounded-2xl bg-surface-2 px-2 py-2.5">
      <div className="num flex items-center justify-center gap-1 text-lg font-semibold tracking-tight">
        {icon && <Flame className="size-4 text-carbs" />}
        <span className={cx(tone)}>{value}</span>
      </div>
      <div className="text-[11px] text-muted">{label}</div>
    </div>
  );
}
