import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { getSportProfile } from "@/lib/data/sport";
import { getBodyGoal } from "@/lib/data/body-goal";
import { goalLabel } from "@/lib/body/goal-label";
import { getToday } from "@/lib/auth";
import { Card, Page, PageHeader, SectionTitle } from "@/components/ui";
import { SportForm } from "../sport-form";

export default async function SportSettingsPage() {
  const [{ t }, sport, today, body] = await Promise.all([getI18n(), getSportProfile(), getToday(), getBodyGoal()]);
  const label = goalLabel(body, t);
  return (
    <Page>
      <PageHeader title={t.sport.title} back={{ href: "/settings", label: t.settings.title }} />
      <div className="space-y-4">
        <Card>
          <SportForm sport={sport} today={today} />
        </Card>
        {/* Both goals count together: the body goal sets calories and protein, the sport goal the training. */}
        <Link href="/body#ziel" className="block">
          <Card className="transition hover:bg-surface-2/60">
            <SectionTitle>{t.sport.bodyGoalTitle}</SectionTitle>
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium leading-snug">{label ?? t.bodyGoal.noGoal}</p>
                <p className="mt-1 text-xs text-muted">{t.sport.bodyGoalHint}</p>
              </div>
              <ChevronRight className="size-5 shrink-0 text-faint" />
            </div>
          </Card>
        </Link>
      </div>
    </Page>
  );
}
