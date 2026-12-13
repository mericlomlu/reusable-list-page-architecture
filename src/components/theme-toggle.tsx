"use client";

import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { MonitorIcon, MoonIcon, SunIcon } from "@/components/icons/nav-icons";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

const THEME_OPTIONS = [
  { value: "light", icon: SunIcon },
  { value: "dark", icon: MoonIcon },
  { value: "system", icon: MonitorIcon },
] as const;

interface ThemeToggleProps {
  className?: string;
  /** Icon-only segments; the tooltip and accessible name carry the word. */
  iconOnly?: boolean;
}

export function ThemeToggle({ className, iconOnly = true }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const t = useTranslations("themeToggle");

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeTheme = mounted ? (theme ?? "system") : undefined;

  return (
    <ToggleGroup
      aria-label={t("ariaLabel")}
      value={activeTheme ? [activeTheme] : []}
      onValueChange={(value) => {
        const [next] = value;
        if (next) {
          setTheme(next);
        }
      }}
      spacing={0}
      className={cn("gap-0", className)}
    >
      {THEME_OPTIONS.map(({ value, icon: Icon }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          aria-label={iconOnly ? t(value) : undefined}
          title={iconOnly ? t(value) : undefined}
          className="h-6.5 flex-1 rounded-sm px-0 group-data-[spacing=0]/toggle-group:rounded-sm group-data-[spacing=0]/toggle-group:px-0"
        >
          <Icon aria-hidden="true" className="size-3.5" />
          {iconOnly ? null : t(value)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
