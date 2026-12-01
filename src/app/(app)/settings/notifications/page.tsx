import { getI18n } from "@/lib/i18n/server";
import { getProfile } from "@/lib/data";
import { Card, Page, PageHeader } from "@/components/ui";
import { WeeklySummaryToggle } from "@/components/weekly-summary-toggle";
import { vapidPublicKey } from "@/lib/push";

export default async function NotificationSettingsPage() {
  const [{ t }, profile] = await Promise.all([getI18n(), getProfile()]);
  return (
    <Page>
      <PageHeader title={t.weekly.title} back={{ href: "/settings", label: t.settings.title }} wrapTitle />
      <Card>
        <WeeklySummaryToggle enabled={profile?.weekly_summary ?? false} vapidKey={vapidPublicKey()} />
      </Card>
    </Page>
  );
}
