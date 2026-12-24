"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import { CheckIcon, ChevronDownIcon } from "lucide-react";

import { popoverMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

const Select = SelectPrimitive.Root;

function SelectTrigger({
	className,
	...props
}: Omit<SelectPrimitive.Trigger.Props, "className" | "children"> & { className?: string }) {
	return (
		<SelectPrimitive.Trigger
			data-slot="select-trigger"
			className={cn(
				"flex h-9 w-50 items-center justify-between gap-2 border border-input bg-surface px-3 text-sm text-foreground outline-none select-none",
				"hover:bg-highlight focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 data-popup-open:bg-highlight",
				className,
			)}
			{...props}
		>
			<SelectPrimitive.Value />
			<SelectPrimitive.Icon className="text-sub">
				<ChevronDownIcon className="size-4" />
			</SelectPrimitive.Icon>
		</SelectPrimitive.Trigger>
	);
}

function SelectContent({
	className,
	...props
}: Omit<SelectPrimitive.Popup.Props, "className"> & { className?: string }) {
	return (
		<SelectPrimitive.Portal>
			<SelectPrimitive.Positioner
				alignItemWithTrigger={false}
				sideOffset={6}
				className="z-50 outline-none"
			>
				<SelectPrimitive.Popup
					data-slot="select-content"
					className={cn(
						"min-w-(--anchor-width) border border-stroke bg-surface p-1 text-foreground shadow-lg outline-none",
						popoverMotion,
						className,
					)}
					{...props}
				/>
			</SelectPrimitive.Positioner>
		</SelectPrimitive.Portal>
	);
}

function SelectItem({
	className,
	children,
	...props
}: Omit<SelectPrimitive.Item.Props, "className"> & { className?: string }) {
	return (
		<SelectPrimitive.Item
			data-slot="select-item"
			className={cn(
				"flex h-9 cursor-default items-center gap-3 px-2 text-sm text-sub outline-none select-none",
				"data-highlighted:bg-highlight data-highlighted:text-foreground data-selected:text-foreground",
				className,
			)}
			{...props}
		>
			<SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
			<SelectPrimitive.ItemIndicator className="ml-auto">
				<CheckIcon className="size-4" />
			</SelectPrimitive.ItemIndicator>
		</SelectPrimitive.Item>
	);
}

export { Select, SelectContent, SelectItem, SelectTrigger };
