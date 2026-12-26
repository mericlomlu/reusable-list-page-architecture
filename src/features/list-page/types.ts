export type ViewMode = "list" | "grid";

export interface SortOption<TSortKey extends string> {
  readonly value: TSortKey;
  readonly label: string;
}

export interface FilterOption {
  readonly value: string;
  readonly label: string;
}

export interface ActiveFilterPill {
  readonly key: string;
  /** The filter's name ("Priority"). When set, the chip reads "Key: Value". */
  readonly keyLabel?: string;
  readonly label: string;
  readonly href: string;
}

export interface ListTab {
  readonly key: string;
  readonly label: string;
  readonly href: string;
  readonly isCurrent: boolean;
  /** Optional record count, shown mono after the label. */
  readonly count?: number;
}

export type FilterValues<TFilterKey extends string> = Readonly<
  Record<TFilterKey, readonly string[]>
>;

export interface ListQueryConfig<
  TSortKey extends string,
  TFilterKey extends string,
> {
  readonly defaultSort: TSortKey;
  readonly sortValues: readonly TSortKey[];
  readonly defaultView: ViewMode;
  readonly filterKeys: readonly TFilterKey[];
  /**
   * Allowed URL values per filter key. Unknown values are dropped while
   * parsing, so a hand-edited or stale URL can't produce phantom filters.
   */
  readonly filterValues: Readonly<Record<TFilterKey, readonly string[]>>;
  /** Filter keys that hold at most one value; extra URL values are dropped. */
  readonly singleValueFilterKeys?: readonly TFilterKey[];
  readonly pageSize: number;
}

export interface ParsedListQuery<
  TSortKey extends string,
  TFilterKey extends string,
> {
  readonly search: string;
  readonly filters: FilterValues<TFilterKey>;
  readonly sort: TSortKey;
  readonly view: ViewMode;
  readonly page: number;
}

/**
 * How a list-view row lays out its cells. Each cell names its grid area;
 * the row uses `areas`/`columns` when its container is wide enough and
 * `compactAreas`/`compactColumns` below that, so narrow screens stack the
 * same cells instead of clipping them in a horizontal scroller.
 */
export interface ListRowLayout {
  /** Grid-area rows for wide containers, e.g. `["name status updated"]`. */
  readonly areas: readonly string[];
  readonly columns: string;
  /** Grid-area rows for narrow containers. Must use the same area names. */
  readonly compactAreas: readonly string[];
  readonly compactColumns: string;
}

export interface PaginatedResult<TItem> {
  readonly records: readonly TItem[];
  readonly total: number;
  /** The page actually served, clamped to the last valid page. */
  readonly page: number;
}
