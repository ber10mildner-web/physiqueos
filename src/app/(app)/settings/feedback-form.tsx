"use client";
import { useActionState, useState } from "react";
import { MessageSquare } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { Button, Notice } from "@/components/ui";
import { sendFeedback, type FeedbackState } from "./feedback-actions";

/** Short feedback box for testers: what is unclear, broken or missing. */
export function FeedbackForm() {
  const { t } = useI18n();
  const f = t.feedback;
  const [round, setRound] = useState(0);
  return <FeedbackInner key={round} onAgain={() => setRound(round + 1)} f={f} />;
}

function FeedbackInner({ onAgain, f }: { onAgain: () => void; f: ReturnType<typeof useI18n>["t"]["feedback"] }) {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(sendFeedback, undefined);
  if (state?.ok) {
    return (
      <div className="space-y-3">
        <Notice tone="success">{f.thanks}</Notice>
        <Button type="button" variant="secondary" className="w-full" onClick={onAgain}>
          {f.again}
        </Button>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-3">
      <p className="text-sm text-muted">{f.intro}</p>
      <textarea
        name="message"
        required
        maxLength={2000}
        rows={4}
        placeholder={f.placeholder}
        className="w-full resize-none rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[16px] leading-snug text-text outline-none transition placeholder:text-faint focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
      />
      <input type="hidden" name="page" value="settings" />
      {state?.error && <Notice tone="error">{state.error === "empty" ? f.empty : f.failed}</Notice>}
      <Button type="submit" className="w-full" disabled={pending}>
        <MessageSquare className="size-4" /> {pending ? f.sending : f.send}
      </Button>
    </form>
  );
}
