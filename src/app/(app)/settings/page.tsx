import Link from "next/link";
import { ChevronRight, FileUp, LayoutGrid, Sparkles, Watch } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { getGoalOn, getLatestWeight, getProfile } from "@/lib/data";
import { getToday, requireUser } from "@/lib/auth";
import { Card, Page, PageHeader, SectionTitle, buttonClass } from "@/components/ui";
import { ProfileForm } from "./profile-form";
import { MealSlotsForm } from "./meal-slots-form";
import { mealSlotsOf } from "@/lib/nutrition/meal-slots";
import { GoalForm } from "./goal-form";
import { CoachCard } from "@/components/coach-card";
import { loadCoach } from "@/lib/coach";
import { LanguageSwitch } from "./language-switch";
import { ThemeSwitch } from "./theme-switch";
import { cookies } from "next/headers";
import { isTheme, THEME_COOKIE } from "@/lib/theme";
import { signOut } from "@/app/login/actions";
import { fmt } from "@/lib/i18n";
import { LegalLinks } from "@/components/legal/legal-page";
import { WeeklySummaryToggle } from "@/components/weekly-summary-toggle";
import { vapidPublicKey } from "@/lib/push";
import { AccountData } from "./account-data";
import { FeedbackForm } from "./feedback-form";

export default async function SettingsPage() {
  const [{ t }, profile, weight, today, ctx] = await Promise.all([getI18n(), getProfile(), getLatestWeight(), getToday(), requireUser()]);
  const { email } = ctx;
  const [goal, coach] = await Promise.all([getGoalOn(today), loadCoach(today, ctx, { profile })]);
  const themeCookie = (await cookies()).get(THEME_COOKIE)?.value;

  return (
    <Page>
      <PageHeader title={t.settings.title} />
      <div className="space-y-4">
        <Card>
          <SectionTitle>{t.settings.goals}</SectionTitle>
          <GoalForm profile={profile} latestWeightKg={weight?.weight_kg ?? null} goal={goal} today={today} bodyGoal={coach.goal} />
        </Card>
        <CoachCard coach={coach} always />
        <Card>
          <SectionTitle>{t.mealSetup.title}</SectionTitle>
          <MealSlotsForm slots={mealSlotsOf(profile)} />
        </Card>
        <Card>
          <SectionTitle>{t.settings.profile}</SectionTitle>
          <ProfileForm profile={profile} />
        </Card>
        <Link href="/settings/connect" className="block">
          <Card className="flex items-center gap-3 transition hover:bg-surface-2">
            <div className="grid size-11 place-items-center rounded-2xl bg-surface-3">
              <Sparkles className="size-5 text-accent" />
            </div>
            <div className="flex-1">
              <div className="font-medium">{t.connect.title}</div>
              <div className="text-sm text-muted">{t.connect.settingsHint}</div>
            </div>
            <ChevronRight className="size-5 text-faint" />
          </Card>
        </Link>
        <Link href="/settings/import" className="block">
          <Card className="flex items-center gap-3 transition hover:bg-surface-2">
            <div className="grid size-11 place-items-center rounded-2xl bg-surface-3">
              <FileUp className="size-5 text-accent" />
            </div>
            <div className="flex-1">
              <div className="font-medium">{t.dataImport.title}</div>
              <div className="text-sm text-muted">{t.dataImport.settingsHint}</div>
            </div>
            <ChevronRight className="size-5 text-faint" />
          </Card>
        </Link>
        <Card>
          <WeeklySummaryToggle enabled={profile?.weekly_summary ?? false} vapidKey={vapidPublicKey()} />
        </Card>
        {profile?.show_health && (
          <Link href="/settings/garmin" className="block">
            <Card className="flex items-center gap-3 transition hover:bg-surface-2">
              <div className="grid size-11 place-items-center rounded-2xl bg-surface-3">
                <Watch className="size-5 text-accent" />
              </div>
              <div className="flex-1">
                <div className="font-medium">{t.garmin.title}</div>
                <div className="text-sm text-muted">{t.health.title}</div>
              </div>
              <ChevronRight className="size-5 text-faint" />
            </Card>
          </Link>
        )}
        <Link href="/settings/widget" className="block">
          <Card className="flex items-center gap-3 transition hover:bg-surface-2">
            <div className="grid size-11 place-items-center rounded-2xl bg-surface-3">
              <LayoutGrid className="size-5 text-accent" />
            </div>
            <div className="flex-1">
              <div className="font-medium">{t.widget.title}</div>
              <div className="text-sm text-muted">{t.widget.link}</div>
            </div>
            <ChevronRight className="size-5 text-faint" />
          </Card>
        </Link>
        <Card>
          <SectionTitle>{t.settings.language}</SectionTitle>
          <LanguageSwitch />
        </Card>
        <Card>
          <SectionTitle>{t.settings.theme}</SectionTitle>
          <ThemeSwitch current={isTheme(themeCookie) ? themeCookie : "system"} />
        </Card>
        <Card>
          <SectionTitle>{t.settings.account}</SectionTitle>
          {email && <p className="mb-3 text-sm text-muted">{fmt(t.settings.signedInAs, { email })}</p>}
          <form action={signOut}>
            <button className={buttonClass("secondary")} type="submit">
              {t.auth.signOut}
            </button>
          </form>
        </Card>
        <Card>
          <SectionTitle>{t.feedback.title}</SectionTitle>
          <FeedbackForm />
        </Card>
        <Card>
          <SectionTitle>{t.account.title}</SectionTitle>
          <AccountData />
        </Card>
        <LegalLinks className="justify-center pt-2" />
      </div>
    </Page>
  );
}
