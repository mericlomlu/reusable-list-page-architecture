import type { ReactNode } from "react";

interface SectionHeadingProps {
  /** Id for the `<h2>`, referenced by the section's `aria-labelledby`. */
  id: string;
  eyebrow: string;
  title: string;
  description?: ReactNode;
}

/** Datum section heading: mono eyebrow, section title, optional lead. */
export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
}: SectionHeadingProps) {
  return (
    <div className="flex flex-col gap-1">
      <p className="font-mono text-eyebrow text-muted-foreground uppercase">
        {eyebrow}
      </p>
      <h2 id={id} className="text-section-title text-foreground">
        {title}
      </h2>
      {description ? (
        <p className="max-w-3xl text-body-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}
