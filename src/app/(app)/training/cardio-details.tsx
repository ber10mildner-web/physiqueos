"use client";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Camera, ExternalLink, Image as ImageIcon, Repeat } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { TrainingRating } from "@/lib/data/types";
import type { CardioWithEstimate } from "@/lib/cardio";
import type { KcalSource } from "@/lib/training/cardio-kcal";
import { Button, Field, Input, Notice, buttonClass, cx } from "@/components/ui";
import { RatingFields, emptyRating, isRated } from "@/components/rating-form";
import { resizeImage } from "../body/photos/resize";
import { INTEGER_FIELDS, MACHINE_VALUE_FIELDS, fieldsFor, type MachineValueField } from "@/lib/training/machine-fields";
import { GarminRouteView, StravaRouteCard } from "@/components/route-card";
import type { CardioRoute } from "@/lib/data/training";
import { ROUTE_ACTIVITIES } from "@/lib/strava/activity";
import { rateTrainingAction, saveMachineAction, setMachinePhotoAction } from "./actions";

const MACHINE_FIELDS = MACHINE_VALUE_FIELDS;
type MachineField = MachineValueField;

const parse = (s: string) => {
  const v = s.trim().replace(",", ".");
  return v === "" ? null : Number(v);
};

/** Parses the form fields; null if a value is not a valid number. */
function toValues(m: Record<MachineField, string>): Record<MachineField, number | null> | null {
  const values = Object.fromEntries(MACHINE_FIELDS.map((k) => [k, parse(m[k])])) as Record<MachineField, number | null>;
  if (Object.values(values).some((v) => v !== null && !Number.isFinite(v))) return null;
  for (const k of INTEGER_FIELDS) if (values[k] !== null) values[k] = Math.round(values[k]!);
  if (values.speed_kmh === 0) values.speed_kmh = null;
  if (values.machine_minutes === 0) values.machine_minutes = null;
  return values;
}

export function SourceList({ sources, source }: { sources: KcalSource[]; source: string }) {
  const { t, locale } = useI18n();
  const label = (s: KcalSource) => {
    if (s.kind === "work") {
      const basis = { steps: t.machine.basisSteps, floors: t.machine.basisFloors, level: t.machine.basisLevel, speed: t.machine.basisSpeed, watts: t.machine.basisWatts, meters: t.machine.basisMeters };
      return fmt(t.machine.sourceWork, { basis: basis[s.note ?? "level"] });
    }
    if (s.kind === "watch") return source === "garmin" ? t.machine.sourceWatch : t.machine.sourceEntered;
    if (s.kind === "heart_rate") return t.machine.sourceHeartRate;
    return t.machine.sourceMachine;
  };
  return (
    <ul className="space-y-1 text-sm">
      {sources.map((s) => (
        <li key={s.kind} className="flex justify-between gap-3">
          <span className="text-muted">{label(s)}</span>
          <span className="num">{formatNumber(s.kcal, locale)} kcal</span>
        </li>
      ))}
    </ul>
  );
}

export function CardioDetails({
  session,
  userId,
  photoUrl,
  hasWeight,
  strava = false,
  route,
  onClose,
}: {
  session: CardioWithEstimate;
  userId: string;
  photoUrl: string | null;
  hasWeight: boolean;
  /** Strava is connected: show the route and headline stats from Strava on top. */
  strava?: boolean;
  /** GPS route from the Garmin sync; shown instead of asking Strava. */
  route?: CardioRoute;
  onClose: () => void;
}) {
  const { t, locale } = useI18n();
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const saved: TrainingRating = { feeling: session.feeling, energy: session.energy, effort: session.effort, rating_note: session.rating_note };
  const [rating, setRating] = useState<TrainingRating>(isRated(saved) ? saved : emptyRating);
  const [machine, setMachine] = useState<Record<MachineField, string>>(
    () => Object.fromEntries(MACHINE_FIELDS.map((k) => [k, session[k] === null ? "" : String(session[k])])) as Record<MachineField, string>,
  );
  const [status, setStatus] = useState<null | "saved" | "error">(null);
  const [busy, setBusy] = useState<null | "upload">(null);

  const upload = async (file: File) => {
    setBusy("upload");
    setStatus(null);
    try {
      const { blob } = await resizeImage(file, 1600, 0.85);
      const path = `${userId}/cardio/${crypto.randomUUID()}.jpg`;
      const { error } = await createClient().storage.from("progress-photos").upload(path, blob, { contentType: "image/jpeg", upsert: false });
      if (error) throw error;
      const res = await setMachinePhotoAction(session.id, path);
      if (!res.ok) throw new Error(res.error);
    } catch {
      setStatus("error");
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    start(async () => {
      setStatus(null);
      const values = toValues(machine);
      if (!values) return setStatus("error");
      const [m, r] = await Promise.all([saveMachineAction(session.id, values), rateTrainingAction("cardio", session.id, rating)]);
      setStatus(m.ok && r.ok ? "saved" : "error");
    });

  const watch = session.source === "garmin" ? session.estimate?.sources.find((s) => s.kind === "watch") : undefined;
  const claudeUrl = `https://claude.ai/new?q=${encodeURIComponent(t.machine.claudePrompt)}`;

  const labels: Record<MachineField, string> = {
    machine_minutes: t.machine.minutes,
    machine_level: t.machine.level,
    machine_floors: t.machine.floors,
    machine_steps: t.machine.steps,
    machine_kcal: t.machine.kcal,
    speed_kmh: t.machine.speed,
    incline_pct: t.machine.incline,
    machine_resistance: t.machine.resistance,
    machine_watts: t.machine.watts,
    machine_meters: t.machine.meters,
  };
  const shown = fieldsFor(session.activity);

  return (
    <div className="mt-3 space-y-5 rounded-2xl bg-surface-2/50 p-3">
      {route ? <GarminRouteView session={session} route={route} /> : strava && ROUTE_ACTIVITIES.includes(session.activity) && <StravaRouteCard sessionId={session.id} />}
      <section>
        <h4 className="mb-3 font-semibold">{t.rating.titleCardio}</h4>
        <RatingFields value={rating} onChange={setRating} />
      </section>

      <section>
        <h4 className="font-semibold">{t.machine.title}</h4>
        <p className="mb-3 text-xs text-muted">{t.machine.intro}</p>
        <div className="mb-4 grid grid-cols-2 gap-3">
          {shown.map((k) => (
            <Field key={k} label={labels[k]} className={k === "machine_kcal" && shown.length % 2 === 1 ? "col-span-2" : undefined}>
              <Input
                type="number"
                inputMode="decimal"
                step="any"
                min={0}
                value={machine[k]}
                onChange={(e) => setMachine((m) => ({ ...m, [k]: e.target.value }))}
                className="num"
              />
            </Field>
          ))}
        </div>
        <p className="mb-2 text-xs text-muted">{t.machine.photoAlternative}</p>
        {photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl} alt={t.machine.photo} className="mb-3 max-h-64 w-full rounded-xl object-contain" />
        )}
        {/* Two inputs: "capture" forces the camera on Android, without it the gallery/file picker opens. */}
        {(["camera", "gallery"] as const).map((kind) => (
          <input
            key={kind}
            ref={kind === "camera" ? cameraRef : galleryRef}
            type="file"
            accept="image/*"
            capture={kind === "camera" ? "environment" : undefined}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void upload(f);
            }}
          />
        ))}
        {busy === "upload" && <p className="mb-2 text-xs text-muted">{t.machine.uploading}</p>}
        <div className="flex gap-2">
          <Button type="button" variant="secondary" size="sm" className="flex-1" disabled={busy !== null} onClick={() => cameraRef.current?.click()}>
            <Camera className="size-4" /> {photoUrl ? t.machine.retake : t.machine.camera}
          </Button>
          <Button type="button" variant="secondary" size="sm" className="flex-1" disabled={busy !== null} onClick={() => galleryRef.current?.click()}>
            <ImageIcon className="size-4" /> {t.machine.gallery}
          </Button>
        </div>
        {photoUrl && (
          <a href={claudeUrl} target="_blank" rel="noreferrer" className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-sm">
            <ExternalLink className="size-4" /> {t.machine.readWithClaude}
          </a>
        )}
        <p className="mt-2 text-xs text-faint">{t.machine.viaClaude}</p>

        {shown.length > 2 && !hasWeight && <p className="mt-2 text-xs text-warn">{t.machine.needWeight}</p>}
      </section>

      {session.estimate && (
        <section>
          <div className="flex items-baseline justify-between">
            <h4 className="font-semibold">{t.machine.estimate}</h4>
            <span className="num text-lg font-semibold text-accent">{formatNumber(session.estimate.kcal, locale)} kcal</span>
          </div>
          {watch && (
            <p className="mt-1 text-sm">
              {fmt(t.machine.compare, {
                garmin: formatNumber(watch.kcal, locale),
                diff: `${session.estimate.kcal - watch.kcal >= 0 ? "+" : "−"}${formatNumber(Math.abs(session.estimate.kcal - watch.kcal), locale)}`,
              })}
            </p>
          )}
          <p className="mb-2 mt-2 text-xs text-muted">{t.machine.sources}</p>
          <SourceList sources={session.estimate.sources} source={session.source} />
          <p className="mt-2 text-xs text-faint">{t.machine.explain}</p>
        </section>
      )}

      {!session.template_id && (
        <Link href={`/training?vorlage=${session.id}#routines`} className={cx(buttonClass("secondary", "sm"), "w-full")}>
          <Repeat className="size-4" /> {t.routines.saveAsTemplate}
        </Link>
      )}
      {status === "error" && <Notice tone="error">{t.errors.invalidInput}</Notice>}
      <div className="flex gap-2">
        <Button type="button" variant="ghost" className="flex-1" onClick={onClose}>
          {t.machine.hide}
        </Button>
        <Button type="button" className="flex-1" disabled={pending || busy !== null} onClick={save}>
          {pending ? t.common.saving : status === "saved" ? `✓ ${t.common.saved}` : t.common.save}
        </Button>
      </div>
    </div>
  );
}
