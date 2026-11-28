"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import { backdropMotion, dialogMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

function Dialog(props: DialogPrimitive.Root.Props) {
	return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger(props: DialogPrimitive.Trigger.Props) {
	return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal(props: DialogPrimitive.Portal.Props) {
	return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose(props: DialogPrimitive.Close.Props) {
	return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
	className,
	...props
}: Omit<DialogPrimitive.Backdrop.Props, "className"> & { className?: string }) {
	return (
		<DialogPrimitive.Backdrop
			data-slot="dialog-overlay"
			className={cn("fixed inset-0 z-50 bg-black/20 dark:bg-black/60", backdropMotion, className)}
			{...props}
		/>
	);
}

function DialogContent({
	className,
	children,
	showCloseButton = true,
	...props
}: Omit<DialogPrimitive.Popup.Props, "className"> & { className?: string } & {
	showCloseButton?: boolean;
}) {
	return (
		<DialogPortal>
			<DialogOverlay />
			<DialogPrimitive.Popup
				data-slot="dialog-content"
				className={cn(
					"fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col",
					"border border-stroke bg-surface text-foreground shadow-lg outline-none",
					dialogMotion,
					className,
				)}
				{...props}
			>
				{children}
				{showCloseButton && (
					<DialogPrimitive.Close
						data-slot="dialog-close"
						render={
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label="Close"
								className="absolute top-2.5 right-2 text-sub"
							/>
						}
					>
						<XIcon />
					</DialogPrimitive.Close>
				)}
			</DialogPrimitive.Popup>
		</DialogPortal>
	);
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="dialog-header"
			className={cn(
				"flex min-h-13 shrink-0 flex-col justify-center gap-1 border-b border-stroke py-3 pr-12 pl-4",
				className,
			)}
			{...props}
		/>
	);
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="dialog-footer"
			className={cn(
				"flex shrink-0 flex-col-reverse gap-2 px-4 pt-4 pb-4 sm:flex-row sm:justify-end",
				className,
			)}
			{...props}
		/>
	);
}

function DialogTitle({
	className,
	...props
}: Omit<DialogPrimitive.Title.Props, "className"> & { className?: string }) {
	return (
		<DialogPrimitive.Title
			data-slot="dialog-title"
			className={cn("text-sm font-semibold text-foreground", className)}
			{...props}
		/>
	);
}

function DialogDescription({
	className,
	...props
}: Omit<DialogPrimitive.Description.Props, "className"> & { className?: string }) {
	return (
		<DialogPrimitive.Description
			data-slot="dialog-description"
			className={cn("text-sm text-sub", className)}
			{...props}
		/>
	);
}

export {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogOverlay,
	DialogPortal,
	DialogTitle,
	DialogTrigger,
};
