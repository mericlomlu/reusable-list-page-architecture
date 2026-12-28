"use client";

import { NextIntlClientProvider } from "next-intl";
import type { ComponentProps } from "react";

/**
 * Translations for a page outside the locale layout. Rendered from the server,
 * NextIntlClientProvider reads the request to fill in its defaults, which would
 * stop the root not-found page from being prerendered. Setting the request
 * locale there is no fix: Next.js renders that page along with every other one,
 * so it would override their language too.
 */
export function StandaloneIntlProvider(
  props: ComponentProps<typeof NextIntlClientProvider>,
) {
  // Required while prerendering, though these pages format no dates.
  return <NextIntlClientProvider timeZone="UTC" {...props} />;
}
