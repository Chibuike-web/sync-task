"use client";

import { CalendarPlus, ChevronRight, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { DoubleDateCalendar } from "@/components/double-date-calendar";
import { Button } from "@/components/ui/button";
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
	Dialog,
	DialogClose,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { customDueDateOption, dueDateOptions, priorityOptions, statusOptions } from "./task-meta";

export function CreateTaskDialog() {
	return (
		<Dialog>
			<DialogTrigger render={<Button />}>
				<Plus />
				Create task
			</DialogTrigger>
			<DialogContent className="max-w-160">
				<CreateTaskForm />
			</DialogContent>
		</Dialog>
	);
}

function CreateTaskForm() {
	const [status, setStatus] = useState(statusOptions[0]);
	const [priority, setPriority] = useState(priorityOptions[0]);
	const [dueOptions] = useState(dueDateOptions);
	const [dueDate, setDueDate] = useState<(typeof dueOptions)[number] | null>(null);
	const [isCustomDateOpen, setIsCustomDateOpen] = useState(false);
	const dueDateTriggerRef = useRef<HTMLButtonElement>(null);
	const customDateRef = useRef<HTMLDivElement>(null);

	return (
		<>
			<DialogHeader>
				<DialogTitle>Create task</DialogTitle>
			</DialogHeader>

			<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4">
				<input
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

			<div className="flex shrink-0 flex-wrap items-center gap-2 px-4 pt-2">
				<Combobox
					items={statusOptions}
					value={status}
					onValueChange={(option) => option && setStatus(option)}
					autoHighlight
				>
					<ComboboxTrigger
						aria-label="Status"
						className="flex h-8 items-center gap-2 bg-canvas px-2.5 text-sm font-medium text-sub transition-[scale] duration-150 ease-out hover:bg-accent hover:text-foreground active:scale-[0.97] data-popup-open:bg-accent data-popup-open:text-foreground"
					>
						<status.icon className={status.color} />
						{status.label}
					</ComboboxTrigger>
					<ComboboxContent aria-label="Status">
						<ComboboxInput placeholder="Change status to…" />
						<ComboboxEmpty>No matches</ComboboxEmpty>
						<ComboboxList>
							{(option: typeof status) => (
								<ComboboxItem key={option.value} value={option}>
									<option.icon className={option.color} />
									{option.label}
								</ComboboxItem>
							)}
						</ComboboxList>
					</ComboboxContent>
				</Combobox>
				<Combobox
					items={priorityOptions}
					value={priority}
					onValueChange={(option) => option && setPriority(option)}
					autoHighlight
				>
					<ComboboxTrigger
						aria-label="Priority"
						className="flex h-8 items-center gap-2 bg-canvas px-2.5 text-sm font-medium text-sub transition-[scale] duration-150 ease-out hover:bg-accent hover:text-foreground active:scale-[0.97] data-popup-open:bg-accent data-popup-open:text-foreground"
					>
						<priority.icon className={priority.color} />
						{priority.label}
					</ComboboxTrigger>
					<ComboboxContent aria-label="Priority">
						<ComboboxInput placeholder="Set priority to…" />
						<ComboboxEmpty>No matches</ComboboxEmpty>
						<ComboboxList>
							{(option: typeof priority) => (
								<ComboboxItem key={option.value} value={option}>
									<option.icon className={option.color} />
									{option.label}
								</ComboboxItem>
							)}
						</ComboboxList>
					</ComboboxContent>
				</Combobox>
				<Combobox
					items={dueOptions}
					value={dueDate}
					onValueChange={(option) => {
						if (option?.value === "custom") {
							setIsCustomDateOpen(true);
							return;
						}
						if (option) setDueDate(option);
					}}
					isItemEqualToValue={(item, value) => item.value === value.value}
					autoHighlight
				>
					<ComboboxTrigger
						ref={dueDateTriggerRef}
						aria-label="Due date"
						className="flex h-8 items-center gap-2 bg-canvas px-2.5 text-sm font-medium text-sub transition-[scale] duration-150 ease-out hover:bg-accent hover:text-foreground active:scale-[0.97] data-popup-open:bg-accent data-popup-open:text-foreground"
					>
						<CalendarPlus />
						{dueDate?.hint ?? "Set due date"}
					</ComboboxTrigger>
					<ComboboxContent aria-label="Due date">
						<ComboboxInput placeholder="Try: tomorrow, next week" />
						<ComboboxEmpty>No matches</ComboboxEmpty>
						<ComboboxList>
							{(option: (typeof dueOptions)[number]) => (
								<ComboboxItem key={option.value} value={option}>
									<option.icon className="text-soft" />
									<span className="flex-1 truncate">{option.label}</span>
									{option.hint && <span className="text-xs text-soft">{option.hint}</span>}
									{option.value === "custom" && <ChevronRight className="text-soft" />}
								</ComboboxItem>
							)}
						</ComboboxList>
					</ComboboxContent>
				</Combobox>
				<Dialog open={isCustomDateOpen} onOpenChange={setIsCustomDateOpen}>
					<DialogContent
						ref={customDateRef}
						className="w-fit max-w-[calc(100vw-2rem)]"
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
						<div className="min-h-0 overflow-y-auto overscroll-contain">
							<DoubleDateCalendar
								value={dueDate?.date ?? null}
								onSelect={(date) => {
									setDueDate(customDueDateOption(date));
									setIsCustomDateOpen(false);
								}}
							/>
						</div>
					</DialogContent>
				</Dialog>
			</div>

			<DialogFooter className="flex-row justify-end pt-4.5">
				<DialogClose render={<Button variant="secondary">Cancel</Button>} />
				<Button>Create task</Button>
			</DialogFooter>
		</>
	);
}
