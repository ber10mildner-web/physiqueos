# Rechtsseiten: Impressum und Datenschutz

Für Bezahlung, AGB, Widerruf und den Kündigungsknopf siehe `docs/BILLING.md`.

Öffentliche Seiten (ohne Login): `/impressum` und `/datenschutz`. Verlinkt auf der Warteliste, beim Login und unten in den Einstellungen. Deutsch, wie die Warteliste.

## Betreiberangaben (Vercel → Settings → Environment Variables)

Die persönliche Anschrift steht bewusst nicht im Code. Solange die ersten vier fehlen, zeigen beide Seiten Platzhalter und den Hinweis „Entwurf“.

| Variable | Beispiel | Pflicht |
| --- | --- | --- |
| `LEGAL_NAME` | Max Mustermann | ja |
| `LEGAL_STREET` | Musterstraße 1 | ja (ladungsfähige Anschrift, kein Postfach) |
| `LEGAL_CITY` | 12345 Musterstadt | ja |
| `LEGAL_EMAIL` | kontakt@… | ja |
| `LEGAL_PHONE` | +49 … | nein (zweiter schneller Kontaktweg; sonst z. B. Kontaktformular) |
| `LEGAL_FORM` | Einzelunternehmen | nein, nach der Gewerbeanmeldung |
| `LEGAL_VAT_ID` | DE… | nein, nur falls vorhanden |

Nach dem Setzen neu deployen (Vercel → Deployments → Redeploy).

## Was die Datenschutzerklärung verspricht und was dafür noch fehlt

Die Erklärung beschreibt die echten Datenflüsse (Stand 25.11.2026). Bevor fremde Nutzer Visely nutzen, müssen diese Punkte erledigt sein, sonst stimmt sie nicht:

- [ ] Einwilligung für Gesundheitsdaten beim Registrieren (eigenes Häkchen), Widerruf in den Einstellungen
- [x] ~~Einwilligung vor der ersten KI-Fotoauswertung~~ (entfällt: Visely hat keine eigene Foto-KI mehr, Fotos liest Claude im Konto des Nutzers)
- [ ] Konto löschen (inkl. Fotos im Storage, Garmin-Verbindung, Tokens) und Daten-Export
- [ ] Auftragsverarbeitungsvertrag mit Supabase abschließen (im Supabase-Dashboard anfordern); bei Vercel ist er Teil der Bedingungen: prüfen und ablegen
- [x] ~~Anthropic-Bedingungen prüfen~~ (entfällt: kein Anthropic-API-Aufruf mehr durch Visely)
- [ ] Inoffiziellen Garmin-Abgleich für Fremdnutzer abschalten
- [ ] Optional: Produktbilder von Open Food Facts über den eigenen Server laden, dann entfällt Abschnitt 7 Satz 3
- [ ] Prüfung durch eine Fachperson (Gesundheitsdaten)

Bei jeder inhaltlichen Änderung `PRIVACY_VERSION_DATE` in `src/lib/legal.ts` anpassen.
