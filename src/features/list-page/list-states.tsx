import type { CSSProperties, ReactNode } from "react";
import { ErrorIcon, SearchIcon } from "@/components/icons/list-icons";
import {
  LIST_CONTAINER_CLASS_NAME,
  LIST_ROW_CLASS_NAME,
  listRowStyle,
} from "@/features/list-page/results-view";
import type { ListRowLayout } from "@/features/list-page/types";
import { cn } from "@/lib/utils";

const SKELETON_ROW_KEYS = [
  "skeleton-row-a",
  "skeleton-row-b",
  "skeleton-row-c",
  "skeleton-row-d",
  "skeleton-row-e",
  "skeleton-row-f",
  "skeleton-row-g",
  "skeleton-row-h",
] as const;

/**
 * One placeholder bar: `muted` with a soft shimmer. Under reduced motion
 * the shimmer is hidden rather than frozen mid-sweep.
 */
function SkeletonBar({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cn(
        "relative h-2.5 overflow-hidden rounded-xs bg-muted after:absolute after:inset-0 after:bg-linear-to-r after:from-transparent after:via-card/70 after:to-transparent motion-safe:after:animate-skeleton-shimmer motion-reduce:after:hidden",
        className,
      )}
      style={style}
    />
  );
}

const SKELETON_COLUMN_KEYS = [
  "col-a",
  "col-b",
  "col-c",
  "col-d",
  "col-e",
  "col-f",
  "col-g",
  "col-h",
] as const;

export type ListSkeletonShape =
  | {
      /** Responsive list rows: placeholders follow the same wide/compact areas. */
      layout: ListRowLayout;
    }
  | {
      /** Fixed-width table rows that scroll horizontally on narrow screens. */
      gridTemplateColumns: string;
      columnCount: number;
    };

type ListSkeletonProps = {
  rows?: number;
  /** Readable but not announced: LoadingOverlay does that. */
  label: string;
} & ListSkeletonShape;

export function ListSkeleton(props: ListSkeletonProps) {
  const { rows = 6, label } = props;

  if ("layout" in props) {
    // Area names in wide-layout order, so each placeholder lands in the
    // cell its real counterpart will occupy at every container width.
    const areaNames = [
      ...new Set(props.layout.areas.flatMap((row) => row.split(/\s+/))),
    ];
    return (
      <div aria-busy="true" className={LIST_CONTAINER_CLASS_NAME}>
        <span className="sr-only">{label}</span>
        <div className="flex flex-col">
          {SKELETON_ROW_KEYS.slice(0, rows).map((key) => (
            <div
              key={key}
              className={LIST_ROW_CLASS_NAME}
              style={listRowStyle(props.layout)}
            >
              {areaNames.map((area, position) => (
                <SkeletonBar
                  key={`${key}-${area}`}
                  style={{
                    gridArea: area,
                    width: position === 0 ? "70%" : "55%",
                    minWidth: "3rem",
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      aria-busy="true"
      className="relative overflow-x-auto rounded-lg border border-border"
    >
      <span className="sr-only">{label}</span>
      <div className="flex min-w-[640px] flex-col">
        {SKELETON_ROW_KEYS.slice(0, rows).map((key) => (
          <div
            key={key}
            className="grid items-center gap-4 border-t border-border bg-card px-[18px] py-4 first:border-t-0"
            style={{ gridTemplateColumns: props.gridTemplateColumns }}
          >
            {SKELETON_COLUMN_KEYS.slice(0, props.columnCount).map(
              (columnKey, columnPosition) => (
                <SkeletonBar
                  key={`${key}-${columnKey}`}
                  style={{ width: columnPosition === 0 ? "70%" : "55%" }}
                />
              ),
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StateGlyph({
  tone,
  children,
}: {
  tone: "neutral" | "error";
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "mb-1 inline-flex size-10 items-center justify-center rounded-md border bg-background",
        tone === "error"
          ? "border-[color-mix(in_oklab,var(--destructive)_45%,var(--border))] text-destructive"
          : "border-border text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

const STATE_TITLE_CLASS_NAME =
  "text-[16px] leading-[22px] font-semibold text-foreground";
const STATE_DESCRIPTION_CLASS_NAME =
  "max-w-[46ch] text-body-sm text-muted-foreground";
const STATE_CODE_CLASS_NAME =
  "font-mono text-meta text-muted-foreground [overflow-wrap:anywhere]";
const STATE_ACTIONS_CLASS_NAME = "mt-2 flex flex-wrap justify-center gap-2";

interface EmptyStateProps {
  title: string;
  description: string;
  /** Glyph for the cause; defaults to search. */
  icon?: ReactNode;
  /** The query that produced nothing, shown mono (e.g. `?label=docs`). */
  query?: string;
  /** Most specific undo first, then the broader one. */
  action?: ReactNode;
}

/**
 * A dashed placeholder, not an error: states the fact, then the fix.
 */
export function ListEmptyState({
  title,
  description,
  icon,
  query,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-input bg-card px-6 py-12 text-center">
      <StateGlyph tone="neutral">
        {icon ?? <SearchIcon className="size-5" />}
      </StateGlyph>
      <p className={STATE_TITLE_CLASS_NAME}>{title}</p>
      <p className={STATE_DESCRIPTION_CLASS_NAME}>{description}</p>
      {query ? <p className={STATE_CODE_CLASS_NAME}>{query}</p> : null}
      {action ? <div className={STATE_ACTIONS_CLASS_NAME}>{action}</div> : null}
    </div>
  );
}

interface ErrorStateProps {
  title: string;
  description: string;
  /** The failing request, shown mono (e.g. `GET /api/issues · 503`). */
  code?: string;
  action: ReactNode;
}

/**
 * Announced as an alert. Only the border and glyph lean toward
 * `destructive`; the page itself does not turn red.
 */
export function ListErrorState({
  title,
  description,
  code,
  action,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2 rounded-lg border border-[color-mix(in_oklab,var(--destructive)_45%,var(--border))] bg-card px-6 py-12 text-center"
    >
      <StateGlyph tone="error">
        <ErrorIcon className="size-5" />
      </StateGlyph>
      <p className={STATE_TITLE_CLASS_NAME}>{title}</p>
      <p className={STATE_DESCRIPTION_CLASS_NAME}>{description}</p>
      {code ? <p className={STATE_CODE_CLASS_NAME}>{code}</p> : null}
      <div className={STATE_ACTIONS_CLASS_NAME}>{action}</div>
    </div>
  );
}
