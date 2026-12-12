# Bezahlung: Visely Pro

Alles ist eingebaut, aber **ausgeschaltet**. Solange `BILLING_ENABLED` nicht `true` ist (oder ein Stripe-Schlüssel fehlt), hat jeder alle Funktionen, genau wie bisher. Es gibt keinen Abo-Menüpunkt, keine Sperren und keine zusätzlichen Links.

## Entscheidung: Stripe Managed Payments

Stand 05.12.2026. Gesucht war ein **Merchant of Record** (MoR): Er verkauft im eigenen Namen, kümmert sich um die Umsatzsteuer in allen Ländern, um Rechnungen, Erstattungen und Rückbuchungen. Für eine Ein-Personen-Firma in Deutschland spart das die meiste Arbeit.

| Anbieter | Gebühr (ca.) | Bewertung |
| --- | --- | --- |
| **Stripe Managed Payments** | 3,5 % + normale Stripe-Gebühr (EU-Karte 1,5 % + 0,25 €) + 0,7 % Billing, bei 3,99 € also etwa 0,48 € | **Gewählt.** Seit 2026 für Firmen in Deutschland verfügbar, schnelle Freischaltung, Kündigen und Zahlungsart ändern für Kunden über Link, Stripe-Kundenportal nutzbar. |
| Paddle | 5 % + 0,50 €, bei 3,99 € also etwa 0,70 € | Gut und etabliert, aber strenge Prüfung (lehnt neue Gründer ohne Historie öfter ab). Bei kleinen Monatsbeträgen teurer. Ausweichoption. |
| Polar | ab 4 % + 0,40 € plus 1,5 % international plus 0,5 % Abo | Jung, Auszahlungen von Hand. |
| Lemon Squeezy | – | Nimmt keine neuen Konten mehr an und schließt am 31.03.2027. |

Beim Kauf erscheint **Link** (Stripe) als Verkäufer, auf dem Kontoauszug `LINK.COM* VISELY`. Der Code spricht direkt die Stripe-API an (`src/lib/billing/stripe.ts`), ohne SDK.

## Wie es funktioniert

- **Tarife** (`src/lib/billing/plan.ts`): 3,99 €/Monat, 29,99 €/Jahr, Gründerpreis 19,99 €/Jahr für die ersten 100 Adressen der Warteliste (gleiche E-Mail wie das Konto). Preise inklusive Umsatzsteuer.
- **Testphase:** 14 Tage Pro ohne Karte. Neue Konten bekommen sie automatisch; bestehende Konten am Starttag per SQL (unten). Wer während der Testphase abschließt, zahlt erst nach ihrem Ende.
- **Pro für immer gratis:** Spalte `comp` in `public.billing` (du, Geschwister, frühe Tester). Setzen geht nur per SQL, niemand kann sich Pro selbst geben (Tabelle ist für Nutzer nur lesbar).
- **Pro-Funktionen:** Claude-Verbindung (ohne Pro bekommt Claude nur ein Werkzeug, das erklärt, warum), wöchentlicher Check-in mit Kraft-Check, gemessener Kalorienbedarf mit Vorschlägen, Gewichtsverlauf über 90 Tage. Alles andere bleibt kostenlos.
- **Webhook** `/api/billing/webhook`: Stripe meldet Abschluss, Verlängerung, Kündigung; der Server liest das Abo jedes Mal frisch bei Stripe nach und schreibt es in `public.billing`.
- **Kündigen** (§ 312k BGB): `/kuendigen` mit dem Knopf „Verträge hier kündigen“, ohne Anmeldung, mit Bestätigungsseite. Kündigt bei Stripe zum Ende der Laufzeit und speichert einen Nachweis in `public.cancellation_requests`. Bestätigungs-E-Mail über Resend, falls eingerichtet. Der Link steht unten auf allen Rechtsseiten, beim Login, in den Einstellungen und auf der Abo-Seite.
- **Konto löschen** beendet ein laufendes Abo sofort.
- **Rechtsseiten:** `/agb`, `/widerruf` (neu), `/impressum`, `/datenschutz` (bekommt automatisch die Abschnitte zu Bezahlung und Kündigung, sobald Bezahlung an ist).

## Vercel-Variablen

| Variable | Wert |
| --- | --- |
| `BILLING_ENABLED` | `true` schaltet alles ein |
| `STRIPE_SECRET_KEY` | `sk_live_…` (zum Testen `sk_test_…`) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` vom Webhook |
| `STRIPE_PRICE_MONTHLY` | `price_…` für 3,99 €/Monat |
| `STRIPE_PRICE_YEARLY` | `price_…` für 29,99 €/Jahr |
| `STRIPE_PRICE_FOUNDER` | `price_…` für 19,99 €/Jahr (leer lassen = kein Gründerpreis) |
| `RESEND_API_KEY`, `EMAIL_FROM` | empfohlen, für die Kündigungsbestätigung per E-Mail, z. B. `Visely <kontakt@visely.de>` |

Ändern sich die Preise, müssen `PLANS` in `src/lib/billing/plan.ts` und die Preise in Stripe zusammenpassen.

## Schritt-Liste nach der Gewerbeanmeldung

Die Datenbank-Änderung (`20261205000200_billing.sql`) kann schon vorher laufen, sie ändert nichts Sichtbares.

1. **Vercel Pro:** Der kostenlose Hobby-Tarif von Vercel ist nur für nicht-kommerzielle Projekte. Vor der ersten Zahlung auf Pro wechseln (Vercel → Settings → Billing).
1. **Impressum:** In Vercel die `LEGAL_*`-Variablen setzen (siehe `docs/LEGAL.md`), dazu `LEGAL_FORM` = `Einzelunternehmen` und `LEGAL_VAT_ID`, falls du eine USt-IdNr. bekommst.
2. **Stripe-Konto** auf stripe.com anlegen: Land Deutschland, Rechtsform Einzelunternehmen, Ausweis prüfen lassen, Bankkonto eintragen. Unter Einstellungen → Unternehmensdetails die Support-E-Mail eintragen.
3. **Managed Payments einschalten:** Einstellungen → Managed Payments → aktivieren.
4. **Steuer:** Einstellungen → Steuern → „Steuer in Preisen enthalten“ einschalten (deutsche Endpreise sind Bruttopreise).
5. **Produkt anlegen:** Produktkatalog → Produkt „Visely Pro“, Steuercode mit dem Hinweis „Eligible for Managed Payments“ für Software/SaaS zur privaten Nutzung. Drei Preise in EUR: 3,99 monatlich, 29,99 jährlich, 19,99 jährlich (Gründerpreis). Die drei `price_…`-IDs notieren.
6. **Kundenportal:** Einstellungen → Billing → Kundenportal aktivieren: Kündigen erlauben (zum Ende der Laufzeit), Zahlungsart ändern, Rechnungen anzeigen.
7. **Checkout:** Einstellungen → Checkout → AGB-Link `https://visely.de/agb` und Datenschutz-Link `https://visely.de/datenschutz` eintragen.
8. **Webhook:** Entwickler → Webhooks → Endpunkt `https://visely.de/api/billing/webhook` mit den Ereignissen `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`. Das Signatur-Geheimnis (`whsec_…`) kopieren.
9. **Vercel-Variablen** aus der Tabelle oben setzen, `BILLING_ENABLED` = `true`, dann neu deployen.
10. **Starttag-SQL** im Supabase-SQL-Editor ausführen (`visely-bezahlung/start-pro.txt` in den Projektdateien): gibt bestehenden Konten Pro gratis bzw. startet ihre Testphase.
11. **Kurz testen:** Mit einem zweiten Konto ein Abo abschließen, unter Profil → Visely Pro prüfen, ob „Pro aktiv“ steht, dann über „Verträge hier kündigen“ kündigen und in Stripe erstatten.

Empfohlen, bevor Fremde zahlen: Rechtstexte (AGB, Datenschutz) von einer Fachperson prüfen lassen, und mit dem Finanzamt oder einer Steuerberatung klären, wie die Auszahlungen von Stripe (aus Irland, Reverse-Charge) verbucht werden und ob die Kleinunternehmerregelung passt.

## Offene Rechtsfragen (für die Prüfung)

- AGB und Widerruf sind ein Entwurf auf Basis des MoR-Modells: Link ist Verkäufer, deshalb gilt dessen Widerrufsbelehrung; Visely erstattet zusätzlich freiwillig 14 Tage nach der ersten Zahlung.
- Jahresabo: Nach dem ersten Jahr monatlich kündbar mit anteiliger Erstattung (§ 309 Nr. 9 BGB). Die Erstattung macht man von Hand in Stripe.
- § 312k BGB: Ob der Knopf bei einem MoR beim App-Anbieter oder beim Verkäufer Pflicht ist, ist nicht abschließend geklärt. Visely hat ihn vorsorglich.

## Dankeschön für Einladungen (beim Start von Pro einlösen)

In der App (Profil → Freunde einladen) steht: „Wenn Visely Pro startet, bekommst du für jeden Freund, der Visely aktiv nutzt, zusätzlich 1 Monat Pro geschenkt (höchstens 12 Monate).“
„Aktiv“ = das eingeladene Konto hat selbst etwas eingetragen (siehe `my_referrals()` in `20261212000000_newsletter_referral_sport_mode.sql`).
Beim Einschalten der Bezahlung pro Konto `least(12, aktive Freunde)` Monate auf das Probe-/Abo-Ende rechnen, z. B. per SQL über `profiles.referral_code` und `signup_campaign = 'r-' || referral_code`.
