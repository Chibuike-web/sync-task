"use client";

import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import type * as React from "react";

import { cn } from "@/lib/utils";

function Drawer(props: DrawerPrimitive.Root.Props) {
	return <DrawerPrimitive.Root data-slot="drawer" {...props} />;
}

function DrawerTrigger(props: DrawerPrimitive.Trigger.Props) {
	return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

function DrawerPortal(props: DrawerPrimitive.Portal.Props) {
	return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />;
}

function DrawerClose(props: DrawerPrimitive.Close.Props) {
	return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />;
}

function DrawerOverlay({
	className,
	...props
}: Omit<DrawerPrimitive.Backdrop.Props, "className"> & { className?: string }) {
	return (
		<DrawerPrimitive.Backdrop
			data-slot="drawer-overlay"
			className={cn(
				"fixed inset-0 z-50 min-h-dvh bg-black [--backdrop-opacity:0.2] dark:[--backdrop-opacity:0.6]",
				"opacity-[calc(var(--backdrop-opacity)*(1-var(--drawer-swipe-progress,0)))]",
				"transition-opacity duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-swiping:duration-0",
				"data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-[calc(var(--drawer-swipe-strength,1)*400ms)]",
				"supports-[-webkit-touch-callout:none]:absolute",
				className,
			)}
			{...props}
		/>
	);
}

function DrawerContent({
	className,
	children,
	...props
}: Omit<DrawerPrimitive.Popup.Props, "className"> & { className?: string }) {
	return (
		<DrawerPortal>
			<DrawerOverlay />
			<DrawerPrimitive.Viewport className="fixed inset-0 z-50 flex items-end justify-center p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
				<DrawerPrimitive.Popup
					data-slot="drawer-content"
					className={cn(
						"flex max-h-[80dvh] w-full max-w-lg flex-col overflow-y-auto overscroll-contain touch-auto",
						"border border-stroke bg-surface text-foreground shadow-lg outline-none",
						"[transform:translateY(var(--drawer-swipe-movement-y,0px))] transition-transform duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
						"data-swiping:select-none data-starting-style:[transform:translateY(calc(100%+2rem))] data-ending-style:[transform:translateY(calc(100%+2rem))]",
						"data-ending-style:duration-[calc(var(--drawer-swipe-strength,1)*400ms)] motion-reduce:duration-0",
						className,
					)}
					{...props}
				>
					<div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-10 shrink-0 bg-stroke-strong" />
					<DrawerPrimitive.Content className="flex min-h-0 flex-1 flex-col">
						{children}
					</DrawerPrimitive.Content>
				</DrawerPrimitive.Popup>
			</DrawerPrimitive.Viewport>
		</DrawerPortal>
	);
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="drawer-header"
			className={cn("flex flex-col gap-1 px-4 pt-3 pb-4", className)}
			{...props}
		/>
	);
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="drawer-footer"
			className={cn("mt-auto flex flex-col gap-2 px-4 pt-2 pb-4", className)}
			{...props}
		/>
	);
}

function DrawerTitle({
	className,
	...props
}: Omit<DrawerPrimitive.Title.Props, "className"> & { className?: string }) {
	return (
		<DrawerPrimitive.Title
			data-slot="drawer-title"
			className={cn("text-sm font-semibold text-foreground", className)}
			{...props}
		/>
	);
}

function DrawerDescription({
	className,
	...props
}: Omit<DrawerPrimitive.Description.Props, "className"> & { className?: string }) {
	return (
		<DrawerPrimitive.Description
			data-slot="drawer-description"
			className={cn("text-sm text-sub", className)}
			{...props}
		/>
	);
}

export {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerOverlay,
	DrawerPortal,
	DrawerTitle,
	DrawerTrigger,
};
