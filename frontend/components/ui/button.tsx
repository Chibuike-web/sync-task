import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
	"inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-sm font-medium outline-none transition-[box-shadow,scale] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 focus-visible:ring-[3px] focus-visible:ring-ring/25 focus-visible:border-ring aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				default:
					"border border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:border-primary/90",
				destructive:
					"border border-destructive bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/25",
				outline:
					"border border-stroke bg-surface text-foreground hover:bg-canvas dark:hover:bg-highlight hover:border-stroke-strong",
				secondary:
					"border border-transparent bg-secondary text-secondary-foreground hover:bg-accent",
				ghost: "border border-transparent text-sub hover:bg-accent hover:text-foreground",
				link: "text-primary underline-offset-4 hover:underline",
			},
			size: {
				default: "h-9 px-4 has-[>svg]:px-3.5",
				sm: "h-8 gap-1.5 px-3 text-[13px] has-[>svg]:px-2.5",
				lg: "h-11 px-6 has-[>svg]:px-5",
				icon: "size-9",
				"icon-sm": "size-8",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

function Button({
	className,
	variant,
	size,
	...props
}: Omit<ButtonPrimitive.Props, "className"> &
	VariantProps<typeof buttonVariants> & { className?: string }) {
	return (
		<ButtonPrimitive
			data-slot="button"
			className={cn(buttonVariants({ variant, size, className }))}
			{...props}
		/>
	);
}

export { Button, buttonVariants };
