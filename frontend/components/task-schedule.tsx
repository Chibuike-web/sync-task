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

const priorities = priorityOptions.filter((option) => option.value !== "none");

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const dayFormat = new Intl.DateTimeFormat("en-US", {
	weekday: "short",
	month: "short",
	day: "numeric",
	timeZone: "UTC",
});

function toIsoDate(ms: number) {
	return new Date(ms).toISOString().slice(0, 10);
}

export function TaskSchedule({ tasks }: { tasks: Task[] }) {
	const [range, setRange] = useState("daily");
	const [today] = useState(() => new Date().toLocaleDateString("en-CA"));

	const isWeekly = range === "weekly";
	const todayMs = Date.parse(today);
	const daysSinceMonday = (new Date(todayMs).getUTCDay() + 6) % 7;
	const firstMs = isWeekly ? todayMs - (daysSinceMonday + 21) * dayMs : todayMs - 6 * dayMs;
	const daysPerColumn = isWeekly ? 7 : 1;

	const openTasks = tasks.filter((task) => task.taskStatus !== "completed");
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
				<fieldset aria-label="Chart range" className="flex gap-1 bg-highlight p-0.5">
					{ranges.map(({ value, label }) => (
						<button
							key={value}
							type="button"
							aria-pressed={range === value}
							onClick={() => setRange(value)}
							className={cn(
								"h-6 cursor-pointer border border-transparent px-2 font-medium outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/25",
								range === value &&
									"border-stroke-strong bg-surface text-foreground dark:bg-stroke-strong",
							)}
						>
							{label}
						</button>
					))}
				</fieldset>
			</div>

			<ul aria-label="Priorities" className="mt-2 flex gap-4">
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
						{columns.map((column) => {
							const label = isWeekly
								? `${formatDate(column.start)} to ${formatDate(column.end)}`
								: dayFormat.format(new Date(column.start));
							const count =
								column.tasks.length === 0
									? "No tasks"
									: `${column.tasks.length} ${column.tasks.length === 1 ? "task" : "tasks"}`;
							const breakdown = priorities
								.map((priority) => ({
									label: priority.label.toLowerCase(),
									count: column.tasks.filter((task) => task.taskPriority === priority.value).length,
								}))
								.filter((priority) => priority.count > 0)
								.map((priority) => `${priority.count} ${priority.label}`)
								.join(", ");

							return (
								<li
									key={column.start}
									className="min-w-0 flex-1 transition-[flex-grow] duration-200 ease-out focus-within:grow-[2.6] hover:grow-[2.6] motion-reduce:transition-none"
								>
									<Tooltip.Root>
										<Tooltip.Trigger
											aria-label={[label, count, breakdown].filter(Boolean).join(", ")}
											className="block w-full px-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/25 sm:px-1.5"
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
													{isWeekly ? formatDate(column.start) : Number(column.start.slice(-2))}
												</span>
												{column.isCurrent && <span>{isWeekly ? "This week" : "Today"}</span>}
												{!isWeekly && !column.isCurrent && column.startsMonth && (
													<span>{monthFormat.format(new Date(column.start))}</span>
												)}
											</span>
										</Tooltip.Trigger>
										<Tooltip.Portal>
											<Tooltip.Positioner sideOffset={6} className="z-50">
												<Tooltip.Popup
													className={cn(
														"bg-foreground px-2 py-1.5 text-xs text-surface data-instant:transition-none",
														popoverMotion,
													)}
												>
													<p>{label}</p>
													<p className="font-semibold">{count}</p>
													{breakdown && <p>{breakdown}</p>}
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

			<dl className="mt-4 grid grid-cols-3">
				<div>
					<dt>Due this week</dt>
					<dd className="text-sm font-medium text-foreground">
						{dueThisWeek === 0 ? "None" : `${dueThisWeek} ${dueThisWeek === 1 ? "task" : "tasks"}`}
					</dd>
				</div>
				<div>
					<dt>Overdue</dt>
					<dd className={cn("text-sm font-medium text-foreground", overdue > 0 && "text-danger")}>
						{overdue === 0 ? "None" : `${overdue} ${overdue === 1 ? "task" : "tasks"}`}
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
