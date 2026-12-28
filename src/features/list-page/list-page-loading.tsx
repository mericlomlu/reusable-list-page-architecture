import type { ReactNode } from "react";
import { LoadingOverlay } from "@/features/full-page-states/loading-overlay";
import { ListPageShell } from "@/features/list-page/list-page-shell";
import {
  ListSkeleton,
  type ListSkeletonShape,
} from "@/features/list-page/list-states";

interface ListPageLoadingProps {
  eyebrow: string;
  title: string;
  description: string;
  /** What is loading, e.g. "Loading issues". */
  label: string;
  tabs?: ReactNode;
  /** The shape of the page's own rows. */
  skeleton: ListSkeletonShape;
}

/** The body of a list page's `loading.tsx`: its skeleton under the overlay. */
export function ListPageLoading({
  eyebrow,
  title,
  description,
  label,
  tabs,
  skeleton,
}: ListPageLoadingProps) {
  return (
    <ListPageShell
      eyebrow={eyebrow}
      title={title}
      description={description}
      tabs={tabs}
      toolbar={
        <div
          aria-hidden="true"
          className="h-9 w-full rounded-md bg-muted motion-safe:animate-pulse"
        />
      }
    >
      <ListSkeleton {...skeleton} label={label} />
      <LoadingOverlay label={label} />
    </ListPageShell>
  );
}
