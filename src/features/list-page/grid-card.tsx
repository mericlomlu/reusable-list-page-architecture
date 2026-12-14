import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GridCardProps {
  /** Mono kicker: a path, an ID or a package type. */
  eyebrow?: ReactNode;
  /** Top-right slot: a compact status glyph or a selection checkbox. */
  status?: ReactNode;
  title: ReactNode;
  /** Set when the title is a raw value (a package name) rather than prose. */
  monoTitle?: boolean;
  description?: ReactNode;
  /** Extra content between the description and the footer. */
  children?: ReactNode;
  /** Tags on the left, a mono value on the right. */
  footer?: ReactNode;
  selected?: boolean;
}

/**
 * The Datum grid-view record (`view=grid`): `card` ground, hairline border,
 * 6px radius. Hover raises the border to `input`; selection adds the
 * `accent` ground and a `primary` border. Renders an `<li>`.
 */
export function GridCard({
  eyebrow,
  status,
  title,
  monoTitle = false,
  description,
  children,
  footer,
  selected = false,
}: GridCardProps) {
  return (
    <li
      data-selected={selected || undefined}
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-card px-4 pt-3 pb-4 transition-colors duration-80 ease-in-out hover:border-input data-[selected=true]:border-primary data-[selected=true]:bg-accent"
    >
      {eyebrow || status ? (
        <div className="flex min-h-5 items-center justify-between gap-2">
          <p className="min-w-0 truncate font-mono text-[11px] leading-4 text-muted-foreground">
            {eyebrow}
          </p>
          {status ? <div className="flex shrink-0">{status}</div> : null}
        </div>
      ) : null}
      <p
        className={cn(
          "text-record-title font-semibold [overflow-wrap:anywhere] text-foreground",
          monoTitle && "font-mono",
        )}
      >
        {title}
      </p>
      {description ? (
        <p className="line-clamp-2 text-body-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {children}
      {footer ? (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
          {footer}
        </div>
      ) : null}
    </li>
  );
}
