"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { CheckIcon, ChevronRightIcon } from "lucide-react";
import type * as React from "react";

import { popoverMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

function DropdownMenu(props: MenuPrimitive.Root.Props) {
	return <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

function DropdownMenuTrigger(props: MenuPrimitive.Trigger.Props) {
	return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />;
}

function DropdownMenuPortal(props: MenuPrimitive.Portal.Props) {
	return <MenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />;
}

function DropdownMenuContent({
	className,
	side,
	align = "start",
	sideOffset = 6,
	alignOffset,
	...props
}: Omit<MenuPrimitive.Popup.Props, "className"> & { className?: string } & Pick<
		MenuPrimitive.Positioner.Props,
		"side" | "align" | "sideOffset" | "alignOffset"
	>) {
	return (
		<DropdownMenuPortal>
			<MenuPrimitive.Positioner
				side={side}
				align={align}
				sideOffset={sideOffset}
				alignOffset={alignOffset}
				className="z-50 outline-none"
			>
				<MenuPrimitive.Popup
					data-slot="dropdown-menu-content"
					className={cn(
						"min-w-40 max-w-(--available-width) border border-stroke bg-surface p-1 text-foreground shadow-lg outline-none",
						popoverMotion,
						className,
					)}
					{...props}
				/>
			</MenuPrimitive.Positioner>
		</DropdownMenuPortal>
	);
}

function DropdownMenuGroup(props: MenuPrimitive.Group.Props) {
	return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
}

function DropdownMenuLabel({
	className,
	...props
}: Omit<MenuPrimitive.GroupLabel.Props, "className"> & { className?: string }) {
	return (
		<MenuPrimitive.GroupLabel
			data-slot="dropdown-menu-label"
			className={cn("px-2 py-1.5 text-xs font-medium text-soft", className)}
			{...props}
		/>
	);
}

function DropdownMenuItem({
	className,
	variant = "default",
	...props
}: Omit<MenuPrimitive.Item.Props, "className"> & { className?: string } & {
	variant?: "default" | "destructive";
}) {
	return (
		<MenuPrimitive.Item
			data-slot="dropdown-menu-item"
			data-variant={variant}
			className={cn(
				"flex h-9 cursor-default items-center gap-3 px-2 text-sm text-sub outline-none select-none",
				"data-highlighted:bg-highlight data-highlighted:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50",
				"data-[variant=destructive]:text-destructive data-[variant=destructive]:data-highlighted:bg-danger-surface data-[variant=destructive]:data-highlighted:text-destructive",
				"[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
				className,
			)}
			{...props}
		/>
	);
}

function DropdownMenuCheckboxItem({
	className,
	children,
	...props
}: Omit<MenuPrimitive.CheckboxItem.Props, "className"> & { className?: string }) {
	return (
		<MenuPrimitive.CheckboxItem
			data-slot="dropdown-menu-checkbox-item"
			className={cn(
				"flex h-9 cursor-default items-center gap-3 px-2 text-sm text-sub outline-none select-none",
				"data-highlighted:bg-highlight data-highlighted:text-foreground data-checked:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50",
				"[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
				className,
			)}
			{...props}
		>
			{children}
			<MenuPrimitive.CheckboxItemIndicator keepMounted className="ml-auto text-foreground">
				<CheckIcon className="tick" />
			</MenuPrimitive.CheckboxItemIndicator>
		</MenuPrimitive.CheckboxItem>
	);
}

function DropdownMenuSub(props: MenuPrimitive.SubmenuRoot.Props) {
	return <MenuPrimitive.SubmenuRoot data-slot="dropdown-menu-sub" {...props} />;
}

function DropdownMenuSubTrigger({
	className,
	children,
	...props
}: Omit<MenuPrimitive.SubmenuTrigger.Props, "className"> & { className?: string }) {
	return (
		<MenuPrimitive.SubmenuTrigger
			data-slot="dropdown-menu-sub-trigger"
			className={cn(
				"flex h-9 cursor-default items-center gap-3 px-2 text-sm text-sub outline-none select-none",
				"data-highlighted:bg-highlight data-highlighted:text-foreground data-popup-open:bg-highlight data-popup-open:text-foreground",
				"[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
				className,
			)}
			{...props}
		>
			{children}
			<ChevronRightIcon className="ml-auto text-soft" />
		</MenuPrimitive.SubmenuTrigger>
	);
}

function DropdownMenuSeparator({
	className,
	...props
}: Omit<MenuPrimitive.Separator.Props, "className"> & { className?: string }) {
	return (
		<MenuPrimitive.Separator
			data-slot="dropdown-menu-separator"
			className={cn("-mx-1 my-1 h-px bg-stroke", className)}
			{...props}
		/>
	);
}

function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<"span">) {
	return (
		<span
			data-slot="dropdown-menu-shortcut"
			className={cn("ml-auto text-xs tracking-widest text-soft", className)}
			{...props}
		/>
	);
}

export {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuPortal,
	DropdownMenuSeparator,
	DropdownMenuShortcut,
	DropdownMenuSub,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
};
