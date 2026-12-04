# Visely als App für iPhone und Android

Visely gibt es als Web-App (visely.de). Die native App ist eine Hülle darum (Capacitor):
Sie lädt dieselbe Seite www.visely.de, kann aber zusätzlich **Apple Health** (iPhone)
und **Health Connect** (Android) lesen. Damit kommen Schritte, Schlaf, Ruhepuls, HRV,
Kalorien, Cardio-Einheiten und Gewicht von fast jeder Uhr und Waage, nicht nur von Garmin.

Gut zu wissen: Jede Änderung, die auf Vercel live geht, ist sofort auch in der App.
Ein neuer Store-Release ist nur nötig, wenn sich an der Hülle selbst etwas ändert
(z. B. neue Berechtigungen).

## Was im Code steckt

| Teil | Wo |
| --- | --- |
| App-Einstellungen (App-ID `de.visely.app`, Adresse, Offline-Seite) | `capacitor.config.ts`, `native/www/` |
| App-Icon und Startbild | `native/assets/` (Quelle: `native/icon-source.svg`) |
| Berechtigungen, App-Name, Datenschutz-Link für die erzeugten Projekte | `scripts/native/configure.mjs` |
| Lesen auf dem Handy | `src/lib/device-health/native.ts` |
| Umrechnen und Zusammenführen (mit Tests) | `src/lib/device-health/map.ts` |
| Speichern auf dem Server | `src/lib/device-health/save.ts` |
| Einstellungsseite | Einstellungen → Apple Health / Health Connect (`/settings/health`) |
| Automatischer Abgleich beim Öffnen der App | `src/components/device-health-sync.tsx` |
| Android-Testversion bauen | GitHub Actions „Visely-App bauen“ (`.github/workflows/native-app.yml`) |
| Store-Versionen bauen (später) | `codemagic.yaml` |

Regeln beim Abgleich: Werte, die du selbst eingetragen hast oder die über Garmin oder
Claude kamen, werden nie überschrieben. Das Handy füllt nur Lücken. Gewicht kommt nur
an Tagen ohne eigenen Eintrag dazu. Ein Lauf, der schon über Garmin da ist, wird nicht
doppelt übernommen (gleicher Tag, gleiche Art, Dauer ±10 %). Krafttraining wird
übersprungen, das trägst du in Visely ein. Visely schreibt nie etwas in Apple Health
oder Health Connect.

Die Ordner `android/` und `ios/` werden nicht ins Repo gespeichert. Sie werden bei jedem
Build frisch erzeugt (`npx cap add …` und danach `node scripts/native/configure.mjs`).

---

## Schritt 1: Jetzt (2 Minuten)

1. Supabase → SQL Editor → Inhalt von `supabase/migrations/20261204000000_device_health.sql`
   einfügen → **Run**. (Erlaubt die neuen Quellen „apple_health“ und „health_connect“.)
2. Den Pull Request mergen.

Im Browser ändert sich dadurch fast nichts: Unter Einstellungen → Verbindungen gibt es
den neuen Punkt „Apple Health / Health Connect“. Im Browser steht dort, dass es nur in
der App geht. Beim Verbinden in der App schaltet Visely „Schlaf & Uhr-Daten“ (Extras)
automatisch ein, damit die Werte auch angezeigt werden.

## Schritt 2: Android-Testversion für deine Geschwister (kostenlos, kein Konto nötig)

1. GitHub → Repo **physiqueos** → Reiter **Actions** → links **Visely-App bauen** →
   rechts **Run workflow** → grüner Knopf **Run workflow**.
2. Nach ca. 10 Minuten auf den fertigen Lauf tippen → unten bei **Artifacts**
   `visely-android-test` herunterladen. Darin ist `app-debug.apk`.
3. Die Datei aufs Android-Handy schicken (z. B. per Mail oder Google Drive) und öffnen.
   Android fragt einmal, ob Installationen aus dieser Quelle erlaubt sind → erlauben.
4. App öffnen → anmelden → Einstellungen → Verbindungen → **Apple Health / Health Connect** → **Verbinden** → Werte freigeben.

Voraussetzung: Android 9 oder neuer. Auf Android 14+ ist Health Connect schon drin,
auf älteren Handys „Health Connect“ aus dem Play Store installieren. Die Uhr-App
(Garmin Connect, Samsung Health, Fitbit …) muss in Health Connect Daten teilen dürfen.

Für iPhones gibt es keinen kostenlosen Weg: Apple lässt Apps nur über TestFlight oder
den App Store installieren, und dafür braucht es das Entwicklerkonto (Schritt 3).

## Schritt 3: Später, nach dem Gewerbe

### iPhone (App Store)

Kosten: Apple Developer Program 99 € pro Jahr. Ein Mac ist nicht nötig, gebaut wird bei
Codemagic in der Cloud (500 Minuten pro Monat kostenlos).

1. **Konto**: developer.apple.com/programs → Enroll, als Einzelperson mit deiner Apple-ID.
   Als Händler (mit Gewerbe) zeigt Apple in der EU Name, Adresse, Telefon und E-Mail im
   Store an (Digital Services Act).
2. **App-ID**: developer.apple.com → Certificates, IDs & Profiles → Identifiers → **+** →
   App IDs → Bundle ID `de.visely.app` → bei Capabilities **HealthKit** anhaken → Register.
3. **App anlegen**: appstoreconnect.apple.com → Apps → **+** → Neue App → Name „Visely“,
   Bundle-ID `de.visely.app`, SKU `visely`.
4. **API-Schlüssel** für Codemagic: App Store Connect → Benutzer und Zugriff →
   Integrationen → App Store Connect API → Schlüssel erzeugen (Rolle „App Manager“) →
   `.p8`-Datei herunterladen, Issuer-ID und Key-ID notieren.
5. **Codemagic**: codemagic.io → mit GitHub anmelden → Repo `physiqueos` hinzufügen →
   Teams → Integrations → App Store Connect → Schlüssel hochladen, Name genau
   `Visely App Store Connect`.
6. Codemagic → App → Workflow **Visely iPhone → TestFlight** starten. Nach dem Build
   ist die App in TestFlight. Tester (z. B. Geschwister) per E-Mail einladen.
7. Für den App Store: in App Store Connect Screenshots, Beschreibung, Datenschutz-Link
   `https://www.visely.de/datenschutz` und die **App-Datenschutzangaben** ausfüllen:
   „Gesundheit und Fitness“ wird erfasst, mit dir verknüpft, nicht zum Tracking.

### Android (Play Store)

Kosten: Google-Play-Entwicklerkonto einmalig 25 $.

1. play.google.com/console → Konto erstellen (privat oder als Organisation).
2. Codemagic → Teams → Code signing identities → Android keystores → **Generate** →
   Name `visely_upload_key`.
3. Codemagic-Workflow **Visely Android → Play Store** starten → `.aab`-Datei
   herunterladen → in der Play Console hochladen.
4. Play Console → App-Inhalte: **Health Connect**-Erklärung ausfüllen (pro Berechtigung
   kurz sagen, wofür: „Anzeige neben Ernährung und Training, Verbrauchsberechnung“),
   **Datensicherheit** (Gesundheitsdaten, verschlüsselt übertragen, löschbar),
   Datenschutz-Link.
5. Wichtig bei einem **privaten** Konto: Google verlangt vor dem ersten öffentlichen
   Release einen geschlossenen Test mit mindestens **12 Testern über 14 Tage**.
   Rechtzeitig Leute von der Warteliste einladen. Bei einem Organisationskonto entfällt das.

---

## Risiken, ehrlich

- **Apple-Prüfung (Regel 4.2)**: Apple lehnt Apps ab, die nur eine Webseite zeigen. Die
  Health-Anbindung ist echte App-Funktion und spricht dagegen, garantiert ist es nicht.
  Falls Apple ablehnt, helfen weitere native Teile (echte Push-Mitteilungen, Widget).
- **Bezahlen in der iPhone-App (Regel 3.1.1)**: Wenn Visely Pro kostet, verlangt Apple in
  der App den Kauf über Apple (15 % Provision im Small Business Program). Der einfachste
  Start: In der iPhone-App keinen Kaufknopf zeigen. Das klären wir, wenn Zahlungen kommen.
- **Push-Mitteilungen** (Wochenrückblick) laufen in der App nicht über den Web-Weg. Das ist
  ein eigener Baustein für später.
- **Noch nicht auf einem echten Handy getestet.** Der Code ist mit Tests abgesichert, aber
  der erste echte Abgleich passiert bei Schritt 2. Fehler einfach in den Chat schreiben.

## Für Entwickler

```bash
npm ci
npx cap add android            # oder: npx cap add ios (nur auf einem Mac zum Öffnen in Xcode)
node scripts/native/configure.mjs
npx cap sync
npx cap open android           # Android Studio
```

Braucht Node 24 (Capacitor 9). Eine andere Adresse laden (z. B. eine Vorschau):
`VISELY_APP_URL=https://… npx cap sync`.
