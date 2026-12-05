# Einrichtung (ca. 15 Minuten, geht komplett am Handy)

Du brauchst zwei kostenlose Konten: **Supabase** (Datenbank, Login, Fotospeicher) und **Vercel** (Hosting). Beide kannst du mit deinem GitHub-Konto anlegen.

## 1. Supabase-Projekt anlegen

1. Öffne <https://supabase.com/dashboard> und melde dich mit **Continue with GitHub** an.
2. **New project** antippen.
   - Name: `physiqueos`
   - Database password: auf **Generate a password** tippen und das Passwort in deinem Passwort-Manager speichern.
   - Region: **Central EU (Frankfurt)**.
   - **Create new project**. Das dauert etwa 1–2 Minuten.

## 2. Datenbank einrichten

1. Im Projekt links auf **SQL Editor** (Symbol `>_`) und dann **New query**.
2. Den kompletten Inhalt von [`supabase/migrations/20261119000000_init.sql`](../supabase/migrations/20261119000000_init.sql) einfügen und **Run** antippen. Es muss „Success. No rows returned“ erscheinen.
3. Wieder **New query**, den Inhalt von [`supabase/migrations/20261119000100_storage.sql`](../supabase/migrations/20261119000100_storage.sql) einfügen und **Run**.
4. Und noch einmal mit [`supabase/migrations/20261120000000_grants.sql`](../supabase/migrations/20261120000000_grants.sql).
5. Und zuletzt mit [`supabase/migrations/20261120000100_recipes_training_api.sql`](../supabase/migrations/20261120000100_recipes_training_api.sql) (Rezepte, Training, Wasser, Schlaf, Claude-Zugang).
6. Für den Garmin-Abgleich: [`supabase/migrations/20261120000200_garmin.sql`](../supabase/migrations/20261120000200_garmin.sql).
7. Rechte für Claude-Anbindung und Garmin: [`supabase/migrations/20261120000300_service_role_grants.sql`](../supabase/migrations/20261120000300_service_role_grants.sql).
8. Visely-Funktionen (Trainingsbewertung, Gerätefoto, Haut & Medikamente, Ziele pro Wochentag): [`supabase/migrations/20261120000400_sigma.sql`](../supabase/migrations/20261120000400_sigma.sql).
9. Trainingszeiten, Gefühl pro Übung, wiederkehrendes Cardio, Supplemente mit Nährwerten: [`supabase/migrations/20261121000000_routines.sql`](../supabase/migrations/20261121000000_routines.sql).
10. Trainingstage für Pläne (Startseite „heute & morgen“) und Garmin-Kalorien für den Tagesverbrauch: [`supabase/migrations/20261122000000_today_week.sql`](../supabase/migrations/20261122000000_today_week.sql).

Tipp am Handy: Öffne die Datei auf GitHub, tippe auf das Kopier-Symbol („Copy raw file“) und füge sie im SQL Editor ein.

## 3. Schlüssel kopieren

Am einfachsten über den Button **Connect** oben in der Projektleiste (am Handy evtl. im Menü ☰). Alternativ:

- **Project URL:** Project Settings → **Data API**. Oder selbst zusammensetzen: Die Adresse im Browser sieht so aus `supabase.com/dashboard/project/abcdefgh…`. Der Teil nach `project/` ist deine Projekt-ID, die URL ist dann `https://abcdefgh….supabase.co`.
- **Publishable key:** Project Settings → **API Keys**.

Du brauchst:

- die **Project URL** (`https://xxxx.supabase.co`)
- den **Publishable key** (`sb_publishable_…`)

Für die Claude-Anbindung brauchst du zusätzlich den **Secret key** (`sb_secret_…`, Project Settings → API Keys → Secret keys). Er kommt **nur** in Vercel als `SUPABASE_SECRET_KEY`, niemals in den Browser oder in den Code.

## 4. App auf Vercel veröffentlichen

1. Öffne <https://vercel.com/new> und melde dich mit **Continue with GitHub** an.
2. Beim Repository `physiqueos` auf **Import** tippen. Falls es nicht auftaucht: **Adjust GitHub App Permissions** und `physiqueos` freigeben.
3. Unter **Environment Variables** eintragen:
   - `NEXT_PUBLIC_SUPABASE_URL` = deine Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = dein Publishable key
   - `SUPABASE_SECRET_KEY` = dein Secret key (nur für die Claude-Anbindung)
   - `CRON_SECRET` = eine lange, zufällige Zeichenkette, die du dir ausdenkst (mind. 32 Zeichen). Damit darf nur Vercel den täglichen Garmin-Abgleich starten.
   - optional `USDA_API_KEY` (siehe unten)
4. **Deploy**. Nach etwa einer Minute bekommst du eine Adresse wie `physiqueos-xyz.vercel.app`.

## 5. Login-Weiterleitung eintragen

Zurück in Supabase: **Authentication → URL Configuration**

- **Site URL:** deine Vercel-Adresse, z. B. `https://physiqueos-xyz.vercel.app`
- **Redirect URLs:** `https://physiqueos-xyz.vercel.app/auth/callback`

**Eigene Domain (z. B. visely.de):** In Vercel unter **Settings → Domains** die Domain hinzufügen und die angezeigten DNS-Einträge beim Domain-Anbieter setzen. Danach in Vercel `NEXT_PUBLIC_SITE_URL` = `https://deine-domain.de` setzen und neu deployen, in Supabase die **Site URL** auf die Domain ändern und `https://deine-domain.de/**` als Redirect URL ergänzen. Die `vercel.app`-Adresse bleibt erreichbar, bestehende Claude-Connector-Links funktionieren also weiter.

## 6. Konto anlegen und App installieren

1. Öffne deine Vercel-Adresse am Handy, tippe auf **Registrieren** und bestätige die E-Mail.
2. **iPhone (Safari):** Teilen-Symbol → **Zum Home-Bildschirm**.
   **Android (Chrome):** Menü ⋮ → **App installieren**.
3. Danach als erstes unter **Profil** deine Daten und dein Ziel eintragen.

**Empfehlung:** Wenn dein Konto steht, in Supabase unter **Authentication → Sign In / Providers → Email** die Option **Allow new users to sign up** ausschalten. Dann kann sich niemand anderes registrieren.

## Optional: USDA-Schlüssel

Ohne eigenen Schlüssel nutzt die App den `DEMO_KEY`, der nur wenige Anfragen pro Stunde erlaubt. Kostenlosen Schlüssel holen: <https://fdc.nal.usda.gov/api-key-signup>, dann in Vercel unter **Settings → Environment Variables** als `USDA_API_KEY` eintragen und neu deployen.

## Claude verbinden

1. In der App: **Profil → Claude verbinden → Verbindung erstellen**. Die angezeigte Adresse kopieren (sie wird nur einmal gezeigt und ist wie ein Passwort).
2. Auf <https://claude.ai>: **Einstellungen → Konnektoren → Eigenen Konnektor hinzufügen**. Name `Visely`, als URL die kopierte Adresse.
3. In einem Chat den Konnektor einschalten und z. B. schreiben: „Mach mir eine Wochenauswertung“ oder ein Foto einer Zutatenliste schicken: „Leg daraus ein Rezept an, gekocht 1.150 g“.

Verbindung verloren oder Adresse geteilt? In der App widerrufen und eine neue erstellen.

## Fotos von Mahlzeiten, Rezepten und Etiketten

Visely hat keine eigene, bezahlte Foto-KI. Fotos liest die KI des Nutzers über den Claude-Konnektor (Knopf **Claude** bei jeder Mahlzeit, **Etikett mit Claude eintragen** wenn ein Barcode nicht gefunden wird, **Kostenlos mit Claude auslesen** beim Cardio-Display). Dafür braucht es keinen API-Schlüssel und es entstehen keine Kosten.

Ein alter `ANTHROPIC_API_KEY` in Vercel wird nicht mehr benutzt und kann gelöscht werden. Die Tabelle `ai_usage` bleibt in der Datenbank, wird aber nicht mehr beschrieben.

## Wöchentliche Zusammenfassung (Push)

Nutzer schalten sie unter **Profil → Wöchentliche Zusammenfassung** ein. Visely rechnet jeden Sonntag gegen 18 Uhr die Woche aus (ohne KI) und schickt sie als Push-Nachricht. Ohne Push steht sie sonntags und montags auf der Startseite.

Einmalig einrichten:

1. Migration `20261129000000_weekly_summary_onboarding.sql` im SQL Editor ausführen.
2. Ein VAPID-Schlüsselpaar erzeugen (`npx web-push generate-vapid-keys`) und in Vercel unter **Settings → Environment Variables** eintragen:
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` = Public Key
   - `VAPID_PRIVATE_KEY` = Private Key (geheim halten)
   - optional `VAPID_SUBJECT` = `mailto:deine@adresse.de` (sonst wird `LEGAL_EMAIL` genommen)
3. `CRON_SECRET` muss gesetzt sein (gibt es schon für Garmin). Der Zeitplan steht in `vercel.json` (`0 17 * * 0` = Sonntag 17 Uhr UTC).
4. **Redeploy**. Auf dem iPhone funktioniert Push nur, wenn Visely zum Home-Bildschirm hinzugefügt wurde (iOS 16.4 oder neuer).

Zum Ausprobieren gibt es unter dem Schalter **Jetzt eine Test-Nachricht schicken**.

## Garmin verbinden (Versuch)

Garmin bietet Privatpersonen keine offizielle Schnittstelle. Seit März 2026 blockt Garmin Anmeldungen von Servern, deshalb meldest du dich **einmal auf deinem Computer** an:

1. Python installieren (<https://www.python.org/downloads/>, unter Windows „Add python.exe to PATH“ anhaken).
2. Terminal bzw. Eingabeaufforderung öffnen: `pip install garminconnect`
3. [`scripts/garmin_login.py`](../scripts/garmin_login.py) herunterladen und `python garmin_login.py` ausführen. Garmin-E-Mail, Passwort und ggf. den Bestätigungscode eingeben. Das Passwort geht nur an Garmin und wird nirgends gespeichert.
4. Die ausgegebene Zeile (beginnt mit `{"di_token"`) kopieren, z. B. per Mail an dich selbst, und in der App unter **Profil → Garmin verbinden** einfügen.

Die App erneuert den Schlüssel danach selbst und holt jeden Morgen Schlaf, HRV, Ruhepuls, Body Battery, Schritte, Stress und Cardio-Aktivitäten (Krafttraining nicht, das trägst du in der App ein). Der Schlüssel wird verschlüsselt gespeichert. Wenn die Seite einen Fehler zeigt, Schritte 3 und 4 wiederholen.

## Strava verbinden (Strecken bei Läufen und Fahrten)

Öffnet man unter Training eine Lauf-, Rad- oder Wandereinheit, zeigt Visely die Strecke und die Eckdaten aus Strava. Visely speichert davon nichts: alles wird beim Öffnen live geholt (Strava-Regeln: nur eigene Daten, höchstens 7 Tage zwischenspeichern, keine Nutzung für KI, also auch nicht über den Visely-Konnektor an Claude).

1. SQL `supabase/migrations/20261205000000_strava.sql` im Supabase SQL Editor ausführen.
2. Auf https://www.strava.com/settings/api eine App anlegen: Name „Visely“, Kategorie „Training“, Website `https://www.visely.de`, **Authorization Callback Domain `www.visely.de`** (ohne https und ohne Pfad), Logo hochladen.
3. In Vercel unter Settings → Environment Variables `STRAVA_CLIENT_ID` und `STRAVA_CLIENT_SECRET` (aus der Strava-Seite) eintragen, dann neu deployen.
4. In Visely: Einstellungen → Strava verbinden.

Ohne die beiden Schlüssel ist der Punkt in den Einstellungen ausgeblendet und nichts davon aktiv. Eine Strava-API-App braucht seit Juni 2026 ein bezahltes Strava-Abo auf dem Konto, dem die App gehört (Nutzer brauchen nur ein kostenloses Konto); endet das Abo, wird die App inaktiv. Neue Strava-Apps sind auf wenige Nutzer begrenzt (zum Start 1 bis 10). Für mehr Nutzer muss die App bei Strava eingereicht werden (Developer Program).

## Update auf einen neuen Stand

Wenn eine neue Datei in `supabase/migrations/` dazukommt, führe nur diese im SQL Editor aus (Schritt 2). Vercel aktualisiert die App von selbst, sobald neuer Code auf GitHub liegt.
