import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { Logo } from "@/components/logo";
import { Button, Notice } from "@/components/ui";
import { LegalLinks } from "@/components/legal/legal-page";
import { TOKEN_RE } from "@/lib/newsletter/mail";
import { confirmByToken, unsubscribeByToken } from "./actions";

export const metadata: Metadata = { title: "Visely-News", robots: { index: false } };

/** Landing page of the links in the e-mails: confirm (double opt-in) or unsubscribe. Works without being signed in. */
export default async function NewsletterPage({ searchParams }: PageProps<"/newsletter">) {
  const { t } = await getI18n();
  const n = t.newsletter;
  const p = await searchParams;
  const one = (k: string) => (Array.isArray(p[k]) ? p[k][0] : p[k]) ?? "";
  const confirm = one("bestaetigen");
  const off = one("abmelden");
  const result = one("ergebnis");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 py-12">
      <Logo className="mb-6 size-12" />
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">{n.title}</h1>
      {result === "bestaetigt" ? (
        <Notice tone="success">{n.pageConfirmed}</Notice>
      ) : result === "abgemeldet" ? (
        <Notice tone="success">{n.pageUnsubscribed}</Notice>
      ) : result === "ungueltig" ? (
        <Notice tone="error">{n.pageInvalid}</Notice>
      ) : TOKEN_RE.test(confirm) ? (
        <form action={confirmByToken} className="space-y-4">
          <p className="text-muted">{n.pageConfirmText}</p>
          <input type="hidden" name="token" value={confirm} />
          <Button type="submit" className="w-full">
            {n.pageConfirmButton}
          </Button>
        </form>
      ) : TOKEN_RE.test(off) ? (
        <form action={unsubscribeByToken} className="space-y-4">
          <p className="text-muted">{n.pageUnsubscribeText}</p>
          <input type="hidden" name="token" value={off} />
          <Button type="submit" className="w-full">
            {n.unsubscribe}
          </Button>
        </form>
      ) : (
        <Notice tone="error">{n.pageInvalid}</Notice>
      )}
      <Link href="/" className="mt-6 text-center text-sm text-muted hover:text-text">
        {n.toApp}
      </Link>
      <LegalLinks className="mt-10 justify-center" />
    </main>
  );
}
