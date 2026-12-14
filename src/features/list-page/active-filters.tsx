import { useTranslations } from "next-intl";
import { CloseIcon } from "@/components/icons/nav-icons";
import type { ActiveFilterPill } from "@/features/list-page/types";
import { Link } from "@/i18n/navigation";

interface ActiveFiltersProps {
  pills: readonly ActiveFilterPill[];
  clearHref: string;
}

/**
 * One chip per applied filter value, so what is applied reads in words as
 * well as in the URL. Hidden entirely when nothing is filtered.
 */
export function ActiveFilters({ pills, clearHref }: ActiveFiltersProps) {
  const t = useTranslations("listPage.activeFilters");

  if (pills.length === 0) return null;

  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5">
      {pills.map((pill) => {
        const fullLabel = pill.keyLabel
          ? `${pill.keyLabel}: ${pill.label}`
          : pill.label;
        return (
          <span
            key={pill.key}
            className="inline-flex h-7 max-w-full items-center rounded-sm border border-input bg-card pl-2 text-caption"
          >
            {pill.keyLabel ? (
              <span className="shrink-0 whitespace-nowrap text-muted-foreground">
                {pill.keyLabel}:
              </span>
            ) : null}
            <span
              className={
                pill.keyLabel
                  ? "ml-1 min-w-0 truncate font-medium text-foreground"
                  : "min-w-0 truncate font-medium text-foreground"
              }
            >
              {pill.label}
            </span>
            <Link
              href={pill.href}
              scroll={false}
              className="ml-1 inline-flex h-full w-6 shrink-0 items-center justify-center rounded-r-sm border-l border-border text-muted-foreground transition-colors duration-[80ms] hover:bg-muted hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
            >
              <CloseIcon aria-hidden="true" className="size-3" />
              <span className="sr-only">
                {t("removeFilter", { label: fullLabel })}
              </span>
            </Link>
          </span>
        );
      })}
      <Link
        href={clearHref}
        scroll={false}
        className="ml-1 rounded-xs text-caption text-primary-text underline decoration-1 underline-offset-3 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {t("clearAll")}
      </Link>
    </div>
  );
}
