"use client";
import { Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";

/**
 * Nutrition label without a barcode hit: the user photographs the label in their own
 * Claude chat, Claude reads it and logs it through the Visely connector. No paid in-app AI.
 */
export function LabelViaClaude({ href, showHint = false }: { href: string; showHint?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      {showHint && <p className="text-sm text-muted">{t.labelPhoto.hint}</p>}
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-surface-2 px-3 text-sm font-medium text-text transition hover:bg-surface-3 active:scale-[0.98]"
      >
        <Sparkles className="size-4 text-[#d97757]" /> {t.labelPhoto.button}
      </a>
    </div>
  );
}
