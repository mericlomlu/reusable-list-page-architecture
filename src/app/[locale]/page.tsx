import { setRequestLocale } from "next-intl/server";
import { PageContainer } from "@/components/layout/page-container";
import { ExampleShowcase } from "@/features/overview/example-showcase";
import { Hero } from "@/features/overview/hero";
import { QueryStripShowcase } from "@/features/overview/query-strip-showcase";
import { ReferenceNavigation } from "@/features/overview/reference-navigation";
import { SharedVsPageOwned } from "@/features/overview/shared-vs-page-owned";
import { StructuredData } from "@/features/overview/structured-data";

// An unknown locale, such as /unknown.html, gets a 404 without being rendered.
export const dynamicParams = false;

export default async function OverviewPage(props: PageProps<"/[locale]">) {
  const { locale } = await props.params;
  setRequestLocale(locale);

  return (
    <PageContainer>
      <StructuredData />
      <Hero />
      <QueryStripShowcase />
      <ExampleShowcase />
      <SharedVsPageOwned />
      <ReferenceNavigation />
    </PageContainer>
  );
}
