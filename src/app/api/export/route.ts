import { requireUser, getToday } from "@/lib/auth";
import { EXPORT_TABLES, PHOTO_BUCKET, exportFileName } from "@/lib/account/export";
import { listUserPhotoPaths } from "@/lib/account/storage";

export const dynamic = "force-dynamic";

const LINK_DAYS = 7;

/**
 * GDPR data export (Art. 15/20): everything stored for the signed-in user as one JSON file.
 * Runs as the user (RLS applies), so it can only ever read the user's own rows.
 * Photos are included as download links that stay valid for 7 days.
 */
export async function GET() {
  const { supabase, userId, email } = await requireUser();
  const today = await getToday();

  const tables: Record<string, unknown> = {};
  for (const { table, owner, columns } of EXPORT_TABLES) {
    const { data, error } = await supabase
      .from(table)
      .select(columns ?? "*")
      .eq(owner, userId);
    tables[table] = error ? { error: error.message } : data;
  }

  let photos: { path: string; url: string | null }[] | { error: string } = [];
  try {
    const paths = await listUserPhotoPaths(supabase, userId);
    if (paths.length) {
      const { data, error } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, LINK_DAYS * 24 * 3600);
      if (error) throw error;
      photos = paths.map((path, i) => ({ path, url: data?.[i]?.signedUrl ?? null }));
    }
  } catch (e) {
    photos = { error: e instanceof Error ? e.message : String(e) };
  }

  const body = {
    app: "Visely",
    exported_at: new Date().toISOString(),
    account: { user_id: userId, email },
    note: `Fotos sind als Links enthalten, die ${LINK_DAYS} Tage gültig sind. / Photos are included as links valid for ${LINK_DAYS} days.`,
    tables,
    photos,
  };

  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exportFileName(today)}"`,
      "Cache-Control": "no-store",
    },
  });
}
