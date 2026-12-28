"use client";

import type { ReactNode } from "react";
import { RefreshIcon } from "@/components/icons/list-icons";
import { Button } from "@/components/ui/button";
import { ListPageShell } from "@/features/list-page/list-page-shell";
import { ListErrorState } from "@/features/list-page/list-states";
import { useDemoErrorRecovery } from "@/features/list-page/use-demo-error-recovery";

/** What Next.js passes to an `error.tsx`. */
export interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
  retry: () => void;
}

interface ListPageErrorProps
  extends Pick<ErrorBoundaryProps, "reset" | "retry"> {
  eyebrow: string;
  title: string;
  description: string;
  tabs?: ReactNode;
  errorTitle: string;
  errorDescription: string;
  retryLabel: string;
}

/** The body of a list page's `error.tsx`: the failed list in its own page. */
export function ListPageError({
  reset,
  retry,
  eyebrow,
  title,
  description,
  tabs,
  errorTitle,
  errorDescription,
  retryLabel,
}: ListPageErrorProps) {
  const { handleRetry } = useDemoErrorRecovery({ reset, retry });

  return (
    <ListPageShell
      eyebrow={eyebrow}
      title={title}
      description={description}
      tabs={tabs}
      toolbar={<div aria-hidden="true" className="h-9" />}
    >
      <ListErrorState
        title={errorTitle}
        description={errorDescription}
        action={
          <Button variant="outline" onClick={handleRetry}>
            <RefreshIcon aria-hidden="true" />
            {retryLabel}
          </Button>
        }
      />
    </ListPageShell>
  );
}
