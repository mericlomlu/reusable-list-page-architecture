import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "tr"],
  defaultLocale: "en",
  localePrefix: "always",
  // Pages and the sitemap already list their languages. The header would also
  // add them to 404s and point x-default at a redirect.
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];
