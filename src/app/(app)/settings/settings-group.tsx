import Link from "next/link";
import type { ComponentType } from "react";
import { ChevronRight } from "lucide-react";

export type SettingsRow = { href: string; icon: ComponentType<{ className?: string }>; title: string; hint?: string };

/** One titled group of tappable rows, like the settings app on a phone. */
export function SettingsGroup({ title, rows }: { title: string; rows: SettingsRow[] }) {
  return (
    <section className="animate-fade-up">
      <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-faint">{title}</h2>
      <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
        {rows.map(({ href, icon: Icon, title, hint }) => (
          <li key={href}>
            <Link href={href} className="flex items-center gap-3 px-4 py-3 transition hover:bg-surface-2 active:bg-surface-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-3">
                <Icon className="size-[18px] text-accent" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{title}</span>
                {hint && <span className="block truncate text-sm text-muted">{hint}</span>}
              </span>
              <ChevronRight className="size-5 shrink-0 text-faint" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
