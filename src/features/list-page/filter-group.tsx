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
  /** Applied filter values, shown on the mobile trigger. */
  activeCount: number;
  /** The feature's filter controls, rendered unchanged in both layouts. */
  children: ReactNode;
}

/**
 * Inline filter controls from the `sm` breakpoint up; below it, a single
 * "Filters" button that opens the same controls in a bottom sheet, so the
 * toolbar stays one or two rows on phones. Controls still apply through the
 * URL immediately — the sheet is layout, not a staged form — so it needs no
 * apply/reset logic of its own.
 */
export function FilterGroup({ activeCount, children }: FilterGroupProps) {
  const t = useTranslations("listPage.filterGroup");

  return (
    <>
      <div className="hidden sm:contents">{children}</div>
      <Sheet>
        <SheetTrigger
          render={
            <Button
              variant="outline"
              className="font-normal text-foreground sm:hidden"
            />
          }
        >
          <FilterIcon className="size-3.5 text-muted-foreground" />
          {activeCount > 0
            ? t("triggerWithCount", { count: activeCount })
            : t("trigger")}
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] gap-0 rounded-t-xl p-0 sm:hidden"
          closeLabel={t("close")}
        >
          <SheetHeader className="border-b border-border">
            <SheetTitle>{t("title")}</SheetTitle>
          </SheetHeader>
          <div className="flex min-h-0 flex-col gap-2.5 overflow-y-auto p-4 *:w-full *:justify-between">
            {children}
          </div>
          <SheetFooter className="border-t border-border pb-[max(1rem,env(safe-area-inset-bottom))]">
            <SheetClose render={<Button size="lg" />}>{t("done")}</SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
