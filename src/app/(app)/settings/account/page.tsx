import { getI18n } from "@/lib/i18n/server";
import { requireUser } from "@/lib/auth";
import { Card, Page, PageHeader, SectionTitle, buttonClass } from "@/components/ui";
import { signOut } from "@/app/login/actions";
import { fmt } from "@/lib/i18n";
import { LegalLinks } from "@/components/legal/legal-page";
import { AccountData } from "../account-data";

export default async function AccountSettingsPage() {
  const [{ t }, { email }] = await Promise.all([getI18n(), requireUser()]);
  return (
    <Page>
      <PageHeader title={t.settings.hub.accountTitle} back={{ href: "/settings", label: t.settings.title }} />
      <div className="space-y-4">
        <Card>
          <SectionTitle>{t.settings.account}</SectionTitle>
          {email && <p className="mb-3 text-sm text-muted">{fmt(t.settings.signedInAs, { email })}</p>}
          <form action={signOut}>
            <button className={buttonClass("secondary")} type="submit">
              {t.auth.signOut}
            </button>
          </form>
        </Card>
        <Card>
          <SectionTitle>{t.account.title}</SectionTitle>
          <AccountData />
        </Card>
        <LegalLinks className="justify-center pt-2" />
      </div>
    </Page>
  );
}
