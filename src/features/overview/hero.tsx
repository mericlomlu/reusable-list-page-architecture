import { useTranslations } from "next-intl";
import { ChevronRightIcon } from "@/components/icons/list-icons";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { SITE_NAME } from "@/lib/site-config";
import { cn } from "@/lib/utils";

export function Hero() {
  const t = useTranslations("overview.hero");

  return (
    <header className="flex flex-col gap-4 lg:pt-10">
      {/* The product name stays English, so it uppercases with English rules. */}
      <p
        lang="en"
        className="font-mono text-eyebrow text-muted-foreground uppercase"
      >
        {SITE_NAME}
      </p>
      <h1 className="max-w-[960px] text-[2rem]/[2.375rem] font-medium tracking-[-0.02em] text-foreground sm:text-display">
        {t("heading")}
      </h1>
      <p className="max-w-[620px] text-body text-muted-foreground">
        {t("description")}
      </p>

      <div className="mt-2 flex flex-col items-start gap-2 sm:flex-row sm:items-center">
        <Link
          href="/examples/components"
          className={cn(buttonVariants({ variant: "default", size: "lg" }))}
        >
          {t("exploreExamples")}
          <ChevronRightIcon data-icon="inline-end" className="size-3.5" />
        </Link>
        <Link
          href="/reference/architecture"
          className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
        >
          {t("readArchitecture")}
        </Link>
      </div>
    </header>
  );
}
