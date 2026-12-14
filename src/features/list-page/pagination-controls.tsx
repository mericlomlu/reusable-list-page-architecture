import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MoreHorizontalIcon,
} from "@/components/icons/list-icons";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

interface PaginationControlsProps {
  page: number;
  pageSize: number;
  total: number;
  buildHref: (page: number) => string;
  itemLabel: string;
}

function getPageNumbers(
  page: number,
  pageCount: number,
): (number | "ellipsis")[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const pages = new Set<number>([1, pageCount, page]);
  if (page > 1) pages.add(page - 1);
  if (page < pageCount) pages.add(page + 1);

  const sorted = [...pages].sort((a, b) => a - b);
  const withEllipses: (number | "ellipsis")[] = [];
  for (let index = 0; index < sorted.length; index += 1) {
    const current = sorted[index];
    withEllipses.push(current);
    const next = sorted[index + 1];
    if (next !== undefined && next - current > 1) {
      withEllipses.push("ellipsis");
    }
  }
  return withEllipses;
}

export function PaginationControls({
  page,
  pageSize,
  total,
  buildHref,
  itemLabel,
}: PaginationControlsProps) {
  const t = useTranslations("listPage.pagination");
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(total, page * pageSize);
  const pageNumbers = getPageNumbers(page, pageCount);
  const isEmpty = total === 0;

  // With no results the empty state already explains what happened, so the
  // range text and page links go. The live region stays mounted (visually
  // hidden) so filtering down to zero results is still announced.
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p
        aria-live="polite"
        className={cn(
          "text-meta text-muted-foreground tabular-nums",
          isEmpty && "sr-only",
        )}
      >
        {isEmpty
          ? t("noItems", { itemLabel })
          : t("showingRange", { rangeStart, rangeEnd, total, itemLabel })}
      </p>
      {isEmpty ? null : (
        <nav aria-label={t("ariaLabel")} className="flex items-center gap-0.5">
          <PageLink
            href={buildHref(Math.max(1, page - 1))}
            disabled={page <= 1}
            label={t("previousPage")}
          >
            <ChevronLeftIcon aria-hidden="true" className="size-3.5" />
          </PageLink>
          {pageNumbers.map((entry, index) =>
            entry === "ellipsis" ? (
              <span
                key={`ellipsis-${pageNumbers[index - 1]}`}
                aria-hidden="true"
                className="flex size-7 items-center justify-center text-muted-foreground"
              >
                <MoreHorizontalIcon className="size-3.5" />
              </span>
            ) : (
              <PageLink
                key={entry}
                href={buildHref(entry)}
                isCurrent={entry === page}
                label={t("page", { page: entry })}
              >
                {entry}
              </PageLink>
            ),
          )}
          <PageLink
            href={buildHref(Math.min(pageCount, page + 1))}
            disabled={page >= pageCount}
            label={t("nextPage")}
          >
            <ChevronRightIcon aria-hidden="true" className="size-3.5" />
          </PageLink>
        </nav>
      )}
    </div>
  );
}

interface PageLinkProps {
  href: string;
  label: string;
  disabled?: boolean;
  isCurrent?: boolean;
  children: ReactNode;
}

function PageLink({
  href,
  label,
  disabled,
  isCurrent,
  children,
}: PageLinkProps) {
  const className = cn(
    "inline-flex size-7 min-w-7 items-center justify-center rounded-md font-mono text-meta tabular-nums transition-colors duration-[80ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    isCurrent
      ? "bg-foreground text-background"
      : "text-foreground hover:bg-muted",
    disabled && "cursor-not-allowed text-muted-foreground hover:bg-transparent",
  );

  // Disabled ends stay in place (aria-disabled, not removed) so the row
  // never jumps. The button has no action, so activating it does nothing.
  if (disabled) {
    return (
      <button
        type="button"
        aria-disabled="true"
        aria-label={label}
        className={className}
      >
        {children}
      </button>
    );
  }

  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={isCurrent ? "page" : undefined}
      scroll={false}
      className={className}
    >
      {children}
    </Link>
  );
}
