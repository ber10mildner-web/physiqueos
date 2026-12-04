import { getI18n } from "@/lib/i18n/server";
import { Card, Page, PageHeader } from "@/components/ui";
import { DeviceHealthPanel } from "./health-form";

export default async function DeviceHealthPage() {
  const { t } = await getI18n();
  return (
    <Page>
      <PageHeader title={t.deviceHealth.title} back={{ href: "/settings", label: t.settings.title }} />
      <div className="space-y-4">
        <Card>
          <p className="text-sm text-muted">{t.deviceHealth.intro}</p>
        </Card>
        <DeviceHealthPanel />
      </div>
    </Page>
  );
}
