import { getI18n } from "@/lib/i18n/server";
import { Card, Page, PageHeader } from "@/components/ui";
import { FeedbackForm } from "../feedback-form";

export default async function FeedbackSettingsPage() {
  const { t } = await getI18n();
  return (
    <Page>
      <PageHeader title={t.feedback.title} back={{ href: "/settings", label: t.settings.title }} />
      <Card>
        <FeedbackForm />
      </Card>
    </Page>
  );
}
