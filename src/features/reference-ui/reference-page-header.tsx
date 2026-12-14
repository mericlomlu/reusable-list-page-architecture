import type { ReactNode } from "react";

interface ReferencePageHeaderProps {
  eyebrow: string;
  title: string;
  description: ReactNode;
}

export function ReferencePageHeader({
  eyebrow,
  title,
  description,
}: ReferencePageHeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-1.5">
      <p className="font-mono text-eyebrow text-muted-foreground uppercase">
        {eyebrow}
      </p>
      <h1 className="text-page-title text-foreground">{title}</h1>
      <p className="max-w-[720px] text-body text-muted-foreground">
        {description}
      </p>
    </header>
  );
}
