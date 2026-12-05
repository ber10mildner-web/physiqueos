import type { Metadata } from "next";
import Link from "next/link";
import { legalOperator, TERMS_VERSION_DATE } from "@/lib/legal";
import { H2, LegalPage, List } from "@/components/legal/legal-page";
import { formatEuro, PLANS, TRIAL_DAYS } from "@/lib/billing/plan";

export const metadata: Metadata = { title: "AGB", robots: { index: false } };

const a = "underline underline-offset-2";

export default function AgbPage() {
  const { operator: o, complete } = legalOperator();
  const eur = (c: number) => formatEuro(c, "de");
  return (
    <LegalPage title="Allgemeine Geschäftsbedingungen" draft={!complete}>
      <p>Stand: {TERMS_VERSION_DATE}</p>

      <H2>1. Geltungsbereich und Anbieter</H2>
      <p>
        Diese Bedingungen gelten für die Nutzung der App Visely (Website und App) zwischen dir und {o.name}
        {o.form ? ` (${o.form})` : ""}, {o.street}, {o.city} (&bdquo;wir&ldquo;). Abweichende Bedingungen gelten nicht.
      </p>

      <H2>2. Was Visely bietet</H2>
      <p>
        Visely ist ein Tracker für Ernährung, Körper, Training und Fortschritt. Die Grundfunktionen sind kostenlos und ohne Werbung. Mit dem Abo Visely Pro kommen zusätzliche
        Auswertungen dazu, zum Beispiel die Verbindung mit Claude, der wöchentliche Check-in mit Kraft-Check, der gemessene Kalorienbedarf und Verläufe über 90 Tage hinaus. Welche
        Funktionen zu Pro gehören, steht in der App unter Profil → Visely Pro.
      </p>
      <p>
        Visely ist kein Medizinprodukt. Auswertungen, Schätzungen und Hinweise beruhen auf deinen Einträgen und auf Lebensmitteldaten Dritter (z. B. Open Food Facts) und ersetzen
        keine ärztliche oder ernährungsfachliche Beratung.
      </p>
      <p>
        Für die Verbindung mit Claude brauchst du ein eigenes Konto bei Anthropic. Dafür gelten deren Bedingungen und gegebenenfalls deren Preise. Wir sind für die Antworten von
        Claude nicht verantwortlich.
      </p>
      <p>Wir bemühen uns um eine hohe Verfügbarkeit, können sie aber nicht garantieren. Wartung und Störungen bei Dienstleistern können zu Unterbrechungen führen.</p>

      <H2>3. Konto</H2>
      <List>
        <li>Du musst mindestens 16 Jahre alt sein.</li>
        <li>Ein Konto ist für eine Person. Halte deinen Anmeldelink und die persönlichen Adressen für Claude und das Widget geheim.</li>
        <li>Du kannst dein Konto jederzeit unter Profil → Konto löschen. Ein laufendes Pro-Abo endet dann sofort.</li>
      </List>

      <H2>4. Visely Pro: Preise, Testphase, Bezahlung</H2>
      <List>
        <li>
          Preise: {eur(PLANS.monthly.cents)} im Monat oder {eur(PLANS.yearly.cents)} im Jahr, jeweils inklusive Umsatzsteuer. Ein Gründerpreis von {eur(PLANS.founder.cents)} im Jahr
          gilt nur für Personen, denen wir ihn anbieten.
        </li>
        <li>
          Neue Konten können Pro {TRIAL_DAYS} Tage lang kostenlos testen. Dafür brauchst du keine Zahlungsdaten. Die Testphase endet automatisch und kostenlos. Schließt du während
          der Testphase ein Abo ab, beginnt die erste Zahlung erst nach ihrem Ende.
        </li>
        <li>
          Bezahlt wird über Link, einen Dienst von Stripe (&bdquo;Stripe Managed Payments&ldquo;). Link ist beim Kauf Verkäufer und Vertragspartner für den Zahlungsvorgang, stellt die
          Rechnung aus und führt die Umsatzsteuer ab. Dafür gelten zusätzlich die Bedingungen von Link, die dir auf der Bezahlseite angezeigt werden.
        </li>
        <li>Das Abo verlängert sich automatisch um die gewählte Laufzeit (einen Monat oder ein Jahr), solange du nicht kündigst. Abgebucht wird jeweils am Anfang der Laufzeit.</li>
      </List>

      <H2>5. Kündigung</H2>
      <List>
        <li>Du kannst jederzeit zum Ende der laufenden Laufzeit kündigen. Bis dahin bleibt Pro aktiv.</li>
        <li>
          Beim Jahresabo kannst du nach Ablauf des ersten Jahres jederzeit mit einer Frist von einem Monat kündigen. Für dann noch nicht genutzte volle Monate erstatten wir den
          anteiligen Betrag.
        </li>
        <li>
          Kündigen geht über{" "}
          <Link href="/kuendigen" className={a}>
            Verträge hier kündigen
          </Link>{" "}
          (auch ohne Anmeldung), in der App unter Profil → Visely Pro → Abo verwalten, bei Link oder per E-Mail an {o.email}.
        </li>
        <li>Das Recht zur außerordentlichen Kündigung aus wichtigem Grund bleibt unberührt.</li>
        <li>Wir können Pro mit einer Frist von einem Monat zum Ende einer Laufzeit kündigen, etwa wenn wir den Dienst einstellen. Bereits bezahlte Zeiträume danach erstatten wir.</li>
      </List>

      <H2>6. Widerruf und Geld zurück</H2>
      <p>
        Als Verbraucher hast du beim Kauf ein gesetzliches Widerrufsrecht. Einzelheiten stehen unter{" "}
        <Link href="/widerruf" className={a}>
          Widerruf
        </Link>
        . Zusätzlich gilt: Wenn du innerhalb von 14 Tagen nach deiner ersten Zahlung dein Geld zurück möchtest, schreib uns. Wir erstatten den vollen Betrag und beenden das Abo.
      </p>

      <H2>7. Preisänderungen</H2>
      <p>
        Preisänderungen gelten nur für künftige Laufzeiten. Wir teilen sie dir mindestens einen Monat vorher per E-Mail mit. Eine Erhöhung gilt für ein laufendes Abo nur, wenn du
        zustimmst. Stimmst du nicht zu, läuft das Abo zum Ende der Laufzeit aus.
      </p>

      <H2>8. Was du nicht tun darfst</H2>
      <p>
        Bitte nutze Visely nicht missbräuchlich: kein Umgehen von Sicherheitsmaßnahmen, kein automatisiertes Abrufen fremder Daten, keine Inhalte, die Rechte Dritter verletzen.
        Bei schweren Verstößen können wir das Konto sperren.
      </p>

      <H2>9. Haftung</H2>
      <p>
        Wir haften unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit und nach dem Produkthaftungsgesetz. Bei leichter
        Fahrlässigkeit haften wir nur bei Verletzung einer wesentlichen Vertragspflicht, also einer Pflicht, deren Erfüllung die Nutzung erst möglich macht und auf die du
        vertrauen darfst, und dann nur für den vorhersehbaren, typischen Schaden. Für die kostenlose Version haften wir im Übrigen nur bei Vorsatz und grober Fahrlässigkeit.
      </p>

      <H2>10. Deine Daten</H2>
      <p>
        Wie wir mit deinen Daten umgehen, steht in der{" "}
        <Link href="/datenschutz" className={a}>
          Datenschutzerklärung
        </Link>
        . Du kannst deine Daten jederzeit exportieren und löschen.
      </p>

      <H2>11. Änderungen dieser Bedingungen</H2>
      <p>
        Änderungen teilen wir dir mindestens vier Wochen vorher per E-Mail oder in der App mit. Änderungen, die dich bei einem laufenden Pro-Abo schlechter stellen, gelten nur mit
        deiner Zustimmung.
      </p>

      <H2>12. Schlussbestimmungen</H2>
      <p>
        Es gilt deutsches Recht. Zwingende Verbraucherschutzvorschriften des Landes, in dem du lebst, bleiben unberührt. Wir sind nicht bereit und nicht verpflichtet, an
        Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.
      </p>
    </LegalPage>
  );
}
