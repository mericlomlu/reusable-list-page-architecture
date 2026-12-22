"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { LocaleToggle } from "@/components/locale-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { isNavItemActive, navigationConfig } from "@/config/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  onNavigate?: () => void;
}

// Below lg this nav only appears in the touch drawer, so rows are 44px there.
export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const tCommon = useTranslations("common");

  return (
    <div className="flex flex-col gap-4">
      {navigationConfig.map((group) => {
        const groupLabel = group.labelKey ? t(group.labelKey) : undefined;
        return (
          <div key={group.id} className="flex flex-col gap-px">
            {groupLabel ? (
              <div className="px-2 py-1 font-mono text-eyebrow text-muted-foreground uppercase">
                {groupLabel}
              </div>
            ) : null}
            <nav
              aria-label={groupLabel ?? tCommon("primaryNav")}
              className="flex flex-col gap-px"
            >
              {group.items.map((item) => {
                const active = isNavItemActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={onNavigate}
                    className={cn(
                      "flex min-h-11 items-center gap-2 rounded-sm px-2 text-label text-sidebar-foreground transition-colors duration-120 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sidebar-ring lg:min-h-8",
                      active &&
                        "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent",
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "size-4 shrink-0",
                        active
                          ? "text-sidebar-accent-foreground"
                          : "text-muted-foreground",
                      )}
                    />
                    <span className="min-w-0">{t(item.labelKey)}</span>
                    {item.index ? (
                      <span
                        aria-hidden="true"
                        className="ml-auto font-mono text-eyebrow tracking-normal text-muted-foreground"
                      >
                        {item.index}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Desktop sidebar foot: ThemeToggle and LocaleToggle share one row and fill it.
 * Theme takes three parts and locale two, so all five segments match.
 */
export function SidebarFoot() {
  return (
    <div className="flex shrink-0 items-center gap-2 border-t border-sidebar-border pt-3">
      <ThemeToggle className="min-w-0 flex-[3_1_0]" />
      <Suspense fallback={<div className="min-w-0 flex-[2_1_0]" />}>
        <LocaleToggle className="min-w-0 flex-[2_1_0]" />
      </Suspense>
    </div>
  );
}
