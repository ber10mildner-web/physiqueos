import Link from "next/link";
import { ChevronRight, Dumbbell, Pencil, Plus, Sparkles } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { getToday, requireUser } from "@/lib/auth";
import { PHOTO_BUCKET, getLatestWeight } from "@/lib/data";
import { withKcalEstimates } from "@/lib/cardio";
import { addDays, formatDate } from "@/lib/dates";
import { formatNumber } from "@/lib/format";
import { listCardio, listCardioRoutes, listCardioTemplates, listPlans, listWorkouts } from "@/lib/data/training";
import { ensureRoutines } from "@/lib/data/routines";
import { volume, workoutMinutes } from "@/lib/training/calc";
import { Card, EmptyState, Page, PageHeader, SectionTitle, buttonClass } from "@/components/ui";
import { CollapsibleItems } from "@/components/collapsible-list";
import { StartButton } from "./start-button";
import { CardioForm, CardioList } from "./cardio";
import { CardioRoutines } from "./cardio-routines";
import { PlannedSessions, type PlannedItem } from "./planned-sessions";
import { matchSessions } from "@/lib/training/schedule";
import { getSportProfile, listPlannedSessions } from "@/lib/data/sport";
import { claudeLink } from "@/lib/claude-link";

export default async function TrainingPage({ searchParams }: PageProps<"/training">) {
  const { t, locale } = await getI18n();
  const today = await getToday();
  const dow = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
  const weekStart = addDays(today, -dow);
  await ensureRoutines(today);
  const [plans, workouts, rawCardio, ctx, latestWeight, templates, planned, sport] = await Promise.all([
    listPlans(),
    listWorkouts({ limit: 30 }),
    listCardio({ from: addDays(today, -60) }),
    requireUser(),
    getLatestWeight(),
    listCardioTemplates(),
    listPlannedSessions(addDays(today, -7), addDays(today, 13)),
    getSportProfile(),
  ]);
  const cardio = await withKcalEstimates(rawCardio);
  const { data: stravaConn } = await ctx.supabase.from("strava_connections").select("status").eq("user_id", ctx.userId).maybeSingle();
  // "Als Vorlage speichern" on a logged session opens the template form with its values
  const fromId = (await searchParams).vorlage;
  const from = typeof fromId === "string" ? cardio.find((c) => c.id === fromId) : undefined;
  const prefill = from
    ? {
        name: from.template_id && from.notes ? from.notes : (from.sport_name ?? t.training.activities[from.activity]),
        activity: from.activity,
        duration_min: from.duration_min,
        distance_km: from.distance_km,
        avg_hr: from.avg_hr,
        kcal: from.kcal ?? from.estimate?.kcal ?? null,
        incline_pct: from.incline_pct,
        speed_kmh: from.speed_kmh,
        effort: from.effort,
      }
    : null;
  const shown = cardio.slice(0, 15);
  const routes = await listCardioRoutes(shown.map((c) => c.id));
  const photoPaths = shown.filter((c) => c.machine_photo_path).map((c) => c.machine_photo_path!);
  const photoUrls: Record<string, string> = {};
  if (photoPaths.length) {
    const { data } = await ctx.supabase.storage.from(PHOTO_BUCKET).createSignedUrls(photoPaths, 60 * 60);
    for (const c of shown) {
      const url = data?.find((d) => d.path === c.machine_photo_path)?.signedUrl;
      if (url) photoUrls[c.id] = url;
    }
  }
  // planned sessions: missed ones of the last week, then today and the next two weeks (past done ones are left out)
  const matched = matchSessions({ plans, templates, workouts, cardio: rawCardio, sessions: planned });
  const plannedItems: PlannedItem[] = planned.flatMap((s): PlannedItem[] => {
    const m = matched.get(s.id);
    if (s.session_date < today) return m || s.activity === "rest" ? [] : [{ session: s, status: "missed" }];
    return [{ session: s, status: m ? "done" : "open", ...(m && m.date !== s.session_date ? { doneOn: m.date } : {}) }];
  });
  const active = workouts.find((w) => !w.finished_at);
  const week = workouts.filter((w) => w.workout_date >= weekStart);
  const weekCardio = cardio.filter((c) => c.session_date >= weekStart);
  const weekVolume = week.reduce((s, w) => s + volume(w.sets), 0);
  const weekCardioMin = weekCardio.reduce((s, c) => s + c.duration_min, 0);

  return (
    <Page>
      <PageHeader title={t.training.title} />
      <div className="space-y-4">
        {active && (
          <Link href={`/training/workout/${active.id}`} className="block">
            <Card className="flex items-center gap-3 border-accent/40 bg-accent/5">
              <div className="grid size-11 place-items-center rounded-2xl bg-accent text-accent-ink">
                <Dumbbell className="size-5" />
              </div>
              <div className="flex-1">
                <div className="font-medium">{active.name}</div>
                <div className="text-sm text-muted">
                  {t.training.active} · {fmt(t.training.setsCount, { n: active.sets.length })}
                </div>
              </div>
              <span className="text-sm font-medium text-accent">{t.training.resume}</span>
            </Card>
          </Link>
        )}

        {(plannedItems.length > 0 || sport.sport_goal) && (
          <div id="plan" className="scroll-mt-4">
            <Card>
              <SectionTitle>{t.plan.upcoming}</SectionTitle>
              <PlannedSessions items={plannedItems} today={today} hasActive={Boolean(active)} />
              {plannedItems.length === 0 && sport.sport_goal && (
                <a href={claudeLink(t.sport.planPrompt)} target="_blank" rel="noreferrer" className={`${buttonClass("secondary", "sm")} mt-3 w-full`}>
                  {t.plan.makePlan}
                </a>
              )}
            </Card>
          </div>
        )}

        <Card>
          <SectionTitle>{t.training.thisWeek}</SectionTitle>
          <div className="grid grid-cols-3 gap-3">
            <Stat label={t.training.sessions} value={String(week.length)} />
            <Stat label={t.training.volume} value={`${formatNumber(weekVolume / 1000, locale, 1)} t`} />
            <Stat label={t.training.cardio} value={`${formatNumber(weekCardioMin, locale)} min`} />
          </div>
        </Card>

        <Card>
          <SectionTitle
            action={
              <Link href="/training/plans/new" className={buttonClass("ghost", "sm")}>
                <Plus className="size-4" /> {t.training.newPlan}
              </Link>
            }
          >
            {t.training.start}
          </SectionTitle>
          <div className="space-y-2">
            {plans.map((p) => (
              <div key={p.id} className="flex items-center gap-2">
                <StartButton planId={p.id} label={p.name} sub={`${p.exercises.length} ${t.training.exercises}`} disabled={Boolean(active)} />
                <Link href={`/training/plans/${p.id}`} aria-label={t.common.edit} className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface-2 text-muted">
                  <Pencil className="size-4" />
                </Link>
              </div>
            ))}
            {!plans.length && <p className="pb-1 text-sm text-muted">{t.training.noPlans}</p>}
            <StartButton planId={null} label={t.training.startEmpty} disabled={Boolean(active)} />
          </div>
        </Card>

        <Card>
          <SectionTitle>{t.training.history}</SectionTitle>
          {workouts.length === 0 ? (
            <EmptyState>{t.training.noHistory}</EmptyState>
          ) : (
            <CollapsibleItems initial={3} itemClassName="">
              {workouts.slice(0, 15).map((w) => (
                <Link key={w.id} href={`/training/workout/${w.id}`} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{w.name}</div>
                    <div className="text-xs text-muted">
                      {formatDate(w.workout_date, locale)} · {fmt(t.training.setsCount, { n: w.sets.filter((s) => !s.is_warmup).length })} ·{" "}
                      {formatNumber(volume(w.sets), locale)} kg
                      {workoutMinutes(w.started_at, w.finished_at) !== null && ` · ${workoutMinutes(w.started_at, w.finished_at)} min`}
                      {w.finished_at ? "" : ` · ${t.training.active}`}
                    </div>
                  </div>
                  <ChevronRight className="size-4 text-faint" />
                  </Link>
              ))}
            </CollapsibleItems>
          )}
        </Card>

        {/* Everything cardio in one card: routines first, the manual form folded away, then recent sessions. */}
        <div id="routines" className="scroll-mt-4">
          <Card>
            <SectionTitle>{t.training.cardio}</SectionTitle>
            <div className="mb-1.5 text-sm font-medium">{t.routines.title}</div>
            <CardioRoutines
              key={`${templates.map((x) => x.id).join()}-${from?.id ?? ""}`}
              prefill={prefill}
              templates={templates}
              loggedToday={cardio.filter((c) => c.session_date === today && c.template_id).map((c) => c.template_id!)}
            />
            <details className="group mt-3">
              <summary className="flex h-11 cursor-pointer list-none items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface-2 text-sm font-medium text-muted group-open:mb-3">
                <Plus className="size-4" /> {t.training.addCardio}
              </summary>
              <CardioForm today={today} customSports={sport.custom_sports} />
            </details>
            {/* only for endurance: Strava in Claude needs a Strava account (and subscription) most gym users don't have */}
            {sport.sport_types.includes("endurance") || sport.sport_type === "hybrid" || sport.sport_type === "endurance" ? (
              <a href={claudeLink(t.askClaude.stravaPrompt)} target="_blank" rel="noreferrer" className={`${buttonClass("ghost", "sm")} mt-2 w-full gap-1.5`}>
                <Sparkles className="size-4" /> {t.training.stravaViaClaude}
              </a>
            ) : null}
            <div className="mt-5 border-t border-line pt-4">
              <div className="mb-1 text-sm font-medium">{t.training.recentCardio}</div>
              <CardioList sessions={shown} userId={ctx.userId} photoUrls={photoUrls} hasWeight={Boolean(latestWeight)} strava={Boolean(stravaConn)} routes={routes} />
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface-2 px-3 py-2.5">
      <div className="text-xs text-muted">{label}</div>
      <div className="num mt-0.5 text-lg font-semibold">{value}</div>
    </div>
  );
}
