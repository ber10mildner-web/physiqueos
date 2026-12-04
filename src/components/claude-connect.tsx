"use client";
import { useState, useTransition } from "react";
import { Check, Copy, ExternalLink, Info, Mic, Sparkles } from "lucide-react";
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
      <ClaudeNotice />
      <div className="grid grid-cols-2 gap-2">
        <a href={CLAUDE_CONNECTORS_URL} target="_blank" rel="noreferrer" className={cx(buttonClass("primary", "sm"), "gap-1.5")}>
          <ExternalLink className="size-4" /> {t.connect.openClaude}
        </a>
        <a href={claudeLink(t.connect.testPrompt)} target="_blank" rel="noreferrer" className={cx(buttonClass("secondary", "sm"), "gap-1.5")}>
          <Sparkles className="size-4 text-[#d97757]" /> {t.connect.test}
        </a>
      </div>
      <VoiceSetup />
    </div>
  );
}

/** Prepares users for the yellow "unverified connector" warning Claude shows (Claude's UI, we can't remove it). */
export function ClaudeNotice() {
  const { t } = useI18n();
  return (
    <div className="flex gap-3 rounded-2xl border border-line bg-surface-2 px-4 py-3 text-sm">
      <Info className="mt-0.5 size-4 shrink-0 text-warn" />
      <div>
        <p className="font-medium">{t.connect.claudeNoticeTitle}</p>
        <p className="mt-1 text-muted">{t.connect.claudeNoticeText}</p>
      </div>
    </div>
  );
}

/** After connecting: set up profile, goal and sport by telling Claude in a voice message. */
export function VoiceSetup() {
  const { t } = useI18n();
  return (
    <div className="space-y-2 rounded-2xl border border-line p-4">
      <p className="flex items-center gap-2 font-semibold">
        <Mic className="size-4 text-[#d97757]" /> {t.connect.voiceTitle}
      </p>
      <p className="text-sm text-muted">{t.connect.voiceText}</p>
      <p className="text-sm text-muted italic">{t.connect.voiceExample}</p>
      <a href={claudeLink(t.connect.voicePrompt)} target="_blank" rel="noreferrer" className={cx(buttonClass("secondary", "sm"), "w-full gap-1.5")}>
        <Mic className="size-4" /> {t.connect.voiceButton}
      </a>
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
