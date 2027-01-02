"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Check, Copy, X } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { CollapsingError } from "@/components/collapsing-error";
import { DoubleDateCalendar } from "@/components/double-date-calendar";
import { PropertyMenu } from "@/components/property-menu";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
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
import { useVisibleHeight } from "@/lib/hooks/use-visible-height";
import { cn } from "@/lib/utils";
import type { TaskResult, Task, TaskEdit } from "@/lib/task";
import {
	customDueDateOption,
	dueDateOptions,
	formatDate,
	formatLongDate,
	priorityOptions,
	spanInDays,
	statusOptions,
} from "./task-meta";

export const taskDetailsHandle = DialogPrimitive.createHandle<Task>();

export function TaskDetailsDialog({
	onEdit,
	onDelete,
}: {
	onEdit: (taskId: string, data: TaskEdit) => Promise<TaskResult>;
	onDelete: (taskIds: string[]) => void;
}) {
	const [isSaving, startTransition] = useTransition();
	const [saveError, setSaveError] = useState("");
	function handleSave(taskId: string, data: TaskEdit) {
		setSaveError("");
		startTransition(async () => {
			try {
				const result = await onEdit(taskId, data);
				if (result.status === "failed") {
					setSaveError(result.error);
					return;
				}
				taskDetailsHandle.close();
			} catch (error) {
				console.error(error);
				setSaveError("Could not confirm changes. Check your tasks before trying again.");
			}
		});
	}
	return (
		<DialogPrimitive.Root
			handle={taskDetailsHandle}
			onOpenChange={(open, details) => {
				if (open) setSaveError("");
				else if (isSaving && details.reason !== "imperative-action") details.cancel();
			}}
		>
			{({ payload }) =>
				payload && (
					<TaskDetails
						onEdit={handleSave}
						isSaving={isSaving}
						saveError={saveError}
						onDelete={onDelete}
						key={payload.taskId}
						task={payload}
					/>
				)
			}
		</DialogPrimitive.Root>
	);
}

function TaskDetails({
	task,
	onEdit,
	isSaving,
	saveError,
	onDelete,
}: {
	task: Task;
	onEdit: (taskId: string, data: TaskEdit) => void;
	isSaving: boolean;
	saveError: string;
	onDelete: (taskIds: string[]) => void;
}) {
	const isPhone = useMediaQuery("(width < 40rem)");
	const visibleHeight = useVisibleHeight();
	const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
	const copyTimeout = useRef<number | undefined>(undefined);

	async function handleCopyTaskId() {
		try {
			await navigator.clipboard.writeText(task.taskId);
			setCopyStatus("copied");
		} catch {
			setCopyStatus("failed");
		}
		window.clearTimeout(copyTimeout.current);
		copyTimeout.current = window.setTimeout(() => setCopyStatus("idle"), 2000);
	}

	const [name, setName] = useState(task.taskName);
	const [description, setDescription] = useState(task.taskDescription);
	const [status, setStatus] = useState(
		statusOptions.find((option) => option.value === task.taskStatus) ?? statusOptions[0],
	);
	const [priority, setPriority] = useState(
		priorityOptions.find((option) => option.value === task.taskPriority) ?? priorityOptions[0],
	);
	const [dueOptions] = useState(() =>
		dueDateOptions().filter((option) => !option.date || option.date >= task.taskStartDate),
	);
	const [dueDate, setDueDate] = useState<(typeof dueOptions)[number] | null>(null);
	const [isCustomDateOpen, setIsCustomDateOpen] = useState(false);
	const [today] = useState(() => new Date().toLocaleDateString("en-CA"));
	const popupRef = useRef<HTMLDivElement>(null);
	const isDeletedRef = useRef(false);
	const nameInputRef = useRef<HTMLInputElement>(null);
	const dueDateTriggerRef = useRef<HTMLButtonElement>(null);
	const customDateRef = useRef<HTMLDivElement>(null);

	const due = dueDate?.date ?? task.taskDueDate;
	const days = due ? spanInDays(task.taskStartDate, due) : null;
	const started = status.value !== "not-started";
	const completed = status.value === "completed";
	const hasUnsavedChanges =
		name !== task.taskName ||
		description !== task.taskDescription ||
		status.value !== task.taskStatus ||
		priority.value !== task.taskPriority ||
		due !== task.taskDueDate;

	function handleSave() {
		onEdit(task.taskId, {
			taskName: name,
			taskDescription: description,
			taskStatus: status.value,
			taskPriority: priority.value,
			taskDueDate: due,
		});
	}
	const startMs = Date.parse(`${task.taskStartDate}T00:00:00Z`);
	const dueMs = due ? Date.parse(`${due}T00:00:00Z`) : startMs;
	const todayMs = Date.parse(`${today}T00:00:00Z`);
	const from = completed ? startMs : Math.min(startMs, todayMs);
	const to = completed ? dueMs : Math.max(dueMs, todayMs);
	const at = (ms: number) => ((ms - from) / Math.max(to - from, 1)) * 100;
	const daysToStart = Math.round((startMs - todayMs) / 86_400_000);
	const daysLeft = Math.round((dueMs - todayMs) / 86_400_000);
	const overdue = !!due && !completed && daysLeft < 0;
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
			note: started
				? "Work began on this task"
				: `Planned for ${formatLongDate(task.taskStartDate)}`,
			state: completed ? "done" : started ? "current" : "upcoming",
		},
		{
			label: "Completed",
			note: completed ? "Marked as complete" : due ? `Due ${formatLongDate(due)}` : "No due date",
			state: completed ? "done" : "upcoming",
		},
	];

	const calendar = (
		<DoubleDateCalendar
			value={due || null}
			earliestDate={task.taskStartDate}
			onSelect={(date) => {
				setDueDate(customDueDateOption(date));
				setIsCustomDateOpen(false);
			}}
		/>
	);

	return (
		<DialogContent
			ref={popupRef}
			className="max-h-[calc(100dvh-3rem)] w-[calc(100vw-3rem)] max-w-3xl max-sm:inset-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:translate-none max-sm:border-0"
			style={isPhone ? { height: visibleHeight } : undefined}
			showCloseButton={false}
			initialFocus={(openType) => (openType === "touch" ? popupRef.current : nameInputRef.current)}
			finalFocus={() => (isDeletedRef.current ? document.getElementById("tasks-heading") : true)}
		>
			<DialogHeader className="flex-row items-center justify-start gap-3 py-2 pr-2 max-sm:h-14 max-sm:gap-2 max-sm:px-6">
				<DialogTitle>Task details</DialogTitle>
				<output className="text-xs text-soft max-sm:sr-only">
					{hasUnsavedChanges && "Unsaved changes"}
				</output>
				<DialogClose
					render={
						<Button
							variant="ghost"
							size="icon-sm"
							disabled={isSaving}
							aria-label="Close"
							className="ml-auto text-sub max-sm:order-first max-sm:-ml-2"
						/>
					}
				>
					<X />
				</DialogClose>
			</DialogHeader>

			<div
				inert={isSaving}
				className="grid min-h-0 flex-1 overflow-y-auto overscroll-contain sm:grid-cols-[minmax(0,1fr)_17rem] sm:grid-rows-[auto_1fr]"
			>
				<div className="px-5 pt-3 max-sm:px-6 max-sm:pt-4 sm:col-start-1 sm:pt-5">
					<input
						ref={nameInputRef}
						aria-label="Task name"
						placeholder="Task name"
						value={name}
						onChange={(event) => setName(event.target.value)}
						className="-mx-2 w-[calc(100%+1rem)] bg-transparent px-2 py-1 text-xl font-semibold tracking-tight text-foreground outline-none placeholder:text-faint hover:bg-canvas dark:hover:bg-highlight focus-visible:bg-canvas dark:focus-visible:bg-highlight"
					/>
					<textarea
						aria-label="Description"
						placeholder="Add description…"
						value={description}
						onChange={(event) => setDescription(event.target.value)}
						className="-mx-2 mt-0.5 block field-sizing-content min-h-12 w-[calc(100%+1rem)] resize-none bg-transparent px-2 py-1 text-sm leading-relaxed text-sub outline-none max-sm:text-base placeholder:text-faint hover:bg-canvas dark:hover:bg-highlight focus-visible:bg-canvas dark:focus-visible:bg-highlight"
					/>
				</div>

				<dl className="mt-3 grid grid-cols-[5.5rem_minmax(0,1fr)] content-start items-center gap-y-1 border-y border-stroke px-5 py-3 max-sm:px-6 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:border-y-0 sm:border-l sm:py-4">
					<dt className="text-soft">Status</dt>
					<dd className="flex h-8 items-center">
						<PropertyMenu
							label="Status"
							placeholder="Change status to…"
							options={statusOptions}
							value={status}
							onSelect={setStatus}
							className={cn(
								"flex h-8 items-center gap-2 px-2 text-sm text-foreground transition-[filter,scale] duration-150 ease-out hover:brightness-95 active:scale-[0.97] data-popup-open:brightness-95",
								status.value === "not-started" && "bg-canvas",
								status.value === "in-progress" && "bg-progress-surface",
								status.value === "completed" && "bg-success-surface",
							)}
						>
							<status.icon className={status.color} />
							{status.label}
						</PropertyMenu>
					</dd>

					<dt className="text-soft">Priority</dt>
					<dd>
						<PropertyMenu
							label="Priority"
							placeholder="Set priority to…"
							options={priorityOptions}
							value={priority}
							onSelect={setPriority}
							className="flex h-8 items-center gap-2 px-2 text-sm text-foreground transition-[scale] duration-150 ease-out hover:bg-accent active:scale-[0.97] data-popup-open:bg-accent"
						>
							<priority.icon className={priority.color} />
							{priority.label}
						</PropertyMenu>
					</dd>

					<dt className="text-soft">Start date</dt>
					<dd className="flex h-8 items-center px-2 whitespace-nowrap text-foreground">
						<time dateTime={task.taskStartDate}>{formatLongDate(task.taskStartDate)}</time>
					</dd>

					<dt className="text-soft">Due date</dt>
					<dd>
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
							className={cn(
								"tabular flex h-8 items-center px-2 text-left text-sm whitespace-nowrap text-foreground transition-[scale] duration-150 ease-out hover:bg-accent active:scale-[0.97] data-popup-open:bg-accent",
								overdue && "text-destructive",
							)}
						>
							{due ? formatLongDate(due) : "No due date"}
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
					</dd>

					{days !== null && (
						<>
							<dt className="text-soft">Duration</dt>
							<dd className="tabular flex h-8 items-center px-2 text-foreground">
								{days} {days === 1 ? "day" : "days"}
							</dd>
						</>
					)}
					<dt className="text-soft">Task ID</dt>
					<dd className="min-w-0">
						<button
							type="button"
							aria-label="Copy task ID"
							title={task.taskId}
							onClick={handleCopyTaskId}
							className="flex h-8 max-w-full items-center gap-2 px-2 text-foreground hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
						>
							<span className="truncate">#{task.taskId.slice(0, 8)}…</span>
							<span aria-hidden="true" className="relative size-4 shrink-0 text-sub">
								<Copy
									className={cn(
										"absolute inset-0 size-4 motion-safe:transition-[opacity,filter,scale] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
										copyStatus === "copied" && "scale-25 opacity-0 blur-xs",
									)}
								/>
								{copyStatus === "copied" && <Check className="tick-in absolute inset-0 size-4" />}
							</span>
						</button>
						<output className={copyStatus === "failed" ? "px-2 text-xs text-danger" : "sr-only"}>
							{copyStatus === "copied" && "Task ID copied"}
							{copyStatus === "failed" && "Could not copy ID"}
						</output>
					</dd>
				</dl>

				<div className="p-5 max-sm:px-6 sm:col-start-1 sm:pt-7 sm:pb-6">
					{due && (
						<section aria-labelledby="schedule-heading">
							<div className="flex items-baseline justify-between gap-4">
								<h3 id="schedule-heading" className="font-medium text-foreground">
									Schedule
								</h3>
								<p className={cn("tabular text-sub", overdue && "font-medium text-destructive")}>
									{scheduleNote}
								</p>
							</div>
							<div aria-hidden="true" className="relative mt-3 h-2 bg-canvas">
								<span
									className={cn(
										"absolute inset-y-0 min-w-1 bg-stroke-strong",
										completed && "bg-success",
									)}
									style={{ left: `${at(startMs)}%`, width: `${at(dueMs) - at(startMs)}%` }}
								/>
								{started && !completed && todayMs > startMs && (
									<span
										className="absolute inset-y-0 bg-primary"
										style={{
											left: `${at(startMs)}%`,
											width: `${at(Math.min(todayMs, dueMs)) - at(startMs)}%`,
										}}
									/>
								)}
								{overdue && (
									<span
										className="absolute inset-y-0 right-0 bg-destructive/70"
										style={{ left: `${at(dueMs)}%` }}
									/>
								)}
								{!completed && (
									<span
										className="absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 bg-foreground"
										style={{ left: `${at(todayMs)}%` }}
									/>
								)}
							</div>
							<div className="mt-2 flex justify-between text-xs text-soft">
								<span>
									{!completed && todayMs < startMs ? "Today" : formatDate(task.taskStartDate)}
								</span>
								<span className="tabular">{overdue ? "Today" : formatDate(due)}</span>
							</div>
						</section>
					)}
					<section aria-labelledby="activity-heading" className={due ? "mt-6 sm:mt-8" : undefined}>
						<h3 id="activity-heading" className="font-medium text-foreground">
							Activity
						</h3>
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
									{step.state === "done" ? (
										<span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-success">
											<Check className="size-2.5 text-surface" strokeWidth={3} />
										</span>
									) : (
										<svg
											aria-hidden="true"
											viewBox="0 0 24 24"
											className={cn(
												"mt-0.5 size-4 shrink-0",
												step.state === "current"
													? "text-progress motion-safe:animate-[spin_1.1s_linear_infinite]"
													: "text-soft",
											)}
										>
											<circle
												cx="12"
												cy="12"
												r="10"
												fill="none"
												stroke="currentColor"
												strokeWidth="2"
												strokeDasharray={step.state === "upcoming" ? "2.62 2.62" : undefined}
											/>
											{step.state === "current" && (
												<path fill="currentColor" d="M12 6a6 6 0 0 1 0 12Z" />
											)}
										</svg>
									)}
									<div className="min-w-0">
										<p>
											<span className="sr-only">
												{step.state === "done" && "Done: "}
												{step.state === "current" && "Current: "}
												{step.state === "upcoming" && "Later: "}
											</span>
											<span
												className={cn(
													"font-medium",
													step.state === "upcoming" ? "text-sub" : "text-foreground",
												)}
											>
												{step.label}
											</span>
											{step.date && (
												<span className="text-soft">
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
					</section>
				</div>
			</div>
			<CollapsingError message={saveError}>
				{(message) => (
					<p role="alert" className="px-5 text-danger">
						{message}
					</p>
				)}
			</CollapsingError>
			<DialogFooter className="flex-row border-t border-stroke max-sm:px-6">
				<Dialog>
					<DialogTrigger
						disabled={isSaving}
						render={
							<Button
								variant="ghost"
								className="mr-auto bg-danger-surface text-danger hover:bg-danger-surface hover:text-danger hover:brightness-95"
							/>
						}
					>
						Delete task
					</DialogTrigger>
					<DialogContent className="w-[calc(100vw-3rem)] max-w-100" showCloseButton={false}>
						<div className="p-5">
							<DialogTitle className="text-base">Delete task?</DialogTitle>
							<DialogDescription className="mt-2 leading-normal">
								“{task.taskName}” will be permanently deleted. This can’t be undone.
							</DialogDescription>
						</div>
						<DialogFooter className="flex-row justify-end">
							<DialogClose render={<Button variant="secondary">Cancel</Button>} />
							<Button
								onClick={() => {
									isDeletedRef.current = true;
									onDelete([task.taskId]);
									taskDetailsHandle.close();
								}}
								variant="destructive"
							>
								Delete task
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
				<Button
					variant="secondary"
					disabled={isSaving || !hasUnsavedChanges}
					onClick={() => {
						setName(task.taskName);
						setDescription(task.taskDescription);
						setStatus(
							statusOptions.find((option) => option.value === task.taskStatus) ?? statusOptions[0],
						);
						setPriority(
							priorityOptions.find((option) => option.value === task.taskPriority) ??
								priorityOptions[0],
						);
						setDueDate(null);
					}}
				>
					Discard
				</Button>
				<Button
					onClick={handleSave}
					disabled={isSaving || !name.trim() || !hasUnsavedChanges}
					className="sm:hidden"
				>
					Save
				</Button>
				<Button
					onClick={handleSave}
					disabled={isSaving || !name.trim() || !hasUnsavedChanges}
					className="max-sm:hidden"
				>
					Save changes
				</Button>
			</DialogFooter>
		</DialogContent>
	);
}
