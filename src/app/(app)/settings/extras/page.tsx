import { getI18n } from "@/lib/i18n/server";
import { getProfile } from "@/lib/data";
import { Card, Page, PageHeader } from "@/components/ui";
import { ExtrasForm } from "../extras-form";

export default async function ExtrasSettingsPage() {
  const [{ t }, profile] = await Promise.all([getI18n(), getProfile()]);
  return (
    <Page>
      <PageHeader title={t.settings.hub.extrasTitle} back={{ href: "/settings", label: t.settings.title }} />
      <Card>
        <ExtrasForm profile={profile} />
      </Card>
    </Page>
  );
}
