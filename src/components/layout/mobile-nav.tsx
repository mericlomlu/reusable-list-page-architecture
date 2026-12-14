"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { LogoMark, MenuIcon } from "@/components/icons/nav-icons";
import { SidebarFoot, SidebarNav } from "@/components/layout/sidebar-nav";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Link } from "@/i18n/navigation";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const t = useTranslations("common");

  return (
    <header className="flex items-center justify-between border-b border-border px-4 py-3 md:hidden">
      <Link
        href="/"
        className="flex items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
        onClick={() => setOpen(false)}
      >
        <LogoMark className="size-5 shrink-0 text-foreground" />
        <span className="font-mono text-wordmark text-foreground">
          list/arch
        </span>
      </Link>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <Button
              variant="outline"
              size="icon"
              className="size-11"
              aria-label={t("openNavigation")}
            />
          }
        >
          <MenuIcon aria-hidden="true" className="size-4" />
        </SheetTrigger>
        <SheetContent
          side="left"
          className="w-72 gap-0 p-0"
          closeLabel={t("sheetClose")}
        >
          <SheetHeader className="border-b border-border">
            <SheetTitle>{t("navigationTitle")}</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overscroll-contain overflow-y-auto p-3">
            <SidebarNav onNavigate={() => setOpen(false)} />
          </div>
          <SidebarFoot className="mx-3 mb-[calc(--spacing(3)+env(safe-area-inset-bottom))]" />
        </SheetContent>
      </Sheet>
    </header>
  );
}
