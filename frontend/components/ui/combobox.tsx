"use client";

import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { CheckIcon } from "lucide-react";

import { popoverMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

const Combobox = ComboboxPrimitive.Root;

function ComboboxTrigger({
	className,
	...props
}: Omit<ComboboxPrimitive.Trigger.Props, "className"> & { className?: string }) {
	return (
		<ComboboxPrimitive.Trigger
			data-slot="combobox-trigger"
			className={cn(
				"outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/25",
				"[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
				className,
			)}
			{...props}
		/>
	);
}

function ComboboxValue(props: ComboboxPrimitive.Value.Props) {
	return <ComboboxPrimitive.Value data-slot="combobox-value" {...props} />;
}

function ComboboxContent({
	className,
	side,
	align = "start",
	sideOffset = 6,
	alignOffset,
	...props
}: Omit<ComboboxPrimitive.Popup.Props, "className"> & { className?: string } & Pick<
		ComboboxPrimitive.Positioner.Props,
		"side" | "align" | "sideOffset" | "alignOffset"
	>) {
	return (
		<ComboboxPrimitive.Portal>
			<ComboboxPrimitive.Positioner
				side={side}
				align={align}
				sideOffset={sideOffset}
				alignOffset={alignOffset}
				className="z-50 outline-none"
			>
				<ComboboxPrimitive.Popup
					data-slot="combobox-content"
					className={cn(
						"w-60 max-w-(--available-width) border border-stroke bg-surface text-foreground shadow-lg outline-none",
						popoverMotion,
						className,
					)}
					{...props}
				/>
			</ComboboxPrimitive.Positioner>
		</ComboboxPrimitive.Portal>
	);
}

function ComboboxInput({
	className,
	...props
}: Omit<ComboboxPrimitive.Input.Props, "className"> & { className?: string }) {
	return (
		<ComboboxPrimitive.Input
			data-slot="combobox-input"
			className={cn(
				"h-9 w-full border-b border-stroke bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-faint",
				className,
			)}
			{...props}
		/>
	);
}

function ComboboxList({
	className,
	...props
}: Omit<ComboboxPrimitive.List.Props, "className"> & { className?: string }) {
	return (
		<ComboboxPrimitive.List
			data-slot="combobox-list"
			className={cn("max-h-64 overflow-auto overscroll-contain p-1 empty:p-0", className)}
			{...props}
		/>
	);
}

function ComboboxItem({
	className,
	children,
	...props
}: Omit<ComboboxPrimitive.Item.Props, "className"> & { className?: string }) {
	return (
		<ComboboxPrimitive.Item
			data-slot="combobox-item"
			className={cn(
				"flex h-9 cursor-default items-center gap-2.5 px-2 text-sm text-foreground outline-none select-none",
				"data-highlighted:bg-highlight data-disabled:pointer-events-none data-disabled:opacity-50",
				"[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
				className,
			)}
			{...props}
		>
			{children}
			<ComboboxPrimitive.ItemIndicator className="ml-auto text-foreground">
				<CheckIcon />
			</ComboboxPrimitive.ItemIndicator>
		</ComboboxPrimitive.Item>
	);
}

function ComboboxEmpty({
	className,
	...props
}: Omit<ComboboxPrimitive.Empty.Props, "className"> & { className?: string }) {
	return (
		<ComboboxPrimitive.Empty
			data-slot="combobox-empty"
			className={cn("px-3 text-sm text-soft not-empty:py-4", className)}
			{...props}
		/>
	);
}

export {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
	ComboboxTrigger,
	ComboboxValue,
};
