import { Input as InputPrimitive } from "@base-ui/react/input";
import type * as React from "react";

import { cn } from "@/lib/utils";

// Datum field: 32px, `input` border (3:1), card ground. Hover darkens the
// border to `foreground`; focus adds the 2px ring outline with 2px offset.
// text-base below md keeps iOS from zooming the page on focus.
const INPUT_LAYOUT_CLASS =
  "h-8 w-full min-w-0 rounded-md border border-input bg-card px-2 text-base text-foreground transition-[border-color] duration-80 ease-in-out outline-none md:text-body-sm";
const INPUT_FILE_CLASS =
  "file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-label file:text-foreground placeholder:text-muted-foreground";
const INPUT_FOCUS_CLASS =
  "hover:border-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";
const INPUT_DISABLED_CLASS =
  "disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-muted-foreground";
const INPUT_INVALID_CLASS =
  "aria-invalid:border-destructive aria-invalid:hover:border-destructive";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        INPUT_LAYOUT_CLASS,
        INPUT_FILE_CLASS,
        INPUT_FOCUS_CLASS,
        INPUT_DISABLED_CLASS,
        INPUT_INVALID_CLASS,
        className,
      )}
      {...props}
    />
  );
}

export { Input };
