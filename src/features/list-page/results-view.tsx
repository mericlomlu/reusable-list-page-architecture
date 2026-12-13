import { type CSSProperties, Fragment, type ReactNode } from "react";
import type { ListRowLayout, ViewMode } from "@/features/list-page/types";

/**
 * Shared by {@link ResultsView}'s grid branch and any consumer that renders
 * its own grid `<ul>` instead of going through `ResultsView` (for example a
 * selectable list that needs a header/props shape `ResultsView` doesn't
 * support), so the two layouts can't silently drift apart.
 */
export const RESULTS_GRID_CLASS_NAME =
  "grid list-none grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

/**
 * Container for list-view rows. `@container` lets each row pick its wide or
 * compact layout from the space the list actually has (the sidebar eats
 * into it on tablets), not from the viewport width. `relative` keeps the
 * rows' absolutely positioned sr-only text inside the container.
 */
export const LIST_CONTAINER_CLASS_NAME =
  "@container relative overflow-hidden rounded-lg border border-border bg-card";

/**
 * Row chrome plus the grid wiring for {@link ListRowLayout}. Pair it with
 * {@link listRowStyle}; each cell sets its own `[grid-area:<name>]`.
 */
export const LIST_ROW_CLASS_NAME =
  "relative grid min-h-10 items-center gap-x-3 gap-y-0.5 border-t border-border bg-card px-3 py-2 transition-colors duration-80 ease-in-out first:border-t-0 hover:bg-muted/55 data-[selected=true]:bg-accent [grid-template-areas:var(--row-compact-areas)] [grid-template-columns:var(--row-compact-columns)] @3xl:[grid-template-areas:var(--row-areas)] @3xl:[grid-template-columns:var(--row-columns)]";

/**
 * The Datum ListRow shape every example shares: a leading glyph or
 * checkbox, a title over a meta line, and trailing status or values. Cells
 * use the `leading`, `title`, `meta` and `trailing` grid areas.
 */
export const RECORD_ROW_LAYOUT: ListRowLayout = {
  areas: ["leading title trailing", "leading meta trailing"],
  columns: "auto minmax(0,1fr) auto",
  compactAreas: ["leading title trailing", "leading meta trailing"],
  compactColumns: "auto minmax(0,1fr) auto",
};

/** Grid-area classes for {@link RECORD_ROW_LAYOUT} cells. */
export const ROW_CELL = {
  leading: "flex items-center self-center [grid-area:leading]",
  title: "min-w-0 [grid-area:title]",
  meta: "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground [grid-area:meta]",
  trailing:
    "flex items-center justify-end gap-3 self-center [grid-area:trailing]",
} as const;

const toAreaValue = (rows: readonly string[]) =>
  rows.map((row) => `"${row}"`).join(" ");

export function listRowStyle(layout: ListRowLayout): CSSProperties {
  return {
    "--row-areas": toAreaValue(layout.areas),
    "--row-columns": layout.columns,
    "--row-compact-areas": toAreaValue(layout.compactAreas),
    "--row-compact-columns": layout.compactColumns,
  } as CSSProperties;
}

interface ResultsViewProps<TItem> {
  view: ViewMode;
  items: readonly TItem[];
  getItemKey: (item: TItem) => string;
  renderListItem: (item: TItem) => ReactNode;
  renderGridItem: (item: TItem) => ReactNode;
  listAriaLabel: string;
}

export function ResultsView<TItem>({
  view,
  items,
  getItemKey,
  renderListItem,
  renderGridItem,
  listAriaLabel,
}: ResultsViewProps<TItem>) {
  if (view === "grid") {
    return (
      <ul aria-label={listAriaLabel} className={RESULTS_GRID_CLASS_NAME}>
        {items.map((item) => (
          <Fragment key={getItemKey(item)}>{renderGridItem(item)}</Fragment>
        ))}
      </ul>
    );
  }

  return (
    <div className={LIST_CONTAINER_CLASS_NAME}>
      <ul aria-label={listAriaLabel} className="flex list-none flex-col">
        {items.map((item) => (
          <Fragment key={getItemKey(item)}>{renderListItem(item)}</Fragment>
        ))}
      </ul>
    </div>
  );
}
