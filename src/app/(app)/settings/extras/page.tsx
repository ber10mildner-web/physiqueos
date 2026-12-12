import { getI18n } from "@/lib/i18n/server";
import { getProfile } from "@/lib/data";
import { Card, Page, PageHeader } from "@/components/ui";
import { ExtrasForm } from "../extras-form";
import { NutritionModeChoice } from "@/components/nutrition-mode";

export default async function ExtrasSettingsPage() {
  const [{ t }, profile] = await Promise.all([getI18n(), getProfile()]);
  return (
    <Page>
      <PageHeader title={t.settings.hub.extrasTitle} back={{ href: "/settings", label: t.settings.title }} />
      <Card className="mb-4">
        <div className="mb-1 text-sm font-medium">{t.sportMode.choiceTitle}</div>
        <p className="mb-3 text-xs text-muted">{t.sportMode.settingsHint}</p>
        <NutritionModeChoice initial={profile?.nutrition_tracking ?? true} />
      </Card>
      <Card>
        <ExtrasForm profile={profile} />
      </Card>
    </Page>
  );
}
