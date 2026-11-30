import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { requireUser } from "@/lib/auth";
import { check } from "@/lib/data/core";
import { Card, Notice, Page, PageHeader } from "@/components/ui";
import { ImportGuide } from "./import-guide";

/** Bring weight history and daily totals from another app over, via the user's own Claude. */
export default async function ImportPage() {
  const { t } = await getI18n();
  const { supabase, userId } = await requireUser();
  const { count, error } = await supabase.from("api_tokens").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("can_write", true).is("revoked_at", null);
  check(error);
  const d = t.dataImport;
  return (
    <Page>
      <PageHeader title={d.title} back={{ href: "/settings", label: t.settings.title }} />
      <div className="space-y-4">
        <Card>
          <p className="text-sm">{d.intro}</p>
          <p className="mt-2 text-sm text-muted">{d.benefit}</p>
        </Card>
        {!count && (
          <Notice tone="warn">
            {d.needsClaude}{" "}
            <Link href="/settings/connect" className="font-medium underline underline-offset-2">
              {d.connectLink}
            </Link>
          </Notice>
        )}
        <ImportGuide />
      </div>
    </Page>
  );
}
