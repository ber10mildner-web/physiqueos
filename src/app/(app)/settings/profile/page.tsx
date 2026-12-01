import { getI18n } from "@/lib/i18n/server";
import { getProfile } from "@/lib/data";
import { Card, Page, PageHeader } from "@/components/ui";
import { ProfileForm } from "../profile-form";

export default async function ProfileSettingsPage() {
  const [{ t }, profile] = await Promise.all([getI18n(), getProfile()]);
  return (
    <Page>
      <PageHeader title={t.settings.hub.profileTitle} back={{ href: "/settings", label: t.settings.title }} />
      <Card>
        <ProfileForm profile={profile} />
      </Card>
    </Page>
  );
}
