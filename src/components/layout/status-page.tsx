import type { ReactNode } from "react";
import { PageContainer } from "@/components/layout/page-container";

interface StatusPageProps {
  eyebrow: string;
  title: string;
  description: string;
  /** Technical detail shown mono (e.g. an error reference). */
  code?: string;
  actions?: ReactNode;
  children?: ReactNode;
}

/** A whole page that replaces the requested one: not found or failed. */
export function StatusPage({
  eyebrow,
  title,
  description,
  code,
  actions,
  children,
}: StatusPageProps) {
  return (
    <PageContainer>
      <div className="@container flex flex-col gap-6">
        <header className="max-w-[640px]">
          <p className="mb-2 font-mono text-eyebrow text-muted-foreground uppercase">
            {eyebrow}
          </p>
          <h1 className="text-page-title text-foreground">{title}</h1>
          <p className="mt-2 text-body text-muted-foreground">{description}</p>
        </header>
        {code ? (
          <p className="font-mono text-meta text-muted-foreground [overflow-wrap:anywhere]">
            {code}
          </p>
        ) : null}
        {children}
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </PageContainer>
  );
}
