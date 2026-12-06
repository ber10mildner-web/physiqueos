"use client";
import { useRouter } from "next/navigation";
import { AboutYou } from "@/app/willkommen/about-you";
import type { Profile } from "@/lib/data/types";

/** The same "about you" form as in the first-start guide; after saving the page shows the new targets. */
export function GoalSetup({ profile, weightKg }: { profile: Profile | null; weightKg: number | null }) {
  const router = useRouter();
  return <AboutYou profile={profile} weightKg={weightKg} onDone={() => router.refresh()} />;
}
