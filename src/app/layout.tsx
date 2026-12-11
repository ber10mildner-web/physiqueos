import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { getI18n } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import { cookies } from "next/headers";
import { isTheme, THEME_BG, THEME_COOKIE, type Theme } from "@/lib/theme";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    // Absolute base for Open Graph links etc.; the canonical address is visely.de.
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://visely.de"),
    title: { default: t.meta.appName, template: `%s · ${t.meta.appName}` },
    description: t.meta.description,
    applicationName: t.meta.appName,
    appleWebApp: { capable: true, title: t.meta.appName, statusBarStyle: "black-translucent" },
    formatDetection: { telephone: false },
    icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
    // Pinterest website claim for visely.de (Pinterest business account).
    other: { "p:domain_verify": "8592202deed5d1544f68f829e698832d" },
  };
}

async function getTheme(): Promise<Theme> {
  const v = (await cookies()).get(THEME_COOKIE)?.value;
  return isTheme(v) ? v : "system";
}

export async function generateViewport(): Promise<Viewport> {
  const theme = await getTheme();
  const themeColor =
    theme === "system"
      ? [
          { media: "(prefers-color-scheme: light)", color: THEME_BG.light },
          { media: "(prefers-color-scheme: dark)", color: THEME_BG.dark },
        ]
      : THEME_BG[theme];
  return { themeColor, width: "device-width", initialScale: 1, viewportFit: "cover" };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale } = await getI18n();
  const theme = await getTheme();
  return (
    <html lang={locale} data-theme={theme === "system" ? undefined : theme} className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full bg-bg text-text">
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
