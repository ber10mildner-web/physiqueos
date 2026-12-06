"use client";
import { paceLabel } from "@/lib/training/pace";
import { SOURCE_LABELS } from "@/lib/device-health/map";
import { useState, useTransition } from "react";
import Link from "next/link";
import { ChevronDown, Repeat, Route as RouteIcon, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { hasMachineData } from "@/lib/training/cardio-kcal";
import { formatDate } from "@/lib/dates";
import { formatNumber } from "@/lib/format";
import { CARDIO_ACTIVITIES } from "@/lib/data/types";
import type { CardioWithEstimate } from "@/lib/cardio";
import type { CardioRoute } from "@/lib/data/training";
import { fmt } from "@/lib/i18n";
import { cx } from "@/components/ui";
import { CollapsibleList } from "@/components/collapsible-list";
import { CardioDetails } from "./cardio-details";
import { Button, EmptyState, Field, Input, Notice, Select } from "@/components/ui";
import { addCardioAction, deleteCardioAction } from "./actions";

const optNum = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim().replace(",", ".");
  return s === "" ? null : Number(s);
};

/** Select value of an own sport ("sport:Volleyball") and of the "add own sport" entry. */
const OWN = "sport:";
const NEW_SPORT = "new-sport";

export function CardioForm({ today, customSports = [] }: { today: string; customSports?: string[] }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [choice, setChoice] = useState("run");
  return (
    <form
      className="space-y-3"
      action={(fd) =>
        start(async () => {
          const avg = optNum(fd.get("avg_hr"));
          const kcal = optNum(fd.get("kcal"));
          const picked = String(fd.get("activity"));
          const sportName = picked === NEW_SPORT ? String(fd.get("sport_name") ?? "").trim() : picked.startsWith(OWN) ? picked.slice(OWN.length) : null;
          if (picked === NEW_SPORT && !sportName) return setStatus("error");
          const res = await addCardioAction({
            date: String(fd.get("date")),
            activity: sportName ? "other" : picked,
            sport_name: sportName,
            duration_min: Number(optNum(fd.get("duration_min"))),
            distance_km: optNum(fd.get("distance_km")),
            avg_hr: avg === null ? null : Math.round(avg),
            kcal: kcal === null ? null : Math.round(kcal),
            incline_pct: optNum(fd.get("incline_pct")),
            speed_kmh: optNum(fd.get("speed_kmh")),
          });
          setStatus(res.ok ? "saved" : "error");
          if (res.ok && sportName) setChoice(`${OWN}${sportName}`);
        })
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.training.activity}>
          <Select name="activity" value={choice} onChange={(e) => setChoice(e.target.value)}>
            {CARDIO_ACTIVITIES.map((a) => (
              <option key={a} value={a}>
                {t.training.activities[a]}
              </option>
            ))}
            {customSports.length > 0 && (
              <optgroup label={t.training.customSports}>
                {customSports.map((name) => (
                  <option key={name} value={`${OWN}${name}`}>
                    {name}
                  </option>
                ))}
              </optgroup>
            )}
            <option value={NEW_SPORT}>{t.training.newSport}</option>
          </Select>
        </Field>
        <Field label={t.body.date}>
          <Input name="date" type="date" defaultValue={today} max={today} required />
        </Field>
        {choice === NEW_SPORT && (
          <Field label={t.training.newSportName} className="col-span-2">
            <Input name="sport_name" maxLength={40} placeholder={t.training.newSportPlaceholder} required autoFocus />
          </Field>
        )}
        <Field label={t.training.durationMin}>
          <Input name="duration_min" type="number" inputMode="decimal" min={1} max={1440} step="any" required className="num" />
        </Field>
        <Field label={`${t.training.distanceKm} (${t.common.optional})`}>
          <Input name="distance_km" type="number" inputMode="decimal" min={0} max={1000} step="any" className="num" />
        </Field>
        <Field label={`${t.training.avgHr} (${t.common.optional})`}>
          <Input name="avg_hr" type="number" inputMode="numeric" min={30} max={250} className="num" />
        </Field>
        <Field label={`${t.training.kcal} (${t.common.optional})`}>
          <Input name="kcal" type="number" inputMode="numeric" min={0} max={10000} className="num" />
        </Field>
        <Field label={`${t.routines.incline} (${t.common.optional})`}>
          <Input name="incline_pct" type="number" inputMode="decimal" min={0} max={40} step="any" className="num" />
        </Field>
        <Field label={`${t.routines.speed} (${t.common.optional})`}>
          <Input name="speed_kmh" type="number" inputMode="decimal" min={0} max={40} step="any" className="num" />
        </Field>
      </div>
      {status === "error" && <Notice tone="error">{t.errors.invalidInput}</Notice>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? t.common.saving : status === "saved" ? `✓ ${t.common.saved}` : t.common.save}
      </Button>
    </form>
  );
}

export function CardioList({
  sessions,
  userId,
  photoUrls,
  hasWeight,
  strava = false,
  routes = {},
}: {
  sessions: CardioWithEstimate[];
  userId: string;
  photoUrls: Record<string, string>;
  hasWeight: boolean;
  strava?: boolean;
  routes?: Record<string, CardioRoute>;
}) {
  const { t, locale } = useI18n();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState<string | null>(null);
  if (!sessions.length) return <EmptyState>{t.training.noCardio}</EmptyState>;
  return (
    <CollapsibleList
      items={sessions}
      initial={3}
      keyOf={(c) => c.id}
      itemClassName="py-3"
      render={(c) => {
        const machineEmpty = !hasMachineData(c);
        // one calorie value per row: the entered/watch value, else Visely's estimate (the comparison sits in the details)
        const showEstimate = c.kcal === null && c.estimate && c.estimate.sources.length > 1;
        return (
          <>
            <div className="flex items-center gap-3">
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>
                <div className="flex items-center gap-1.5 font-medium">
                  {c.sport_name ?? t.training.activities[c.activity]}
                  {routes[c.id] && <RouteIcon className="size-3.5 text-accent" aria-label={t.strava.card.hasRoute} />}
                  {SOURCE_LABELS[c.source] && <span className="text-xs font-normal text-faint">· {SOURCE_LABELS[c.source]}</span>}
                  {c.template_id && c.notes && <span className="truncate text-xs font-normal text-faint">· {c.notes}</span>}
                  <ChevronDown className={cx("size-4 text-faint transition", open === c.id && "rotate-180")} />
                </div>
                <div className="num text-xs text-muted">
                  {formatDate(c.session_date, locale)} · {formatNumber(c.duration_min, locale)} min
                  {c.distance_km !== null && ` · ${formatNumber(c.distance_km, locale, 2)} km`}
                  {c.activity === "run" && paceLabel(c.distance_km, c.duration_min) && ` · ${paceLabel(c.distance_km, c.duration_min)} /km`}
                  {c.avg_hr !== null && ` · ${c.avg_hr} bpm`}
                  {c.kcal !== null && ` · ${c.kcal} kcal`}
                  {c.incline_pct !== null && ` · ${formatNumber(c.incline_pct, locale, 1)} %`}
                  {c.speed_kmh !== null && ` · ${formatNumber(c.speed_kmh, locale, 1)} km/h`}
                </div>
                {(showEstimate || c.feeling !== null || (c.machine_photo_path && machineEmpty)) && (
                  <div className="num mt-0.5 text-xs">
                    {showEstimate && <span className="text-accent">{t.machine.estimate} {fmt(t.machine.estimateShort, { kcal: formatNumber(c.estimate!.kcal, locale) })}</span>}
                    {showEstimate && c.feeling !== null && <span className="text-faint"> · </span>}
                    {c.feeling !== null && <span className="text-muted">{t.rating.feeling} {c.feeling}/10</span>}
                    {c.machine_photo_path && machineEmpty && <span className="text-warn"> {t.machine.waiting}</span>}
                  </div>
                )}
              </button>
              {!c.template_id && (
                <Link
                  href={`/training?vorlage=${c.id}#routines`}
                  aria-label={t.routines.saveAsTemplate}
                  title={t.routines.saveAsTemplate}
                  className="grid size-9 place-items-center rounded-xl text-faint hover:text-accent"
                >
                  <Repeat className="size-4" />
                </Link>
              )}
              <button
                type="button"
                aria-label={t.common.delete}
                disabled={pending}
                className="grid size-9 place-items-center rounded-xl text-faint hover:text-danger"
                onClick={() => {
                  if (!confirm(t.common.confirmDelete)) return;
                  start(async () => {
                    await deleteCardioAction(c.id);
                  });
                }}
              >
                <Trash2 className="size-4" />
              </button>
            </div>
            {open === c.id && (
              <CardioDetails session={c} userId={userId} photoUrl={photoUrls[c.id] ?? null} hasWeight={hasWeight} strava={strava} route={routes[c.id]} onClose={() => setOpen(null)} />
            )}
          </>
        );
      }}
    />
  );
}
