"use client";

import { hasLocale } from "next-intl";
import { useSyncExternalStore } from "react";
import { RefreshIcon } from "@/components/icons/list-icons";
import { StandaloneDocument } from "@/components/layout/standalone-document";
import { StatusPage } from "@/components/layout/status-page";
import { Button, buttonVariants } from "@/components/ui/button";
import { type Locale, routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import en from "../../messages/en/errors.json";
import tr from "../../messages/tr/errors.json";

const MESSAGES: Record<Locale, typeof en> = { en, tr };

const subscribe = () => () => {};

function localeFromAddress(): Locale {
  const segment = window.location.pathname.split("/")[1];
  return hasLocale(routing.locales, segment) ? segment : routing.defaultLocale;
}

/**
 * Last resort when the layout itself fails, so it can't rely on anything the
 * layout provides, including translations. The prerendered 500 page has no
 * locale, so the language is read from the address in the browser.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const locale = useSyncExternalStore(
    subscribe,
    localeFromAddress,
    () => routing.defaultLocale,
  );
  const t = MESSAGES[locale].unexpected;

  return (
    <StandaloneDocument locale={locale} title={t.metaTitle}>
      <div role="alert">
        <StatusPage
          eyebrow={t.eyebrow}
          title={t.title}
          description={t.description}
          code={
            error.digest
              ? t.reference.replace("{digest}", error.digest)
              : undefined
          }
          actions={
            <>
              <Button onClick={() => retry()}>
                <RefreshIcon aria-hidden="true" />
                {t.retry}
              </Button>
              <a
                href={`/${locale}`}
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                {t.home}
              </a>
            </>
          }
        />
      </div>
    </StandaloneDocument>
  );
}
