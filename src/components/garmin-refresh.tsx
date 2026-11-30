"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { syncGarminNow } from "@/app/(app)/settings/garmin/actions";
import { cx } from "./ui";

/** Pulls the latest data from Garmin Connect (after the watch synced with the phone). */
export function GarminRefresh() {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await syncGarminNow();
          setFailed(!res.ok);
          router.refresh();
        })
      }
      className={cx("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-muted transition hover:bg-surface-2 hover:text-text", failed && "text-warn")}
    >
      <RefreshCw className={cx("size-3.5", pending && "animate-spin")} />
      {pending ? t.burn.refreshing : failed ? t.burn.refreshFailed : t.burn.refresh}
    </button>
  );
}
