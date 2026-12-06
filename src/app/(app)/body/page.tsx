import { getSportProfile } from "@/lib/data/sport";
import Link from "next/link";
import { ensureRoutines } from "@/lib/data/routines";
import { ImageIcon, ChevronRight, Sparkles } from "lucide-react";
import { claudeLink } from "@/lib/claude-link";
import { getI18n } from "@/lib/i18n/server";
import { getProfile, getWeights } from "@/lib/data";
import { getToday } from "@/lib/auth";
import { addDays } from "@/lib/dates";
import { movingAverage, trendChange } from "@/lib/body/weight";
import { Card, Page, PageHeader, SectionTitle, SegmentLinks, buttonClass, cx } from "@/components/ui";
import { WeightForm } from "./weight-form";
import { WeightChart } from "./weight-chart";
import { BodyGoalForm } from "./body-goal-form";
import { WaistCard } from "./waist-form";
import { CheckinCard } from "@/components/checkin-card";
import { ProTeaser } from "@/components/pro-teaser";
import { getPlan } from "@/lib/billing/server";
import { Lock } from "lucide-react";
import { loadProgress } from "@/lib/progress-data";
import { goalLabel } from "@/lib/body/goal-label";
import { GoalStatus } from "@/components/goal-status";
import { FastLossWarning } from "@/components/fast-loss-warning";
import { loadCoach } from "@/lib/coach";
import { WeightHistory } from "./weight-history";
import { HealthForm, HealthList, HealthToday } from "./health";
import { getHealthRange } from "@/lib/data/health";
import { formatNumber } from "@/lib/format";
import { getMedicationLogs, getSkinRange, listMedications } from "@/lib/data/wellbeing";
import { MedicationChecklist, MedicationManager, SkinForm, WellbeingHistory } from "./wellbeing";

const RANGES = { "30": 30, "90": 90, "365": 365, all: null } as const;
type RangeKey = keyof typeof RANGES;
type Tab = "weight" | "skin" | "sleep";

export default async function BodyPage({ searchParams }: PageProps<"/body">) {
  const { t, locale } = await getI18n();
  const today = await getToday();
  const sp = await searchParams;
  const { pro } = await getPlan();
  // Without Pro (only once billing is on) history stops at 90 days.
  const proRange = (r: RangeKey) => r === "365" || r === "all";
  const asked: RangeKey = typeof sp.range === "string" && sp.range in RANGES ? (sp.range as RangeKey) : "90";
  const range: RangeKey = !pro && proRange(asked) ? "90" : asked;
  const days = RANGES[range];
  const from = days ? addDays(today, -days + 1) : undefined;
  await ensureRoutines(today);
  // Fetch 6 extra days so the moving average at the start of the range is correct.
  const [weights, health, skin, medications, medLogs, coach, profile, sport] = await Promise.all([
    getWeights(from ? addDays(from, -6) : undefined),
    getHealthRange(addDays(today, -13), today),
    getSkinRange(addDays(today, -13), today),
    listMedications(),
    getMedicationLogs(addDays(today, -13), today),
    loadCoach(today),
    getProfile(),
    getSportProfile(),
  ]);
  const showWellbeing = profile?.show_wellbeing ?? false;
  const showHealth = profile?.show_health ?? false;
  const tabs: Tab[] = ["weight", ...(showWellbeing ? (["skin"] as const) : []), ...(showHealth ? (["sleep"] as const) : [])];
  const tab: Tab = typeof sp.tab === "string" && (tabs as string[]).includes(sp.tab) ? (sp.tab as Tab) : "weight";
  const tabLabel = { weight: t.body.tabWeight, skin: t.body.tabSkin, sleep: t.body.tabSleep };
  const progress = await loadProgress(today, coach);
  const label = goalLabel(coach.goal, t);
  const last14 = Array.from({ length: 14 }, (_, i) => addDays(today, -i));
  const trend = movingAverage(weights.map((w) => ({ date: w.entry_date, weight: w.weight_kg })));
  const visible = from ? trend.filter((p) => p.date >= from) : trend;
  const change = trendChange(trend);
  const latest = trend.at(-1);

  return (
    <Page>
      <PageHeader title={t.body.title} />
      {tabs.length > 1 && (
        <SegmentLinks
          className="mb-4"
          items={tabs.map((k) => ({ href: k === "weight" ? "/body" : `/body?tab=${k}`, label: tabLabel[k], active: k === tab }))}
        />
      )}
      <div className="space-y-4">
        {tab === "weight" && (
        <>
        <Card>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <div className="text-[13px] text-muted">{t.body.chartTrend}</div>
              <div className="num text-4xl font-semibold tracking-tight">
                {latest ? formatNumber(latest.average, locale, 1) : "–"}
                <span className="ml-1 text-lg font-normal text-muted">kg</span>
              </div>
            </div>
            {change && (
              <div className={cx("num rounded-full px-3 py-1 text-sm", change.change <= 0 ? "bg-fiber/10 text-fiber" : "bg-carbs/10 text-carbs")}>
                {change.change > 0 ? "+" : ""}
                {formatNumber(change.change, locale, 2)} kg · {t.body.per7Days}
              </div>
            )}
          </div>
          <div className="mb-3 grid grid-cols-4 gap-1 rounded-2xl bg-surface-2 p-1">
            {(Object.keys(RANGES) as RangeKey[]).map((r) => (
              <Link
                key={r}
                href={!pro && proRange(r) ? "/settings/abo" : `/body?range=${r}`}
                aria-label={!pro && proRange(r) ? t.billing.lockedRange : undefined}
                replace
                scroll={false}
                className={cx("flex h-8 items-center justify-center rounded-xl text-[13px] font-medium", r === range ? "bg-surface-3 text-text" : "text-muted")}
              >
                {!pro && proRange(r) && <Lock className="mr-1 size-3" aria-hidden="true" />}
                {{ "30": t.body.range30, "90": t.body.range90, "365": t.body.range365, all: t.body.rangeAll }[r]}
              </Link>
            ))}
          </div>
          {visible.length > 0 ? (
            <WeightChart data={visible} forecast={coach.forecast} goal={coach.goal.goal_weight_kg} />
          ) : (
            <p className="py-10 text-center text-sm text-muted">{t.body.noEntries}</p>
          )}
          <p className="mt-2 text-xs text-faint">{t.body.trendExplain}</p>
          {weights.length > 0 && (
            <div className="mt-3 space-y-3">
              <FastLossWarning warning={coach.fastLoss} t={t} locale={locale} />
              <GoalStatus coach={coach} t={t} locale={locale} />
            </div>
          )}
        </Card>

        <Card>
          <SectionTitle>{t.body.logWeight}</SectionTitle>
          <WeightForm today={today} defaultWeight={weights.at(-1)?.weight_kg ?? null} />
          {weights.length > 0 && (
            <div className="mt-5 border-t border-line pt-4">
              <div className="mb-1 text-sm font-medium">{t.body.history}</div>
              <WeightHistory
                entries={[...trend]
                  .reverse()
                  .slice(0, 60)
                  .map((p) => ({ ...p, id: weights.find((w) => w.entry_date === p.date)!.id }))}
              />
            </div>
          )}
        </Card>

        {pro ? (
          <CheckinCard progress={progress} goalLabel={null} t={t} locale={locale} />
        ) : (
          <ProTeaser title={t.billing.lockedTitle} text={t.billing.lockedCheckin} cta={t.billing.seePro} />
        )}


        <div id="waist" className="scroll-mt-4">
          <Card>
            <SectionTitle>{t.waist.title}</SectionTitle>
            <WaistCard today={today} trend={progress.waist} history={progress.waistPoints.map(({ id, date, waist_cm }) => ({ id, date, waist_cm }))} />
          </Card>
        </div>

        <Link href="/body/photos" className="block">
          <Card className="flex items-center gap-3 transition hover:bg-surface-2">
            <div className="grid size-11 place-items-center rounded-2xl bg-surface-3">
              <ImageIcon className="size-5 text-accent" />
            </div>
            <div className="flex-1">
              <div className="font-medium">{t.body.photos}</div>
              <div className="text-sm text-muted">{t.photos.private}</div>
            </div>
            <ChevronRight className="size-5 text-faint" />
          </Card>
        </Link>

        <div id="ziel" className="scroll-mt-4">
        <Card>
          <SectionTitle>{t.bodyGoal.title}</SectionTitle>
          <p className="text-sm text-muted">{label ?? t.bodyGoal.noGoal}</p>
          {coach.goal.goal_note && <p className="mt-1 line-clamp-2 text-xs text-faint">{coach.goal.goal_note}</p>}
          <Link href="/settings/sport" className="mt-2 flex items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2 text-xs text-muted">
            <span className="min-w-0 flex-1 truncate">
              {t.sport.sportGoalShort}: {sport.sport_goal ?? (sport.sport_types.length || sport.custom_sports.length ? [...sport.sport_types.map((x) => t.sport.types[x]), ...sport.custom_sports].join(", ") : t.sport.notSet)}
            </span>
            <ChevronRight className="size-4 shrink-0 text-faint" />
          </Link>
          {coach.goal.goal_type ? (
            <details className="group mt-3">
              <summary className="flex h-11 cursor-pointer list-none items-center justify-center rounded-2xl border border-line bg-surface-2 text-sm font-medium text-muted group-open:mb-3">
                {t.bodyGoal.edit}
              </summary>
              <BodyGoalForm goal={coach.goal} currentKg={coach.current === null ? null : Math.round(coach.current * 10) / 10} />
            </details>
          ) : (
            // no goal yet: the form is shown directly, without a "set goal" button above an already open form
            <div className="mt-3">
              <BodyGoalForm goal={coach.goal} currentKg={coach.current === null ? null : Math.round(coach.current * 10) / 10} />
            </div>
          )}
        </Card>
        </div>

        </>
        )}

        {tab === "skin" && (
          <>
            <Card>
              <SectionTitle>{t.wellbeing.title}</SectionTitle>
              <SkinForm key={today} today={today} entry={skin.find((s) => s.entry_date === today) ?? null} />
              <div className="mb-1.5 mt-5 text-sm font-medium">{t.wellbeing.meds}</div>
              <MedicationChecklist
                key={medLogs.length}
                today={today}
                medications={medications}
                taken={medLogs.filter((l) => l.entry_date === today && l.medication_id).map((l) => l.medication_id!)}
              />
              <details className="group mt-3">
                <summary className="flex h-11 cursor-pointer list-none items-center justify-center rounded-2xl border border-line bg-surface-2 text-sm font-medium text-muted group-open:mb-3">
                  {t.wellbeing.manage}
                </summary>
                <MedicationManager medications={medications} today={today} />
              </details>
              <p className="mt-3 text-xs text-faint">{t.wellbeing.privacy}</p>
            </Card>
            <Card>
              <SectionTitle>{t.wellbeing.history}</SectionTitle>
              <WellbeingHistory skin={skin} logs={medLogs} days={last14} />
              {/* the skin review moved here from the start page, next to the data it is about */}
              <a href={claudeLink(t.askClaude.skinPrompt)} target="_blank" rel="noreferrer" className={cx(buttonClass("secondary", "sm"), "mt-3 w-full gap-1.5")}>
                <Sparkles className="size-4 text-[#d97757]" /> {t.askClaude.skinWithClaude}
              </a>
            </Card>
          </>
        )}

        {tab === "sleep" && (
          <>
            <Card>
              <SectionTitle>{t.health.title}</SectionTitle>
              <HealthToday day={health[0] ?? null} />
              <details className="group mt-3">
                <summary className="flex h-11 cursor-pointer list-none items-center justify-center rounded-2xl border border-line bg-surface-2 text-sm font-medium text-muted group-open:mb-3">
                  {t.health.log}
                </summary>
                <HealthForm today={today} />
              </details>
            </Card>
            <Card>
              <SectionTitle>{t.health.recent}</SectionTitle>
              <HealthList days={health} />
            </Card>
          </>
        )}

      </div>
    </Page>
  );
}
