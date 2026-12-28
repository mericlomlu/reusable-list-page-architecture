"use client";

import { hasLocale } from "next-intl";
import { StandaloneDocument } from "@/components/layout/standalone-document";
import { buttonVariants } from "@/components/ui/button";
import { ErrorTrace } from "@/features/full-page-states/error-trace";
import { StandaloneIntlProvider } from "@/features/full-page-states/standalone-intl-provider";
import { type Locale, routing } from "@/i18n/routing";
import { useBrowserValue } from "@/lib/use-browser-value";
import { cn } from "@/lib/utils";
import en from "../../messages/en/errors.json";
import tr from "../../messages/tr/errors.json";

const MESSAGES: Record<Locale, typeof en> = { en, tr };

function localeFromAddress(): Locale {
  const segment = window.location.pathname.split("/")[1];
  return hasLocale(routing.locales, segment) ? segment : routing.defaultLocale;
}

/**
 * Last resort when the layout itself fails. It can't use anything the layout
 * provides, so it brings its own translations. The prerendered 500 page has
 * no locale: the language is read from the address in the browser.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const locale = useBrowserValue(localeFromAddress, routing.defaultLocale);
  const messages = MESSAGES[locale];

  return (
    <StandaloneDocument locale={locale} title={messages.unexpected.metaTitle}>
      <StandaloneIntlProvider locale={locale} messages={{ errors: messages }}>
        <ErrorTrace
          error={error}
          retry={retry}
          homeLink={
            <a
              href={`/${locale}`}
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              {messages.unexpected.home}
            </a>
          }
        />
      </StandaloneIntlProvider>
    </StandaloneDocument>
  );
}
