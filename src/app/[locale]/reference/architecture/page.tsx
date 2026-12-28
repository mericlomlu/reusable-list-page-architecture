import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageContainer } from "@/components/layout/page-container";
import { ApiParityDiagram } from "@/features/architecture-reference/api-parity-diagram";
import { PrimaryFlowDiagram } from "@/features/architecture-reference/primary-flow-diagram";
import { SelectionException } from "@/features/architecture-reference/selection-exception";
import { SampleQueryStrip } from "@/features/list-page/query-strip";
import { ReferencePageHeader } from "@/features/reference-ui/reference-page-header";
import { buildRouteMetadata } from "@/lib/metadata";

// An unknown locale, such as /unknown.html, gets a 404 without being rendered.
export const dynamicParams = false;

export async function generateMetadata(
  props: PageProps<"/[locale]/reference/architecture">,
): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "metadata" });
  return buildRouteMetadata({
    title: t("architecturePage.title"),
    description: t("architecturePage.description"),
    path: "/reference/architecture",
    locale,
    socialImageAlt: t("site.socialImageAlt"),
  });
}

export default async function ArchitecturePage(
  props: PageProps<"/[locale]/reference/architecture">,
) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const tMeta = await getTranslations({ locale, namespace: "metadata" });
  const t = await getTranslations({
    locale,
    namespace: "reference.architecture",
  });

  return (
    <PageContainer>
      <ReferencePageHeader
        eyebrow={tMeta("architecturePage.eyebrow")}
        title={tMeta("architecturePage.title")}
        description={t("intro")}
      />

      <SampleQueryStrip href="/examples/issues?status=open&sort=updated" />

      <PrimaryFlowDiagram />
      <ApiParityDiagram />
      <SelectionException />
    </PageContainer>
  );
}
