import { getMessages, getTranslations } from "next-intl/server";
import { StandaloneDocument } from "@/components/layout/standalone-document";
import { NotFoundContent } from "@/features/full-page-states/not-found-content";
import { StandaloneIntlProvider } from "@/features/full-page-states/standalone-intl-provider";
import { routing } from "@/i18n/routing";

const locale = routing.defaultLocale;

/** Unknown addresses outside a locale, such as `/unknown.html`. */
export default async function RootNotFound() {
  const t = await getTranslations({ locale, namespace: "errors.notFound" });
  const { errors, nav } = await getMessages({ locale });

  return (
    <StandaloneDocument locale={locale} title={t("metaTitle")}>
      <StandaloneIntlProvider locale={locale} messages={{ errors, nav }}>
        <NotFoundContent />
      </StandaloneIntlProvider>
    </StandaloneDocument>
  );
}
