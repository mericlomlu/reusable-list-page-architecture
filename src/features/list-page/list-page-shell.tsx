import { type ReactNode, Suspense } from "react";
import { PageContainer } from "@/components/layout/page-container";
import {
  QueryStrip,
  QueryStripFallback,
} from "@/features/list-page/query-strip";

interface ListPageShellProps {
  eyebrow?: string;
  title: string;
  description?: string;
  /** Optional URL-driven tabs, rendered between the header and toolbar. */
  tabs?: ReactNode;
  toolbar: ReactNode;
  pagination?: ReactNode;
  children: ReactNode;
}

export function ListPageShell({
  eyebrow,
  title,
  description,
  tabs,
  toolbar,
  pagination,
  children,
}: ListPageShellProps) {
  return (
    <PageContainer>
      <header className="mb-7 flex flex-col gap-1.5">
        {eyebrow ? (
          <p className="font-mono text-eyebrow text-muted-foreground uppercase tracking-wide">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-[28px]">
          {title}
        </h1>
        {description ? (
          <p className="max-w-xl text-sm text-muted-foreground">
            {description}
          </p>
        ) : null}
      </header>
      {tabs ? <div className="mb-4">{tabs}</div> : null}
      <div className="mb-3.5">{toolbar}</div>
      {/* useSearchParams needs a Suspense boundary on prerendered routes
          (loading.tsx); the fallback keeps the strip's height reserved. */}
      <div className="mb-3.5">
        <Suspense fallback={<QueryStripFallback />}>
          <QueryStrip />
        </Suspense>
      </div>
      {children}
      {pagination ? <div className="mt-5">{pagination}</div> : null}
    </PageContainer>
  );
}
