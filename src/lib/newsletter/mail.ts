/**
 * Texts and building blocks of Visely's e-mail news. Pure (tested).
 *
 * Rules (UWG § 7, DSGVO): only to people who ticked the box AND clicked the
 * confirmation link (double opt-in), every mail names the sender with an
 * address (Impressum) and has a personal unsubscribe link, also as
 * List-Unsubscribe header for the one-click button of Gmail/Apple Mail.
 */

/** Exact wording of the consent box; stored with every subscription as proof. Change = new wording is stored for new consents. */
export const CONSENT_TEXT_DE =
  "Ja, schickt mir E-Mails mit Neuigkeiten zu Visely: neue Funktionen, Tipps zu Training und Ernährung und Angebote (z. B. den Gründerpreis), höchstens etwa zwei pro Monat. Ich kann mich jederzeit über den Link in jeder E-Mail oder in den Einstellungen abmelden.";
export const CONSENT_TEXT_EN =
  "Yes, send me e-mails with Visely news: new features, training and nutrition tips and offers (e.g. the founder price), about two a month at most. I can unsubscribe at any time with the link in every e-mail or in the settings.";

export interface Sender {
  name: string;
  street: string;
  city: string;
  email: string;
}

export const confirmUrl = (origin: string, token: string) => `${origin}/newsletter?bestaetigen=${encodeURIComponent(token)}`;
export const unsubscribeUrl = (origin: string, token: string) => `${origin}/newsletter?abmelden=${encodeURIComponent(token)}`;
/** Target of the List-Unsubscribe-Post one-click request (RFC 8058). */
export const oneClickUrl = (origin: string, token: string) => `${origin}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;

export function footer(origin: string, token: string | null, sender: Sender): string {
  return [
    "—",
    token
      ? `Du bekommst diese E-Mail, weil du die Visely-News bestätigt hast. Abmelden mit einem Klick: ${unsubscribeUrl(origin, token)}`
      : "Testversand an dich, ohne Abmeldelink.",
    `Visely · ${sender.name}, ${sender.street}, ${sender.city} · ${sender.email}`,
    `Impressum: ${origin}/impressum · Datenschutz: ${origin}/datenschutz`,
  ].join("\n");
}

export function confirmationMail(origin: string, token: string, sender: Sender, locale: "de" | "en" = "de") {
  const link = confirmUrl(origin, token);
  if (locale === "en")
    return {
      subject: "Please confirm: Visely news",
      text: `Hi,\n\nyou asked for Visely news by e-mail. Please confirm with this link (valid for 30 days):\n\n${link}\n\nIf that wasn't you, just ignore this e-mail. You won't get anything else.\n\nVisely · ${sender.name}, ${sender.street}, ${sender.city}\nImprint: ${origin}/impressum`,
    };
  return {
    subject: "Bitte bestätigen: Visely-News",
    text: `Hi,\n\ndu möchtest Neuigkeiten von Visely per E-Mail bekommen. Bitte bestätige das mit diesem Link (30 Tage gültig):\n\n${link}\n\nWarst du das nicht? Dann ignoriere diese E-Mail einfach, du bekommst sonst nichts von uns.\n\nVisely · ${sender.name}, ${sender.street}, ${sender.city}\nImpressum: ${origin}/impressum`,
  };
}

/** One news e-mail per recipient, ready for Resend's batch endpoint. */
export function newsMails(from: string, origin: string, subject: string, body: string, recipients: { email: string; token: string }[], sender: Sender) {
  return recipients.map((r) => ({
    from,
    to: [r.email],
    subject,
    text: `${body.trim()}\n\n${footer(origin, r.token, sender)}`,
    headers: {
      "List-Unsubscribe": `<${oneClickUrl(origin, r.token)}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  }));
}

export const chunk = <T,>(items: T[], size: number): T[][] => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size));

export const TOKEN_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
