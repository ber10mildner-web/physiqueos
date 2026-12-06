import Link from "next/link";
import { Check } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { requireUser } from "@/lib/auth";
import { billingOn, getPlan, isFounder } from "@/lib/billing/server";
import { formatEuro, PLANS, remainingTrialEnd, type PlanKey } from "@/lib/billing/plan";
import { Button, Card, Notice, Page, PageHeader, SectionTitle } from "@/components/ui";
import { openPortal, startCheckout } from "./actions";

export default async function AboPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ t, locale }, plan, { email }, sp] = await Promise.all([getI18n(), getPlan(), requireUser(), searchParams]);
  const b = t.billing;
  const on = billingOn();
  const founder = on && (await isFounder(email));
  const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(locale === "en" ? "en-GB" : "de-DE", { day: "numeric", month: "long", year: "numeric" }) : "");
  const sub = plan.subscription;
  const subscribed = plan.reason === "subscription";
  const status = typeof sp.status === "string" ? sp.status : null;
  const trialEnd = plan.reason === "trial" ? remainingTrialEnd(plan.trialEndsAt, new Date()) : null;

  const statusText = !on
    ? b.offNote
    : plan.reason === "comp"
      ? b.statusComp
      : plan.reason === "trial"
        ? fmt(b.statusTrial, { days: plan.trialDaysLeft ?? 0 })
        : subscribed && sub?.status === "past_due"
          ? b.statusPastDue
          : subscribed && sub?.cancelAtPeriodEnd
            ? fmt(b.statusEnds, { date: date(sub.periodEnd) })
            : subscribed
              ? fmt(b.statusActive, { date: date(sub?.periodEnd ?? null) })
              : b.statusFree;

  const offers: PlanKey[] = founder ? ["founder", "monthly"] : ["yearly", "monthly"];
  const showOffers = on && !subscribed && plan.reason !== "comp";

  return (
    <Page>
      <PageHeader title={b.title} back={{ href: "/settings", label: t.settings.title }} />
      <div className="space-y-4">
        {status === "success" && <Notice tone="success">{b.success}</Notice>}
        {status === "canceled" && <Notice>{b.canceled}</Notice>}
        {status === "error" && <Notice tone="error">{b.error}</Notice>}

        <Card>
          <p className="text-sm">{statusText}</p>
          {on && subscribed && (
            <form action={openPortal} className="mt-3">
              <Button variant="secondary" type="submit">
                {b.manage}
              </Button>
              <p className="mt-1 text-xs text-faint">{b.manageHint}</p>
            </form>
          )}
        </Card>

        <Card>
          <p className="mb-3 text-sm text-muted">{b.intro}</p>
          <SectionTitle>{b.proTitle}</SectionTitle>
          <ul className="space-y-2 text-sm">
            {b.proFeatures.map((f) => (
              <li key={f} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-accent" /> {f}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm font-medium">{b.freeTitle}</p>
          <p className="text-sm text-muted">{b.freeText}</p>
        </Card>

        {showOffers && (
          <div className="space-y-3">
            {offers.map((key) => {
              const p = PLANS[key];
              const price = formatEuro(p.cents, locale);
              return (
                <Card key={key}>
                  <form action={startCheckout} className="space-y-2">
                    <input type="hidden" name="plan" value={key} />
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-semibold">{b[key]}</span>
                      <span className="font-semibold">{fmt(p.interval === "month" ? b.perMonth : b.perYear, { price })}</span>
                    </div>
                    {key === "yearly" && <p className="text-xs text-muted">{fmt(b.yearlyHint, { price: formatEuro(Math.round(p.cents / 12), locale) })}</p>}
                    {key === "founder" && <p className="text-xs text-muted">{fmt(b.founderHint, { price })}</p>}
                    <Button type="submit" className="w-full">
                      {b.choose}
                    </Button>
                  </form>
                </Card>
              );
            })}
            {trialEnd && <p className="text-xs text-muted">{fmt(b.trialKept, { date: date(new Date(trialEnd * 1000).toISOString()) })}</p>}
            <p className="text-xs text-faint">
              {b.checkoutNote}{" "}
              <Link href="/agb" className="underline underline-offset-2">
                {b.terms}
              </Link>
              {" · "}
              <Link href="/widerruf" className="underline underline-offset-2">
                {b.withdrawal}
              </Link>
            </p>
          </div>
        )}

        {on && (
          <p className="text-center">
            <Link href="/kuendigen" className="text-sm font-medium underline underline-offset-2">
              {b.cancelLink}
            </Link>
          </p>
        )}
      </div>
    </Page>
  );
}
