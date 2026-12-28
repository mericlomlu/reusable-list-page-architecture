import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/icons/nav-icons";
import type { Locale } from "@/i18n/routing";
import { jetbrainsMono, spaceGrotesk } from "@/lib/fonts";
import { SITE_NAME } from "@/lib/site-config";
import "@/app/globals.css";

interface StandaloneDocumentProps {
  locale: Locale;
  title: string;
  children: ReactNode;
}

/** The full document for pages shown outside the locale layout. */
export function StandaloneDocument({
  locale,
  title,
  children,
}: StandaloneDocumentProps) {
  return (
    <html
      lang={locale}
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <title>{`${title} | ${SITE_NAME}`}</title>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <header className="flex items-center gap-2 border-b border-border px-4 py-4 sm:px-6 lg:px-8">
            <LogoMark className="size-5 shrink-0 text-foreground" />
            <span className="font-mono text-wordmark text-foreground">
              list/arch
            </span>
          </header>
          <main>{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
