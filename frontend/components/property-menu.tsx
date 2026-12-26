"use client";

import { ChevronRight, type LucideIcon } from "lucide-react";
import { type ReactNode, type Ref, useRef, useState } from "react";
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
	ComboboxTrigger,
} from "@/components/ui/combobox";
import {
	Drawer,
	DrawerContent,
	DrawerOverlay,
	DrawerPortal,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/ui/drawer";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { cn } from "@/lib/utils";

export function PropertyMenu<
	Option extends {
		value: string;
		label: string;
		icon: LucideIcon;
		color?: string;
		hint?: string;
	},
>({
	ref,
	label,
	placeholder,
	options,
	value,
	onSelect,
	hasCalendar = false,
	className,
	children,
}: {
	ref?: Ref<HTMLButtonElement>;
	label: string;
	placeholder: string;
	options: Option[];
	value: Option | null;
	onSelect: (option: Option) => void;
	hasCalendar?: boolean;
	className?: string;
	children: ReactNode;
}) {
	const isPhone = useMediaQuery("(width < 40rem)");
	const [isOpen, setIsOpen] = useState(false);
	const sheetRef = useRef<HTMLDivElement>(null);

	const menu = (
		<>
			<ComboboxInput aria-label={label} placeholder={placeholder} className="max-sm:px-4" />
			<ComboboxEmpty className="max-sm:px-4">No matches</ComboboxEmpty>
			<ComboboxList>
				{(option: Option) => (
					<ComboboxItem key={option.value} value={option} className="max-sm:px-3">
						<option.icon className={option.color ?? "text-soft"} />
						<span className="flex-1 truncate">{option.label}</span>
						{option.hint && <span className="text-xs text-soft">{option.hint}</span>}
						{hasCalendar && option.value === "custom" && <ChevronRight className="text-soft" />}
					</ComboboxItem>
				)}
			</ComboboxList>
		</>
	);

	return (
		<Combobox
			items={options}
			value={value}
			onValueChange={(option) => option && onSelect(option)}
			isItemEqualToValue={(item, selected) => item.value === selected.value}
			open={isOpen}
			onOpenChange={setIsOpen}
			inline={isPhone}
			autoHighlight
		>
			{isPhone ? (
				<Drawer open={isOpen} onOpenChange={setIsOpen}>
					<DrawerTrigger
						ref={ref}
						className={cn(
							"outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/25 [&_svg]:size-4 [&_svg]:shrink-0",
							className,
						)}
					>
						<span className="sr-only">{label}: </span>
						{children}
					</DrawerTrigger>
					<DrawerPortal>
						<DrawerOverlay forceRender />
					</DrawerPortal>
					<DrawerContent
						ref={sheetRef}
						className="mb-2 w-[calc(100vw-3rem)]"
						initialFocus={(openType) => (openType === "touch" ? sheetRef.current : true)}
					>
						<DrawerTitle className="sr-only">{label}</DrawerTitle>
						{menu}
					</DrawerContent>
				</Drawer>
			) : (
				<>
					<ComboboxTrigger ref={ref} aria-label={label} className={className}>
						{children}
					</ComboboxTrigger>
					<ComboboxContent aria-label={label}>{menu}</ComboboxContent>
				</>
			)}
		</Combobox>
	);
}
