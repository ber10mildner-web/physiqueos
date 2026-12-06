import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LegalPage } from "@/components/legal/legal-page";
import { CancelForm } from "./cancel-form";

export const metadata: Metadata = { title: "Verträge hier kündigen", robots: { index: false } };

/** "Verträge hier kündigen" (§ 312k BGB): reachable without login, two steps, confirmation page. */
export default async function KuendigenPage() {
  let email: string | null = null;
  if (isSupabaseConfigured()) {
    const { data } = await (await createClient()).auth.getClaims();
    email = (data?.claims?.email as string | undefined) ?? null;
  }
  return (
    <LegalPage title="Verträge hier kündigen" draft={false}>
      <p>Hier kündigst du dein Visely-Pro-Abo, auch ohne Anmeldung. Gib dafür deinen Namen und die E-Mail-Adresse deines Visely-Kontos an.</p>
      <CancelForm email={email} />
    </LegalPage>
  );
}
