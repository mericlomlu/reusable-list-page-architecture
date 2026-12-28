import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** The way out of an empty state that search or filters caused. */
export function ClearFiltersLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <Link href={href} className={cn(buttonVariants({ variant: "outline" }))}>
      {label}
    </Link>
  );
}
