import { redirect } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { requireUser } from "@/lib/auth";
import { isStravaConfigured } from "@/lib/strava/client";
import { Card, Notice, Page, PageHeader, SectionTitle } from "@/components/ui";
import { StravaConnectButton, StravaDisconnect } from "./strava-form";

const ERRORS = ["server", "denied", "scope", "state", "exchange", "save"] as const;

export default async function StravaPage({ searchParams }: PageProps<"/settings/strava">) {
  // Strava is off unless the operator set up a Strava API app (paid Strava subscription): no page, no menu entry.
  if (!isStravaConfigured()) redirect("/settings");
  const { t } = await getI18n();
  const { supabase, userId } = await requireUser();
  const sp = await searchParams;
  const { data: conn } = await supabase.from("strava_connections").select("athlete_name, status, last_error").eq("user_id", userId).maybeSingle();
  const errorKey = ERRORS.find((e) => e === sp.fehler);
  const s = t.strava;
  return (
    <Page>
      <PageHeader title={s.title} back={{ href: "/settings", label: t.settings.title }} />
      <div className="space-y-4">
        <Card>
          <p className="text-sm text-muted">{s.intro}</p>
          <p className="mt-2 text-xs text-faint">{s.privacy}</p>
        </Card>
        {sp.verbunden && conn && <Notice tone="success">{s.justConnected}</Notice>}
        {errorKey && <Notice tone="error">{s.errors[errorKey]}</Notice>}
        {conn ? (
          <Card>
            <SectionTitle>{s.connected}</SectionTitle>
            <p className="mb-1 text-sm">{conn.athlete_name ? fmt(s.connectedAs, { name: conn.athlete_name }) : s.connected}</p>
            {conn.status === "error" && conn.last_error && <p className="mb-3 text-sm text-warn">{fmt(s.error, { error: conn.last_error })}</p>}
            <div className="mt-3 flex gap-2">
              {conn.status === "error" && <StravaConnectButton label={s.reconnect} />}
              <StravaDisconnect />
            </div>
          </Card>
        ) : (
          <Card>
            <StravaConnectButton label={s.connect} />
            <p className="mt-3 text-xs text-faint">{s.limit}</p>
          </Card>
        )}
      </div>
    </Page>
  );
}
