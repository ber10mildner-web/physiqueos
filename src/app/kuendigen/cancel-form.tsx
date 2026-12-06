"use client";
import { useActionState, useState } from "react";
import { Check } from "lucide-react";
import { submitCancellation, type CancelState } from "./actions";
import { Button, Field, Input, Notice, inputClass, cx } from "@/components/ui";

const berlin = (iso: string, withTime = true) =>
  new Date(iso).toLocaleString("de-DE", { timeZone: "Europe/Berlin", dateStyle: "long", ...(withTime ? { timeStyle: "short" } : {}) });

export function CancelForm({ email }: { email: string | null }) {
  const [state, action, pending] = useActionState<CancelState, FormData>(submitCancellation, undefined);
  const [kind, setKind] = useState<"ordinary" | "extraordinary">("ordinary");

  if (state?.done) {
    const d = state.done;
    return (
      <div className="animate-fade-up space-y-3 rounded-2xl border border-accent/40 bg-accent/10 p-5" role="status">
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-accent-ink">
            <Check className="size-5" aria-hidden="true" />
          </span>
          <p className="font-medium">Kündigung eingegangen</p>
        </div>
        <dl className="space-y-1 text-sm">
          <div>
            <dt className="inline text-muted">Eingang: </dt>
            <dd className="inline">{berlin(d.receivedAt)} Uhr</dd>
          </div>
          <div>
            <dt className="inline text-muted">Vorgang: </dt>
            <dd className="inline">{d.ref}</dd>
          </div>
          <div>
            <dt className="inline text-muted">Art: </dt>
            <dd className="inline">{d.kind === "ordinary" ? "ordentlich, zum nächstmöglichen Zeitpunkt" : "außerordentlich"}</dd>
          </div>
          {d.effectiveAt && (
            <div>
              <dt className="inline text-muted">Abo endet am: </dt>
              <dd className="inline">{berlin(d.effectiveAt, false)}</dd>
            </div>
          )}
        </dl>
        <p className="text-sm text-muted">
          {d.outcome === "not_found"
            ? "Zu dieser E-Mail-Adresse haben wir kein laufendes Abo gefunden. Wir prüfen das von Hand und melden uns."
            : d.outcome === "manual"
              ? "Wir prüfen deine Kündigung von Hand und melden uns per E-Mail."
              : "Bis zum Ende des bezahlten Zeitraums kannst du Pro weiter nutzen. Danach wird nichts mehr abgebucht."}
        </p>
        <p className="text-sm text-muted">
          {d.emailSent ? `Eine Bestätigung ist unterwegs an ${d.email}.` : "Bitte mach ein Bildschirmfoto dieser Seite als Nachweis. Eine Bestätigung per E-Mail folgt."}
        </p>
        <Button type="button" variant="secondary" size="sm" onClick={() => window.print()}>
          Bestätigung drucken oder speichern
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Field label="Dein Name">
        <Input name="name" autoComplete="name" required maxLength={200} />
      </Field>
      <Field label="E-Mail-Adresse deines Visely-Kontos">
        <Input name="email" type="email" inputMode="email" autoComplete="email" defaultValue={email ?? ""} required maxLength={254} />
      </Field>
      <fieldset className="space-y-2 text-sm">
        <legend className="mb-1 font-medium">Art der Kündigung</legend>
        <label className="flex items-center gap-2">
          <input type="radio" className="accent-accent" name="kind" value="ordinary" checked={kind === "ordinary"} onChange={() => setKind("ordinary")} />
          Ordentlich, zum nächstmöglichen Zeitpunkt
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" className="accent-accent" name="kind" value="extraordinary" checked={kind === "extraordinary"} onChange={() => setKind("extraordinary")} />
          Außerordentlich (mit Grund)
        </label>
      </fieldset>
      {kind === "extraordinary" && (
        <Field label="Grund">
          <textarea name="reason" required maxLength={2000} rows={3} className={cx(inputClass, "h-auto py-2")} />
        </Field>
      )}
      <p className="text-xs text-faint">Gekündigt wird dein Visely-Pro-Abo. Dein kostenloses Konto bleibt bestehen. Konto löschen geht unter Profil → Konto.</p>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Wird gesendet …" : "Jetzt kündigen"}
      </Button>
    </form>
  );
}
