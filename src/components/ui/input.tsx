import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-[5px] border border-slate-300/85 bg-white px-2.5 py-1 text-base font-medium text-slate-800 transition-colors outline-none hover:border-slate-400/80 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-slate-400/80 placeholder:font-normal placeholder:text-xs caret-brand-primary focus:outline-none focus:bg-[#F0FDFA] focus:border-2 focus:border-brand-primary focus:shadow-[0_0_0_3px_rgba(15,118,110,0.14)] focus:ring-0 focus-visible:outline-none focus-visible:bg-[#F0FDFA] focus-visible:border-2 focus-visible:border-brand-primary focus-visible:shadow-[0_0_0_3px_rgba(15,118,110,0.14)] focus-visible:ring-0 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-500 disabled:select-none read-only:select-none read-only:cursor-not-allowed read-only:bg-slate-100 read-only:border-slate-200 read-only:text-slate-600 read-only:focus:ring-0 read-only:focus:shadow-none read-only:focus:border-slate-200 read-only:focus:border read-only:focus:bg-slate-100 read-only:focus-visible:ring-0 read-only:focus-visible:shadow-none read-only:focus-visible:border-slate-200 read-only:focus-visible:border read-only:focus-visible:bg-slate-100 aria-invalid:border-destructive aria-invalid:ring-0 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:text-slate-100",
        className
      )}
      {...props}
    />
  )
}

export { Input }
