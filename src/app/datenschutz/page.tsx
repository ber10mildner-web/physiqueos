import type { Metadata } from "next";
import { legalOperator, PRIVACY_VERSION_DATE } from "@/lib/legal";
import { H2, H3, LegalPage, List } from "@/components/legal/legal-page";
import { billingConfigured } from "@/lib/billing/plan";

export const metadata: Metadata = { title: "Datenschutzerklärung", robots: { index: false } };

// Written from the real data flows in the code (see docs/LEGAL.md). Update PRIVACY_VERSION_DATE with every change.
export default function DatenschutzPage() {
  const { operator: o, complete } = legalOperator();
  const billing = billingConfigured(process.env);
  return (
    <LegalPage title="Datenschutzerklärung" draft={!complete}>
      <p>Stand: {PRIVACY_VERSION_DATE}</p>
      <p>
        Visely hilft dir, Ernährung, Körper, Training und Erholung an einem Ort zu verfolgen. Dabei geht es um sehr persönliche Daten, auch um Gesundheitsdaten. Hier
        steht, welche Daten wir verarbeiten, wozu, wo sie liegen und welche Rechte du hast.
      </p>

      <H2>1. Verantwortlicher</H2>
      <p>
        {o.name}
        <br />
        {o.street}, {o.city}, Deutschland
        <br />
        E-Mail: {o.email}
      </p>
      <p>Ein Datenschutzbeauftragter ist nicht benannt, weil die gesetzlichen Voraussetzungen dafür nicht vorliegen. Wende dich mit allen Fragen an die Adresse oben.</p>

      <H2>2. Kurz gesagt</H2>
      <List>
        <li>Deine Daten liegen in einer Datenbank in Frankfurt am Main. Jeder Nutzer sieht nur seine eigenen Daten.</li>
        <li>Wir verkaufen keine Daten, zeigen keine Werbung, setzen keine Tracking-Cookies und nutzen keine Analyse-Dienste anderer Anbieter.</li>
        <li>Gesundheitsdaten verarbeiten wir nur mit deiner ausdrücklichen Einwilligung. Du kannst sie jederzeit widerrufen.</li>
        <li>Fotos gehen nur an eine KI, wenn du selbst ein Foto auswerten lässt.</li>
      </List>

      <H2>3. Hosting und Speicherung</H2>
      <p>
        <strong className="text-text">Vercel Inc.</strong> (USA) betreibt die Server, auf denen Visely läuft. Die Server-Funktionen laufen in der Region Frankfurt am Main.
        Beim Aufruf einer Seite verarbeitet Vercel technisch notwendige Daten wie IP-Adresse, Zeitpunkt und aufgerufene Adresse in Server-Protokollen.
      </p>
      <p>
        <strong className="text-text">Supabase Inc.</strong> (USA) stellt die Datenbank, die Anmeldung und den Speicher für Fotos bereit. Die Daten liegen in einem
        Rechenzentrum in Frankfurt am Main.
      </p>
      <p>
        Mit beiden Anbietern bestehen Verträge zur Auftragsverarbeitung nach Art. 28 DSGVO. Da beide Unternehmen ihren Sitz in den USA haben, ist ein Zugriff aus den
        USA nicht ausgeschlossen; er ist über Standardvertragsklauseln der EU-Kommission abgesichert. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung der
        App) bzw. lit. f (sicherer Betrieb).
      </p>

      <H2>4. Dein Konto</H2>
      <p>
        Für ein Konto speichern wir deine E-Mail-Adresse und dein Passwort (nur verschlüsselt als Hash). Im Profil kannst du Geschlecht, Geburtsdatum, Größe,
        Aktivitätsniveau, Sprache und Zeitzone angeben, damit Visely deinen Bedarf schätzen kann. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.
      </p>
      <p>
        E-Mails zu deinem Konto (z. B. der Bestätigungslink bei der Anmeldung) verschicken wir über den Dienst <strong className="text-text">Resend</strong> (Resend,
        Inc., USA) als Auftragsverarbeiter. Dabei werden deine E-Mail-Adresse und der Inhalt der E-Mail übertragen. Grundlage sind ein Vertrag zur
        Auftragsverarbeitung und Standardvertragsklauseln der EU-Kommission (Art. 6 Abs. 1 lit. b DSGVO).
      </p>

      <H2>5. Was du in Visely einträgst</H2>
      <H3>Ernährung und Training</H3>
      <p>
        Ernährungstagebuch, eigene Lebensmittel und Rezepte, Wasser, Ziele, Trainingspläne, Sätze, Cardio-Einheiten und deine Bewertungen dazu. Rechtsgrundlage ist Art. 6
        Abs. 1 lit. b DSGVO. Soweit sich daraus Rückschlüsse auf deine Gesundheit ziehen lassen, gilt zusätzlich Abschnitt 5.2.
      </p>
      <H3>Gesundheitsdaten</H3>
      <p>
        Gewicht, Taillenumfang, Fortschrittsfotos, Schlaf, Ruhepuls, Herzfrequenzvariabilität, Body Battery, Hautzustand, Medikamente und Nahrungsergänzung, deine
        Beschreibung deiner Situation sowie Hinweise auf Nährstofflücken sind Gesundheitsdaten im Sinne von Art. 9 DSGVO. Wir verarbeiten sie nur auf Grundlage deiner
        ausdrücklichen Einwilligung (Art. 9 Abs. 2 lit. a DSGVO) und nur, um sie dir anzuzeigen und für dich auszuwerten. Du kannst die Einwilligung jederzeit
        widerrufen; dann löschen wir diese Daten. Die Verarbeitung bis zum Widerruf bleibt rechtmäßig.
      </p>
      <H3>Fotos</H3>
      <p>
        Fortschrittsfotos und Fotos von Cardio-Geräten liegen in einem privaten Speicher, den nur du über zeitlich begrenzte Links abrufen kannst. Bilder werden vor
        dem Hochladen auf deinem Gerät verkleinert; dabei fallen eingebettete Zusatzdaten wie der Aufnahmeort (GPS) weg.
      </p>

      <H2>6. Push-Benachrichtigungen</H2>
      <p>
        Schaltest du die wöchentliche Zusammenfassung ein und erlaubst Benachrichtigungen, gibt dein Browser uns eine Push-Adresse mit zwei Schlüsseln. Diese speichern
        wir, um dir sonntags deine Wochenzahlen zu schicken. Die Nachricht geht verschlüsselt über den Push-Dienst deines Browser- bzw. Geräteherstellers (z. B.
        Apple, Google, Mozilla), der dabei deine Push-Adresse, aber nicht den Inhalt erfährt. Die Zusammenfassung rechnet Visely selbst aus; es ist keine KI beteiligt.
        Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a und Art. 9 Abs. 2 lit. a DSGVO). Schaltest du die Zusammenfassung aus, löschen wir die
        Push-Adressen.
      </p>

      <H2>7. Lebensmitteldatenbanken</H2>
      <p>
        Wenn du einen Barcode scannst oder nach Lebensmitteln suchst, fragt unser Server bei <strong className="text-text">Open Food Facts</strong> (Frankreich) und
        der <strong className="text-text">USDA FoodData Central</strong> (USA) nach. Dabei wird nur der Barcode bzw. der Suchbegriff übertragen, keine Daten über dich.
        Produktbilder von Open Food Facts lädt dein Gerät direkt von deren Servern; dabei erhält Open Food Facts deine IP-Adresse (Art. 6 Abs. 1 lit. f DSGVO,
        Interesse: Produkte erkennbar anzeigen).
      </p>

      <H2>8. Verbindungen, die du selbst einrichtest</H2>
      <H3>Garmin</H3>
      <p>
        Verbindest du dein Garmin-Konto, ruft Visely täglich deine Tageswerte (z. B. Schritte, Kalorien, Schlaf, Ruhepuls, Body Battery) und Aktivitäten ab. Die
        Zugangsdaten speichern wir verschlüsselt. Rechtsgrundlage ist deine Einwilligung (Art. 9 Abs. 2 lit. a DSGVO). Du kannst die Verbindung jederzeit trennen.
      </p>
      <H3>Apple Health und Health Connect (nur in der App für iPhone und Android)</H3>
      <p>
        Verbindest du in der Visely-App Apple Health (iPhone) oder Health Connect (Android), liest Visely auf deinem Handy die Werte, die du im
        Berechtigungsfenster freigibst: Schritte, aktive Kalorien, Grundumsatz (nur iPhone), Schlafdauer, Ruhepuls, Herzfrequenzvariabilität, Gewicht und
        Trainings (Art, Dauer, Strecke, Kalorien), jeweils für die letzten 7 Tage. Diese Werte werden in deinem Visely-Konto gespeichert und nur dafür genutzt,
        sie dir neben deiner Ernährung und deinem Training anzuzeigen und daraus deinen Verbrauch zu berechnen. Visely schreibt nichts in Apple Health oder Health
        Connect, verkauft diese Daten nicht, nutzt sie nicht für Werbung und gibt sie an niemanden weiter (außer an die oben genannten Auftragsverarbeiter für
        Hosting und Datenbank). Rechtsgrundlage ist deine Einwilligung (Art. 9 Abs. 2 lit. a DSGVO). Du kannst den Zugriff jederzeit in den Einstellungen deines
        Handys entziehen und übernommene Werte in Visely löschen oder dein Konto löschen.
      </p>
      <H3>Claude</H3>
      <p>
        Du kannst in den Einstellungen einen persönlichen Zugangsschlüssel erstellen und damit dein eigenes Claude-Konto (Anthropic) mit Visely verbinden. Claude kann
        dann in deinem Auftrag deine Daten lesen und Einträge machen. Diese Verarbeitung findet in deinem Claude-Konto statt und richtet sich nach deinem Vertrag mit
        Anthropic. Den Schlüssel speichern wir nur als Prüfsumme; du kannst ihn jederzeit widerrufen.
      </p>

      <H2>9. Warteliste</H2>
      <p>
        Trägst du dich auf der Warteliste ein, speichern wir deine E-Mail-Adresse, den Zeitpunkt deiner Einwilligung, gegebenenfalls über welchen Link du gekommen
        bist, und deine freiwilligen Antworten, welche KI und welche Tracking-App du nutzt (nur gesammelt ausgewertet, um Visely auszurichten). Wir nutzen sie nur, um dich über den Start von Visely zu informieren (Art. 6 Abs. 1 lit. a DSGVO). {billing
          ? "Die ersten 100 Adressen behalten wir nach dem Start so lange, bis das Angebot des Gründerpreises endet, um zu prüfen, ob er dir zusteht; danach löschen wir die Warteliste."
          : "Nach dem Start löschen wir die Warteliste."}
      </p>

      {billing && (
        <>
          <H3>Bezahlung von Visely Pro</H3>
          <p>
            Visely Pro kaufst du über Link (Stripe Managed Payments). Link ist dabei selbst Verkäufer und für die Zahlungsdaten eigenständig verantwortlich: Karten- und
            Bankdaten bekommen wir nie zu sehen. Dafür gilt die Datenschutzerklärung von Link und Stripe. Damit wir dein Abo deinem Konto zuordnen können, übermitteln wir Link
            deine Konto-ID und E-Mail-Adresse und speichern von Stripe die Kunden- und Abo-Nummer, den Status, den Tarif und das Laufzeitende (Art. 6 Abs. 1 lit. b DSGVO).
            Stripe kann Daten auch in den USA verarbeiten; Grundlage sind das EU-US Data Privacy Framework und Standardvertragsklauseln.
          </p>
          <H3>Kündigungen</H3>
          <p>
            Kündigst du über &bdquo;Verträge hier kündigen&ldquo;, speichern wir Name, E-Mail-Adresse, Art der Kündigung, gegebenenfalls den Grund und den Zeitpunkt als
            Nachweis (Art. 6 Abs. 1 lit. c DSGVO, § 312k BGB) für drei Jahre nach Ende des Jahres der Kündigung. Die Bestätigung schicken wir per E-Mail über den Dienst Resend
            (Resend, Inc., USA; Standardvertragsklauseln).
          </p>
        </>
      )}

      <H3>E-Mail-News</H3>
      <p>
        Setzt du in der App den Haken für E-Mail-News, speichern wir deine E-Mail-Adresse, den Zeitpunkt und den Wortlaut deiner Einwilligung. Danach schicken wir
        dir eine E-Mail mit einem Bestätigungslink; erst wenn du ihn bestätigst, bekommst du News (Double-Opt-in). Den Zeitpunkt der Bestätigung speichern wir als
        Nachweis. Die News handeln nur von Visely: neue Funktionen, Tipps zu Training und Ernährung und Angebote. Versandt wird über Resend (siehe Abschnitt 4).
        Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 7 Abs. 2 UWG). Du kannst sie jederzeit widerrufen, über den Abmeldelink in jeder
        E-Mail oder in der App unter Benachrichtigungen. Nach der Abmeldung verschicken wir nichts mehr; den Nachweis der Einwilligung bewahren wir bis zu drei
        Jahre auf, um belegen zu können, dass wir nur mit Einwilligung geschrieben haben, und löschen ihn spätestens mit deinem Konto.
      </p>

      <H2>10. Woher Besucher kommen</H2>
      <p>
        Um zu sehen, welche Beiträge (z. B. auf Pinterest, Instagram oder TikTok) Menschen zu Visely bringen, zählen wir beim ersten Aufruf von visely.de, der
        Anmeldeseite oder der Warteliste, über welchen Link oder von welcher Website (Plattform und Beitrag) du gekommen bist. Gespeichert wird dabei nur der Tag, die
        Plattform, der Beitrag und die aufgerufene Seite, ohne IP-Adresse, ohne Gerätedaten und ohne Cookie oder sonstige Speicherung auf deinem Gerät; ein einzelner
        Besuch lässt sich keiner Person zuordnen. Legst du danach ein Konto an oder trägst dich auf der Warteliste ein, speichern wir Plattform und Beitrag zusammen mit
        deinem Konto bzw. Eintrag. Wir werten das nur gesammelt aus, um zu entscheiden, wo es sich lohnt, Visely vorzustellen (Art. 6 Abs. 1 lit. f DSGVO). Du kannst
        dem jederzeit widersprechen; dann löschen wir die Angabe bei deinem Konto.
      </p>
      <p>
        Damit wir sehen, wie viele Menschen Visely regelmäßig nutzen und welche Funktionen gebraucht werden, speichern wir zu deinem Konto, an welchen Tagen du die App
        geöffnet oder Visely über Claude genutzt hast. Gespeichert wird nur das Datum und ob es die App oder Claude war, keine Uhrzeit, keine aufgerufenen Seiten und keine
        Klicks. Ausgewertet wird das nur als Summe über alle Konten (z. B. „120 aktive Nutzer diese Woche“), nie für einzelne Personen, und nur vom Betreiber
        (Art. 6 Abs. 1 lit. f DSGVO). Die Angaben werden mit deinem Konto gelöscht; du kannst auch hier jederzeit widersprechen.
      </p>
      <H3>Freunde einladen</H3>
      <p>
        Jedes Konto hat einen persönlichen Einladungslink. Meldet sich jemand über diesen Link an, speichern wir beim neuen Konto den Code des Links (wie bei
        den Beiträgen oben). Wer eingeladen hat, sieht nur, wie viele Konten über seinen Link entstanden sind und wie viele davon schon etwas eingetragen haben,
        nicht wer sie sind. Wir nutzen das, um Einladungen zu zählen und ein angekündigtes Dankeschön zu vergeben (Art. 6 Abs. 1 lit. b und f DSGVO).
      </p>

      <H2>11. Cookies und Speicher auf deinem Gerät</H2>
      <p>
        Visely setzt nur technisch notwendige Cookies: für die Anmeldung und für die gewählte Sprache. Damit die App ohne Netz funktioniert, speichert sie besuchte
        Seiten und noch nicht gesendete Einträge (z. B. Wasser, Gewicht) auf deinem Gerät, bis sie übertragen sind. Es gibt keine Tracking- oder Werbe-Cookies
        (§ 25 Abs. 2 TDDDG).
      </p>

      <H2>12. Wie lange wir Daten speichern</H2>
      <p>
        Deine Daten speichern wir, solange du dein Konto hast. Löschst du dein Konto, löschen wir alle Einträge, Fotos und Verbindungen. Server-Protokolle der
        Hosting-Anbieter werden nach deren Fristen automatisch gelöscht. Gesetzliche Aufbewahrungspflichten (z. B. für Rechnungen) bleiben unberührt.
      </p>

      <H2>13. Deine Rechte</H2>
      <List>
        <li>Auskunft über deine Daten (Art. 15 DSGVO)</li>
        <li>Berichtigung (Art. 16) und Löschung (Art. 17)</li>
        <li>Einschränkung der Verarbeitung (Art. 18)</li>
        <li>Datenübertragbarkeit, also eine Kopie deiner Daten in einem gängigen Format (Art. 20)</li>
        <li>Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21)</li>
        <li>Widerruf erteilter Einwilligungen mit Wirkung für die Zukunft (Art. 7 Abs. 3)</li>
        <li>Beschwerde bei einer Datenschutz-Aufsichtsbehörde (Art. 77), z. B. der Behörde deines Bundeslands</li>
      </List>
      <p>Schreib uns dafür an die Adresse in Abschnitt 1.</p>

      <H2>14. Kein Medizinprodukt</H2>
      <p>
        Visely trifft keine Entscheidungen über dich und stellt keine Diagnosen. Kalorien- und Nährstoffhinweise sind Schätzungen auf Basis deiner Einträge und
        ersetzen keine ärztliche Beratung.
      </p>
    </LegalPage>
  );
}
