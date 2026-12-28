import { getTranslations } from "next-intl/server";
import { StandaloneDocument } from "@/components/layout/standalone-document";
import { StatusPage } from "@/components/layout/status-page";
import { buttonVariants } from "@/components/ui/button";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const locale = routing.defaultLocale;

/** Unknown addresses outside a locale, such as `/unknown.html`. */
export default async function RootNotFound() {
  const t = await getTranslations({ locale, namespace: "errors.notFound" });

  return (
    <StandaloneDocument locale={locale} title={t("metaTitle")}>
      <StatusPage
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          <a href={`/${locale}`} className={cn(buttonVariants())}>
            {t("home")}
          </a>
        }
      />
    </StandaloneDocument>
  );
}
