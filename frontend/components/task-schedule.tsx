"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import { useState } from "react";
import { popoverMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { Task } from "../lib/task";
import { formatDate, priorityOptions } from "./task-meta";

const dayMs = 86_400_000;

const ranges = [
	{ value: "daily", label: "Daily" },
	{ value: "weekly", label: "Weekly" },
];

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const dayFormat = new Intl.DateTimeFormat("en-US", {
	weekday: "long",
	month: "short",
	day: "numeric",
	timeZone: "UTC",
});

function toIsoDate(ms: number) {
	return new Date(ms).toISOString().slice(0, 10);
}

function formatTaskCount(count: number, emptyLabel: string) {
	if (count === 0) return emptyLabel;
	if (count === 1) return "1 task";
	return `${count} tasks`;
}

export function TaskSchedule({ tasks }: { tasks: Task[] }) {
	const [range, setRange] = useState("daily");
	const [openColumn, setOpenColumn] = useState<string | null>(null);
	const [today] = useState(() => new Date().toLocaleDateString("en-CA"));

	const isWeekly = range === "weekly";
	const todayMs = Date.parse(today);
	const daysSinceMonday = (new Date(todayMs).getUTCDay() + 6) % 7;
	const firstMs = isWeekly ? todayMs - (daysSinceMonday + 21) * dayMs : todayMs - 6 * dayMs;
	const daysPerColumn = isWeekly ? 7 : 1;

	const openTasks = tasks
		.filter((task) => task.taskDueDate !== "" && task.taskStatus !== "completed")
		.toSorted((a, b) => a.taskDueDate.localeCompare(b.taskDueDate));
	const hasUnprioritizedTasks = openTasks.some((task) => task.taskPriority === "none");
	const priorities = priorityOptions.filter(
		(option) => option.value !== "none" || hasUnprioritizedTasks,
	);
	const columns = Array.from({ length: isWeekly ? 8 : 14 }, (_, index) => {
		const startMs = firstMs + index * daysPerColumn * dayMs;
		const start = toIsoDate(startMs);
		const end = toIsoDate(startMs + (daysPerColumn - 1) * dayMs);
		return {
			start,
			end,
			startsMonth: index === 0 || start.endsWith("-01"),
			isCurrent: start <= today && today <= end,
			tasks: openTasks.filter((task) => task.taskStartDate <= end && task.taskDueDate >= start),
		};
	});

	const nextWeek = Array.from({ length: 8 }, (_, index) => toIsoDate(todayMs + index * dayMs));
	const dueThisWeek = openTasks.filter((task) => nextWeek.includes(task.taskDueDate)).length;
	const overdue = openTasks.filter((task) => task.taskDueDate < today).length;
	const freeDays = nextWeek.filter(
		(date) => !openTasks.some((task) => task.taskStartDate <= date && task.taskDueDate >= date),
	).length;

	return (
		<section
			aria-labelledby="schedule-chart-heading"
			className="flex h-80 flex-col bg-highlight p-4 text-xs text-sub lg:col-span-3"
		>
			<div className="flex h-7 items-center justify-between gap-4">
				<h3 id="schedule-chart-heading" className="text-sm font-medium text-foreground">
					Scheduled tasks{" "}
					<span className="max-sm:sr-only">{isWeekly ? "each week" : "each day"}</span>
				</h3>
				<fieldset aria-label="Chart range" className="bg-highlight p-0.5">
					<div className="relative grid grid-cols-2">
						<span
							aria-hidden="true"
							className={cn(
								"absolute inset-y-0 left-0 w-1/2 border border-stroke-strong bg-surface transition-transform duration-200 ease-out motion-reduce:transition-none dark:bg-stroke-strong",
								isWeekly && "translate-x-full",
							)}
						/>
						{ranges.map(({ value, label }) => (
							<button
								key={value}
								type="button"
								aria-pressed={range === value}
								onClick={() => setRange(value)}
								className={cn(
									"relative h-6 cursor-pointer px-2 font-medium outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/25",
									range === value && "text-foreground",
								)}
							>
								{label}
							</button>
						))}
					</div>
				</fieldset>
			</div>

			<ul aria-label="Priorities" className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
				{priorities.map((priority) => (
					<li key={priority.value} className="flex items-center gap-1.5">
						<span className={cn("size-2 bg-current", priority.color)} />
						{priority.label}
					</li>
				))}
			</ul>

			<div className="relative min-h-0 flex-1">
				<span
					aria-hidden="true"
					className="absolute inset-x-0 bottom-9.5 border-t border-stroke-strong"
				/>
				<Tooltip.Provider delay={0}>
					<ol className="-mx-0.5 flex h-full items-end sm:-mx-1.5">
						{columns.map((column, index) => {
							const label = isWeekly
								? `${formatDate(column.start)} to ${formatDate(column.end)}`
								: dayFormat.format(new Date(column.start));
							const dayOfMonth = Number(column.start.slice(-2));
							const count = formatTaskCount(column.tasks.length, "No tasks");
							const dueTasks = column.tasks.filter((task) => task.taskDueDate <= column.end);
							const lateCount = dueTasks.filter((task) => task.taskDueDate < today).length;
							const dueCount = dueTasks.length - lateCount;
							const listedTasks = column.tasks.slice(0, 4);
							const unlistedCount = column.tasks.length - listedTasks.length;

							const spokenSummary = [label, count];
							if (lateCount > 0) spokenSummary.push(`${lateCount} overdue`);
							if (dueCount > 0) spokenSummary.push(`${dueCount} due`);
							for (const task of listedTasks) {
								spokenSummary.push(
									`${task.taskName}, ${task.taskPriority} priority, due ${formatDate(task.taskDueDate)}`,
								);
							}
							if (unlistedCount > 0) spokenSummary.push(`and ${unlistedCount} more`);

							return (
								<li key={column.start} className="h-full min-w-0 flex-1">
									<Tooltip.Root
										open={openColumn === column.start}
										onOpenChange={(open) =>
											setOpenColumn((prev) => {
												if (open) return column.start;
												return prev === column.start ? null : prev;
											})
										}
										disableHoverablePopup
									>
										<Tooltip.Trigger
											aria-label={spokenSummary.join(", ")}
											closeOnClick={false}
											onClick={() => setOpenColumn(column.start)}
											className="flex h-full w-full flex-col justify-end px-0.5 outline-none data-popup-open:bg-highlight focus-visible:ring-3 focus-visible:ring-ring/25 sm:px-1.5"
										>
											<span
												aria-hidden="true"
												className="flex max-h-32 flex-col-reverse gap-[3px] pb-1.5"
											>
												{priorities.map((priority) =>
													column.tasks
														.filter((task) => task.taskPriority === priority.value)
														.map((task) => (
															<span
																key={task.taskId}
																className={cn("h-7 min-h-0 bg-current", priority.color)}
															/>
														)),
												)}
											</span>
											<span
												aria-hidden="true"
												className={cn(
													"flex h-9.5 flex-col items-center pt-1.5 whitespace-nowrap",
													column.isCurrent && "font-semibold text-info",
												)}
											>
												<span>
													{isWeekly && (
														<span className={cn(dayOfMonth > 7 && "max-sm:hidden")}>
															{monthFormat.format(new Date(column.start))}{" "}
														</span>
													)}
													{dayOfMonth}
												</span>
												{column.isCurrent && <span>{isWeekly ? "This week" : "Today"}</span>}
												{!isWeekly && !column.isCurrent && column.startsMonth && (
													<span>{monthFormat.format(new Date(column.start))}</span>
												)}
											</span>
										</Tooltip.Trigger>
										<Tooltip.Portal>
											<Tooltip.Positioner
												side={index < columns.length / 2 ? "right" : "left"}
												sideOffset={6}
												collisionPadding={8}
												className="z-50"
											>
												<Tooltip.Popup
													className={cn(
														"w-72 border border-stroke bg-surface px-4 py-3 text-sm text-foreground shadow-lg data-instant:transition-none dark:border-stroke-strong dark:bg-secondary",
														popoverMotion,
													)}
												>
													<p className="flex justify-between gap-4 font-semibold">
														<span>{label}</span>
														<span>{count}</span>
													</p>
													{column.tasks.length > 0 && (
														<>
															<p className="flex gap-2 text-sub">
																{lateCount > 0 && (
																	<span className="font-medium text-danger">
																		{lateCount} overdue
																	</span>
																)}
																{dueCount > 0 && (
																	<span className="font-medium text-foreground">
																		{dueCount} due
																	</span>
																)}
																{dueTasks.length === 0 && "Nothing due"}
															</p>
															<ul className="mt-3 space-y-1">
																{listedTasks.map((task) => (
																	<li key={task.taskId} className="flex items-center gap-2">
																		<span
																			className={cn(
																				"size-2 shrink-0 bg-current",
																				priorities.find(
																					(priority) => priority.value === task.taskPriority,
																				)?.color,
																			)}
																		/>
																		<span className="min-w-0 flex-1 truncate">{task.taskName}</span>
																		<span
																			className={cn(
																				"text-sub",
																				task.taskDueDate < today && "text-danger",
																			)}
																		>
																			{formatDate(task.taskDueDate)}
																		</span>
																	</li>
																))}
															</ul>
															{unlistedCount > 0 && (
																<p className="mt-1 text-sub">and {unlistedCount} more</p>
															)}
														</>
													)}
												</Tooltip.Popup>
											</Tooltip.Positioner>
										</Tooltip.Portal>
									</Tooltip.Root>
								</li>
							);
						})}
					</ol>
				</Tooltip.Provider>
			</div>

			<dl className="mt-4 grid grid-cols-3 max-sm:grid-cols-[repeat(3,auto)]">
				<div>
					<dt>Due this week</dt>
					<dd className="text-sm font-medium text-foreground">
						{formatTaskCount(dueThisWeek, "None")}
					</dd>
				</div>
				<div>
					<dt>Overdue</dt>
					<dd className={cn("text-sm font-medium text-foreground", overdue > 0 && "text-danger")}>
						{formatTaskCount(overdue, "None")}
					</dd>
				</div>
				<div>
					<dt>Free days</dt>
					<dd className="text-sm font-medium text-foreground">{freeDays}</dd>
				</div>
			</dl>
		</section>
	);
}
