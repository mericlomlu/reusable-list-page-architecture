"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";

import { CheckIcon, MinusIcon } from "@/components/icons/list-icons";
import { cn } from "@/lib/utils";

// Datum checkbox: 16px box, 1.5px `input` border (3:1), card ground.
// Checked and indeterminate fill `primary` with a `primary-foreground` mark;
// Base UI sets aria-checked="mixed" for the indeterminate state.
const CHECKBOX_LAYOUT_CLASS =
  "peer relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm border-[1.5px] border-input bg-card text-primary-foreground transition-[background-color,border-color] duration-120 ease-in-out outline-none after:absolute after:-inset-x-3 after:-inset-y-2 hover:border-foreground";
const CHECKBOX_FIELD_LABEL_CLASS =
  "group-has-disabled/field:opacity-50 group-has-[:focus-visible]/field-label:not-data-checked:border-input group-has-[:focus-visible]/field-label:data-checked:border-primary";
const CHECKBOX_STATE_CLASS =
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring data-disabled:cursor-not-allowed data-disabled:border-border data-disabled:bg-muted data-disabled:text-muted-foreground";
const CHECKBOX_INVALID_CLASS =
  "aria-invalid:border-destructive aria-invalid:data-checked:border-primary";
const CHECKBOX_CHECKED_CLASS =
  "data-checked:border-primary data-checked:bg-primary data-indeterminate:border-primary data-indeterminate:bg-primary data-disabled:data-checked:border-border data-disabled:data-checked:bg-muted data-disabled:data-indeterminate:border-border data-disabled:data-indeterminate:bg-muted";

function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        CHECKBOX_LAYOUT_CLASS,
        CHECKBOX_FIELD_LABEL_CLASS,
        CHECKBOX_STATE_CLASS,
        CHECKBOX_INVALID_CLASS,
        CHECKBOX_CHECKED_CLASS,
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="group/indicator grid place-content-center text-current transition-none [&>svg]:size-3"
      >
        <CheckIcon className="group-data-indeterminate/indicator:hidden" />
        <MinusIcon className="hidden group-data-indeterminate/indicator:block" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
