"use client";
import { useEffect } from "react";
import { touchActivity } from "@/app/(app)/activity-actions";

let lastDay = "";

/**
 * Tells the server once per day that the app was opened (also when the installed app
 * comes back from the background on a new day). No cookies, nothing stored on the phone.
 */
export function ActivityPing() {
  useEffect(() => {
    const ping = () => {
      if (document.visibilityState !== "visible") return;
      const day = new Date().toLocaleDateString("sv-SE");
      if (day === lastDay) return;
      lastDay = day;
      touchActivity().catch(() => {
        lastDay = "";
      });
    };
    ping();
    document.addEventListener("visibilitychange", ping);
    return () => document.removeEventListener("visibilitychange", ping);
  }, []);
  return null;
}
