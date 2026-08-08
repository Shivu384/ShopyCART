"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", label, error, ...props }, ref) => {
    return (
      <div className="w-full font-sans-dtc">
        {label && (
          <label className="block text-[11px] uppercase tracking-wider text-muted-dtc mb-1.5 font-medium">
            {label}
          </label>
        )}
        <input
          type={type}
          className={cn(
            "flex h-11 w-full bg-card-bg border border-border-dtc px-3 py-2 text-sm focus:outline-none focus:border-primary transition-colors placeholder:text-neutral-400 disabled:cursor-not-allowed disabled:opacity-50",
            error && "border-red-500 focus:border-red-500",
            className
          )}
          ref={ref}
          {...props}
        />
        {error && <span className="block mt-1 text-xs text-red-500">{error}</span>}
      </div>
    );
  }
);

Input.displayName = "Input";
