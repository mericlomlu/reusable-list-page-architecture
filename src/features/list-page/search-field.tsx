"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { SearchIcon } from "@/components/icons/list-icons";
import { CloseIcon } from "@/components/icons/nav-icons";
import { Input } from "@/components/ui/input";
import { MAX_SEARCH_LENGTH } from "@/features/list-page/query-state";
import { cn } from "@/lib/utils";

interface SearchFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  debounceMs?: number;
  className?: string;
}

function isEditableTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest("input, textarea, select, [role='textbox']") !== null)
  );
}

/**
 * The toolbar's text input. Writes `search` on a debounce; `/` focuses it from
 * anywhere on the page. Shows the `/` hint while empty and a clear button
 * once it has a value.
 */
export function SearchField({
  label,
  placeholder,
  value,
  onChange,
  debounceMs = 300,
  className,
}: SearchFieldProps) {
  const t = useTranslations("listPage.searchField");
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Searches sent but not yet back as `value`, oldest first.
  const sentRef = useRef<string[]>([]);

  // A `value` this field sent must not replace text typed since then. Any
  // other change came from outside, such as back or a cleared filter.
  useEffect(() => {
    const index = sentRef.current.lastIndexOf(value);
    sentRef.current = index === -1 ? [] : sentRef.current.slice(index + 1);
    if (index === -1) setDraft(value);
  }, [value]);

  const send = useCallback(
    (search: string) => {
      sentRef.current = search === value ? [] : [...sentRef.current, search];
      onChangeRef.current(search);
    },
    [value],
  );

  useEffect(() => {
    const search = draft.trim();
    if (search === value) return;
    const timeout = setTimeout(() => send(search), debounceMs);
    return () => clearTimeout(timeout);
  }, [draft, value, debounceMs, send]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isEditableTarget(event.target)
      ) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  function clear() {
    setDraft("");
    send("");
    inputRef.current?.focus();
  }

  return (
    <div
      className={cn(
        "flex h-8 w-full items-center gap-2 rounded-md border border-input bg-card pr-1 pl-2.5 transition-colors duration-[80ms] hover:border-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
        className,
      )}
    >
      <SearchIcon
        aria-hidden="true"
        className="size-3.5 shrink-0 text-muted-foreground"
      />
      {/* md:text-body repeats text-body's value; it exists only to out-rank Input's own md:text-sm default in tailwind-merge, not because the size changes at md. */}
      <Input
        ref={inputRef}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        maxLength={MAX_SEARCH_LENGTH}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className="h-auto min-w-0 flex-1 rounded-none border-none bg-transparent p-0 text-body shadow-none outline-none hover:border-none focus-visible:outline-none focus-visible:ring-0 md:text-body [&::-webkit-search-cancel-button]:hidden"
      />
      {draft.length > 0 ? (
        <button
          type="button"
          onClick={clear}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <CloseIcon aria-hidden="true" className="size-3" />
          <span className="sr-only">{t("clear")}</span>
        </button>
      ) : (
        <span
          aria-hidden="true"
          className="mr-1 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-xs border border-input bg-background px-1 font-mono text-meta text-muted-foreground max-sm:hidden"
        >
          /
        </span>
      )}
    </div>
  );
}
