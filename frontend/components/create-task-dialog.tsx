"use client";

import { CalendarPlus, Plus, X } from "lucide-react";
import { type RefObject, useRef, useState } from "react";
import { DoubleDateCalendar } from "@/components/double-date-calendar";
import { PropertyMenu } from "@/components/property-menu";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerOverlay,
	DrawerPortal,
	DrawerTitle,
} from "@/components/ui/drawer";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { customDueDateOption, dueDateOptions, priorityOptions, statusOptions } from "./task-meta";

export function CreateTaskDialog() {
	const popupRef = useRef<HTMLDivElement>(null);
	const nameInputRef = useRef<HTMLInputElement>(null);

	return (
		<Dialog>
			<DialogTrigger render={<Button />}>
				<Plus />
				Create task
			</DialogTrigger>
			<DialogContent
				ref={popupRef}
				className="max-w-160 max-sm:inset-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:translate-none max-sm:border-0"
				showCloseButton={false}
				initialFocus={(openType) =>
					openType === "touch" ? popupRef.current : nameInputRef.current
				}
			>
				<CreateTaskForm nameInputRef={nameInputRef} />
			</DialogContent>
		</Dialog>
	);
}

function CreateTaskForm({ nameInputRef }: { nameInputRef: RefObject<HTMLInputElement | null> }) {
	const isPhone = useMediaQuery("(width < 40rem)");
	const [status, setStatus] = useState(statusOptions[0]);
	const [priority, setPriority] = useState(priorityOptions[0]);
	const [dueOptions] = useState(dueDateOptions);
	const [dueDate, setDueDate] = useState<(typeof dueOptions)[number] | null>(null);
	const [isCustomDateOpen, setIsCustomDateOpen] = useState(false);
	const dueDateTriggerRef = useRef<HTMLButtonElement>(null);
	const customDateRef = useRef<HTMLDivElement>(null);

	const calendar = (
		<DoubleDateCalendar
			value={dueDate?.date ?? null}
			onSelect={(date) => {
				setDueDate(customDueDateOption(date));
				setIsCustomDateOpen(false);
			}}
		/>
	);

	return (
		<>
			<DialogHeader className="flex-row items-center justify-start gap-2 py-2 pr-2 max-sm:h-14 max-sm:px-6">
				<DialogTitle>Create task</DialogTitle>
				<DialogClose
					render={
						<Button
							variant="ghost"
							size="icon-sm"
							aria-label="Close"
							className="ml-auto text-sub max-sm:order-first max-sm:-ml-2"
						/>
					}
				>
					<X />
				</DialogClose>
				<Button className="ml-auto sm:hidden">Create</Button>
			</DialogHeader>

			<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 max-sm:flex-initial max-sm:px-6">
				<input
					ref={nameInputRef}
					aria-label="Task name"
					placeholder="Task name"
					className="-mx-2 w-[calc(100%+1rem)] bg-transparent px-2 py-1 text-lg font-medium text-foreground outline-none placeholder:text-faint hover:bg-canvas dark:hover:bg-highlight focus-visible:bg-canvas dark:focus-visible:bg-highlight"
				/>
				<textarea
					aria-label="Description"
					placeholder="Add description…"
					className="-mx-2 mt-1 block field-sizing-content min-h-25 w-[calc(100%+1rem)] resize-none bg-transparent px-2 py-1 text-sm text-sub outline-none placeholder:text-faint hover:bg-canvas dark:hover:bg-highlight focus-visible:bg-canvas dark:focus-visible:bg-highlight"
				/>
			</div>

			<div className="flex shrink-0 flex-wrap items-center gap-2 px-4 pt-2 max-sm:px-6">
				<PropertyMenu
					label="Status"
					placeholder="Change status to…"
					options={statusOptions}
					value={status}
					onSelect={setStatus}
					className="flex h-8 items-center gap-2 bg-secondary px-2.5 text-sm font-medium text-sub transition-[scale] duration-150 ease-out hover:bg-stroke-strong hover:text-foreground active:scale-[0.97] data-popup-open:bg-stroke-strong data-popup-open:text-foreground"
				>
					<status.icon className={status.color} />
					{status.label}
				</PropertyMenu>
				<PropertyMenu
					label="Priority"
					placeholder="Set priority to…"
					options={priorityOptions}
					value={priority}
					onSelect={setPriority}
					className="flex h-8 items-center gap-2 bg-secondary px-2.5 text-sm font-medium text-sub transition-[scale] duration-150 ease-out hover:bg-stroke-strong hover:text-foreground active:scale-[0.97] data-popup-open:bg-stroke-strong data-popup-open:text-foreground"
				>
					<priority.icon className={priority.color} />
					{priority.label}
				</PropertyMenu>
				<PropertyMenu
					ref={dueDateTriggerRef}
					label="Due date"
					placeholder="Try: tomorrow, next week"
					options={dueOptions}
					value={dueDate}
					onSelect={(option) => {
						if (option.value === "custom") setIsCustomDateOpen(true);
						else setDueDate(option);
					}}
					hasCalendar
					className="flex h-8 items-center gap-2 bg-secondary px-2.5 text-sm font-medium text-sub transition-[scale] duration-150 ease-out hover:bg-stroke-strong hover:text-foreground active:scale-[0.97] data-popup-open:bg-stroke-strong data-popup-open:text-foreground"
				>
					<CalendarPlus />
					{dueDate?.hint ?? "Set due date"}
				</PropertyMenu>
				{isPhone ? (
					<Drawer open={isCustomDateOpen} onOpenChange={setIsCustomDateOpen}>
						<DrawerPortal>
							<DrawerOverlay forceRender />
						</DrawerPortal>
						<DrawerContent
							ref={customDateRef}
							className="mb-2 max-h-[calc(100dvh-3rem)] w-[calc(100vw-3rem)]"
							initialFocus={customDateRef}
							finalFocus={dueDateTriggerRef}
						>
							<div className="flex shrink-0 items-center justify-between border-b border-stroke py-2 pr-2 pl-4">
								<DrawerTitle>Set due date</DrawerTitle>
								<DrawerClose
									render={
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label="Close"
											className="text-sub"
										/>
									}
								>
									<X />
								</DrawerClose>
							</div>
							{calendar}
						</DrawerContent>
					</Drawer>
				) : (
					<Dialog open={isCustomDateOpen} onOpenChange={setIsCustomDateOpen}>
						<DialogContent
							ref={customDateRef}
							className="w-fit max-w-[calc(100vw-3rem)]"
							initialFocus={() =>
								customDateRef.current?.querySelector<HTMLButtonElement>(
									'table button[tabindex="0"]',
								) ?? null
							}
							finalFocus={dueDateTriggerRef}
						>
							<DialogHeader>
								<DialogTitle>Set due date</DialogTitle>
							</DialogHeader>
							<div className="min-h-0 overflow-y-auto overscroll-contain">{calendar}</div>
						</DialogContent>
					</Dialog>
				)}
			</div>

			<DialogFooter className="flex-row justify-end pt-4.5 max-sm:hidden">
				<DialogClose render={<Button variant="secondary">Cancel</Button>} />
				<Button>Create task</Button>
			</DialogFooter>
		</>
	);
}
