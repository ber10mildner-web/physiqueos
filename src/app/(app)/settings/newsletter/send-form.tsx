"use client";
import { useState, useTransition } from "react";
import { Button, Field, Input, Notice } from "@/components/ui";
import { sendNewsletter, type SendResult } from "../newsletter-actions";

export function SendForm({ count, disabled }: { count: number; disabled: boolean }) {
  const [result, setResult] = useState<SendResult | null>(null);
  const [pending, start] = useTransition();
  const submit = (fd: FormData, mode: "test" | "all") =>
    start(async () => {
      fd.set("mode", mode);
      setResult(await sendNewsletter(fd));
    });
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        submit(new FormData(e.currentTarget), submitter?.value === "all" ? "all" : "test");
      }}
    >
      <Field label="Betreff">
        <Input name="subject" required minLength={3} maxLength={150} placeholder="z. B. Neu in Visely: Sport-Modus" />
      </Field>
      <Field label="Text" hint="Einfacher Text. Leerzeilen trennen Absätze, Links einfach ausschreiben.">
        <textarea
          name="body"
          required
          minLength={10}
          rows={10}
          className="w-full rounded-2xl border border-line bg-surface-2 px-3.5 py-3 text-[15px] outline-none focus:border-accent"
          placeholder={"Hi,\n\n…\n\nLeo von Visely"}
        />
      </Field>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="confirm" value="yes" className="size-5 accent-[var(--accent)]" />
        Ja, an alle {count} senden
      </label>
      {result && (result.ok ? <Notice tone="success">{result.test ? "Testmail ist raus, schau in dein Postfach." : `Gesendet: ${result.sent}${result.failed ? `, fehlgeschlagen: ${result.failed}` : ""}.`}</Notice> : <Notice tone="error">{result.error}</Notice>)}
      <div className="grid grid-cols-2 gap-2">
        <Button type="submit" value="test" variant="secondary" disabled={disabled || pending}>
          Test an mich
        </Button>
        <Button type="submit" value="all" disabled={disabled || pending || count === 0}>
          {pending ? "Sende…" : "An alle senden"}
        </Button>
      </div>
    </form>
  );
}
