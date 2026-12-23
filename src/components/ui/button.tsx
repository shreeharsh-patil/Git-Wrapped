import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,color,border-color,transform] duration-300 ease-[var(--ease-out-expo)] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-acid text-ink hover:bg-acid-deep active:scale-[0.985]",
        secondary: "bg-bone text-ink hover:bg-white active:scale-[0.985]",
        outline: "border border-bone/20 bg-transparent text-bone hover:border-bone/45 hover:bg-bone/5",
        ghost: "bg-transparent text-bone hover:bg-bone/8",
        ember: "bg-ember text-ink hover:brightness-110 active:scale-[0.985]",
        link: "h-auto p-0 text-bone underline-offset-4 hover:text-acid",
      },
      size: {
        sm: "h-9 px-3.5 text-[13px]",
        default: "h-11 px-5 text-sm",
        lg: "h-13 px-6 text-[15px] tracking-[-0.01em]",
        icon: "size-11",
        none: "",
      },
      shape: {
        square: "rounded-none",
        soft: "rounded-lg",
        pill: "rounded-full",
      },
    },
    defaultVariants: { variant: "primary", size: "default", shape: "soft" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, size, shape, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, shape }), className)} {...props} />;
}

export { buttonVariants };
