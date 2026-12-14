import { PageContainer } from "@/components/layout/page-container";
import { ExampleShowcase } from "@/features/overview/example-showcase";
import { Hero } from "@/features/overview/hero";
import { QueryStripShowcase } from "@/features/overview/query-strip-showcase";
import { ReferenceNavigation } from "@/features/overview/reference-navigation";
import { SharedVsPageOwned } from "@/features/overview/shared-vs-page-owned";
import { StructuredData } from "@/features/overview/structured-data";

export default function OverviewPage() {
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
