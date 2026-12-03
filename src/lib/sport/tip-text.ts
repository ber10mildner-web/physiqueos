import type { Dictionary } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import type { Tip } from "./tips";

/** One tip as text (start page and Claude's overview). */
export function tipText(tip: Tip, t: Dictionary): string {
  const params = { ...tip.params };
  if (typeof params.activity === "string") params.activity = (t.training.activities as Record<string, string>)[params.activity] ?? params.activity;
  return fmt(t.tips[tip.key], params);
}
