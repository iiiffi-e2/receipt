import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full border border-line bg-transparent px-3 py-3 text-paper outline-none placeholder:text-muted",
        className
      )}
      {...props}
    />
  );
}
