import Link from "next/link";
import { CalendarCheck, Sparkles } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import { claudeLink } from "@/lib/claude-link";
import type { WeeklyDigest } from "@/lib/weekly/load";
import { Card, buttonClass, cx } from "@/components/ui";

/** Start page on Sunday and Monday, when the weekly summary is switched on. */
export function WeeklyDigestCard({ digest, t }: { digest: WeeklyDigest; t: Dictionary }) {
  return (
    <Card>
      <div className="mb-3 flex items-center gap-2">
        <CalendarCheck className="size-5 text-accent" />
        <h2 className="font-semibold">{digest.title}</h2>
      </div>
      {digest.lines.length ? (
        <ul className="num space-y-1 text-sm">
          {digest.lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">{digest.body}</p>
      )}
      {digest.verdict && <p className="mt-3 text-sm font-medium">{digest.verdict}</p>}
      <div className="mt-4 flex gap-2">
        <Link href={`/week?start=${digest.monday}`} className={cx(buttonClass("secondary", "sm"), "shrink-0 px-4")}>
          {t.weekly.details}
        </Link>
        <a href={claudeLink(fmt(t.week.claudePrompt, { from: digest.monday, to: digest.sunday }))} target="_blank" rel="noreferrer" className={cx(buttonClass("primary", "sm"), "min-w-0 flex-1 gap-1.5 whitespace-nowrap")}>
          <Sparkles className="size-4" /> {t.weekly.withClaude}
        </a>
      </div>
    </Card>
  );
}
