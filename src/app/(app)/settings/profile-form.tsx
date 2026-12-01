"use client";
import { useState, useTransition } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { Profile } from "@/lib/data/types";
import { Button, Field, Input, Notice, Select } from "@/components/ui";
import { saveProfile } from "./actions";

export function ProfileForm({ profile }: { profile: Profile | null }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [water, setWater] = useState(profile?.water_tracking ?? false);

  return (
    <form
      className="space-y-3"
      action={(fd) =>
        start(async () => {
          const res = await saveProfile(fd);
          setStatus(res.ok ? "saved" : "error");
        })
      }
    >
      <Field label={t.settings.name}>
        <Input name="display_name" defaultValue={profile?.display_name ?? ""} autoComplete="given-name" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.settings.sex}>
          <Select name="sex" defaultValue={profile?.sex ?? ""}>
            <option value="">–</option>
            <option value="male">{t.settings.sexes.male}</option>
            <option value="female">{t.settings.sexes.female}</option>
          </Select>
        </Field>
        <Field label={t.settings.height}>
          <Input name="height_cm" type="number" inputMode="decimal" step="0.1" min={100} max={250} defaultValue={profile?.height_cm ?? ""} />
        </Field>
      </div>
      <Field label={t.settings.birthDate}>
        <Input name="birth_date" type="date" defaultValue={profile?.birth_date ?? ""} />
      </Field>
      <Field label={t.settings.activity}>
        <Select name="activity_level" defaultValue={profile?.activity_level ?? ""}>
          <option value="">–</option>
          {(Object.keys(t.settings.activities) as (keyof typeof t.settings.activities)[]).map((k) => (
            <option key={k} value={k}>
              {t.settings.activities[k]}
            </option>
          ))}
        </Select>
      </Field>
      <label className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2 px-3.5 py-3">
        <span>
          <span className="block text-sm font-medium">{t.tracking.waterTracking}</span>
          <span className="block text-xs text-muted">{t.tracking.waterTrackingHint}</span>
        </span>
        <input type="checkbox" name="water_tracking" checked={water} onChange={(e) => setWater(e.target.checked)} className="size-5 shrink-0 accent-[var(--accent)]" />
      </label>
      {water ? (
        <Field label={t.tracking.waterGoal}>
          <Input name="water_target_ml" type="number" inputMode="numeric" step="100" min={500} max={8000} placeholder="2500" defaultValue={profile?.water_target_ml ?? ""} />
        </Field>
      ) : (
        <input type="hidden" name="water_target_ml" value={profile?.water_target_ml ?? ""} />
      )}
      <div className="pt-2 text-sm font-medium">{t.extras.title}</div>
      <p className="-mt-2 text-xs text-muted">{t.extras.hint}</p>
      {(
        [
          ["show_wellbeing", profile?.show_wellbeing ?? false, t.extras.wellbeing, t.extras.wellbeingHint],
          ["show_health", profile?.show_health ?? false, t.extras.health, t.extras.healthHint],
        ] as const
      ).map(([name, checked, label, hint]) => (
        <label key={name} className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2 px-3.5 py-3">
          <span>
            <span className="block text-sm font-medium">{label}</span>
            <span className="block text-xs text-muted">{hint}</span>
          </span>
          <input type="checkbox" name={name} defaultChecked={checked} className="size-5 shrink-0 accent-[var(--accent)]" />
        </label>
      ))}
      {status === "error" && <Notice tone="error">{t.errors.invalidInput}</Notice>}
      <Button type="submit" variant="secondary" disabled={pending} className="w-full">
        {pending ? t.common.saving : status === "saved" ? `✓ ${t.common.saved}` : t.common.save}
      </Button>
    </form>
  );
}
