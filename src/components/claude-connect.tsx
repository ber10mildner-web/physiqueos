"use client";
import { useState, useTransition } from "react";
import { Check, Copy, ExternalLink, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { claudeLink } from "@/lib/claude-link";
import { Button, Notice, buttonClass, cx } from "@/components/ui";
import { createConnection } from "@/app/(app)/settings/connect/actions";

export const CLAUDE_CONNECTORS_URL = "https://claude.ai/settings/connectors";

/** The connector address once created: copy button, numbered how-to, "open Claude" and a test prompt. */
export function ConnectorUrl({ url }: { url: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-3">
      <h3 className="font-semibold">{t.connect.urlTitle}</h3>
      <div className="rounded-2xl border border-line bg-surface-2 p-3 font-mono text-xs break-all select-all">{url}</div>
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={async () => {
          await navigator.clipboard.writeText(url).catch(() => {});
          setCopied(true);
        }}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? t.connect.copiedOk : t.connect.copy}
      </Button>
      <Notice tone="warn">{t.connect.urlWarning}</Notice>
      <ol className="space-y-2 text-sm">
        {t.connect.howTo.map((step, i) => (
          <li key={step} className="flex gap-3">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-3 text-xs font-semibold">{i + 1}</span>
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-2 gap-2">
        <a href={CLAUDE_CONNECTORS_URL} target="_blank" rel="noreferrer" className={cx(buttonClass("primary", "sm"), "gap-1.5")}>
          <ExternalLink className="size-4" /> {t.connect.openClaude}
        </a>
        <a href={claudeLink(t.connect.testPrompt)} target="_blank" rel="noreferrer" className={cx(buttonClass("secondary", "sm"), "gap-1.5")}>
          <Sparkles className="size-4 text-[#d97757]" /> {t.connect.test}
        </a>
      </div>
    </div>
  );
}

/** One-tap version for the first-start guide: creates a read/write connection named "Claude". */
export function QuickConnect() {
  const { t } = useI18n();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  if (url) return <ConnectorUrl url={url} />;
  return (
    <div className="space-y-3">
      {error && <Notice tone="error">{t.common.error}</Notice>}
      <Button
        type="button"
        className="w-full"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(false);
            const res = await createConnection("Claude", true);
            if (res.ok) {
              setUrl(res.url);
              await navigator.clipboard?.writeText(res.url).catch(() => {});
            } else setError(true);
          })
        }
      >
        <Sparkles className="size-4" /> {t.onboarding.create}
      </Button>
    </div>
  );
}
