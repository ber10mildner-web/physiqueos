import { notFound } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { getToday } from "@/lib/auth";
import { addDays } from "@/lib/dates";
import { isAppAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { Card, EmptyState, Notice, Page, PageHeader, SegmentLinks } from "@/components/ui";

// Operator-only statistic, German only on purpose (like the waitlist page).

type Row = { source: string; campaign: string | null; visits: number; waitlist: number; signups: number };
type Sum = Omit<Row, "campaign">;

const RANGES = [
  { key: "7", label: "7 Tage", days: 7 },
  { key: "30", label: "30 Tage", days: 30 },
  { key: "alle", label: "Alles", days: undefined },
] as const;

const NAMES: Record<string, string> = {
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

function total(rows: Row[], key: (r: Row) => string): (Sum & { key: string })[] {
  const map = new Map<string, Sum & { key: string }>();
  for (const r of rows) {
    const k = key(r);
    const s = map.get(k) ?? { key: k, source: r.source, visits: 0, waitlist: 0, signups: 0 };
    s.visits += Number(r.visits);
    s.waitlist += Number(r.waitlist);
    s.signups += Number(r.signups);
    map.set(k, s);
  }
  return [...map.values()].sort((a, b) => b.signups - a.signups || b.waitlist - a.waitlist || b.visits - a.visits);
}

function Table({ rows, label }: { rows: (Sum & { key: string })[]; label: (r: Sum & { key: string }) => string }) {
  return (
    <table className="w-full text-sm tabular-nums">
      <thead>
        <tr className="text-left text-xs text-faint">
          <th className="pb-2 font-medium">Quelle</th>
          <th className="pb-2 text-right font-medium">Besuche</th>
          <th className="pb-2 text-right font-medium">Warteliste</th>
          <th className="pb-2 text-right font-medium">Konten</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.map((r) => (
          <tr key={r.key}>
            <td className="max-w-0 truncate py-2 pr-2">{label(r)}</td>
            <td className="py-2 text-right">{r.visits || "–"}</td>
            <td className="py-2 text-right">{r.waitlist || "–"}</td>
            <td className="py-2 text-right font-semibold">
              {r.signups || "–"}
              {r.visits > 0 && r.signups > 0 && <span className="ml-1 text-xs font-normal text-muted">({Math.round((r.signups / r.visits) * 100)} %)</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function TrafficPage({ searchParams }: PageProps<"/settings/herkunft">) {
  if (!(await isAppAdmin())) notFound();
  const { t } = await getI18n();
  const { tage } = await searchParams;
  const range = RANGES.find((r) => r.key === tage) ?? RANGES[1];
  const since = range.days ? addDays(await getToday(), -(range.days - 1)) : "2000-01-01";

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("traffic_report", { p_since: since });
  const rows = (data ?? []) as Row[];
  const bySource = total(rows, (r) => r.source);
  const byCampaign = total(
    rows.filter((r) => r.campaign),
    (r) => `${r.source}/${r.campaign}`,
  );
  const name = (s: string) => NAMES[s] ?? s;

  return (
    <Page>
      <PageHeader title={t.settings.hub.trafficTitle} back={{ href: "/settings", label: t.settings.title }} />
      <div className="space-y-4">
        <SegmentLinks items={RANGES.map((r) => ({ href: `/settings/herkunft?tage=${r.key}`, label: r.label, active: r.key === range.key }))} />
        {error ? (
          <Notice tone="error">Die Auswertung konnte nicht geladen werden ({error.message}).</Notice>
        ) : rows.length === 0 ? (
          <EmptyState>Noch keine Besuche über Links. Sobald jemand auf einen Pin oder Post klickt, steht er hier.</EmptyState>
        ) : (
          <>
            <Card>
              <h2 className="mb-3 font-semibold">Nach Plattform</h2>
              <Table rows={bySource} label={(r) => name(r.source)} />
            </Card>
            {byCampaign.length > 0 && (
              <Card>
                <h2 className="mb-3 font-semibold">Nach Pin / Post</h2>
                <Table rows={byCampaign} label={(r) => `${name(r.source)} · ${r.key.split("/")[1]}`} />
              </Card>
            )}
          </>
        )}
        <p className="px-1 text-xs leading-relaxed text-muted">
          Gezählt wird ohne Cookies: ein Besuch, wenn jemand über einen Link mit utm_source oder von einer anderen Website auf visely.de, die Anmeldung oder die
          Warteliste kommt. Wer die Adresse direkt eintippt oder die App vom Homescreen öffnet, zählt nicht als Besuch. Konten und Wartelisten-Einträge ohne Link
          stehen unter „Direkt / unbekannt“. Die Prozentzahl ist Konten je Besuch.
        </p>
      </div>
    </Page>
  );
}
