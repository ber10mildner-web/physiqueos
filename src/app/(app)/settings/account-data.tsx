"use client";
import { useActionState, useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { Button, Field, Input, Notice, buttonClass, cx } from "@/components/ui";
import { deleteAccount, type DeleteState } from "./account-actions";

/** "Deine Daten": download everything as a file, or delete the account for good. */
export function AccountData() {
  const { t } = useI18n();
  const a = t.account;
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccount, undefined);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-sm text-muted">{a.exportText}</p>
        <a href="/api/export" download className={cx(buttonClass("secondary"), "w-full")}>
          <Download className="size-4" /> {a.export}
        </a>
      </div>

      <div className="space-y-2 border-t border-line pt-4">
        {!open ? (
          <Button type="button" variant="danger" className="w-full" onClick={() => setOpen(true)}>
            <Trash2 className="size-4" /> {a.delete}
          </Button>
        ) : (
          <form action={action} className="space-y-3">
            <Notice tone="warn">{a.deleteWarning}</Notice>
            <Field label={a.deleteConfirmLabel}>
              <Input name="confirm" autoComplete="off" autoCapitalize="characters" placeholder={a.deleteWord} required />
            </Field>
            {state?.error && <Notice tone="error">{state.error === "confirm" ? a.deleteWrongWord : state.error === "server" ? a.deleteServer : a.deleteFailed}</Notice>}
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
                {t.common.cancel}
              </Button>
              <Button type="submit" variant="danger" disabled={pending}>
                {pending ? t.common.loading : a.deleteFinal}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
