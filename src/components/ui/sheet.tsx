"use client";

import { Dialog as SheetPrimitive } from "@base-ui/react/dialog";
import { cva } from "class-variance-authority";
import type * as React from "react";
import { CloseIcon } from "@/components/icons/nav-icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetPortal({ ...props }: SheetPrimitive.Portal.Props) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

function SheetOverlay({ className, ...props }: SheetPrimitive.Backdrop.Props) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-foreground/45 transition-opacity duration-280 ease-datum-out motion-reduce:transition-none data-ending-style:opacity-0 data-ending-style:ease-in data-starting-style:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

// Datum sheet: `popover` ground with shadow-sheet, slides in over 280ms
// ease-out and leaves ease-in. The bottom sheet caps at 85dvh so mobile
// browser bars never hide its footer; the side sheet is a full 100dvh.
const sheetContentVariants = cva(
  "fixed z-50 flex flex-col gap-0 bg-popover bg-clip-padding text-body-sm text-popover-foreground shadow-sheet transition-transform duration-280 ease-datum-out motion-reduce:transition-none data-ending-style:ease-in",
  {
    variants: {
      side: {
        top: "inset-x-0 top-0 h-auto max-h-[85dvh] rounded-b-lg data-ending-style:-translate-y-full data-starting-style:-translate-y-full",
        bottom:
          "inset-x-0 bottom-0 h-auto max-h-[85dvh] rounded-t-lg before:mx-auto before:mt-2 before:block before:h-1 before:w-8 before:shrink-0 before:rounded-full before:bg-border data-ending-style:translate-y-full data-starting-style:translate-y-full",
        left: "inset-y-0 left-0 h-dvh w-3/4 border-r border-border sm:max-w-sm data-ending-style:-translate-x-full data-starting-style:-translate-x-full",
        right:
          "inset-y-0 right-0 h-dvh w-3/4 border-l border-border sm:max-w-sm data-ending-style:translate-x-full data-starting-style:translate-x-full",
      },
    },
    defaultVariants: {
      side: "right",
    },
  },
);

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  closeLabel = "Close",
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: "top" | "right" | "bottom" | "left";
  showCloseButton?: boolean;
  closeLabel?: string;
}) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        className={cn(sheetContentVariants({ side }), className)}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-1.5 right-1.5 size-11 in-data-[side=bottom]:top-[1.125rem]"
                size="icon"
              />
            }
          >
            <CloseIcon className="size-4" />
            <span className="sr-only">{closeLabel}</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPortal>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn(
        "flex min-h-14 shrink-0 flex-col justify-center gap-0.5 border-b border-border py-2 pr-14 pl-4",
        className,
      )}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        "mt-auto flex shrink-0 gap-2 border-t border-border px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] *:min-h-11 *:flex-1",
        className,
      )}
      {...props}
    />
  );
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "font-heading text-section-title text-foreground",
        className,
      )}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-caption text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};
