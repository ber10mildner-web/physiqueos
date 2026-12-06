import { getI18n } from "@/lib/i18n/server";
import { getGoalOn, getLatestWeight, getProfile } from "@/lib/data";
import { getToday, requireUser } from "@/lib/auth";
import { Card, Page, PageHeader, SectionTitle } from "@/components/ui";
import { CoachCard } from "@/components/coach-card";
import { loadCoach } from "@/lib/coach";
import { GoalForm } from "../goal-form";
import { getSportProfile } from "@/lib/data/sport";
import { getPlan } from "@/lib/billing/server";
import { ProTeaser } from "@/components/pro-teaser";

export default async function GoalsSettingsPage() {
  const [{ t }, profile, weight, today, ctx] = await Promise.all([getI18n(), getProfile(), getLatestWeight(), getToday(), requireUser()]);
  const [goal, coach, sport, plan] = await Promise.all([getGoalOn(today), loadCoach(today, ctx, { profile }), getSportProfile(ctx), getPlan()]);
  return (
    <Page>
      <PageHeader title={t.settings.hub.goalsTitle} back={{ href: "/settings", label: t.settings.title }} />
      <div className="space-y-4">
        <Card>
          <SectionTitle>{t.settings.goals}</SectionTitle>
          <GoalForm profile={profile} latestWeightKg={weight?.weight_kg ?? null} goal={goal} today={today} bodyGoal={coach.goal} sportType={sport.sport_type} />
        </Card>
        {plan.pro ? <CoachCard coach={coach} always /> : <ProTeaser title={t.billing.lockedTitle} text={t.billing.lockedCoach} cta={t.billing.seePro} />}
      </div>
    </Page>
  );
}
