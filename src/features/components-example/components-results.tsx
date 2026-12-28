import { useTranslations } from "next-intl";
import { ComponentGridCard } from "@/features/components-example/component-grid-card";
import { ComponentListRow } from "@/features/components-example/component-list-row";
import { COMPONENT_LIST_QUERY_CONFIG } from "@/features/components-example/config";
import type {
  ComponentFilterKey,
  ComponentRecord,
  ComponentSortKey,
} from "@/features/components-example/types";
import { ActiveFilters } from "@/features/list-page/active-filters";
import { ClearFiltersLink } from "@/features/list-page/clear-filters-link";
import { buildFilterLinks } from "@/features/list-page/filter-links";
import { ListEmptyState } from "@/features/list-page/list-states";
import { ResultsView } from "@/features/list-page/results-view";
import type { ParsedListQuery } from "@/features/list-page/types";

const COMPONENTS_PATH = "/examples/components";

interface ComponentsResultsProps {
  records: readonly ComponentRecord[];
  query: ParsedListQuery<ComponentSortKey, ComponentFilterKey>;
}

export function ComponentsResults({ records, query }: ComponentsResultsProps) {
  const t = useTranslations("componentsExample");
  const { pills, clearFiltersHref, resetAllHref, isFiltered } =
    buildFilterLinks({
      path: COMPONENTS_PATH,
      query,
      config: COMPONENT_LIST_QUERY_CONFIG,
      resolveLabel: (key, value) => t(`filters.${key}.${value}`),
    });
  const emptyCopy = isFiltered ? "emptyFiltered" : "emptyDefault";

  return (
    <>
      <ActiveFilters pills={pills} clearHref={clearFiltersHref} />
      {records.length === 0 ? (
        <ListEmptyState
          title={t(`results.${emptyCopy}.title`)}
          description={t(`results.${emptyCopy}.description`)}
          action={
            isFiltered ? (
              <ClearFiltersLink
                href={resetAllHref}
                label={t("results.clearAllFilters")}
              />
            ) : undefined
          }
        />
      ) : (
        <ResultsView
          view={query.view}
          items={records}
          getItemKey={(record) => record.id}
          renderListItem={(record) => <ComponentListRow record={record} />}
          renderGridItem={(record) => <ComponentGridCard record={record} />}
          listAriaLabel={t("results.listAriaLabel")}
        />
      )}
    </>
  );
}
