import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
>(function Input({ className, invalid, ...props }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        "h-12 w-full border-b border-bone/20 bg-transparent px-0 text-lg text-bone outline-none transition-colors",
        "placeholder:text-bone/30 focus:border-acid",
        invalid && "border-ember focus:border-ember",
        className,
      )}
      {...props}
    />
  );
});
