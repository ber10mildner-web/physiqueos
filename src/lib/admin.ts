import "server-only";
import { createClient } from "@/lib/supabase/server";

/** True for operators listed in public.app_admins. False until the traffic-sources migration has run. */
export async function isAppAdmin() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_app_admin");
  return !error && data === true;
}
