import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { requireUser } from "@/lib/auth";
import { siteOrigin } from "@/lib/billing/server";
import { inviteUrl } from "@/lib/referral";
import { Card, Notice, Page, PageHeader } from "@/components/ui";
import { ShareInvite } from "./share-invite";

export default async function InvitePage() {
  const [{ t }, { supabase }, origin] = await Promise.all([getI18n(), requireUser(), siteOrigin()]);
  const r = t.referral;
  const { data: code, error } = await supabase.rpc("ensure_referral_code");
  const { data: counts } = error ? { data: null } : await supabase.rpc("my_referrals");
  const row = (Array.isArray(counts) ? counts[0] : counts) as { joined: number; active: number } | null;
  const joined = Number(row?.joined ?? 0);
  const active = Number(row?.active ?? 0);
  const url = code ? inviteUrl(origin, String(code)) : null;

  return (
    <Page>
      <PageHeader title={r.title} back={{ href: "/settings", label: t.settings.title }} />
      <div className="space-y-4">
        <Card>
          <p className="text-[15px] leading-snug">{r.intro}</p>
          {url ? (
            <div className="mt-4">
              <ShareInvite url={url} />
            </div>
          ) : (
            <div className="mt-4">
              <Notice tone="warn">{r.unavailable}</Notice>
            </div>
          )}
        </Card>
        {url && (
          <Card>
            <div className="flex items-end gap-6">
              <div>
                <div className="num text-3xl font-semibold">{joined}</div>
                <div className="text-xs text-muted">{r.joined}</div>
              </div>
              <div>
                <div className="num text-3xl font-semibold">{active}</div>
                <div className="text-xs text-muted">{r.active}</div>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted">{joined === 0 ? r.none : fmt(r.thanks, { n: joined })}</p>
          </Card>
        )}
        <Card>
          <div className="mb-1 text-sm font-medium">{r.rewardTitle}</div>
          <p className="text-sm text-muted">{r.reward}</p>
          <p className="mt-2 text-xs text-faint">{r.fair}</p>
        </Card>
      </div>
    </Page>
  );
}
