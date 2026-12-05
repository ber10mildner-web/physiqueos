"use client";
import { useTransition } from "react";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui";
import { disconnectStrava } from "./actions";

/** Strava's brand button colour (Connect with Strava). A plain link: the sign-in runs through /api/strava/connect. */
export function StravaConnectButton({ label }: { label: string }) {
  return (
    <a
      href="/api/strava/connect"
      className="flex h-12 w-full items-center justify-center rounded-xl px-4 text-[15px] font-semibold text-white"
      style={{ backgroundColor: "#FC5200" }}
    >
      {label}
    </a>
  );
}

export function StravaDisconnect() {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="secondary"
      className="flex-1"
      disabled={pending}
      onClick={() => {
        if (!confirm(t.common.confirmDelete)) return;
        start(async () => {
          await disconnectStrava();
        });
      }}
    >
      {pending ? t.strava.disconnecting : t.strava.disconnect}
    </Button>
  );
}
