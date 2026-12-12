import { getI18n } from "@/lib/i18n/server";
import { LoginForm } from "./login-form";
import { Logo } from "@/components/logo";
import { ClearOfflinePages } from "@/components/offline-sync";
import { InstallPrompt } from "@/components/install-prompt";
import { LegalLinks } from "@/components/legal/legal-page";
import { attributionFromParams } from "@/lib/attribution";
import { REFERRAL_SOURCE } from "@/lib/referral";
import { Notice } from "@/components/ui";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { t } = await getI18n();
  const params = await searchParams;
  const { error, confirmed, deleted } = params;
  const from = attributionFromParams(params);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 pt-12 pb-40">
      <ClearOfflinePages />
      <div className="mb-10 animate-fade-up">
        <Logo className="mb-6 size-14" />
        <h1 className="text-3xl font-semibold tracking-tight">{t.auth.title}</h1>
        <p className="mt-2 text-muted">{t.auth.subtitle}</p>
      </div>
      {from?.source === REFERRAL_SOURCE && (
        <div className="mb-5">
          <Notice tone="success">{t.referral.invited}</Notice>
        </div>
      )}
      <LoginForm initialError={error === "confirm" ? t.auth.confirmFailed : undefined} initialInfo={deleted ? t.auth.accountDeleted : confirmed ? t.auth.confirmedSignIn : undefined} from={from} />
      <LegalLinks className="mt-12 justify-center" />
      <InstallPrompt />
    </main>
  );
}
