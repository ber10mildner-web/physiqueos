import { getI18n } from "@/lib/i18n/server";
import { getSportProfile } from "@/lib/data/sport";
import { getToday } from "@/lib/auth";
import { Card, Page, PageHeader } from "@/components/ui";
import { SportForm } from "../sport-form";

export default async function SportSettingsPage() {
  const [{ t }, sport, today] = await Promise.all([getI18n(), getSportProfile(), getToday()]);
  return (
    <Page>
      <PageHeader title={t.sport.title} back={{ href: "/settings", label: t.settings.title }} />
      <Card>
        <SportForm sport={sport} today={today} />
      </Card>
    </Page>
  );
}
