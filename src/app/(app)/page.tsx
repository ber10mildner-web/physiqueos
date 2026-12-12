import { getHomeLayout } from "@/lib/data/home-layout";
import { homeOrder, type HomeCard } from "@/lib/home-cards";
import Link from "next/link";
import { Fragment } from "react";
import type React from "react";
import { ensureRoutines } from "@/lib/data/routines";
import { CalendarDays, Camera, ChevronRight, Scale, Sparkles } from "lucide-react";
import { claudeLink } from "@/lib/claude-link";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { getDiaryRange, getGoalOn, getGoalsBetween, getProfile, getWeights } from "@/lib/data";
import { getWater } from "@/lib/data/tracking";
import { getDayNote } from "@/lib/data/day-notes";
import { DayNoteCard } from "@/components/day-note-card";
import { loadPlanReview, loadSportDay } from "@/lib/sport-data";
import { PlanReviewCard } from "@/components/plan-review-card";
import { digestWeekStart } from "@/lib/weekly/digest";
import { enduranceFirst } from "@/lib/sport";
import { GoalCountdownCard, RecoveryCard, TipsCard, VolumeCard } from "@/components/sport-cards";
import { burnForRange } from "@/lib/burn-data";
import { getHealthFreshness } from "@/lib/data/health";
import { formatSyncTime, garminFreshness } from "@/lib/garmin/freshness";
import { getTimeZone, getToday } from "@/lib/auth";
import { addDays, dayFractionIn, formatDate, startOfWeek } from "@/lib/dates";
import { sumItems } from "@/lib/nutrition/calc";
import { nutrientGaps } from "@/lib/nutrition/gaps";
import { eatenFoods, suggestGapFoods } from "@/lib/nutrition/gap-foods";
import { loadCoach } from "@/lib/coach";
import { CoachCard } from "@/components/coach-card";
import { CheckinCard } from "@/components/checkin-card";
import { getPlan } from "@/lib/billing/server";
import { loadProgress } from "@/lib/progress-data";
import { goalLabel } from "@/lib/body/goal-label";
import { isoWeekday } from "@/lib/nutrition/goal-days";
import { GoalStatus } from "@/components/goal-status";
import { FastLossWarning } from "@/components/fast-loss-warning";
import { scheduleFor } from "@/lib/training/schedule";
import { movingAverage, trendChange } from "@/lib/body/weight";
import { formatNumber } from "@/lib/format";
import { Card, Page, SectionTitle, buttonClass, cx } from "@/components/ui";
import { DaySummary } from "@/components/day-summary";
import { EnergyBalance } from "@/components/energy-balance";
import { NutrientGaps } from "@/components/nutrient-gaps";
import { WaterCard } from "./nutrition/water-card";
import { TodayTraining } from "./today-training";
import { redirect } from "next/navigation";
import { getTourDone } from "@/lib/data/tour";
import { AppTour } from "@/components/app-tour";
import { LearnCard } from "@/components/learn-card";
import { FirstSteps } from "@/components/first-steps";
import { createClient } from "@/lib/supabase/server";
import { allLessons, dayNumber, lessonList } from "@/lib/learn/pick";
import { articleForLesson } from "@/lib/learn/articles";

export default async function DashboardPage() {
  const { t, locale } = await getI18n();
  const today = await getToday();
  const plan = await getPlan();
  const tomorrow = addDays(today, 1);
  const monday = startOfWeek(today);
  // 28 days back for the calorie check; also covers this week and the nutrient hints.
  const from = addDays(today, -28);
  await ensureRoutines(today);
  const [entries, goal, weights, profile, water, goals, dayNote, sportDay, homeLayout, tourDone] = await Promise.all([
    getDiaryRange(from, today),
    getGoalOn(today),
    getWeights(addDays(today, -40)),
    getProfile(),
    getWater(today),
    getGoalsBetween(from, today),
    getDayNote(today),
    loadSportDay(today),
    getHomeLayout(),
    getTourDone(),
  ]);
  const { plans, templates, sessions } = sportDay;
  // first steps for new accounts (hidden once done, or two weeks after sign-up)
  const newAccount = profile?.onboarded_at ? Date.now() - new Date(profile.onboarded_at).getTime() < 14 * 86_400_000 : false;
  const hasClaude = newAccount
    ? ((await (await createClient()).from("api_tokens").select("id", { count: "exact", head: true }).is("revoked_at", null)).count ?? 0) > 0
    : true;
  const workouts = sportDay.workouts.filter((w) => w.workout_date >= monday);
  // from yesterday on: a planned run done a day early still counts
  const cardio = sportDay.cardio.filter((c) => c.session_date >= addDays(today, -1));
  const sportType = sportDay.sport.sport_type;
  // New accounts first see the short guide that connects Claude.
  if (profile && !profile.onboarded_at) redirect("/willkommen");
  const todays = entries.filter((e) => e.entry_date === today);
  const totals = sumItems(todays);
  const fraction = dayFractionIn(await getTimeZone());
  // Burn: yesterday is final (the one to judge), today only "so far" and as fresh as the last Garmin sync.
  const yesterday = addDays(today, -1);
  const yesterdays = entries.filter((e) => e.entry_date === yesterday);
  const yesterdayKcal = sumItems(yesterdays).energy_kcal.value;
  const yGoalRow = goals.filter((x) => x.valid_from <= yesterday).at(-1) ?? null;
  const yesterdayTarget = yGoalRow ? (yGoalRow.alt && yGoalRow.alt_days.includes(isoWeekday(yesterday)) ? yGoalRow.alt : yGoalRow.base).energy_kcal : null;
  const timeZone = await getTimeZone();
  const [burns, freshRows] = await Promise.all([
    burnForRange(yesterday, today, { [yesterday]: yesterdayKcal, [today]: totals.energy_kcal.value }, undefined, { date: today, fraction }),
    getHealthFreshness(yesterday, today),
  ]);
  const fresh = garminFreshness(freshRows, today, timeZone);
  const syncAt = fresh.kind === "none" ? "" : formatSyncTime(fresh.at, today, timeZone, locale, t.common.yesterday.toLowerCase());
  const garmin =
    fresh.kind === "none"
      ? null
      : {
          todayLabel: fresh.kind === "today" ? fmt(fresh.device ? t.burn.garminAt : t.burn.garminFetchedAt, { at: syncAt }) : fresh.device ? fmt(t.burn.garminNotTodaySince, { at: syncAt }) : t.burn.garminNotToday,
          yesterdayIncomplete: fresh.yesterdayIncomplete ? syncAt : null,
        };
  const trend = movingAverage(weights.map((w) => ({ date: w.entry_date, weight: w.weight_kg })));
  const latest = trend.at(-1);
  const change = trendChange(trend);
  const schedule = { plans, templates, workouts, cardio, sessions };
  const hasActive = workouts.some((w) => !w.finished_at);

  // nutrient hints from the last 7 complete days
  const pastDays: ReturnType<typeof sumItems>[] = [];
  for (let d = addDays(today, -7); d < today; d = addDays(d, 1)) {
    const items = entries.filter((e) => e.entry_date === d);
    if (items.length) pastDays.push(sumItems(items));
  }
  const gaps = nutrientGaps(pastDays, profile?.sex ?? null, goal?.fiber_g);
  const lang = locale.startsWith("de") ? "de" : "en";
  const eaten = eatenFoods(entries.filter((e) => e.entry_date >= addDays(today, -28) && e.entry_date < today));
  const gapFoods = Object.fromEntries(gaps.gaps.slice(0, 2).map((g) => [g.key, suggestGapFoods(g, eaten, lang)]));
  const coach = await loadCoach(today, undefined, { weights, entries, goals, goalToday: goal, profile });
  // Sunday: weekly check-in (weight, waist, strength, protein, photos against the goal)
  const isSunday = isoWeekday(today) === 7;
  const progress = isSunday ? await loadProgress(today, coach, undefined, entries) : null;
  // Sunday and Monday: planned vs. done for the week (ending today on Sundays), with a Claude button for next week
  const reviewWeek = isSunday || isoWeekday(today) === 1 ? digestWeekStart(today) : null;
  const planCheck = reviewWeek ? await loadPlanReview(reviewWeek, today) : null;

  // this week so far
  const weekDays = [...new Set(entries.filter((e) => e.entry_date >= monday).map((e) => e.entry_date))];
  const weekKcal = weekDays.length ? weekDays.reduce((s, d) => s + sumItems(entries.filter((e) => e.entry_date === d)).energy_kcal.value, 0) / weekDays.length : null;

  const actions = [
    { href: `/body`, label: t.dashboard.logWeight, icon: Scale },
    { href: `/body/photos`, label: t.dashboard.addPhoto, icon: Camera },
  ];

  // The order of the cards follows the kind of sport (Settings > Sport & Ziel).
  const showRecovery = enduranceFirst(sportType) || sportType === "hybrid" || (profile?.show_health ?? false);
  // Sport mode (Settings > Extras): no calorie, nutrient or meal cards, the rest keeps its slot.
  const nutritionOn = profile?.nutrition_tracking ?? true;
  const cards: Record<HomeCard, React.ReactNode> = {
    goal: <GoalCountdownCard day={sportDay} t={t} />,
    recovery: showRecovery ? <RecoveryCard day={sportDay} t={t} locale={locale} /> : null,
    tips: <TipsCard day={sportDay} t={t} />,
    volume: sportType && sportType !== "gym" && sportType !== "general" ? <VolumeCard day={sportDay} t={t} locale={locale} /> : null,
    summary: !nutritionOn ? null : (
      <>
        <Card>
          <DaySummary totals={totals} goal={goal} t={t} locale={locale} entries={todays.map(({ food_name, amount_g, nutrients_per_100g }) => ({ food_name, amount_g, nutrients_per_100g }))} />
          {!goal && (
            <Link href="/settings/goals" className={cx(buttonClass("primary", "sm"), "mt-4 w-full")}>
              {t.dashboard.setGoal}
            </Link>
          )}
        </Card>
      </>
    ),
    actions: (
      <>
        <div className="grid grid-cols-2 gap-2">
          {actions.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-3 py-2.5 text-sm text-muted transition hover:bg-surface-2 active:scale-[0.97]">
              <Icon className="size-[18px] text-accent" strokeWidth={1.9} />
              {label}
            </Link>
          ))}
        </div>
      </>
    ),
    note: (
      <>
        <DayNoteCard date={today} initial={dayNote} />
      </>
    ),
    training: (
      <>
        <Card>
          <SectionTitle action={<Link href="/training" className="text-xs text-muted hover:text-text">{t.schedule.all}</Link>}>{t.schedule.title}</SectionTitle>
          <TodayTraining today={scheduleFor(today, schedule)} tomorrow={scheduleFor(tomorrow, schedule)} hasActive={hasActive} t={t} locale={locale} />
          {plans.length > 0 && plans.every((p) => p.schedule_days.length === 0) && <p className="mt-3 text-xs text-faint">{t.schedule.setDaysHint}</p>}
        </Card>
      </>
    ),
    // cards without any data are left out instead of each saying "no data yet"
    burn: !nutritionOn || (!burns[yesterday] && !burns[today] && !garmin) ? null : (
      <>
        <Card>
          <SectionTitle>{t.burn.title}</SectionTitle>
          <EnergyBalance
            yesterday={{ intake: yesterdayKcal, entries: yesterdays.length, burn: burns[yesterday] ?? null, target: yesterdayTarget }}
            today={{ intake: totals.energy_kcal.value, entries: todays.length, burn: burns[today] ?? null }}
            garmin={garmin}
            t={t}
            locale={locale}
          />
        </Card>
      </>
    ),
    water: (
      <>
        {profile?.water_tracking && (
          <Card>
            <WaterCard date={today} totalMl={water} targetMl={profile.water_target_ml ?? 2500} compact />
          </Card>
        )}
      </>
    ),
    week: (nutritionOn ? weekDays.length === 0 : true) && workouts.length === 0 ? null : (
      <>
        <Link href="/week" className="block">
          <Card className="flex items-center gap-3 transition hover:bg-surface-2/60">
            <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-surface-2">
              <CalendarDays className="size-5 text-accent" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-medium">{t.week.title}</div>
              <div className="num truncate text-xs text-muted">
                {nutritionOn
                  ? fmt(t.week.teaser, {
                      days: weekDays.length,
                      kcal: weekKcal === null ? "–" : formatNumber(weekKcal, locale),
                      workouts: workouts.length,
                    })
                  : fmt(t.sportMode.weekTeaser, { workouts: workouts.length })}
              </div>
            </div>
            <ChevronRight className="size-5 text-faint" />
          </Card>
        </Link>
      </>
    ),
    // only when something could be judged; "too few values" is shown in the weekly review
    gaps: !nutritionOn || !gaps.enoughDays || gaps.rated.length === 0 ? null : (
      <>
        <Card>
          <SectionTitle>{t.gaps.title}</SectionTitle>
          <NutrientGaps result={gaps} t={t} locale={locale} limit={2} foods={gapFoods} />
        </Card>
      </>
    ),
    weight: !latest ? null : (
      <>
        <Link href="/body" className="block">
          <Card className="transition hover:bg-surface-2/60">
            <SectionTitle>{t.dashboard.weight}</SectionTitle>
            {latest ? (
              <div className="flex items-end justify-between">
                <div>
                  <div className="num text-3xl font-semibold tracking-tight">
                    {formatNumber(latest.average, locale, 1)}
                    <span className="ml-1 text-base font-normal text-muted">kg</span>
                  </div>
                  <div className="text-xs text-muted">{t.dashboard.trend7}</div>
                </div>
                {change && (
                  <div className="text-right">
                    <div className={cx("num text-lg font-medium", change.change <= 0 ? "text-fiber" : "text-carbs")}>
                      {change.change > 0 ? "+" : ""}
                      {formatNumber(change.change, locale, 2)} kg
                    </div>
                    <div className="text-xs text-muted">{t.dashboard.weekChange}</div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted">{t.dashboard.noWeight}</p>
            )}
            <GoalStatus coach={coach} t={t} locale={locale} compact />
          </Card>
        </Link>
      </>
    ),
    learn: (
      <LearnCard
        items={allLessons().map((l) => ({ id: l.id, topic: l.topic, ...l[lang], article: articleForLesson(l.id)?.slug ?? null }))}
        forYou={lessonList({ sport: sportType, goal: coach.goal.goal_type, text: `${sportDay.sport.sport_goal ?? ""} ${sportDay.sport.sport_note ?? ""}` }).map((l) => l.id)}
        day={dayNumber(today)}
      />
    ),
    coach: plan.pro ? <CoachCard coach={coach} /> : null,
    // Sundays only (weekly check-in) and Sundays/Mondays (plan vs. done), in their own fixed slot
    checkin: plan.pro && progress && progress.verdict !== "needs_data" ? <CheckinCard progress={progress} goalLabel={goalLabel(coach.goal, t)} t={t} locale={locale} variant="sunday" /> : null,
    planCheck: planCheck && planCheck.totals.planned > 0 ? <PlanReviewCard review={planCheck} today={today} t={t} locale={locale} compact /> : null,
    claude: (
      <Card>
        <SectionTitle>
          <span className="inline-flex items-center gap-2">
            <Sparkles className="size-4 text-accent" /> {t.askClaude.title}
          </span>
        </SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              [t.askClaude.week, t.askClaude.weekPrompt],
              [t.askClaude.training, t.askClaude.trainingPrompt],
              nutritionOn ? [t.askClaude.food, t.askClaude.foodPrompt] : [t.sportMode.claudeRecovery, t.sportMode.claudeRecoveryPrompt],
            ] as const
          ).map(([label, prompt]) => (
            <a key={label} href={claudeLink(prompt)} target="_blank" rel="noreferrer" className={buttonClass("secondary", "sm")}>
              {label}
            </a>
          ))}
        </div>
        <p className="mt-2 text-xs text-faint">{t.askClaude.hint}</p>
      </Card>
    ),
  };
  const firstSteps = newAccount
    ? [
        { key: "goal" as const, done: Boolean(goal), href: "/settings/goals" },
        { key: "claude" as const, done: hasClaude, href: "/settings/connect" },
        { key: "food" as const, done: entries.length > 0, href: "/nutrition/add" },
        { key: "weight" as const, done: weights.length > 0, href: "/body" },
      ].filter((s) => nutritionOn || (s.key !== "goal" && s.key !== "food"))
    : null;
  // Only the "losing too fast" warning sits on top; everything else keeps its fixed slot.
  const alerts =
    progress?.verdict !== "too_fast" && progress?.verdict !== "muscle_risk" ? (
      // on Sundays the check-in already says "too fast"
      <Link href="/body" className="block">
        <FastLossWarning warning={coach.fastLoss} t={t} locale={locale} compact />
      </Link>
    ) : null;
  // Order: the user's own layout (Settings > Startseite anpassen), else by kind of sport.
  const order = homeOrder(sportType, homeLayout);

  return (
    <Page>
      <header className="mb-5 pt-2">
        <p className="text-sm text-muted">{formatDate(today, locale, { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="text-[28px] font-semibold tracking-tight">
          {profile?.display_name ? `${t.dashboard.greeting}, ${profile.display_name}` : t.dashboard.greeting}
        </h1>
      </header>

      <div className="space-y-4">
        {alerts}
        {firstSteps && <FirstSteps steps={firstSteps} t={t} />}
        {order.map((k) => (cards[k] ? <Fragment key={k}>{cards[k]}</Fragment> : null))}
      </div>
      <AppTour autoStart={!tourDone} sportType={sportType} nutrition={nutritionOn} />
    </Page>
  );
}
