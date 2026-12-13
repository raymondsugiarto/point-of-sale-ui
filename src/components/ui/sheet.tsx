"use client";

import * as React from "react";
import { Drawer } from "@base-ui/react/drawer";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Side = "top" | "right" | "bottom" | "left";

function Sheet({ ...props }: React.ComponentProps<typeof Drawer.Root>) {
  return <Drawer.Root data-slot="sheet" {...props} />;
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof Drawer.Trigger>) {
  return <Drawer.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({ ...props }: React.ComponentProps<typeof Drawer.Close>) {
  return <Drawer.Close data-slot="sheet-close" {...props} />;
}

const sheetSideClasses: Record<Side, string> = {
  top: "inset-x-0 top-0 border-b data-[swipe-direction=up]:translate-y-[-100%] data-[state=open]:translate-y-0 data-[state=closed]:translate-y-[-100%]",
  bottom:
    "inset-x-0 bottom-0 border-t data-[swipe-direction=down]:translate-y-[100%] data-[state=open]:translate-y-0 data-[state=closed]:translate-y-[100%]",
  left: "inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm data-[swipe-direction=left]:translate-x-[-100%] data-[state=open]:translate-x-0 data-[state=closed]:translate-x-[-100%]",
  right:
    "inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm data-[swipe-direction=right]:translate-x-[100%] data-[state=open]:translate-x-0 data-[state=closed]:translate-x-[100%]",
};

function SheetOverlay({ className, ...props }: React.ComponentProps<typeof Drawer.Backdrop>) {
  return (
    <Drawer.Backdrop
      data-slot="sheet-overlay"
      className={cn(
        "bg-card-inverse/50 fixed inset-0 z-50 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
        className,
      )}
      {...props}
    />
  );
}

interface SheetContentProps extends React.ComponentProps<typeof Drawer.Popup> {
  side?: Side;
  showCloseButton?: boolean;
}

function SheetContent({
  side = "right",
  className,
  children,
  showCloseButton = true,
  ...props
}: SheetContentProps) {
  return (
    <Drawer.Portal>
      <SheetOverlay />
      <Drawer.Popup
        data-slot="sheet-content"
        className={cn(
          "fixed z-50 gap-4 bg-background shadow-lg transition ease-in-out",
          sheetSideClasses[side],
          className,
        )}
        {...props}
      >
        <Drawer.Content data-slot="sheet-content-inner" className="flex h-full flex-col">
          {children}
          {showCloseButton && (
            <Drawer.Close
              className={cn(
                "absolute top-2 right-2 flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground",
              )}
            >
              <XIcon className="size-5" />
              <span className="sr-only">Close</span>
            </Drawer.Close>
          )}
        </Drawer.Content>
      </Drawer.Popup>
    </Drawer.Portal>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-2 p-6 text-center sm:text-left", className)}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("flex flex-col-reverse gap-2 p-6 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof Drawer.Title>) {
  return (
    <Drawer.Title
      data-slot="sheet-title"
      className={cn("text-lg font-semibold text-foreground", className)}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof Drawer.Description>) {
  return (
    <Drawer.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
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
