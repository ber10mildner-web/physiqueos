import Link from "next/link";
import { getToday } from "@/lib/auth";
import { addDays } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { cx } from "@/components/ui";
import { DayBars } from "./charts";

// Owner analytics, German only on purpose (like the waitlist page). Everything here is a sum, never one person.

type Dashboard = {
  today: string;
  totals: {
    users: number;
    new_users: number;
    active_today: number;
    active_7d: number;
    active_30d: number;
    active_range: number;
    active_claude_7d: number;
    claude_connected: number;
    visits: number;
    waitlist: number;
  };
  daily: { day: string; active: number; claude: number; signups: number; visits: number }[];
  cohorts: { week: string; size: number; weeks: (number | null)[] }[];
  sources: { source: string; visits: number; waitlist: number; signups: number; active_7d: number; claude: number; eligible_7d: number; retained_7d: number }[];
  campaigns: { source: string; campaign: string; visits: number; signups: number }[];
  features: { key: string; users: number; count: number }[];
  connections: Record<"claude" | "garmin" | "strava" | "push" | "weekly_summary", number>;
};

const RANGES = [
  { key: "7", label: "7 Tage", days: 7 },
  { key: "30", label: "30 Tage", days: 30 },
  { key: "90", label: "90 Tage", days: 90 },
  { key: "alle", label: "Alles", days: undefined },
] as const;

const SOURCES: Record<string, string> = {
  pinterest: "Pinterest",
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  youtube: "YouTube",
  reddit: "Reddit",
  x: "X",
  google: "Google",
  suche: "Andere Suchmaschine",
  "andere-seite": "Andere Website",
  freunde: "Freunde (Einladungslink)",
  direkt: "Direkt / unbekannt",
};
const sourceName = (s: string) => SOURCES[s] ?? s;

const FEATURES: Record<string, string> = {
  food: "Essen eingetragen",
  recipe_log: "Rezept-Portion gegessen",
  recipe_new: "Rezept angelegt",
  claude: "Claude benutzt",
  workout: "Krafttraining",
  cardio: "Cardio",
  plan: "Training geplant",
  weight: "Gewicht",
  waist: "Taille",
  photo: "Fortschrittsfoto",
  water: "Wasser",
  skin: "Haut-Tagebuch",
};

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null);
const fmtPct = (v: number | null) => (v === null ? "–" : `${v} %`);
const weekLabel = (d: string) => `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}.`;

function Section({ title, hint, children, className }: { title: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-3xl border border-line bg-surface p-4 sm:p-5", className)}>
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="mt-0.5 text-xs leading-relaxed text-muted">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Stat({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-3 sm:p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="num mt-1 text-2xl font-semibold tabular-nums sm:text-3xl">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-faint">{sub}</div>}
    </div>
  );
}

/** One sentence on which platform is worth the time, only once there is enough data to say anything. */
function verdict(sources: Dashboard["sources"]): string {
  const real = sources.filter((s) => s.source !== "direkt");
  const enough = real.filter((s) => s.signups >= 5 || s.visits >= 50);
  if (enough.length === 0) {
    return "Noch zu wenig Daten für eine Empfehlung. Ab etwa 5 Konten oder 50 Besuchen pro Plattform steht hier, wo sich deine Zeit am meisten lohnt.";
  }
  const score = (s: Dashboard["sources"][number]) => s.signups + (s.eligible_7d > 0 ? s.retained_7d : 0);
  const best = [...enough].sort((a, b) => score(b) - score(a) || b.signups - a.signups)[0];
  const conv = pct(best.signups, best.visits);
  const keep = pct(best.retained_7d, best.eligible_7d);
  const parts = [`${sourceName(best.source)} bringt dir gerade am meisten: ${best.signups} neue Konten`];
  if (conv !== null) parts.push(`${conv} % der Besucher melden sich an`);
  if (keep !== null) parts.push(`${keep} % sind nach einer Woche noch dabei`);
  return `${parts.join(", ")}.`;
}

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const { tage, mit } = await searchParams;
  const range = RANGES.find((r) => r.key === tage) ?? RANGES[1];
  const withMe = mit === "mir";
  const since = range.days ? addDays(await getToday(), -(range.days - 1)) : "2026-01-01";
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_dashboard", { p_since: since, p_include_admins: withMe });
  const d = data as Dashboard | null;
  const href = (r: string, m: boolean) => `/admin?tage=${r}${m ? "&mit=mir" : ""}`;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-16 sm:px-6">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/settings" className="text-sm text-muted hover:text-text">
            ← Zur App
          </Link>
          <h1 className="text-[28px] font-semibold tracking-tight">Visely Analyse</h1>
          <p className="text-sm text-muted">Nur für dich sichtbar · Stand {d ? weekLabel(d.today) : "–"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <nav className="flex gap-1 rounded-2xl bg-surface-2 p-1">
            {RANGES.map((r) => (
              <Link
                key={r.key}
                href={href(r.key, withMe)}
                replace
                scroll={false}
                aria-current={r.key === range.key ? "page" : undefined}
                className={cx("rounded-xl px-3 py-2 text-[13px] font-medium", r.key === range.key ? "bg-surface-3 text-text" : "text-muted")}
              >
                {r.label}
              </Link>
            ))}
          </nav>
          <Link
            href={href(range.key, !withMe)}
            replace
            scroll={false}
            className="rounded-2xl bg-surface-2 px-3 py-3 text-[13px] font-medium text-muted"
            aria-pressed={withMe}
          >
            {withMe ? "✓ Mit meinem Konto" : "Ohne mein Konto"}
          </Link>
        </div>
      </header>

      {error || !d ? (
        <p className="rounded-2xl border border-line bg-surface p-4 text-sm">
          Das Dashboard konnte nicht geladen werden{error ? ` (${error.message})` : ""}. Wurde die SQL-Datei für das Dashboard schon in Supabase ausgeführt?
        </p>
      ) : (
        <Body d={d} range={range.label} />
      )}
    </main>
  );
}

function Body({ d, range }: { d: Dashboard; range: string }) {
  const t = d.totals;
  const daily = (k: "active" | "signups" | "visits" | "claude") => d.daily.map((x) => ({ day: x.day, value: Number(x[k]) }));
  const activeBase = Math.max(1, t.active_range);
  const features = [...d.features].sort((a, b) => b.users - a.users || b.count - a.count);
  const maxSignups = Math.max(1, ...d.sources.map((s) => s.signups));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Aktiv heute" value={t.active_today} />
        <Stat label="Aktiv letzte 7 Tage" value={t.active_7d} sub={`davon ${t.active_claude_7d} über Claude`} />
        <Stat label="Aktiv letzte 30 Tage" value={t.active_30d} />
        <Stat label="Konten gesamt" value={t.users} sub={`+${t.new_users} in ${range}`} />
        <Stat label="Mit Claude verbunden" value={t.claude_connected} sub={fmtPct(pct(t.claude_connected, t.users)) + " aller Konten"} />
        <Stat label={`Besuche über Links`} value={t.visits} sub={`${t.waitlist} auf die Warteliste`} />
      </div>

      <Section title="Wo lohnt sich deine Zeit?">
        <p className="text-sm leading-relaxed">{verdict(d.sources)}</p>
      </Section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Section title="Aktive Nutzer pro Tag" hint="Konten, die Visely an dem Tag geöffnet oder über Claude genutzt haben.">
          <DayBars data={daily("active")} label="Aktive Nutzer" />
        </Section>
        <Section title="Neue Konten pro Tag">
          <DayBars data={daily("signups")} label="Neue Konten" color="var(--protein)" />
        </Section>
        <Section title="Besuche über Links pro Tag" hint="Klicks aus Pins, Posts, Bios und anderen Websites.">
          <DayBars data={daily("visits")} label="Besuche" color="var(--fiber)" />
        </Section>
      </div>

      <Section
        title="Plattformen im Vergleich"
        hint={`Zeitraum: ${range}. „Nach 7 Tagen dabei“ zählt nur Konten, die schon mindestens eine Woche alt sind.`}
      >
        {d.sources.length === 0 ? (
          <p className="text-sm text-muted">Noch keine Besuche oder Anmeldungen in diesem Zeitraum.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[640px] text-sm tabular-nums">
              <thead>
                <tr className="text-left text-xs text-faint">
                  <th className="pb-2 font-medium">Plattform</th>
                  <th className="pb-2 text-right font-medium">Besuche</th>
                  <th className="pb-2 text-right font-medium">Warteliste</th>
                  <th className="pb-2 pl-4 font-medium">Neue Konten</th>
                  <th className="pb-2 text-right font-medium">Besuch → Konto</th>
                  <th className="pb-2 text-right font-medium">Nach 7 Tagen dabei</th>
                  <th className="pb-2 text-right font-medium">Aktiv (7 T.)</th>
                  <th className="pb-2 text-right font-medium">Mit Claude</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {d.sources.map((s) => (
                  <tr key={s.source}>
                    <td className="py-2 pr-2 font-medium">{sourceName(s.source)}</td>
                    <td className="py-2 text-right">{s.visits || "–"}</td>
                    <td className="py-2 text-right">{s.waitlist || "–"}</td>
                    <td className="py-2 pl-4">
                      <div className="flex items-center gap-2">
                        <span className="w-6 text-right font-semibold">{s.signups}</span>
                        <span className="h-2 rounded-full bg-accent" style={{ width: `${(s.signups / maxSignups) * 80}px` }} aria-hidden="true" />
                      </div>
                    </td>
                    <td className="py-2 text-right">{s.visits > 0 ? fmtPct(pct(s.signups, s.visits)) : "–"}</td>
                    <td className="py-2 text-right">
                      {s.eligible_7d > 0 ? (
                        <>
                          {fmtPct(pct(s.retained_7d, s.eligible_7d))}
                          <span className="ml-1 text-xs text-faint">
                            ({s.retained_7d}/{s.eligible_7d})
                          </span>
                        </>
                      ) : (
                        "–"
                      )}
                    </td>
                    <td className="py-2 text-right">{s.active_7d || "–"}</td>
                    <td className="py-2 text-right">{s.claude || "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Einzelne Pins und Posts" hint="Welcher Link Besucher und Konten bringt (utm_campaign).">
          {d.campaigns.length === 0 ? (
            <p className="text-sm text-muted">Noch keine Links mit Kampagne in diesem Zeitraum.</p>
          ) : (
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="text-left text-xs text-faint">
                  <th className="pb-2 font-medium">Pin / Post</th>
                  <th className="pb-2 text-right font-medium">Besuche</th>
                  <th className="pb-2 text-right font-medium">Konten</th>
                  <th className="pb-2 text-right font-medium">Quote</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {d.campaigns.map((c) => (
                  <tr key={`${c.source}/${c.campaign}`}>
                    <td className="max-w-0 truncate py-2 pr-2">
                      {sourceName(c.source)} · {c.campaign}
                    </td>
                    <td className="py-2 text-right">{c.visits || "–"}</td>
                    <td className="py-2 text-right font-semibold">{c.signups || "–"}</td>
                    <td className="py-2 text-right">{c.visits > 0 && c.signups > 0 ? fmtPct(pct(c.signups, c.visits)) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        <Section title="Wer bleibt dabei?" hint="Neue Konten pro Anmeldewoche und wie viel Prozent davon in Woche 1 bis 4 danach noch aktiv waren.">
          {d.cohorts.length === 0 ? (
            <p className="text-sm text-muted">Noch keine neuen Konten in den letzten 9 Wochen.</p>
          ) : (
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="text-left text-xs text-faint">
                  <th className="pb-2 font-medium">Woche ab</th>
                  <th className="pb-2 text-right font-medium">Neu</th>
                  {[1, 2, 3, 4].map((w) => (
                    <th key={w} className="pb-2 text-center font-medium">
                      W{w}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.cohorts.map((c) => (
                  <tr key={c.week}>
                    <td className="py-1 pr-2">{weekLabel(c.week)}</td>
                    <td className="py-1 pr-2 text-right">{c.size}</td>
                    {c.weeks.map((v, i) => (
                      <td key={i} className="p-0.5">
                        <div
                          className={cx("rounded-lg py-1.5 text-center text-xs", v === null ? "text-faint" : v >= 50 ? "font-semibold text-accent-ink" : "text-text")}
                          style={v === null ? undefined : { background: `color-mix(in oklab, var(--accent) ${Math.round(12 + v * 0.88)}%, var(--surface-2))` }}
                        >
                          {v === null ? "·" : `${v} %`}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Was genutzt wird" hint={`Anteil der ${t.active_range} aktiven Konten im Zeitraum, die die Funktion mindestens einmal genutzt haben. Dahinter die Anzahl Einträge.`}>
          <ul className="space-y-2">
            {features.map((f) => {
              const share = Math.min(100, Math.round((f.users / activeBase) * 100));
              return (
                <li key={f.key} className="grid grid-cols-[9.5rem_1fr_auto] items-center gap-3 text-sm">
                  <span className="truncate">{FEATURES[f.key] ?? f.key}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-surface-2">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${share}%` }} />
                  </span>
                  <span className="w-28 text-right tabular-nums">
                    {share} % <span className="text-xs text-faint">· {f.count}×</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section title="Verbindungen und Einstellungen" hint="Stand heute, über alle Konten.">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Claude verbunden" value={d.connections.claude} />
            <Stat label="Garmin verbunden" value={d.connections.garmin} />
            <Stat label="Strava verbunden" value={d.connections.strava} />
            <Stat label="Push-Mitteilungen an" value={d.connections.push} />
            <Stat label="Wochen-Zusammenfassung an" value={d.connections.weekly_summary} />
          </div>
        </Section>
      </div>

      <p className="px-1 text-xs leading-relaxed text-muted">
        Ohne Cookies und ohne fremde Tracker. Als „aktiv“ zählt ein Tag, an dem ein Konto die App geöffnet oder Claude mit Visely benutzt hat; gespeichert wird nur der
        Tag. Besuche zählen nur, wenn jemand über einen Link mit utm_source oder von einer anderen Website kommt. Alle Zahlen sind Summen, einzelne Personen sind hier nicht
        zu sehen. Dein eigenes Konto zählt nur mit, wenn du es oben einschaltest.
      </p>
    </div>
  );
}
