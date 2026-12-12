import { requireUser } from "@/lib/auth";
import { getGoalOn, getLatestWeight, getProfile } from "@/lib/data";
import { getToday } from "@/lib/auth";
import { vapidPublicKey } from "@/lib/push";
import { Onboarding } from "./onboarding";
import { getNewsletterStatus } from "@/lib/newsletter/server";

export const metadata = { title: "Willkommen" };

/**
 * First-start guide after sign-up: connecting Claude is the central step, because
 * meal photos, recipes from photos and the detailed reviews run through the user's
 * own Claude (no AI costs for Visely). Always reachable at /willkommen.
 */
export default async function WelcomePage() {
  await requireUser();
  const [profile, goal, weight, news] = await Promise.all([getProfile(), getGoalOn(await getToday()), getLatestWeight(), getNewsletterStatus()]);
  return (
    <Onboarding
      weeklyEnabled={profile?.weekly_summary ?? false}
      vapidKey={vapidPublicKey()}
      hasGoal={Boolean(goal)}
      profile={profile}
      weightKg={weight?.weight_kg ?? null}
      news={news}
    />
  );
}
