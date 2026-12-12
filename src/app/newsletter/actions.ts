"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TOKEN_RE } from "@/lib/newsletter/mail";

/** Button on the confirmation page (a click, so that mail scanners opening the link don't confirm). */
export async function confirmByToken(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!TOKEN_RE.test(token)) redirect("/newsletter?ergebnis=ungueltig");
  const supabase = await createClient();
  const { data } = await supabase.rpc("newsletter_confirm", { p_token: token });
  redirect(`/newsletter?ergebnis=${data === true ? "bestaetigt" : "ungueltig"}`);
}

export async function unsubscribeByToken(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!TOKEN_RE.test(token)) redirect("/newsletter?ergebnis=ungueltig");
  const supabase = await createClient();
  await supabase.rpc("newsletter_unsubscribe", { p_token: token });
  // Same answer whether or not the token existed.
  redirect("/newsletter?ergebnis=abgemeldet");
}
