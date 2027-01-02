import { ja } from "@fumadocs/language/ja";
import { createRootRoute, HeadContent, Outlet, Scripts, useParams } from "@tanstack/react-router";
import { i18nProvider, uiTranslations } from "fumadocs-ui/i18n";
import { RootProvider } from "fumadocs-ui/provider/tanstack";
import * as React from "react";
import { i18n } from "../lib/i18n";
import appCss from "../styles/app.css?url";

export const Route = createRootRoute({
  component: RootComponent,
  head: () => ({
    links: [
      { href: appCss, rel: "stylesheet" },
      { href: "/favicon.ico", rel: "icon", sizes: "16x16 32x32 48x48" },
      { href: "/icons/icon-16x16.png", rel: "icon", sizes: "16x16", type: "image/png" },
      { href: "/icons/icon-32x32.png", rel: "icon", sizes: "32x32", type: "image/png" },
      { href: "/icons/apple-touch-icon.png", rel: "apple-touch-icon", sizes: "180x180" },
    ],
    meta: [
      {
        charSet: "utf-8",
      },
      {
        content: "width=device-width, initial-scale=1",
        name: "viewport",
      },
      {
        title: "@nozomiishii/config",
      },
    ],
  }),
});

function RootComponent() {
  return (
    <RootDocument>
      <Outlet />
    </RootDocument>
  );
}

const translations = i18n.translations().extend(uiTranslations()).preset("ja", ja());

function RootDocument({ children }: { children: React.ReactNode }) {
  const { lang = i18n.defaultLanguage } = useParams({ strict: false });

  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="flex min-h-screen flex-col">
        <RootProvider i18n={i18nProvider(translations, lang)}>{children}</RootProvider>
        <Scripts />
      </body>
    </html>
  );
}
