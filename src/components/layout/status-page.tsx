import type { ReactNode } from "react";
import { PageContainer } from "@/components/layout/page-container";

interface StatusPageProps {
  eyebrow: string;
  title: string;
  description: string;
  /** Technical detail shown mono (e.g. an error reference). */
  code?: string;
  actions: ReactNode;
}

/** A whole page that replaces the requested one: not found or failed. */
export function StatusPage({
  eyebrow,
  title,
  description,
  code,
  actions,
}: StatusPageProps) {
  return (
    <PageContainer>
      <p className="mb-2 font-mono text-eyebrow text-muted-foreground uppercase">
        {eyebrow}
      </p>
      <h1 className="text-page-title text-foreground">{title}</h1>
      <p className="mt-2 max-w-[60ch] text-body text-muted-foreground">
        {description}
      </p>
      {code ? (
        <p className="mt-4 font-mono text-meta text-muted-foreground [overflow-wrap:anywhere]">
          {code}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-2">{actions}</div>
    </PageContainer>
  );
}
