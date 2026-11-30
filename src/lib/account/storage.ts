import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PHOTO_BUCKET } from "./export";

/** All file paths in the user's photo folder (<user_id>/… including subfolders such as cardio/). */
export async function listUserPhotoPaths(client: SupabaseClient, userId: string): Promise<string[]> {
  const paths: string[] = [];
  const folders = [userId];
  while (folders.length) {
    const folder = folders.pop()!;
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await client.storage.from(PHOTO_BUCKET).list(folder, { limit: 1000, offset });
      if (error) throw error;
      for (const item of data ?? []) {
        // Folders come back without an id.
        if (item.id) paths.push(`${folder}/${item.name}`);
        else folders.push(`${folder}/${item.name}`);
      }
      if (!data || data.length < 1000) break;
    }
  }
  return paths;
}
