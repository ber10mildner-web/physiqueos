import { cookies } from "next/headers";
import { getI18n } from "@/lib/i18n/server";
import { isTheme, THEME_COOKIE } from "@/lib/theme";
import { Card, Page, PageHeader, SectionTitle } from "@/components/ui";
import { LanguageSwitch } from "../language-switch";
import { ThemeSwitch } from "../theme-switch";

export default async function AppearanceSettingsPage() {
  const { t } = await getI18n();
  const themeCookie = (await cookies()).get(THEME_COOKIE)?.value;
  return (
    <Page>
      <PageHeader title={t.settings.hub.appearanceTitle} back={{ href: "/settings", label: t.settings.title }} />
      <div className="space-y-4">
        <Card>
          <SectionTitle>{t.settings.language}</SectionTitle>
          <LanguageSwitch />
        </Card>
        <Card>
          <SectionTitle>{t.settings.theme}</SectionTitle>
          <ThemeSwitch current={isTheme(themeCookie) ? themeCookie : "system"} />
        </Card>
      </div>
    </Page>
  );
}
