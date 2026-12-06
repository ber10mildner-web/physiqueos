import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import { Card, SectionTitle, cx } from "./ui";

export interface FirstStep {
  key: "goal" | "claude" | "food" | "weight";
  done: boolean;
  href: string;
}

/**
 * New accounts: the few things that make Visely useful, with a link each.
 * Takes the place of the many cards that would otherwise only say "no data yet",
 * and disappears once everything is done.
 */
export function FirstSteps({ steps, t }: { steps: FirstStep[]; t: Dictionary }) {
  if (steps.every((s) => s.done)) return null;
  const done = steps.filter((s) => s.done).length;
  return (
    <Card>
      <SectionTitle action={<span className="num text-xs text-muted">{done}/{steps.length}</span>}>{t.firstSteps.title}</SectionTitle>
      <ul className="-mx-1 divide-y divide-line">
        {steps.map((s) => (
          <li key={s.key}>
            <Link href={s.href} className={cx("flex items-center gap-3 rounded-xl px-1 py-2.5", s.done && "pointer-events-none")}>
              <span className={cx("grid size-6 shrink-0 place-items-center rounded-full border", s.done ? "border-accent bg-accent text-accent-ink" : "border-line")}>
                {s.done && <Check className="size-3.5" strokeWidth={3} />}
              </span>
              <span className={cx("min-w-0 flex-1 text-sm", s.done ? "text-faint line-through" : "font-medium")}>{t.firstSteps[s.key]}</span>
              {!s.done && <ChevronRight className="size-4 text-faint" />}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
