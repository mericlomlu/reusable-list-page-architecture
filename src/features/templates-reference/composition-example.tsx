import { useTranslations } from "next-intl";
import { CodeFigure } from "@/features/reference-ui/code-figure";

const PAGE_EXAMPLE = `export default async function WidgetsPage(
  props: PageProps<"/[locale]/examples/widgets">,
) {
  const { locale } = await props.params;
  setRequestLocale(locale);

  const searchParams = toSearchParams(await props.searchParams);
  const demoState = parseDemoState(searchParams);
  const query = parseListQuery<WidgetSortKey, WidgetFilterKey>(
    searchParams,
    WIDGET_LIST_QUERY_CONFIG,
  );
  const { records, total, page } = await queryWidgets(query, demoState);

  const buildHref = (target: number) =>
    buildListHref(
      "/examples/widgets",
      { ...query, page: target },
      WIDGET_LIST_QUERY_CONFIG,
    );

  if (page !== query.page) {
    redirect({ href: buildHref(page), locale });
  }

  return (
    <ListPageShell
      title="Widgets"
      toolbar={<WidgetsToolbar />}
      pagination={
        <PaginationControls
          page={page}
          pageSize={WIDGET_LIST_QUERY_CONFIG.pageSize}
          total={total}
          buildHref={buildHref}
          itemLabel="widgets"
        />
      }
    >
      <ResultsView
        view={query.view}
        items={records}
        getItemKey={(record) => record.id}
        renderListItem={(record) => <WidgetListRow record={record} />}
        renderGridItem={(record) => <WidgetGridCard record={record} />}
        listAriaLabel="Widgets"
      />
    </ListPageShell>
  );
}`;

const TOOLBAR_EXAMPLE = `"use client";

export function WidgetsToolbar() {
  const { query, setSearch, setSort, setView, setSingleFilter } =
    useListQueryState<WidgetSortKey, WidgetFilterKey>(
      WIDGET_LIST_QUERY_CONFIG,
    );

  return (
    <FilterGroup
      activeCount={Object.values(query.filters).flat().length}
      search={
        <SearchField
          label="Search widgets"
          placeholder="Search widgets…"
          value={query.search}
          onChange={setSearch}
        />
      }
      sort={
        <SortMenu
          options={SORT_OPTIONS}
          value={query.sort}
          onChange={setSort}
        />
      }
      view={<ViewSwitcher value={query.view} onChange={setView} />}
    >
      <SingleSelectFilter
        label="Status"
        options={STATUS_OPTIONS}
        value={query.filters.status[0]}
        onChange={(value) => setSingleFilter("status", value)}
      />
    </FilterGroup>
  );
}`;

export function CompositionExample() {
  const t = useTranslations("reference.templates.composition");

  return (
    <section aria-labelledby="composition-heading" className="mt-10">
      <h2
        id="composition-heading"
        className="text-lg font-bold text-foreground"
      >
        {t("heading")}
      </h2>
      <p className="mt-1.5 max-w-2xl text-body-sm text-muted-foreground">
        {t("description")}
      </p>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <CodeFigure caption={t("pageCaption")} code={PAGE_EXAMPLE} />
        <CodeFigure caption={t("toolbarCaption")} code={TOOLBAR_EXAMPLE} />
      </div>
    </section>
  );
}
