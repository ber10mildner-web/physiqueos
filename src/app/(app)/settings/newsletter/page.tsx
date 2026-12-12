import { notFound } from "next/navigation";
import { isAppAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { emailConfigured } from "@/lib/billing/email";
import { sender } from "@/lib/newsletter/server";
import { Card, Notice, Page, PageHeader } from "@/components/ui";
import { SendForm } from "./send-form";

// Operator-only page, German only on purpose (like Herkunft).

export default async function NewsletterSendPage() {
  if (!(await isAppAdmin())) notFound();
  const supabase = await createClient();
  const [rec, hist] = await Promise.all([supabase.rpc("newsletter_recipients"), supabase.rpc("newsletter_history")]);
  const migration = Boolean(rec.error);
  const count = (rec.data ?? []).length;
  const history = (hist.data ?? []) as { sent_at: string; subject: string; recipients: number }[];
  const mail = emailConfigured();
  const legal = sender().complete;

  return (
    <Page>
      <PageHeader title="E-Mail-News senden" back={{ href: "/settings", label: "Profil" }} />
      <div className="space-y-4">
        {migration && <Notice tone="warn">Das Datenbank-Update (20261212000000) fehlt noch.</Notice>}
        {!mail && <Notice tone="warn">E-Mail-Versand ist aus: RESEND_API_KEY und EMAIL_FROM in Vercel setzen.</Notice>}
        {!legal && <Notice tone="warn">Impressum-Angaben fehlen (LEGAL_NAME, LEGAL_STREET, LEGAL_CITY, LEGAL_EMAIL). Ohne sie ist die Anmeldung zu den News für Nutzer ausgeblendet und der Versand gesperrt.</Notice>}
        <Card>
          <div className="num text-3xl font-semibold">{count}</div>
          <div className="text-sm text-muted">bestätigte Abonnenten (Double-Opt-in)</div>
          {count > 100 && <p className="mt-2 text-xs text-carbs">Resend Free schickt höchstens 100 E-Mails am Tag. Ab hier den Pro-Tarif nehmen.</p>}
        </Card>
        <Card>
          <SendForm count={count} disabled={migration || !mail} />
          <ul className="mt-4 space-y-1 text-xs text-muted">
            <li>Unter jede E-Mail kommen automatisch: Abmeldelink, Absender mit Adresse, Impressum und Datenschutz.</li>
            <li>Nur Visely-Themen schreiben (Neuerungen, Tipps, Angebote), so wie es beim Haken steht. Keine Werbung für andere Firmen.</li>
            <li>Erst „Test an mich“, dann an alle.</li>
          </ul>
        </Card>
        {history.length > 0 && (
          <Card>
            <div className="mb-2 text-sm font-medium">Bisher gesendet</div>
            <ul className="space-y-1.5 text-sm">
              {history.map((h) => (
                <li key={h.sent_at} className="flex justify-between gap-3">
                  <span className="truncate">{h.subject}</span>
                  <span className="num shrink-0 text-muted">
                    {new Date(h.sent_at).toLocaleDateString("de-DE")} · {h.recipients}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </Page>
  );
}
