import { Input as InputPrimitive } from "@base-ui/react/input";
import type * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
	return (
		<InputPrimitive
			type={type}
			data-slot="input"
			className={cn(
				"flex h-9 w-full min-w-0 border border-input bg-surface px-3 py-2 text-sm outline-none transition-[box-shadow]",
				"font-medium text-sub placeholder:font-normal placeholder:text-faint selection:bg-primary selection:text-primary-foreground",
				"file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
				"hover:border-stroke-strong",
				"focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20",
				"aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-invalid:hover:border-destructive",
				"disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-canvas disabled:opacity-60",
				"dark:bg-input/30",
				className,
			)}
			{...props}
		/>
	);
}

export { Input };
