import type { ListTab } from "@/features/list-page/types";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

interface ListTabsProps {
  ariaLabel: string;
  tabs: readonly ListTab[];
}

/**
 * URL-driven tabs rendered as a navigation landmark of plain links, not an
 * ARIA tablist: each tab is a shareable URL that loads a different result
 * set, so it works without client JavaScript and stays back/forward
 * navigable. The current tab carries aria-current="page". The row scrolls
 * horizontally on narrow screens instead of wrapping.
 */
export function ListTabs({ ariaLabel, tabs }: ListTabsProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className="relative overflow-x-auto [scrollbar-width:none]"
    >
      <ul className="flex min-w-max list-none gap-5 border-b border-border">
        {tabs.map((tab) => (
          <li key={tab.key}>
            <Link
              href={tab.href}
              scroll={false}
              aria-current={tab.isCurrent ? "page" : undefined}
              className={cn(
                "group relative -mb-px inline-flex items-center gap-1.5 whitespace-nowrap pt-2 pb-[9px] text-label font-medium transition-colors duration-[80ms] focus-visible:rounded-xs focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                tab.isCurrent
                  ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
              {tab.count === undefined ? null : (
                <span
                  className={cn(
                    "rounded-xs px-[5px] font-mono text-[11px] leading-4 tabular-nums",
                    tab.isCurrent
                      ? "bg-accent text-primary-text"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {tab.count}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
