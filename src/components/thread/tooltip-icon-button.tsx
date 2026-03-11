"use client";

import { forwardRef } from "react";

import { Tooltip, Button, ButtonProps } from "antd";
import { cn } from "@/lib/utils";

export type TooltipIconButtonProps = ButtonProps & {
  tooltip: string;
  side?: "top" | "bottom" | "left" | "right";
};

export const TooltipIconButton = forwardRef<
  HTMLButtonElement,
  TooltipIconButtonProps
>(({ children, tooltip, side = "bottom", className, ...rest }, ref) => {
  return (
    <Tooltip
      placement={side}
      title={tooltip}
    >
      <Button
        {...rest}
        classNames={{ icon: "flex items-center" }}
        className={cn("size-6 p-1", className)}
      >
        {children}
      </Button>
    </Tooltip>
  );
});

TooltipIconButton.displayName = "TooltipIconButton";
