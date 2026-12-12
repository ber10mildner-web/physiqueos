# E-Mails von @visely.de

Drei Arten von E-Mails, alle über **Resend** (resend.com, EU-Region Irland):

| E-Mail | Wer verschickt | Einstellung |
| --- | --- | --- |
| Anmelde-Bestätigung | Supabase (Custom SMTP über Resend) | Supabase → Authentication → Emails → SMTP Settings |
| Kündigungsbestätigung, Bestätigung der E-Mail-News | App (Resend API) | Vercel: `RESEND_API_KEY`, `EMAIL_FROM` |
| E-Mail-News (Werbung) | App, nur Betreiber (Profil → E-Mail-News senden) | zusätzlich `LEGAL_*` (Impressum) |

## Einrichtung (einmalig)

1. resend.com → kostenloses Konto → **Domains → Add Domain** → `visely.de`, Region **Ireland (eu-west-1)**.
2. Die angezeigten DNS-Einträge (MX + TXT für `send`, TXT `resend._domainkey`) bei INWX eintragen, dazu optional TXT `_dmarc` = `v=DMARC1; p=none;`. In Resend „Verify“.
3. Resend → **API Keys → Create** (Permission „Sending access“, Domain visely.de). Schlüssel kopieren.
4. Supabase → **Authentication → Emails → SMTP Settings** → „Enable custom SMTP“:
   Sender email `no-reply@visely.de`, Sender name `Visely`, Host `smtp.resend.com`, Port `465`, Username `resend`, Password = API-Schlüssel.
5. Supabase → **Authentication → Emails → Templates → Confirm signup**: Betreff „Bestätige deine Anmeldung bei Visely“, Body = `docs/email/bestaetigung.html`.
   Der Link nutzt `token_hash`, dadurch klappt die Bestätigung auch, wenn die Mail-App den Link in einem anderen Browser öffnet.
6. Supabase → **Authentication → Rate Limits** → „Rate limit for sending emails“ auf z. B. 100 pro Stunde (mit eigenem SMTP frei wählbar).
7. Vercel → Environment Variables (Production): `RESEND_API_KEY` = Schlüssel, `EMAIL_FROM` = `Visely <hallo@visely.de>`. Redeploy.

Resend Free: 3.000 E-Mails im Monat, **höchstens 100 am Tag**. Bei mehr News-Abonnenten den Pro-Tarif nehmen.

## E-Mail-News: rechtliche Regeln (eingebaut)

- Nur mit Einwilligung (§ 7 Abs. 2 UWG): ungesetzter Haken mit genauem Wortlaut (`src/lib/newsletter/mail.ts`), dann **Double-Opt-in** per Bestätigungslink. Einwilligung, Wortlaut und Bestätigung werden gespeichert (`newsletter_subscribers`).
- Die Bestätigung braucht einen Klick auf der Seite (nicht nur das Öffnen des Links), damit Mail-Scanner nichts bestätigen.
- Jede News-E-Mail hat einen persönlichen Abmeldelink und `List-Unsubscribe` (One-Click, RFC 8058) sowie Absender mit Adresse und Link zum Impressum.
- Ohne vollständige `LEGAL_*`-Angaben ist die Anmeldung ausgeblendet und der Versand gesperrt.
- Inhalt nur zu Visely (wie im Haken beschrieben). Keine Adressen der Warteliste anschreiben, die nicht extra eingewilligt haben (Warteliste = nur Start-Info).
