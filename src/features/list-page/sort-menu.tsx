"use client";

import { useTranslations } from "next-intl";
import { ChevronDownIcon, SortIcon } from "@/components/icons/list-icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { SortOption } from "@/features/list-page/types";

interface SortMenuProps<TSortKey extends string> {
  options: readonly SortOption<TSortKey>[];
  value: TSortKey;
  onChange: (value: TSortKey) => void;
}

export function SortMenu<TSortKey extends string>({
  options,
  value,
  onChange,
}: SortMenuProps<TSortKey>) {
  const t = useTranslations("listPage.sortMenu");
  const selectedLabel =
    options.find((option) => option.value === value)?.label ?? "";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          // Never the active-filter edge: a sort is always set.
          <Button
            variant="outline"
            className="max-w-full gap-1.5 pr-2 pl-2.5 text-label font-medium text-foreground"
          >
            <SortIcon aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="shrink-0">{t("sortPrefix")}</span>
            <span className="min-w-0 truncate text-primary-text">
              {selectedLabel}
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              className="ml-auto size-3.5 shrink-0 text-muted-foreground"
            />
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(next) => onChange(next as TSortKey)}
        >
          {options.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              closeOnClick
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
