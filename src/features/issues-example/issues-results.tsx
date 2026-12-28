import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import {
  ASSIGNEES,
  ISSUE_LIST_QUERY_CONFIG,
  ISSUE_TAB_FILTER_KEY,
  ISSUES_PATH,
  UNASSIGNED_FILTER_VALUE,
} from "@/features/issues-example/config";
import { IssueBoard } from "@/features/issues-example/issue-board";
import type {
  IssueFilterKey,
  IssueRecord,
  IssueSortKey,
} from "@/features/issues-example/types";
import { ActiveFilters } from "@/features/list-page/active-filters";
import { buildFilterLinks } from "@/features/list-page/filter-links";
import { ListEmptyState } from "@/features/list-page/list-states";
import type { ParsedListQuery } from "@/features/list-page/types";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const ASSIGNEE_NAME_BY_ID = new Map(
  ASSIGNEES.map((assignee) => [assignee.id, assignee.name]),
);

interface IssuesResultsProps {
  records: readonly IssueRecord[];
  query: ParsedListQuery<IssueSortKey, IssueFilterKey>;
}

export function IssuesResults({ records, query }: IssuesResultsProps) {
  const t = useTranslations("issuesExample");

  function resolveFilterLabel(key: IssueFilterKey, value: string): string {
    if (key === "label") return value;
    if (key === "assignee") {
      return value === UNASSIGNED_FILTER_VALUE
        ? t("filters.unassigned")
        : (ASSIGNEE_NAME_BY_ID.get(value) ?? value);
    }
    return t(`filters.${key}.${value}`);
  }

  const { pills, clearFiltersHref, resetAllHref, isFiltered } =
    buildFilterLinks({
      path: ISSUES_PATH,
      query,
      config: ISSUE_LIST_QUERY_CONFIG,
      resolveLabel: resolveFilterLabel,
      pinnedKeys: [ISSUE_TAB_FILTER_KEY],
    });

  const activeTab = query.filters[ISSUE_TAB_FILTER_KEY][0];
  const emptyCopy = isFiltered
    ? {
        title: t("results.emptyFiltered.title"),
        description: t("results.emptyFiltered.description"),
      }
    : activeTab
      ? {
          title: t("results.emptyTab.title", {
            status: t(`filters.status.${activeTab}`),
          }),
          description: t("results.emptyTab.description"),
        }
      : {
          title: t("results.emptyDefault.title"),
          description: t("results.emptyDefault.description"),
        };

  // Selection is local UI state, intentionally kept out of the URL. Keying
  // the board on the parts of the query that change the visible result set
  // (not `view`, which only changes presentation) forces a clean remount —
  // and a fresh selection — whenever search, filters, sort, or page change.
  const resultSetKey = JSON.stringify({
    search: query.search,
    filters: query.filters,
    sort: query.sort,
    page: query.page,
  });

  return (
    <>
      <ActiveFilters pills={pills} clearHref={clearFiltersHref} />
      {records.length === 0 ? (
        <ListEmptyState
          title={emptyCopy.title}
          description={emptyCopy.description}
          action={
            isFiltered ? (
              <Link
                href={resetAllHref}
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                {t("results.clearAllFilters")}
              </Link>
            ) : undefined
          }
        />
      ) : (
        <IssueBoard
          key={resultSetKey}
          records={records}
          view={query.view}
          now={new Date()}
        />
      )}
    </>
  );
}
