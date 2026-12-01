import { getI18n } from "@/lib/i18n/server";
import { getProfile } from "@/lib/data";
import { mealSlotsOf } from "@/lib/nutrition/meal-slots";
import { Card, Page, PageHeader } from "@/components/ui";
import { MealSlotsForm } from "../meal-slots-form";

export default async function MealSettingsPage() {
  const [{ t }, profile] = await Promise.all([getI18n(), getProfile()]);
  return (
    <Page>
      <PageHeader title={t.mealSetup.title} back={{ href: "/settings", label: t.settings.title }} />
      <Card>
        <MealSlotsForm slots={mealSlotsOf(profile)} />
      </Card>
    </Page>
  );
}
