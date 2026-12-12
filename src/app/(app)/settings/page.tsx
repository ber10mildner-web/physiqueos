import Link from "next/link";
import { cookies } from "next/headers";
import {
  Activity,
  Bell,
  ChevronRight,
  FileUp,
  LayoutDashboard,
  LayoutGrid,
  MessageSquare,
  Palette,
  Ruler,
  ShieldCheck,
  Sparkles,
  Target,
  ToggleRight,
  UtensilsCrossed,
  Route,
  Watch,
  HeartPulse,
  Compass,
  Gem,
  ChartColumn,
  Gift,
  Mail,
} from "lucide-react";
import { billingOn, getPlan } from "@/lib/billing/server";
import { getI18n } from "@/lib/i18n/server";
import { getGoalOn, getProfile } from "@/lib/data";
import { getSportProfile } from "@/lib/data/sport";
import { getToday, requireUser } from "@/lib/auth";
import { fmt, LOCALE_NAMES } from "@/lib/i18n";
import { isTheme, THEME_COOKIE } from "@/lib/theme";
import { Page, PageHeader } from "@/components/ui";
import { LegalLinks } from "@/components/legal/legal-page";
import { SettingsGroup as Group } from "./settings-group";
import { TOUR_PARAM } from "@/lib/tour";
import { isStravaConfigured } from "@/lib/strava/client";
import { isAppAdmin } from "@/lib/admin";

export default async function SettingsPage() {
  const [{ t, locale }, profile, today, { email }, sport] = await Promise.all([getI18n(), getProfile(), getToday(), requireUser(), getSportProfile()]);
  const [goal, plan, admin] = await Promise.all([getGoalOn(today), getPlan(), isAppAdmin()]);
  const proHint =
    plan.reason === "comp" ? t.billing.hubComp : plan.reason === "trial" ? fmt(t.billing.hubTrial, { days: plan.trialDaysLeft ?? 0 }) : plan.pro ? t.billing.hubActive : t.billing.hubFree;
  const themeCookie = (await cookies()).get(THEME_COOKIE)?.value;
  const theme = isTheme(themeCookie) ? themeCookie : "system";
  const h = t.settings.hub;
  const name = profile?.display_name || h.noName;

  return (
    <Page>
      <PageHeader title={t.settings.title} />
      <div className="space-y-6">
        <Link href="/settings/profile" className="flex animate-fade-up items-center gap-3 rounded-3xl border border-line bg-surface p-4 transition hover:bg-surface-2">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-lg font-semibold text-accent-ink">
            {(profile?.display_name || email || "?").trim().charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{name}</span>
            {email && <span className="block truncate text-sm text-muted">{email}</span>}
          </span>
          <ChevronRight className="size-5 shrink-0 text-faint" />
        </Link>

        <Group
          title={h.groupMe}
          rows={[
            // Sport mode: no calorie goals
            ...(profile?.nutrition_tracking === false ? [] : [{
              href: "/settings/goals",
              icon: Target,
              title: h.goalsTitle,
              hint: goal ? fmt(h.goalsValue, { kcal: goal.energy_kcal, protein: goal.protein_g }) : h.goalsNone,
            }]),
            {
              href: "/settings/sport",
              icon: Activity,
              title: t.sport.title,
              hint:
                sport.sport_types.length || sport.custom_sports.length
                  ? [[...sport.sport_types.map((x) => t.sport.types[x]), ...sport.custom_sports].join(", "), sport.sport_goal].filter(Boolean).join(" · ")
                  : t.sport.hintNone,
            },
            { href: "/settings/profile", icon: Ruler, title: h.profileTitle, hint: h.profileHint },
            // Visely Pro only shows up once payments are switched on.
            ...(billingOn() ? [{ href: "/settings/abo", icon: Gem, title: t.billing.title, hint: proHint }] : []),
          ]}
        />

        <Group
          title={h.groupApp}
          rows={[
            { href: "/settings/home", icon: LayoutDashboard, title: t.homeLayout.title, hint: t.homeLayout.hubHint },
            ...(profile?.nutrition_tracking === false ? [] : [{ href: "/settings/meals", icon: UtensilsCrossed, title: t.mealSetup.title, hint: h.mealsHint }]),
            { href: "/settings/extras", icon: ToggleRight, title: h.extrasTitle, hint: profile?.nutrition_tracking === false ? t.sportMode.hubOn : h.extrasHint },
            {
              href: "/settings/appearance",
              icon: Palette,
              title: h.appearanceTitle,
              hint: `${LOCALE_NAMES[locale]} · ${t.settings.themes[theme]}`,
            },
            { href: "/settings/notifications", icon: Bell, title: t.weekly.title, hint: profile?.weekly_summary ? h.on : h.off },
            { href: "/settings/widget", icon: LayoutGrid, title: t.widget.title, hint: t.widget.link },
          ]}
        />

        <Group
          title={h.groupConnections}
          rows={[
            { href: "/settings/connect", icon: Sparkles, title: t.connect.title, hint: t.connect.settingsHint },
            { href: "/settings/import", icon: FileUp, title: t.dataImport.title, hint: t.dataImport.settingsHint },
            // Always listed: in the phone app this is how new users connect their watch data.
            { href: "/settings/health", icon: HeartPulse, title: t.deviceHealth.title, hint: t.deviceHealth.settingsHint },
            // Only once the operator has set up a Strava API app (needs a paid Strava subscription on the owner account).
            ...(isStravaConfigured() ? [{ href: "/settings/strava", icon: Route, title: t.strava.title, hint: t.strava.settingsHint }] : []),
            ...(profile?.show_health ? [{ href: "/settings/garmin", icon: Watch, title: t.garmin.title, hint: t.health.title }] : []),
          ]}
        />

        <Group
          title={h.groupHelp}
          rows={[
            { href: "/settings/einladen", icon: Gift, title: t.referral.title, hint: t.referral.hubHint },
            { href: `/?${TOUR_PARAM}=1`, icon: Compass, title: h.tourTitle, hint: h.tourHint },
            { href: "/settings/feedback", icon: MessageSquare, title: t.feedback.title, hint: h.feedbackHint },
            { href: "/settings/account", icon: ShieldCheck, title: h.accountTitle, hint: h.accountHint },
          ]}
        />

        {admin && (
          <Group
            title={h.groupOwner}
            rows={[
              { href: "/settings/herkunft", icon: ChartColumn, title: h.trafficTitle, hint: h.trafficHint },
              { href: "/settings/newsletter", icon: Mail, title: "E-Mail-News senden", hint: "Nur an bestätigte Abonnenten" },
            ]}
          />
        )}

        <LegalLinks className="justify-center" />
      </div>
    </Page>
  );
}
