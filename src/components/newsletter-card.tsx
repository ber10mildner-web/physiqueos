"use client";
import { useState, useTransition } from "react";
import { Mail } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { subscribeNewsletter, unsubscribeNewsletter } from "@/app/(app)/settings/newsletter-actions";
import type { NewsletterStatus } from "@/lib/newsletter/server";
import { CONSENT_TEXT_DE, CONSENT_TEXT_EN } from "@/lib/newsletter/mail";
import { Button, Notice } from "./ui";

/**
 * Opt-in for Visely's e-mail news: an unticked box with the exact consent text,
 * then a confirmation e-mail (double opt-in). Hidden until e-mail sending is set up.
 */
export function NewsletterCard({ initial }: { initial: NewsletterStatus }) {
  const { t, locale } = useI18n();
  const n = t.newsletter;
  const [status, setStatus] = useState(initial);
  const [ticked, setTicked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (initial === "unavailable") return null;

  const run = (fn: () => ReturnType<typeof subscribeNewsletter>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (r.ok) setStatus(r.status);
      else setError(r.error === "mail" ? n.mailFailed : r.error === "unavailable" ? n.unavailable : t.errors.invalidInput);
    });

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Mail className="size-4 text-accent" /> {n.title}
      </div>
      {status === "confirmed" ? (
        <>
          <p className="text-sm text-muted">{n.confirmed}</p>
          <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => run(unsubscribeNewsletter)}>
            {n.unsubscribe}
          </Button>
        </>
      ) : status === "pending" ? (
        <>
          <Notice tone="success">{n.pending}</Notice>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => run(subscribeNewsletter)}>
              {n.resend}
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => run(unsubscribeNewsletter)}>
              {n.cancel}
            </Button>
          </div>
        </>
      ) : (
        <>
          <label className="flex gap-3 text-sm leading-snug text-muted">
            <input type="checkbox" checked={ticked} onChange={(e) => setTicked(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]" />
            <span>
              {locale === "en" ? CONSENT_TEXT_EN : CONSENT_TEXT_DE}{" "}
              <a href="/datenschutz" target="_blank" rel="noreferrer" className="text-text underline underline-offset-2">
                {t.auth.privacyLink}
              </a>
            </span>
          </label>
          <Button type="button" size="sm" className="w-full" disabled={!ticked || pending} onClick={() => run(subscribeNewsletter)}>
            {pending ? t.common.loading : n.subscribe}
          </Button>
        </>
      )}
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
