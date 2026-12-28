import type { ReactNode } from "react";
import { PageContainer } from "@/components/layout/page-container";

interface StatusPageProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}

/** A whole page that replaces the requested one: not found or failed. */
export function StatusPage({
  eyebrow,
  title,
  description,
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
        {children}
      </div>
    </PageContainer>
  );
}
