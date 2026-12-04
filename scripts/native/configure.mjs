#!/usr/bin/env node
/**
 * Adjusts the native projects that `npx cap add android` / `npx cap add ios`
 * generate, so they never need to be committed or edited by hand:
 *
 * Android: Health Connect read permissions Visely needs (all others the plugin
 *          declares are removed, Google Play rejects unused health permissions),
 *          the privacy policy link Health Connect shows, app name.
 * iOS:     HealthKit entitlement, the German/English permission text, app name,
 *          portrait only.
 *
 * Safe to run more than once. Usage: node scripts/native/configure.mjs [android|ios]
 * Guide: docs/NATIVE-APP.md
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const PRIVACY_URL = "https://www.visely.de/datenschutz";
const APP_NAME = "Visely";

/** Health Connect permissions Visely reads (see READ_TYPES in src/lib/device-health/native.ts). */
export const ANDROID_KEEP = [
  "READ_STEPS",
  "READ_ACTIVE_CALORIES_BURNED",
  "READ_SLEEP",
  "READ_RESTING_HEART_RATE",
  "READ_HEART_RATE_VARIABILITY",
  "READ_WEIGHT",
  "READ_EXERCISE",
  // Distance of a workout is added up from distance records.
  "READ_DISTANCE",
];

/** Every health permission the plugin's own manifest declares. */
function pluginPermissions() {
  const file = path.join(root, "node_modules/@capgo/capacitor-health/android/src/main/AndroidManifest.xml");
  const xml = readFileSync(file, "utf8");
  return [...xml.matchAll(/android\.permission\.health\.([A-Z0-9_]+)/g)].map((m) => m[1]);
}

export function patchAndroidManifest(xml, declared) {
  let out = xml;
  if (!out.includes('xmlns:tools="http://schemas.android.com/tools"')) {
    out = out.replace('<manifest xmlns:android="http://schemas.android.com/apk/res/android"', '<manifest xmlns:android="http://schemas.android.com/apk/res/android"\n    xmlns:tools="http://schemas.android.com/tools"');
  }
  // Drop an earlier run's block, then write it fresh.
  out = out.replace(/\n {4}<!-- visely:health:start[\s\S]*?<!-- visely:health:end -->/, "");
  const remove = [...new Set(declared)].filter((p) => !ANDROID_KEEP.includes(p)).sort();
  const lines = [
    "    <!-- visely:health:start (written by scripts/native/configure.mjs) -->",
    ...ANDROID_KEEP.map((p) => `    <uses-permission android:name="android.permission.health.${p}" />`),
    ...remove.map((p) => `    <uses-permission android:name="android.permission.health.${p}" tools:node="remove" />`),
    "    <!-- visely:health:end -->",
  ];
  return out.replace("</manifest>", `${lines.join("\n")}\n</manifest>`);
}

export function patchAndroidStrings(xml) {
  let out = xml.replace(/\n[ \t]*<string name="health_connect_privacy_policy_url">[^<]*<\/string>/, "");
  out = out.replace(/(<string name="app_name">)[^<]*(<\/string>)/, `$1${APP_NAME}$2`).replace(/(<string name="title_activity_main">)[^<]*(<\/string>)/, `$1${APP_NAME}$2`);
  return out.replace(/\n<\/resources>/, `\n    <string name="health_connect_privacy_policy_url">${PRIVACY_URL}</string>\n</resources>`);
}

const HEALTH_TEXT =
  "Visely liest Schritte, Schlaf, Ruhepuls, HRV, Kalorien, Trainings und Gewicht, um sie neben deiner Ernährung anzuzeigen. Visely schreibt nichts in Health. / Visely reads steps, sleep, resting heart rate, HRV, calories, workouts and weight to show them next to your nutrition. Visely never writes to Health.";

function setPlistKey(xml, key, valueXml) {
  const re = new RegExp(`\\t<key>${key}</key>\\n\\t(<string>[^<]*</string>|<array>[\\s\\S]*?</array>|<true/>|<false/>)\\n`);
  const entry = `\t<key>${key}</key>\n\t${valueXml}\n`;
  if (re.test(xml)) return xml.replace(re, entry);
  return xml.replace(/<\/dict>\n<\/plist>/, `${entry}</dict>\n</plist>`);
}

export function patchInfoPlist(xml) {
  let out = setPlistKey(xml, "NSHealthShareUsageDescription", `<string>${HEALTH_TEXT}</string>`);
  out = setPlistKey(out, "CFBundleDisplayName", `<string>${APP_NAME}</string>`);
  out = setPlistKey(out, "UISupportedInterfaceOrientations", "<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>");
  return out;
}

export const ENTITLEMENTS = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>com.apple.developer.healthkit</key>
	<true/>
	<key>com.apple.developer.healthkit.access</key>
	<array/>
</dict>
</plist>
`;

/** Points the App target's build settings at the entitlements file (HealthKit capability). */
export function patchPbxproj(pbx) {
  if (pbx.includes("CODE_SIGN_ENTITLEMENTS = App/App.entitlements;")) return pbx;
  return pbx.replace(/(\n(\t+)INFOPLIST_FILE = App\/Info\.plist;)/g, "\n$2CODE_SIGN_ENTITLEMENTS = App/App.entitlements;$1");
}

function edit(file, fn) {
  if (!existsSync(file)) throw new Error(`Missing ${path.relative(root, file)}. Run "npx cap add" first.`);
  const before = readFileSync(file, "utf8");
  const after = fn(before);
  if (after !== before) writeFileSync(file, after);
  console.log(`${after !== before ? "updated" : "unchanged"}  ${path.relative(root, file)}`);
}

function android() {
  const main = path.join(root, "android/app/src/main");
  edit(path.join(main, "AndroidManifest.xml"), (xml) => patchAndroidManifest(xml, pluginPermissions()));
  edit(path.join(main, "res/values/strings.xml"), patchAndroidStrings);
}

function ios() {
  const app = path.join(root, "ios/App/App");
  edit(path.join(app, "Info.plist"), patchInfoPlist);
  writeFileSync(path.join(app, "App.entitlements"), ENTITLEMENTS);
  console.log("written    ios/App/App/App.entitlements");
  edit(path.join(root, "ios/App/App.xcodeproj/project.pbxproj"), patchPbxproj);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const which = process.argv[2];
  if (!which || which === "android") android();
  if (!which || which === "ios") ios();
}
