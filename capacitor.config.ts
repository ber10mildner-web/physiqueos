import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Visely app for iPhone and Android (Capacitor).
 *
 * The app is a native shell around the live web app (www.visely.de): every
 * screen, login and update comes from the server as before, so a new Vercel
 * deploy updates the app without a store release. The shell adds what a web
 * app cannot do: reading Apple Health / Health Connect (see src/lib/device-health).
 *
 * Point it at another address (e.g. a preview deploy) with
 *   VISELY_APP_URL=https://… npx cap sync
 * Guide: docs/NATIVE-APP.md
 */
const url = process.env.VISELY_APP_URL || "https://www.visely.de";

const config: CapacitorConfig = {
  appId: "de.visely.app",
  appName: "Visely",
  // Only the offline fallback lives in the app; everything else is loaded from `url`.
  webDir: "native/www",
  backgroundColor: "#1b1c1e",
  server: {
    url,
    cleartext: false,
    errorPath: "offline.html",
    // Login confirmation links and the old address may redirect inside the app.
    allowNavigation: ["visely.de", "www.visely.de", "physiqueos-xi.vercel.app"],
  },
  ios: {
    contentInset: "never",
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
