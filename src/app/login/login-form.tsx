"use client";
import { useActionState, useState } from "react";
import { authenticate, type AuthState } from "./actions";
import { useI18n } from "@/lib/i18n/client";
import { Button, Field, Input, Notice } from "@/components/ui";
import type { Attribution } from "@/lib/attribution";

export function LoginForm({ initialError, initialInfo, from }: { initialError?: string; initialInfo?: string; from?: Attribution }) {
  const { t } = useI18n();
  // Visitors from a post or another website are almost always new: open on "create account".
  const [mode, setMode] = useState<"signin" | "signup">(from ? "signup" : "signin");
  const [state, action, pending] = useActionState<AuthState, FormData>(authenticate, initialError ? { error: initialError } : initialInfo ? { info: initialInfo } : undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="mode" value={mode} />
      {from && <input type="hidden" name="src" value={from.source} />}
      {from?.campaign && <input type="hidden" name="cmp" value={from.campaign} />}
      <Field label={t.auth.email}>
        <Input name="email" type="email" autoComplete="email" required inputMode="email" />
      </Field>
      <Field label={t.auth.password}>
        <Input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
        />
      </Field>
      {mode === "signup" && (
        <label className="flex gap-3 text-sm leading-snug text-muted">
          <input type="checkbox" name="consent" value="yes" required className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]" />
          <span>
            {t.auth.consent}{" "}
            <a href="/datenschutz" target="_blank" rel="noreferrer" className="text-text underline underline-offset-2">
              {t.auth.privacyLink}
            </a>
          </span>
        </label>
      )}
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.info && <Notice tone="success">{state.info}</Notice>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? t.common.loading : mode === "signin" ? t.auth.signIn : t.auth.signUp}
      </Button>
      <button
        type="button"
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        className="w-full text-center text-sm text-muted hover:text-text"
      >
        {mode === "signin" ? t.auth.switchToSignUp : t.auth.switchToSignIn}
      </button>
    </form>
  );
}
