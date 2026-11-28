"use client";

import {
	CalendarPlus,
	Circle,
	CircleCheck,
	CircleDot,
	Copy,
	CopyPlus,
	EllipsisVertical,
	Play,
	RotateCcw,
	Trash2,
} from "lucide-react";
import { useState } from "react";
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
import { DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Task } from "../lib/task";
import {
	dueDateOptions,
	formatDate,
	formatLongDate,
	priorityOptions,
	spanInDays,
	statusOptions,
} from "./task-meta";

export function TaskDetailsVariant({ task, variant }: { task: Task; variant: string }) {
	const [status, setStatus] = useState(
		statusOptions.find((option) => option.value === task.taskStatus) ?? statusOptions[0],
	);
	const [priority, setPriority] = useState(
		priorityOptions.find((option) => option.value === task.taskPriority) ?? priorityOptions[0],
	);
	const [dueOptions] = useState(dueDateOptions);
	const [dueDate, setDueDate] = useState<(typeof dueOptions)[number] | null>(null);
	const [today] = useState(() => new Date().toLocaleDateString("en-CA"));

	const due = dueDate?.date ?? task.taskDueDate;
	const days = spanInDays(task.taskStartDate, due);
	const started = status.value !== "not-started";
	const completed = status.value === "completed";
	const startMs = Date.parse(`${task.taskStartDate}T00:00:00Z`);
	const dueMs = Date.parse(`${due}T00:00:00Z`);
	const todayMs = Date.parse(`${today}T00:00:00Z`);
	const daysToStart = Math.round((startMs - todayMs) / 86_400_000);
	const daysLeft = Math.round((dueMs - todayMs) / 86_400_000);
	const overdue = !completed && daysLeft < 0;
	const scheduleNote = completed
		? "Completed"
		: daysToStart > 0
			? `Starts in ${daysToStart} ${daysToStart === 1 ? "day" : "days"}`
			: daysLeft > 0
				? `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`
				: daysLeft === 0
					? "Due today"
					: `Overdue by ${-daysLeft} ${daysLeft === -1 ? "day" : "days"}`;

	const steps: {
		label: string;
		date?: string;
		note: string;
		state: "done" | "current" | "upcoming";
	}[] = [
		{ label: "Created", note: "Added to your tasks", state: "done" },
		{
			label: "Started",
			date: started ? task.taskStartDate : undefined,
			note: started ? "Work began" : `Planned for ${formatDate(task.taskStartDate)}`,
			state: started ? "done" : "current",
		},
		{
			label: "Completed",
			note: completed ? "Marked as complete" : `Due ${formatDate(due)}`,
			state: completed ? "done" : started ? "current" : "upcoming",
		},
	];

	const statusPicker = (className: string) => (
		<Combobox
			items={statusOptions}
			value={status}
			onValueChange={(option) => option && setStatus(option)}
			autoHighlight
		>
			<ComboboxTrigger
				aria-label="Status"
				className={cn(
					"flex items-center gap-1.5 font-medium text-foreground transition-[background-color,scale] duration-150 ease-out hover:bg-accent active:scale-[0.97] data-popup-open:bg-accent",
					status.value === "not-started" && "bg-canvas [&>svg]:text-soft",
					status.value === "in-progress" && "bg-info-surface [&>svg]:text-info",
					status.value === "completed" && "bg-success-surface [&>svg]:text-success",
					className,
				)}
			>
				<status.icon />
				{status.label}
			</ComboboxTrigger>
			<ComboboxContent aria-label="Status">
				<ComboboxInput placeholder="Change status to…" />
				<ComboboxEmpty>No matches</ComboboxEmpty>
				<ComboboxList>
					{(option: typeof status) => (
						<ComboboxItem key={option.value} value={option}>
							<option.icon className="text-soft" />
							{option.label}
						</ComboboxItem>
					)}
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);

	const priorityPicker = (className: string) => (
		<Combobox
			items={priorityOptions}
			value={priority}
			onValueChange={(option) => option && setPriority(option)}
			autoHighlight
		>
			<ComboboxTrigger
				aria-label="Priority"
				className={cn(
					"flex items-center gap-2 text-foreground transition-[background-color,scale] duration-150 ease-out hover:bg-accent active:scale-[0.97] data-popup-open:bg-accent",
					className,
				)}
			>
				<priority.icon className="text-soft" />
				{priority.label}
			</ComboboxTrigger>
			<ComboboxContent aria-label="Priority">
				<ComboboxInput placeholder="Set priority to…" />
				<ComboboxEmpty>No matches</ComboboxEmpty>
				<ComboboxList>
					{(option: typeof priority) => (
						<ComboboxItem key={option.value} value={option}>
							<option.icon className="text-soft" />
							{option.label}
						</ComboboxItem>
					)}
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);

	const duePicker = (className: string, children: React.ReactNode) => (
		<Combobox
			items={dueOptions}
			value={dueDate}
			onValueChange={(option) => option && setDueDate(option)}
			autoHighlight
		>
			<ComboboxTrigger
				aria-label="Due date"
				className={cn(
					"tabular flex items-center gap-2 text-left whitespace-nowrap text-foreground transition-[background-color,scale] duration-150 ease-out hover:bg-accent active:scale-[0.97] data-popup-open:bg-accent",
					overdue && "text-destructive",
					className,
				)}
			>
				{children}
			</ComboboxTrigger>
			<ComboboxContent aria-label="Due date">
				<ComboboxInput placeholder="Try: tomorrow, next week" />
				<ComboboxEmpty>No matches</ComboboxEmpty>
				<ComboboxList>
					{(option: (typeof dueOptions)[number]) => (
						<ComboboxItem key={option.value} value={option}>
							<option.icon className="text-soft" />
							<span className="flex-1 truncate">{option.label}</span>
							{option.hint && <span className="tabular text-xs text-soft">{option.hint}</span>}
						</ComboboxItem>
					)}
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);

	const nameField = (className: string) => (
		<input
			aria-label="Task name"
			placeholder="Task name"
			defaultValue={task.taskName}
			className={cn(
				"w-full bg-transparent font-semibold tracking-tight text-foreground outline-none placeholder:text-faint",
				className,
			)}
		/>
	);

	const descriptionField = (className: string) => (
		<textarea
			aria-label="Description"
			placeholder="Add description…"
			defaultValue={task.taskDescription}
			className={cn(
				"block field-sizing-content w-full resize-none bg-transparent text-sm leading-relaxed text-sub outline-none placeholder:text-faint",
				className,
			)}
		/>
	);

	const header = (
		<>
			<DialogHeader className="flex-row items-center justify-start gap-3 pr-20">
				<DialogTitle>Task details</DialogTitle>
				<span className="flex h-6 min-w-0 items-center gap-1 border border-stroke pr-0.5 pl-2 text-xs text-sub">
					<span className="tabular max-w-24 truncate">#{task.taskId}</span>
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label="Copy task ID"
						onClick={() => navigator.clipboard.writeText(task.taskId)}
						className="size-5 text-soft"
					>
						<Copy className="size-3" />
					</Button>
				</span>
			</DialogHeader>
			<DropdownMenu>
				<DropdownMenuTrigger
					render={
						<Button
							variant="ghost"
							size="icon-sm"
							aria-label="Task actions"
							className="absolute top-2.5 right-10 text-sub"
						/>
					}
				>
					<EllipsisVertical />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="w-48">
					{status.value === "not-started" && (
						<DropdownMenuItem onClick={() => setStatus(statusOptions[1])}>
							<Play />
							Start task
						</DropdownMenuItem>
					)}
					{status.value === "in-progress" && (
						<DropdownMenuItem onClick={() => setStatus(statusOptions[2])}>
							<CircleCheck />
							Mark as complete
						</DropdownMenuItem>
					)}
					{status.value === "completed" && (
						<DropdownMenuItem onClick={() => setStatus(statusOptions[0])}>
							<RotateCcw />
							Reopen task
						</DropdownMenuItem>
					)}
					<DropdownMenuItem>
						<CopyPlus />
						Duplicate
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem variant="destructive">
						<Trash2 />
						Delete task
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		</>
	);

	const verticalActivity = (
		<ol className="mt-3">
			{steps.map((step, index) => (
				<li key={step.label} className="relative flex gap-3 pb-4 last:pb-0">
					{index < steps.length - 1 && (
						<span
							aria-hidden="true"
							className={cn(
								"absolute top-5.5 bottom-0.5 left-2 w-px -translate-x-1/2",
								step.state === "done" ? "bg-foreground/60" : "bg-stroke-strong",
							)}
						/>
					)}
					<span className="mt-0.5 grid size-4 shrink-0 place-items-center">
						{stepIcon(step.state)}
					</span>
					<div className="min-w-0">
						<p>
							<span
								className={cn(
									"font-medium",
									step.state === "upcoming" ? "text-sub" : "text-foreground",
								)}
							>
								{step.label}
							</span>
							{step.date && (
								<span className="tabular text-soft">
									{" · "}
									<time dateTime={step.date}>{formatLongDate(step.date)}</time>
								</span>
							)}
						</p>
						<p className="mt-0.5 text-soft">{step.note}</p>
					</div>
				</li>
			))}
		</ol>
	);

	if (variant === "b") {
		return (
			<>
				{header}
				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
					<div className="px-6 pt-6">
						{nameField("text-2xl")}
						<div className="mt-4 flex flex-wrap items-center gap-2">
							{statusPicker("h-8 px-2.5 text-sm [&_svg]:size-4")}
							{priorityPicker("h-8 bg-canvas px-2.5 font-medium")}
							{duePicker(
								"h-8 bg-canvas px-2.5 font-medium",
								<>
									<CalendarPlus className="text-soft" />
									{formatLongDate(due)}
								</>,
							)}
						</div>
						{descriptionField("mt-5 min-h-24")}
					</div>

					<div className="mt-6 grid grid-cols-3 border-y border-stroke text-sm">
						<div className="px-6 py-3">
							<p className="text-xs text-soft">Start date</p>
							<p className="tabular mt-1 text-foreground">{formatLongDate(task.taskStartDate)}</p>
						</div>
						<div className="border-l border-stroke px-6 py-3">
							<p className="text-xs text-soft">Duration</p>
							<p className="tabular mt-1 text-foreground">
								{days} {days === 1 ? "day" : "days"}
							</p>
						</div>
						<div className="border-l border-stroke px-6 py-3">
							<p className="text-xs text-soft">Schedule</p>
							<p
								className={cn(
									"tabular mt-1 text-foreground",
									overdue && "font-medium text-destructive",
								)}
							>
								{scheduleNote}
							</p>
						</div>
					</div>

					<section aria-labelledby="activity-heading" className="px-6 pt-5 pb-6">
						<h3 id="activity-heading" className="font-medium text-foreground">
							Activity
						</h3>
						<ol className="mt-4 grid grid-cols-3 gap-3">
							{steps.map((step, index) => (
								<li key={step.label} className="relative">
									{index < steps.length - 1 && (
										<span
											aria-hidden="true"
											className={cn(
												"absolute top-2 right-1 left-6 h-px",
												step.state === "done" ? "bg-foreground/60" : "bg-stroke-strong",
											)}
										/>
									)}
									<span className="grid size-4 place-items-center">{stepIcon(step.state)}</span>
									<p
										className={cn(
											"mt-2 font-medium",
											step.state === "upcoming" ? "text-sub" : "text-foreground",
										)}
									>
										{step.label}
									</p>
									<p className="tabular mt-0.5 text-xs text-soft">{step.note}</p>
								</li>
							))}
						</ol>
					</section>
				</div>
			</>
		);
	}

	if (variant === "c") {
		return (
			<>
				{header}
				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-6">
					{nameField("text-lg")}
					{descriptionField("mt-1")}

					<div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sub">
						<span className="flex items-center gap-2">
							Status:
							{statusPicker("h-6 px-2 text-xs [&_svg]:size-3.5")}
						</span>
						<span className="flex items-center gap-1">
							Priority:
							{priorityPicker("h-7 px-1.5")}
						</span>
					</div>

					<dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-stroke pt-5">
						<div>
							<dt className="text-soft">Start date</dt>
							<dd className="tabular mt-1 text-foreground">{formatLongDate(task.taskStartDate)}</dd>
						</div>
						<div>
							<dt className="text-soft">Due date</dt>
							<dd>{duePicker("-ml-2 h-7 px-2", formatLongDate(due))}</dd>
						</div>
						<div>
							<dt className="text-soft">Duration</dt>
							<dd className="tabular mt-1 text-foreground">
								{days} {days === 1 ? "day" : "days"}
							</dd>
						</div>
						<div>
							<dt className="text-soft">Schedule</dt>
							<dd
								className={cn(
									"tabular mt-1 text-foreground",
									overdue && "font-medium text-destructive",
								)}
							>
								{scheduleNote}
							</dd>
						</div>
					</dl>

					<section aria-labelledby="activity-heading" className="mt-6 border-t border-stroke pt-5">
						<h3 id="activity-heading" className="font-medium text-foreground">
							Activity
						</h3>
						{verticalActivity}
					</section>
				</div>
			</>
		);
	}

	if (variant === "d") {
		return (
			<>
				{header}
				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
					<div
						className={cn(
							"flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3",
							overdue && "bg-danger-surface",
							completed && "bg-success-surface",
							!overdue && !completed && "bg-info-surface",
						)}
					>
						<p className={cn("tabular font-medium text-foreground", overdue && "text-destructive")}>
							{scheduleNote}
						</p>
						<p className="tabular text-sub">
							{days}-day task · {formatDate(task.taskStartDate)} – {formatDate(due)}
						</p>
					</div>

					<div className="px-5 pt-5">
						{nameField("text-xl")}
						{descriptionField("mt-1.5 min-h-12")}
					</div>

					<dl className="mx-5 mt-5 grid grid-cols-2 gap-px border border-stroke bg-stroke sm:grid-cols-4">
						<div className="bg-surface p-3">
							<dt className="text-xs text-soft">Status</dt>
							<dd className="mt-2">{statusPicker("h-6 px-2 text-xs [&_svg]:size-3.5")}</dd>
						</div>
						<div className="bg-surface p-3">
							<dt className="text-xs text-soft">Priority</dt>
							<dd className="mt-1.5">{priorityPicker("-ml-1.5 h-7 px-1.5")}</dd>
						</div>
						<div className="bg-surface p-3">
							<dt className="text-xs text-soft">Start date</dt>
							<dd className="tabular mt-2 text-foreground">{formatLongDate(task.taskStartDate)}</dd>
						</div>
						<div className="bg-surface p-3">
							<dt className="text-xs text-soft">Due date</dt>
							<dd className="mt-1.5">{duePicker("-ml-1.5 h-7 px-1.5", formatLongDate(due))}</dd>
						</div>
					</dl>

					<section aria-labelledby="activity-heading" className="px-5 pt-6 pb-6">
						<h3 id="activity-heading" className="font-medium text-foreground">
							Activity
						</h3>
						{verticalActivity}
					</section>
				</div>
			</>
		);
	}

	const moments = [
		{ key: "start", ms: startMs },
		{ key: "due", ms: dueMs },
		...(completed ? [] : [{ key: "today", ms: todayMs }]),
	].toSorted((first, second) => first.ms - second.ms);

	return (
		<>
			{header}
			<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-6">
				{nameField("text-xl")}
				{descriptionField("mt-1.5 min-h-12")}

				<div className="mt-4 flex flex-wrap items-center gap-2">
					{statusPicker("h-7 px-2 text-xs [&_svg]:size-3.5")}
					{priorityPicker("h-7 bg-canvas px-2 text-xs font-medium [&_svg]:size-3.5")}
				</div>

				<section aria-labelledby="timeline-heading" className="mt-7">
					<div className="flex items-baseline justify-between gap-4">
						<h3 id="timeline-heading" className="font-medium text-foreground">
							Timeline
						</h3>
						<p className="tabular text-soft">
							{days} {days === 1 ? "day" : "days"} planned
						</p>
					</div>
					<ol className="mt-4">
						{moments.map((moment, index) => (
							<li
								key={moment.key}
								className="relative grid grid-cols-[8.5rem_1rem_minmax(0,1fr)] gap-x-3 pb-5 last:pb-0"
							>
								{index < moments.length - 1 && (
									<span
										aria-hidden="true"
										className="absolute top-5.5 bottom-0.5 left-[calc(8.5rem+0.75rem+0.5rem)] w-px -translate-x-1/2 bg-stroke-strong"
									/>
								)}
								<div className="pt-px">
									{moment.key === "due" ? (
										duePicker("-mt-1 -ml-2 h-7 px-2", formatLongDate(due))
									) : (
										<time
											dateTime={moment.key === "start" ? task.taskStartDate : today}
											className="tabular text-sub"
										>
											{formatLongDate(moment.key === "start" ? task.taskStartDate : today)}
										</time>
									)}
								</div>
								<span className="mt-0.5 grid size-4 place-items-center">
									{moment.key === "start" && stepIcon(started ? "done" : "upcoming")}
									{moment.key === "due" &&
										(completed ? (
											<CircleCheck className="size-4 fill-success text-surface" />
										) : (
											<Circle
												className={cn(
													"size-4",
													overdue ? "fill-destructive text-destructive" : "text-stroke-strong",
												)}
											/>
										))}
									{moment.key === "today" && (
										<span className="size-2.5 bg-primary ring-4 ring-primary/15" />
									)}
								</span>
								<div className="min-w-0">
									<p className="font-medium text-foreground">
										{moment.key === "start" && (started ? "Started" : "Start date")}
										{moment.key === "due" && (completed ? "Completed" : "Due date")}
										{moment.key === "today" && "Today"}
									</p>
									<p
										className={cn(
											"mt-0.5 text-soft",
											moment.key === "due" && overdue && "text-destructive",
										)}
									>
										{moment.key === "start" &&
											(started ? "Work began" : daysToStart > 0 ? scheduleNote : "Not started yet")}
										{moment.key === "due" &&
											(completed
												? "Marked as complete"
												: overdue
													? `Missed by ${-daysLeft} ${daysLeft === -1 ? "day" : "days"}`
													: "Pick a new date to reschedule")}
										{moment.key === "today" &&
											(overdue ? `Still ${status.label.toLowerCase()}` : scheduleNote)}
									</p>
								</div>
							</li>
						))}
					</ol>
				</section>
			</div>
		</>
	);
}

function stepIcon(state: "done" | "current" | "upcoming") {
	return (
		<>
			{state === "done" && <CircleCheck className="size-4 fill-success text-surface" />}
			{state === "current" && <CircleDot className="size-4 text-foreground" />}
			{state === "upcoming" && <Circle className="size-4 text-stroke-strong" />}
			<span className="sr-only">
				{state === "done" && "Done: "}
				{state === "current" && "Current: "}
				{state === "upcoming" && "Later: "}
			</span>
		</>
	);
}
