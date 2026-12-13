"use client";

import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import type * as React from "react";

import { cn } from "@/lib/utils";

// Datum floating panel: `popover` ground, `border` hairline, radius-lg,
// shadow-popover, 4px inset. 200-280px wide; long Turkish labels wrap.
const POPOVER_CONTENT_LAYOUT_CLASS =
  "z-50 flex w-70 max-w-(--available-width) min-w-50 origin-(--transform-origin) flex-col gap-1 rounded-lg border border-border bg-popover p-1 text-body-sm text-popover-foreground shadow-popover [overflow-wrap:anywhere] outline-hidden";
const POPOVER_CONTENT_TRANSITION_CLASS =
  "duration-180 motion-reduce:transition-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-open:ease-datum-out data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-closed:ease-in motion-reduce:data-open:animate-none motion-reduce:data-closed:animate-none";
const POPOVER_CONTENT_SIDE_TRANSITION_CLASS =
  "data-[side=bottom]:slide-in-from-top-1 data-[side=inline-end]:slide-in-from-left-1 data-[side=inline-start]:slide-in-from-right-1 data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1 data-[side=top]:slide-in-from-bottom-1";

function Popover({ ...props }: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

function PopoverTrigger({ ...props }: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverContent({
  className,
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  ...props
}: PopoverPrimitive.Popup.Props &
  Pick<
    PopoverPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          className={cn(
            POPOVER_CONTENT_LAYOUT_CLASS,
            POPOVER_CONTENT_TRANSITION_CLASS,
            POPOVER_CONTENT_SIDE_TRANSITION_CLASS,
            className,
          )}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

function PopoverHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="popover-header"
      className={cn("flex flex-col gap-0.5 px-2 pt-1.5 pb-1", className)}
      {...props}
    />
  );
}

function PopoverTitle({ className, ...props }: PopoverPrimitive.Title.Props) {
  return (
    <PopoverPrimitive.Title
      data-slot="popover-title"
      className={cn(
        "font-mono text-eyebrow text-muted-foreground uppercase",
        className,
      )}
      {...props}
    />
  );
}

function PopoverDescription({
  className,
  ...props
}: PopoverPrimitive.Description.Props) {
  return (
    <PopoverPrimitive.Description
      data-slot="popover-description"
      className={cn("text-caption text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
};
