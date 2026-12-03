import { getI18n } from "@/lib/i18n/server";
import { getSportProfile } from "@/lib/data/sport";
import { getHomeLayout } from "@/lib/data/home-layout";
import { layoutRows } from "@/lib/home-cards";
import { Card, Page, PageHeader } from "@/components/ui";
import { HomeLayoutForm } from "../home-layout-form";

export default async function HomeLayoutPage() {
  const [{ t }, sport, layout] = await Promise.all([getI18n(), getSportProfile(), getHomeLayout()]);
  return (
    <Page>
      <PageHeader title={t.homeLayout.title} back={{ href: "/settings", label: t.settings.title }} />
      <Card>
        <HomeLayoutForm rows={layoutRows(sport.sport_type, layout)} custom={layout !== null} />
      </Card>
    </Page>
  );
}
