"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// Datum segment: muted label that inverts to `foreground` fill with
// `background` text when pressed. Modes are ink, never cobalt; cobalt is
// reserved for selection in data.
const TOGGLE_LAYOUT_CLASS =
  "group/toggle inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-sm font-medium whitespace-nowrap text-muted-foreground transition-[background-color,color] duration-120 ease-in-out outline-none";
const TOGGLE_STATE_CLASS =
  "hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-ring data-pressed:bg-foreground data-pressed:text-background data-pressed:hover:bg-foreground data-pressed:hover:text-background data-disabled:cursor-not-allowed data-disabled:bg-transparent data-disabled:text-muted-foreground data-disabled:opacity-55";
const TOGGLE_INVALID_CLASS = "aria-invalid:border-destructive";
const TOGGLE_ICON_CLASS =
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5";

const toggleVariants = cva(
  cn(
    TOGGLE_LAYOUT_CLASS,
    TOGGLE_STATE_CLASS,
    TOGGLE_INVALID_CLASS,
    TOGGLE_ICON_CLASS,
  ),
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline: "border border-input bg-card",
      },
      size: {
        // Segment heights sit inside a 2px-padded group: 24px -> 30px group.
        default: "h-6 min-w-6 px-2 text-caption font-medium",
        sm: "h-5 min-w-5 px-1.5 text-caption font-medium [&_svg:not([class*='size-'])]:size-3",
        lg: "h-7 min-w-7 px-2.5 text-label [&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Toggle({
  className,
  variant = "default",
  size = "default",
  ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Toggle, toggleVariants };
