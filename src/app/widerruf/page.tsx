import type { Metadata } from "next";
import Link from "next/link";
import { legalOperator } from "@/lib/legal";
import { H2, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Widerruf", robots: { index: false } };

const a = "underline underline-offset-2";

export default function WiderrufPage() {
  const { operator: o, complete } = legalOperator();
  return (
    <LegalPage title="Widerruf und Geld zurück" draft={!complete}>
      <H2>Wer dir Visely Pro verkauft</H2>
      <p>
        Visely Pro kaufst du über Link, einen Dienst von Stripe (&bdquo;Stripe Managed Payments&ldquo;). Link ist beim Kauf Verkäufer und dein Vertragspartner für den
        Zahlungsvorgang. Deshalb gilt für das gesetzliche Widerrufsrecht die Widerrufsbelehrung von Link. Du findest sie auf der Bezahlseite, in deiner Kaufbestätigung per E-Mail
        und unter{" "}
        <a href="https://support.link.com/topics/sold-through-link" className={a} target="_blank" rel="noreferrer">
          support.link.com
        </a>
        .
      </p>

      <H2>So einfach bekommst du dein Geld zurück</H2>
      <p>
        Unabhängig davon gilt bei uns: Wenn du innerhalb von 14 Tagen nach deiner ersten Zahlung dein Geld zurück möchtest, genügt eine kurze Nachricht an {o.email} mit der
        E-Mail-Adresse deines Kontos. Wir erstatten den vollen Betrag und beenden das Abo. Du kannst die Erstattung auch direkt bei Link anfragen.
      </p>

      <H2>Kündigen</H2>
      <p>
        Kündigen kannst du jederzeit zum Ende der Laufzeit, ohne Anmeldung über{" "}
        <Link href="/kuendigen" className={a}>
          Verträge hier kündigen
        </Link>
        . Einzelheiten stehen in den{" "}
        <Link href="/agb" className={a}>
          AGB
        </Link>
        .
      </p>
    </LegalPage>
  );
}
