"use client";
import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { cx } from "@/components/ui";

/**
 * A divided list that shows only the first `initial` items until the user taps
 * "Alle anzeigen". Keeps long day-by-day histories from taking over a page.
 */
export function CollapsibleList<T>({
  items,
  initial = 1,
  keyOf,
  render,
  itemClassName = "py-2.5",
}: {
  items: T[];
  initial?: number;
  keyOf: (item: T) => string;
  render: (item: T) => ReactNode;
  itemClassName?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const shown = open ? items : items.slice(0, initial);
  const hidden = items.length > initial;
  return (
    <>
      <ul className="divide-y divide-line">
        {shown.map((item) => (
          <li key={keyOf(item)} className={itemClassName}>
            {render(item)}
          </li>
        ))}
      </ul>
      {hidden && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="mt-2 flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface-2 text-sm font-medium text-muted"
        >
          {open ? t.common.showLess : fmt(t.common.showAll, { n: items.length })}
          <ChevronDown className={cx("size-4 transition", open && "rotate-180")} />
        </button>
      )}
    </>
  );
}
