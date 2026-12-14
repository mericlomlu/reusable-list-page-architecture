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
 * navigable. The current tab carries aria-current="page".
 */
export function ListTabs({ ariaLabel, tabs }: ListTabsProps) {
  return (
    <nav aria-label={ariaLabel} className="relative overflow-x-auto">
      <ul className="flex min-w-max list-none gap-1 border-b border-border">
        {tabs.map((tab) => (
          <li key={tab.key}>
            <Link
              href={tab.href}
              scroll={false}
              aria-current={tab.isCurrent ? "page" : undefined}
              className={cn(
                "-mb-px inline-flex h-9 items-center border-b-2 px-3 text-body-sm font-medium transition-colors focus-visible:rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                tab.isCurrent
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
