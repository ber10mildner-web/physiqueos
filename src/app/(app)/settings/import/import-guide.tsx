"use client";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { claudeLink } from "@/lib/claude-link";
import { Card, SectionTitle, buttonClass, cx } from "@/components/ui";

/** App picker with export steps, then the "Import with Claude" button with a ready-made request. */
export function ImportGuide() {
  const { t } = useI18n();
  const d = t.dataImport;
  const [id, setId] = useState(d.apps[0].id);
  const app = d.apps.find((a) => a.id === id) ?? d.apps[0];
  const prompt = fmt(d.prompt, { app: app.id === "other" ? d.otherApp : app.name });
  return (
    <>
      <Card>
        <SectionTitle>{d.step1}</SectionTitle>
        <p className="mb-2 text-sm text-muted">{d.pickApp}</p>
        <div className="flex flex-wrap gap-2">
          {d.apps.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setId(a.id)}
              aria-pressed={a.id === id}
              className={cx("rounded-full border px-3 py-1.5 text-sm transition", a.id === id ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface-2 hover:bg-surface-3")}
            >
              {a.name}
            </button>
          ))}
        </div>
        <ol className="mt-4 space-y-2 text-sm">
          {app.steps.map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-3 text-xs font-semibold">{i + 1}</span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </Card>
      <Card>
        <SectionTitle>{d.step2}</SectionTitle>
        <p className="text-sm text-muted">{d.step2Text}</p>
        <a
          href={claudeLink(prompt)}
          target="_blank"
          rel="noreferrer"
          className={cx(buttonClass("primary"), "mt-3 w-full gap-1.5")}
        >
          <Sparkles className="size-4" /> {d.button}
        </a>
        <p className="mt-3 text-xs text-muted">{d.safe}</p>
      </Card>
    </>
  );
}
