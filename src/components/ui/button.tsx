import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// Datum Button: 13px label, 4px radius, hairline border slot, colour-only
// transitions (no lift). Hover/active darken by mixing toward `foreground`.
const BUTTON_LAYOUT_CLASS =
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent bg-clip-padding text-label whitespace-nowrap transition-[background-color,border-color,color,text-decoration-thickness] duration-80 ease-in-out outline-none select-none";
const BUTTON_FOCUS_CLASS =
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";
const BUTTON_STATE_CLASS =
  "aria-busy:cursor-progress disabled:cursor-not-allowed disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground aria-disabled:cursor-not-allowed aria-disabled:border-transparent aria-disabled:bg-muted aria-disabled:text-muted-foreground";
const BUTTON_INVALID_CLASS = "aria-invalid:border-destructive";
const BUTTON_ICON_CLASS =
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const buttonVariants = cva(
  cn(
    BUTTON_LAYOUT_CLASS,
    BUTTON_FOCUS_CLASS,
    BUTTON_STATE_CLASS,
    BUTTON_INVALID_CLASS,
    BUTTON_ICON_CLASS,
  ),
  {
    variants: {
      variant: {
        // Datum "primary": cobalt fill, one per view.
        default:
          "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary)_88%,var(--foreground))] active:bg-[color-mix(in_oklab,var(--primary)_76%,var(--foreground))]",
        outline:
          "border-input bg-card text-foreground hover:bg-muted active:bg-[color-mix(in_oklab,var(--muted)_85%,var(--foreground))] aria-expanded:bg-muted",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklab,var(--secondary)_88%,var(--foreground))] active:bg-[color-mix(in_oklab,var(--secondary)_78%,var(--foreground))] aria-expanded:bg-[color-mix(in_oklab,var(--secondary)_88%,var(--foreground))]",
        ghost:
          "bg-transparent text-foreground hover:bg-muted active:bg-[color-mix(in_oklab,var(--muted)_85%,var(--foreground))] aria-expanded:bg-muted disabled:bg-transparent aria-disabled:bg-transparent",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-[color-mix(in_oklab,var(--destructive)_88%,var(--foreground))]",
        link: "bg-transparent text-primary-text underline decoration-1 underline-offset-3 hover:decoration-2 disabled:bg-transparent aria-disabled:bg-transparent",
        // Only for "Copy link" on the Query Strip's ink ground. `ring` is
        // 2.45:1 on light `query`, so focus uses `query-value` there.
        query:
          "border-query-foreground/40 bg-transparent text-query-foreground hover:bg-query-foreground/12 focus-visible:outline-query-value",
      },
      size: {
        default:
          "h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 rounded-sm px-2 text-caption font-medium has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 px-2 text-caption font-medium has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-4 text-sm font-medium has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-8",
        "icon-xs": "size-6 rounded-sm [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-lg": "size-9",
      },
    },
    compoundVariants: [
      // Inline text action: no box, so size must not impose height or padding.
      { variant: "link", class: "h-auto px-0" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
