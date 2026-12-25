export interface NamedQuery {
  readonly id: string;
  /** The list-page URL query, parsed by the real `parseListQuery`. */
  readonly url: string;
}

/**
 * Hand-picked cases per domain. Every sort on every page, every filter value
 * and the shared `%`, `_`, empty and overflow cases are generated on top.
 */
export const DOMAIN_QUERIES: Readonly<Record<string, readonly NamedQuery[]>> = {
  components: [
    { id: "search-name-only", url: "search=palette" },
    { id: "search-description-only", url: "search=focus" },
    { id: "search-mixed-case", url: "search=cOmBoBoX" },
    { id: "search-across-columns", url: "search=menu" },
    { id: "search-literal-underscore", url: "search=tab_group" },
    { id: "search-literal-percent", url: "search=tab%25group" },
    { id: "framework-two-values", url: "framework=vue&framework=svelte" },
    {
      id: "framework-two-values-by-status",
      url: "framework=vue&framework=svelte&sort=status",
    },
    {
      id: "framework-all-values-by-status-page-3",
      url: "framework=react&framework=vue&framework=svelte&framework=angular&sort=status&page=3",
    },
    { id: "category-and-status", url: "category=forms&status=stable" },
    {
      id: "all-filters-by-name",
      url: "category=forms&framework=react&framework=vue&status=stable&sort=name",
    },
    {
      id: "search-and-filters-by-status",
      url: "search=select&category=forms&sort=status",
    },
    {
      id: "filters-without-match",
      url: "category=feedback&status=deprecated",
    },
    { id: "filtered-overflow", url: "category=forms&page=9" },
  ],
  issues: [
    { id: "search-title-only", url: "search=filter" },
    { id: "search-number-only-partial", url: "search=20" },
    { id: "search-number-only-suffix", url: "search=86" },
    { id: "search-number-only-full", url: "search=186" },
    { id: "search-mixed-case", url: "search=EmPtY" },
    { id: "search-across-columns", url: "search=1" },
    { id: "search-literal-underscore", url: "search=select_all" },
    { id: "search-literal-percent", url: "search=page%25filter" },
    {
      id: "unassigned-and-closed",
      url: "assignee=unassigned&status=closed",
    },
    {
      id: "assignee-by-created",
      url: "assignee=nora-vance&sort=created",
    },
    { id: "status-and-priority", url: "status=open&priority=high" },
    {
      id: "all-filters",
      url: "status=open&priority=high&label=bug&assignee=priya-shah",
    },
    {
      id: "search-and-filters-by-created",
      url: "search=filter&status=open&sort=created",
    },
    { id: "filters-without-match", url: "status=closed&label=enhancement" },
    { id: "filtered-overflow", url: "label=bug&page=9" },
  ],
  deployments: [
    { id: "search-branch-only", url: "search=chore/" },
    { id: "search-commit-message-only", url: "search=keyboard" },
    { id: "search-mixed-case", url: "search=TaIlWiNd" },
    { id: "search-across-columns", url: "search=pagination" },
    { id: "search-literal-underscore", url: "search=sort_menu" },
    { id: "search-literal-percent", url: "search=sort%25menu" },
    { id: "date-range-24h-page-2", url: "dateRange=24h&page=2" },
    { id: "date-range-24h-oldest", url: "dateRange=24h&sort=oldest" },
    { id: "date-range-7d-oldest", url: "dateRange=7d&sort=oldest" },
    { id: "date-range-30d-oldest", url: "dateRange=30d&sort=oldest" },
    {
      id: "date-range-24h-boundary-branch",
      url: "dateRange=24h&branch=fix/sort-menu",
    },
    {
      id: "date-range-7d-boundary-branch",
      url: "dateRange=7d&branch=fix/sort-menu",
    },
    {
      id: "status-and-environment",
      url: "status=ready&environment=production",
    },
    {
      id: "all-filters",
      url: "status=ready&environment=production&branch=main&dateRange=7d",
    },
    {
      id: "search-and-filters-oldest",
      url: "search=filter&environment=preview&sort=oldest",
    },
    {
      id: "filters-without-match",
      url: "status=queued&environment=preview",
    },
    { id: "filtered-overflow", url: "status=ready&page=9" },
  ],
  packages: [
    { id: "search-name-only", url: "search=@types" },
    { id: "search-description-only", url: "search=codebase" },
    { id: "search-mixed-case", url: "search=ShAdCn" },
    { id: "search-across-columns", url: "search=react" },
    { id: "search-literal-underscore", url: "search=react_dom" },
    { id: "search-literal-percent", url: "search=react%25dom" },
    {
      id: "all-filters",
      url: "dependencyType=devDependency&updateStatus=outdated",
    },
    {
      id: "dependency-type-by-update-status",
      url: "dependencyType=dependency&sort=updateStatus",
    },
    {
      id: "search-and-filters-by-name",
      url: "search=react&dependencyType=dependency&sort=name",
    },
    {
      id: "search-and-filters-without-match",
      url: "search=codebase&dependencyType=dependency",
    },
    { id: "filtered-overflow", url: "updateStatus=up-to-date&page=9" },
  ],
};
