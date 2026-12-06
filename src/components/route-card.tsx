"use client";
import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import { paceLabel } from "@/lib/training/pace";
import { decodePolyline, routePath } from "@/lib/route/polyline";
import type { StravaOverview } from "@/lib/strava/activity";
import type { CardioActivity, CardioSession } from "@/lib/data/types";
import type { CardioRoute } from "@/lib/data/training";
import { stravaOverviewAction, type StravaOverviewResult } from "@/app/(app)/training/strava-actions";

/** Strava's brand orange, required for the "View on Strava" link. */
const STRAVA_ORANGE = "#FC5200";
const W = 320;
const H = 180;

/** The route drawn as a glowing line on a dotted background: no map tiles, nothing to load, works offline. */
function RouteArt({ polyline }: { polyline: string }) {
  const id = useId().replace(/:/g, "");
  const path = useMemo(() => routePath(decodePolyline(polyline), W, H, 20), [polyline]);
  if (!path) return null;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-hidden>
      <defs>
        <pattern id={`dots-${id}`} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1" fill="currentColor" opacity="0.12" />
        </pattern>
        <linearGradient id={`line-${id}`} x1={path.start[0]} y1={path.start[1]} x2={path.end[0]} y2={path.end[1]} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor={STRAVA_ORANGE} />
        </linearGradient>
        <filter id={`glow-${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <rect width={W} height={H} fill={`url(#dots-${id})`} />
      <path d={path.d} fill="none" stroke={`url(#line-${id})`} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity="0.45" filter={`url(#glow-${id})`} />
      <path d={path.d} fill="none" stroke={`url(#line-${id})`} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={path.end[0]} cy={path.end[1]} r="5.5" fill="var(--surface)" stroke={STRAVA_ORANGE} strokeWidth="2.5" />
      <circle cx={path.start[0]} cy={path.start[1]} r="5.5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />
    </svg>
  );
}

function Stat({ label, value, unit, sub }: { label: string; value: string; unit?: string; sub?: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] uppercase tracking-wide text-faint">{label}</div>
      <div className="num truncate text-xl font-semibold leading-tight">
        {value}
        {unit && <span className="ml-0.5 text-xs font-normal text-muted">{unit}</span>}
      </div>
      {sub && <div className="num text-[11px] text-muted">{sub}</div>}
    </div>
  );
}

const duration = (min: number) => {
  const s = Math.round(min * 60);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
};

/** What the route card shows; filled from the Garmin sync or live from Strava. */
export interface RouteData {
  name: string | null;
  activity: CardioActivity;
  startTime: string | null;
  polyline: string | null;
  distanceKm: number | null;
  movingMin: number;
  elevationM: number | null;
  avgHr: number | null;
  maxHr: number | null;
  avgSpeedKmh: number | null;
}

/** Route drawing plus headline stats. Pure view (also used for previews with demo data). */
export function RouteView({ route: o, note, link }: { route: RouteData; note: string; link?: { href: string; label: string; color?: string } }) {
  const { t, locale } = useI18n();
  const c = t.strava.card;
  const stats: { label: string; value: string; unit?: string; sub?: string }[] = [];
  if (o.distanceKm !== null) stats.push({ label: c.distance, value: formatNumber(o.distanceKm, locale, 2), unit: "km" });
  stats.push({ label: c.time, value: duration(o.movingMin) });
  if (o.activity === "swim" && o.distanceKm) {
    const per100 = paceLabel(o.distanceKm * 10, o.movingMin);
    if (per100) stats.push({ label: c.pace, value: per100, unit: "/100 m" });
  } else if (o.activity === "bike" || o.activity === "row" || o.activity === "other") {
    if (o.avgSpeedKmh) stats.push({ label: c.speed, value: formatNumber(o.avgSpeedKmh, locale, 1), unit: "km/h" });
  } else {
    const pace = paceLabel(o.distanceKm, o.movingMin);
    if (pace) stats.push({ label: c.pace, value: pace, unit: "/km" });
  }
  if (o.elevationM !== null) stats.push({ label: c.elevation, value: formatNumber(o.elevationM, locale), unit: "m" });
  if (o.avgHr !== null) stats.push({ label: c.heartRate, value: String(o.avgHr), unit: "bpm", sub: o.maxHr ? fmt(c.maxHr, { hr: o.maxHr }) : undefined });

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex items-baseline justify-between gap-3 px-3 pt-3">
        <div className="min-w-0 truncate font-semibold">{o.name ?? t.training.activities[o.activity]}</div>
        {o.startTime && <div className="num shrink-0 text-xs text-muted">{fmt(c.startedAt, { time: o.startTime })}</div>}
      </div>
      {o.polyline ? (
        <div className="text-text">
          <RouteArt polyline={o.polyline} />
        </div>
      ) : (
        <p className="px-3 pt-2 text-xs text-muted">{c.noMap}</p>
      )}
      <div className="grid grid-cols-3 gap-x-3 gap-y-3 px-3 py-3">
        {stats.slice(0, 6).map((s) => (
          <Stat key={s.label} {...s} />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2 text-xs">
        <span className="text-faint">{note}</span>
        {link && (
          <a href={link.href} target="_blank" rel="noreferrer" className="shrink-0 whitespace-nowrap font-bold" style={{ color: link.color }}>
            {link.label}
          </a>
        )}
      </div>
    </div>
  );
}

/** One Strava activity, with Strava's required attribution and "View on Strava" link. */
export function StravaRouteView({ overview: o }: { overview: StravaOverview }) {
  const { t } = useI18n();
  const c = t.strava.card;
  return (
    <RouteView
      route={o}
      note={o.fromGarmin ? `${c.source} · ${c.garmin}` : c.source}
      link={{ href: `https://www.strava.com/activities/${o.id}`, label: c.viewOnStrava, color: STRAVA_ORANGE }}
    />
  );
}

/** A Garmin session with its synced route (stored in Visely, no request when opened). */
export function GarminRouteView({ session, route }: { session: CardioSession; route: CardioRoute }) {
  const { t } = useI18n();
  const moving = route.moving_min ?? session.duration_min;
  return (
    <RouteView
      route={{
        name: session.sport_name ?? session.notes,
        activity: session.activity,
        startTime: route.start_time,
        polyline: route.route_polyline || null,
        distanceKm: session.distance_km,
        movingMin: moving,
        elevationM: route.elevation_gain_m,
        avgHr: session.avg_hr,
        maxHr: route.max_hr,
        avgSpeedKmh: session.distance_km && moving > 0 ? Math.round((session.distance_km / (moving / 60)) * 10) / 10 : null,
      }}
      note={t.strava.card.garmin}
      link={route.source_id ? { href: `https://connect.garmin.com/modern/activity/${route.source_id}`, label: t.strava.card.viewOnGarmin } : undefined}
    />
  );
}

/** Loads the matching Strava activity live when a session is opened. Renders nothing when there is no match. */
export function StravaRouteCard({ sessionId }: { sessionId: string }) {
  const { t } = useI18n();
  const c = t.strava.card;
  const [res, setRes] = useState<StravaOverviewResult | null>(null);
  useEffect(() => {
    let live = true;
    stravaOverviewAction(sessionId)
      .then((r) => live && setRes(r))
      .catch(() => live && setRes({ ok: false, error: "failed" }));
    return () => {
      live = false;
    };
  }, [sessionId]);

  if (!res) return <div className="h-28 animate-pulse rounded-2xl bg-surface-2 p-3 text-xs text-faint">{c.loading}</div>;
  if (res.ok) return res.overview ? <StravaRouteView overview={res.overview} /> : <p className="text-xs text-faint">{c.none}</p>;
  if (res.error === "not_connected") return null;
  if (res.error === "reconnect")
    return (
      <p className="text-xs text-warn">
        {c.reconnect}{" "}
        <Link href="/settings/strava" className="underline">
          {t.strava.reconnect}
        </Link>
      </p>
    );
  return <p className="text-xs text-faint">{res.error === "rate_limit" ? c.rateLimit : c.failed}</p>;
}
