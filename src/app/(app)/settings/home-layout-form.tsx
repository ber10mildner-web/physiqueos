"use client";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import type { HomeCard } from "@/lib/home-cards";
import { Button, Notice, cx } from "@/components/ui";
import { saveHomeLayoutAction } from "./actions";

/** Switch start page cards on and off and move them up or down. */
export function HomeLayoutForm({ rows: initial, custom }: { rows: { card: HomeCard; shown: boolean }[]; custom: boolean }) {
  const { t } = useI18n();
  const [rows, setRows] = useState(initial);
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");

  const move = (i: number, by: -1 | 1) => {
    const j = i + by;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    setRows(next);
    setStatus("idle");
  };
  const toggle = (i: number) => {
    setRows(rows.map((r, k) => (k === i ? { ...r, shown: !r.shown } : r)));
    setStatus("idle");
  };
  const save = (reset: boolean) =>
    start(async () => {
      const res = await saveHomeLayoutAction(reset ? null : { order: rows.map((r) => r.card), hidden: rows.filter((r) => !r.shown).map((r) => r.card) });
      setStatus(res.ok ? "saved" : "error");
      if (res.ok && reset) window.location.reload();
    });

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">{t.homeLayout.intro}</p>
      <ul className="space-y-1.5">
        {rows.map((r, i) => (
          <li key={r.card} className={cx("flex items-center gap-2 rounded-2xl bg-surface-2 py-1.5 pr-1.5 pl-3.5", !r.shown && "opacity-60")}>
            <label className="flex min-w-0 flex-1 items-center gap-3 py-1">
              <input type="checkbox" checked={r.shown} onChange={() => toggle(i)} className="size-5 shrink-0 accent-[var(--accent)]" />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{t.homeLayout.cards[r.card]}</span>
              </span>
            </label>
            <button type="button" aria-label={t.homeLayout.up} disabled={i === 0} onClick={() => move(i, -1)} className="grid size-9 place-items-center rounded-xl text-muted disabled:opacity-30">
              <ArrowUp className="size-4" />
            </button>
            <button type="button" aria-label={t.homeLayout.down} disabled={i === rows.length - 1} onClick={() => move(i, 1)} className="grid size-9 place-items-center rounded-xl text-muted disabled:opacity-30">
              <ArrowDown className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-xs text-faint">{t.homeLayout.hint}</p>
      {status === "saved" && <Notice tone="success">{t.homeLayout.saved}</Notice>}
      {status === "error" && <Notice tone="error">{t.homeLayout.error}</Notice>}
      <Button type="button" className="w-full" disabled={pending} onClick={() => save(false)}>
        {t.common.save}
      </Button>
      {custom && (
        <Button type="button" variant="ghost" className="w-full" disabled={pending} onClick={() => save(true)}>
          {t.homeLayout.reset}
        </Button>
      )}
    </div>
  );
}
