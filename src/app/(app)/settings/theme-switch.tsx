"use client";
import { useState, useTransition } from "react";
import { useI18n } from "@/lib/i18n/client";
import { THEMES, type Theme } from "@/lib/theme";
import { setTheme as saveTheme } from "./actions";
import { cx } from "@/components/ui";

/** System / light / dark. Applied instantly, kept in a cookie on this device. */
export function ThemeSwitch({ current }: { current: Theme }) {
  const { t } = useI18n();
  const [theme, setTheme] = useState<Theme>(current);
  const [, start] = useTransition();
  const pick = (next: Theme) => {
    setTheme(next);
    // Switch right away; the cookie keeps it and updates the browser bar colour.
    if (next === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", next);
    start(() => saveTheme(next));
  };
  return (
    <div className="grid grid-cols-3 gap-2 rounded-2xl bg-surface-2 p-1">
      {THEMES.map((th) => (
        <button
          key={th}
          type="button"
          onClick={() => pick(th)}
          className={cx(
            "h-10 rounded-xl text-sm font-medium transition",
            th === theme ? "bg-surface-3 text-text shadow" : "text-muted hover:text-text",
          )}
        >
          {t.settings.themes[th]}
        </button>
      ))}
    </div>
  );
}
