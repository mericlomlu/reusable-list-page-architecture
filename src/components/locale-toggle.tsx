"use client";

import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export function LocaleToggle({ className }: { className?: string }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations("common.localeToggle");

  return (
    <ToggleGroup
      aria-label={t("label")}
      value={[locale]}
      onValueChange={(value) => {
        const [next] = value;
        if (next && next !== locale) {
          const query = searchParams.toString();
          router.replace(
            {
              pathname,
              query: query ? Object.fromEntries(searchParams) : undefined,
            },
            { locale: next },
          );
        }
      }}
      spacing={0}
      className={cn("gap-0", className)}
    >
      {routing.locales.map((code) => (
        <ToggleGroupItem
          key={code}
          value={code}
          className="h-6.5 flex-1 rounded-sm px-0 font-mono uppercase group-data-[spacing=0]/toggle-group:rounded-sm group-data-[spacing=0]/toggle-group:px-0"
        >
          {code}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
