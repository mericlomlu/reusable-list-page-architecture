"use client";

import { useTranslations } from "next-intl";
import { Suspense, useState } from "react";
import { LogoMark, MenuIcon } from "@/components/icons/nav-icons";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { LocaleToggle } from "@/components/locale-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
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
    <header className="flex items-center gap-2 border-b border-border px-4 py-1.5 sm:px-6 lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="-ml-2.5 size-11"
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
          <div className="mx-3 mb-[calc(--spacing(3)+env(safe-area-inset-bottom))] shrink-0 border-t border-border pt-3">
            <ThemeToggle className="w-full *:h-11" />
          </div>
        </SheetContent>
      </Sheet>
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
      {/* The toggles stay one tap away; theme joins from 640px, where it
          fits beside the wordmark, and also lives in the sheet's foot. */}
      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle className="hidden w-25 sm:flex" />
        <Suspense fallback={<div className="w-17" />}>
          <LocaleToggle className="w-17" />
        </Suspense>
      </div>
    </header>
  );
}
