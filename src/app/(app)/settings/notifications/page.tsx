import { getI18n } from "@/lib/i18n/server";
import { getProfile } from "@/lib/data";
import { Card, Page, PageHeader } from "@/components/ui";
import { WeeklySummaryToggle } from "@/components/weekly-summary-toggle";
import { vapidPublicKey } from "@/lib/push";
import { NewsletterCard } from "@/components/newsletter-card";
import { getNewsletterStatus } from "@/lib/newsletter/server";

export default async function NotificationSettingsPage() {
  const [{ t }, profile, news] = await Promise.all([getI18n(), getProfile(), getNewsletterStatus()]);
  return (
    <Page>
      <PageHeader title={t.weekly.title} back={{ href: "/settings", label: t.settings.title }} wrapTitle />
      <Card>
        <WeeklySummaryToggle enabled={profile?.weekly_summary ?? false} vapidKey={vapidPublicKey()} />
      </Card>
      {news !== "unavailable" && (
        <Card className="mt-4">
          <NewsletterCard initial={news} />
        </Card>
      )}
    </Page>
  );
}
