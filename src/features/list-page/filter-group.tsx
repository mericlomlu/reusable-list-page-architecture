"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { FilterIcon } from "@/components/icons/list-icons";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

interface FilterGroupProps {
  /** The page's SearchField. */
  search: ReactNode;
  /** Applied filter values, shown on the compact "Filters · n" trigger. */
  activeCount: number;
  /** The page's filter controls, rendered unchanged in both layouts. */
  children: ReactNode;
  /** The SortMenu: at the row's end on wide screens, in the sheet below sm. */
  sort: ReactNode;
  /** The ViewSwitcher, always last. */
  view: ReactNode;
}

/**
 * The list toolbar shell. Order is fixed on every page: search, filters,
 * sort, view. From `sm` up it is one wrapping row (it wraps rather than
 * scrolls, so Turkish labels never clip). Below `sm` the search takes its
 * own row, then a "Filters · n" button that opens a bottom sheet holding
 * the filters and sort, and the icon-only view switch. Controls apply
 * through the URL immediately — the sheet is layout, not a staged form.
 */
export function FilterGroup({
  search,
  activeCount,
  children,
  sort,
  view,
}: FilterGroupProps) {
  const t = useTranslations("listPage.filterGroup");

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <div className="basis-full sm:max-w-[320px] sm:min-w-[180px] sm:flex-[1_1_220px]">
        {search}
      </div>
      <div className="hidden sm:contents">{children}</div>
      <Sheet>
        <SheetTrigger
          render={
            <Button
              variant="outline"
              className="gap-1.5 pr-3 pl-2.5 text-label font-medium sm:hidden"
            />
          }
        >
          <FilterIcon aria-hidden="true" className="size-3.5" />
          {activeCount > 0
            ? t("triggerWithCount", { count: activeCount })
            : t("trigger")}
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] gap-0 p-0 sm:hidden"
          closeLabel={t("close")}
        >
          <SheetHeader className="border-b border-border">
            <SheetTitle>{t("title")}</SheetTitle>
          </SheetHeader>
          <div className="flex min-h-0 flex-col gap-2 overflow-y-auto p-4 *:h-11 *:w-full *:justify-start">
            {children}
          </div>
          <div className="flex flex-col gap-2 border-t border-border px-4 pt-3 pb-4">
            <p className="font-mono text-eyebrow text-muted-foreground uppercase">
              {t("sortHeading")}
            </p>
            <div className="*:h-11 *:w-full *:justify-start">{sort}</div>
          </div>
          <SheetFooter className="border-t border-border pb-[max(1rem,env(safe-area-inset-bottom))]">
            <SheetClose render={<Button className="h-11 w-full" />}>
              {t("done")}
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <div className="flex-1" />
      <div className="hidden sm:contents">{sort}</div>
      {view}
    </div>
  );
}
