"use client";

import {
	Calendar,
	Check,
	CircleDashed,
	ListFilter,
	Search,
	SignalHigh,
	SlidersHorizontal,
	X,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuSub,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Task } from "../lib/task";
import { TaskDetailsDialog, taskDetailsHandle } from "./task-details-dialog";
import { formatDate, priorityOptions, spanInDays, statusOptions } from "./task-meta";

const dateFilterOptions = [
	{ value: "overdue", label: "Overdue" },
	{ value: "this-week", label: "Due within a week" },
	{ value: "later", label: "Due later" },
];

export default function TaskList({ tasks }: { tasks: Task[] }) {
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [statusFilter, setStatusFilter] = useState<string[]>([]);
	const [priorityFilter, setPriorityFilter] = useState<string[]>([]);
	const [dateFilter, setDateFilter] = useState<string[]>([]);
	const [today] = useState(() => new Date().toLocaleDateString("en-CA"));
	const [weekOut] = useState(() =>
		new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("en-CA"),
	);

	const normalizedQuery = query.trim().toLowerCase();
	const filterCount = statusFilter.length + priorityFilter.length + dateFilter.length;
	const visibleTasks = tasks.filter(
		(task) =>
			task.taskName.toLowerCase().includes(normalizedQuery) &&
			(statusFilter.length === 0 || statusFilter.includes(task.taskStatus)) &&
			(priorityFilter.length === 0 || priorityFilter.includes(task.taskPriority)) &&
			(dateFilter.length === 0 ||
				dateFilter.includes(
					task.taskDueDate < today
						? "overdue"
						: task.taskDueDate <= weekOut
							? "this-week"
							: "later",
				)),
	);
	const isSelecting = visibleTasks.some((task) => selected.has(task.taskId));

	const toggleSelected = (taskId: string) => {
		setSelected((prev) => {
			const next = new Set(prev);
			if (next.has(taskId)) next.delete(taskId);
			else next.add(taskId);
			return next;
		});
	};

	return (
		<section aria-labelledby="tasks-heading">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<h2 id="tasks-heading" className="text-base font-medium text-foreground">
						Tasks
					</h2>
					<p className="mt-1 text-sub">
						View, organize, and keep track of everything you need to get done
					</p>
				</div>

				<div className="flex w-full items-center gap-2 sm:w-auto">
					<div className="relative flex-1 sm:w-96 sm:flex-none">
						<Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-soft" />
						<Input
							type="search"
							aria-label="Search tasks"
							placeholder="Search"
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							className="pl-9"
						/>
					</div>
					<DropdownMenu>
						<DropdownMenuTrigger
							render={
								<Button
									variant="outline"
									size="icon"
									aria-label={filterCount ? `Filter tasks, ${filterCount} active` : "Filter tasks"}
									className="relative text-sub data-popup-open:bg-canvas dark:data-popup-open:bg-highlight"
								/>
							}
						>
							<ListFilter />
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end" className="w-52">
							<DropdownMenuSub>
								<DropdownMenuSubTrigger>
									<CircleDashed />
									Status
								</DropdownMenuSubTrigger>
								<DropdownMenuContent alignOffset={-5} className="w-52">
									{statusOptions.map((option) => (
										<DropdownMenuCheckboxItem
											key={option.value}
											checked={statusFilter.includes(option.value)}
											onCheckedChange={(checked) =>
												setStatusFilter((prev) =>
													checked
														? [...prev, option.value]
														: prev.filter((value) => value !== option.value),
												)
											}
										>
											<option.icon className={option.color} />
											{option.label}
										</DropdownMenuCheckboxItem>
									))}
								</DropdownMenuContent>
							</DropdownMenuSub>
							<DropdownMenuSub>
								<DropdownMenuSubTrigger>
									<SignalHigh />
									Priority
								</DropdownMenuSubTrigger>
								<DropdownMenuContent alignOffset={-5} className="w-52">
									{priorityOptions.map((option) => (
										<DropdownMenuCheckboxItem
											key={option.value}
											checked={priorityFilter.includes(option.value)}
											onCheckedChange={(checked) =>
												setPriorityFilter((prev) =>
													checked
														? [...prev, option.value]
														: prev.filter((value) => value !== option.value),
												)
											}
										>
											<option.icon className={option.color} />
											{option.label}
										</DropdownMenuCheckboxItem>
									))}
								</DropdownMenuContent>
							</DropdownMenuSub>
							<DropdownMenuSub>
								<DropdownMenuSubTrigger>
									<Calendar />
									Dates
								</DropdownMenuSubTrigger>
								<DropdownMenuContent alignOffset={-5} className="w-52">
									{dateFilterOptions.map((option) => (
										<DropdownMenuCheckboxItem
											key={option.value}
											checked={dateFilter.includes(option.value)}
											onCheckedChange={(checked) =>
												setDateFilter((prev) =>
													checked
														? [...prev, option.value]
														: prev.filter((value) => value !== option.value),
												)
											}
										>
											<Calendar />
											{option.label}
										</DropdownMenuCheckboxItem>
									))}
								</DropdownMenuContent>
							</DropdownMenuSub>
						</DropdownMenuContent>
					</DropdownMenu>
					<Button variant="outline" size="icon" aria-label="View options" className="text-sub">
						<SlidersHorizontal />
					</Button>
				</div>
			</div>

			{filterCount > 0 && (
				<div className="mt-4 flex items-start gap-4">
					<ul aria-label="Active filters" className="flex min-w-0 flex-1 flex-wrap gap-2">
						{statusFilter.length > 0 && (
							<li className="flex h-7 min-w-0 max-w-full items-center divide-x divide-stroke border border-stroke bg-surface text-xs">
								<span className="flex shrink-0 items-center gap-1.5 px-2 text-sub">
									<CircleDashed className="size-3.5 text-soft" />
									Status
								</span>
								<span className="shrink-0 px-2 text-soft">
									{statusFilter.length > 1 ? "is any of" : "is"}
								</span>
								<DropdownMenu>
									<DropdownMenuTrigger className="h-full min-w-0 cursor-pointer truncate px-2 text-foreground outline-none hover:bg-canvas dark:hover:bg-highlight focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:ring-inset data-popup-open:bg-canvas dark:data-popup-open:bg-highlight">
										<span className="sr-only">Edit status filter: </span>
										{statusOptions
											.filter((option) => statusFilter.includes(option.value))
											.map((option) => option.label)
											.join(", ")}
									</DropdownMenuTrigger>
									<DropdownMenuContent className="w-52">
										{statusOptions.map((option) => (
											<DropdownMenuCheckboxItem
												key={option.value}
												checked={statusFilter.includes(option.value)}
												onCheckedChange={(checked) =>
													setStatusFilter((prev) =>
														checked
															? [...prev, option.value]
															: prev.filter((value) => value !== option.value),
													)
												}
											>
												<option.icon className={option.color} />
												{option.label}
											</DropdownMenuCheckboxItem>
										))}
									</DropdownMenuContent>
								</DropdownMenu>
								<button
									type="button"
									aria-label="Remove status filter"
									onClick={() => setStatusFilter([])}
									className="grid h-full w-7 shrink-0 cursor-pointer place-items-center text-soft outline-none hover:bg-canvas dark:hover:bg-highlight hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:ring-inset"
								>
									<X className="size-3.5" />
								</button>
							</li>
						)}
						{priorityFilter.length > 0 && (
							<li className="flex h-7 min-w-0 max-w-full items-center divide-x divide-stroke border border-stroke bg-surface text-xs">
								<span className="flex shrink-0 items-center gap-1.5 px-2 text-sub">
									<SignalHigh className="size-3.5 text-soft" />
									Priority
								</span>
								<span className="shrink-0 px-2 text-soft">
									{priorityFilter.length > 1 ? "is any of" : "is"}
								</span>
								<DropdownMenu>
									<DropdownMenuTrigger className="h-full min-w-0 cursor-pointer truncate px-2 text-foreground outline-none hover:bg-canvas dark:hover:bg-highlight focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:ring-inset data-popup-open:bg-canvas dark:data-popup-open:bg-highlight">
										<span className="sr-only">Edit priority filter: </span>
										{priorityOptions
											.filter((option) => priorityFilter.includes(option.value))
											.map((option) => option.label)
											.join(", ")}
									</DropdownMenuTrigger>
									<DropdownMenuContent className="w-52">
										{priorityOptions.map((option) => (
											<DropdownMenuCheckboxItem
												key={option.value}
												checked={priorityFilter.includes(option.value)}
												onCheckedChange={(checked) =>
													setPriorityFilter((prev) =>
														checked
															? [...prev, option.value]
															: prev.filter((value) => value !== option.value),
													)
												}
											>
												<option.icon className={option.color} />
												{option.label}
											</DropdownMenuCheckboxItem>
										))}
									</DropdownMenuContent>
								</DropdownMenu>
								<button
									type="button"
									aria-label="Remove priority filter"
									onClick={() => setPriorityFilter([])}
									className="grid h-full w-7 shrink-0 cursor-pointer place-items-center text-soft outline-none hover:bg-canvas dark:hover:bg-highlight hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:ring-inset"
								>
									<X className="size-3.5" />
								</button>
							</li>
						)}
						{dateFilter.length > 0 && (
							<li className="flex h-7 min-w-0 max-w-full items-center divide-x divide-stroke border border-stroke bg-surface text-xs">
								<span className="flex shrink-0 items-center gap-1.5 px-2 text-sub">
									<Calendar className="size-3.5 text-soft" />
									Dates
								</span>
								<span className="shrink-0 px-2 text-soft">
									{dateFilter.length > 1 ? "is any of" : "is"}
								</span>
								<DropdownMenu>
									<DropdownMenuTrigger className="h-full min-w-0 cursor-pointer truncate px-2 text-foreground outline-none hover:bg-canvas dark:hover:bg-highlight focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:ring-inset data-popup-open:bg-canvas dark:data-popup-open:bg-highlight">
										<span className="sr-only">Edit dates filter: </span>
										{dateFilterOptions
											.filter((option) => dateFilter.includes(option.value))
											.map((option) => option.label)
											.join(", ")}
									</DropdownMenuTrigger>
									<DropdownMenuContent className="w-52">
										{dateFilterOptions.map((option) => (
											<DropdownMenuCheckboxItem
												key={option.value}
												checked={dateFilter.includes(option.value)}
												onCheckedChange={(checked) =>
													setDateFilter((prev) =>
														checked
															? [...prev, option.value]
															: prev.filter((value) => value !== option.value),
													)
												}
											>
												<Calendar />
												{option.label}
											</DropdownMenuCheckboxItem>
										))}
									</DropdownMenuContent>
								</DropdownMenu>
								<button
									type="button"
									aria-label="Remove dates filter"
									onClick={() => setDateFilter([])}
									className="grid h-full w-7 shrink-0 cursor-pointer place-items-center text-soft outline-none hover:bg-canvas dark:hover:bg-highlight hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:ring-inset"
								>
									<X className="size-3.5" />
								</button>
							</li>
						)}
					</ul>
					<Button
						variant="ghost"
						size="sm"
						onClick={() => {
							setStatusFilter([]);
							setPriorityFilter([]);
							setDateFilter([]);
						}}
						className="h-7 text-xs"
					>
						Clear filters
					</Button>
				</div>
			)}

			{visibleTasks.length > 0 ? (
				<ul className="-mx-3 mt-6">
					{visibleTasks.map((task) => (
						<TaskRow
							key={task.taskId}
							task={task}
							selected={selected.has(task.taskId)}
							showCheckbox={isSelecting}
							onToggle={() => toggleSelected(task.taskId)}
						/>
					))}
				</ul>
			) : (
				<p className="mt-6 border border-dashed border-stroke px-4 py-10 text-center text-sub">
					{normalizedQuery && filterCount
						? `No tasks match "${query.trim()}" with these filters`
						: normalizedQuery
							? `No tasks match "${query.trim()}"`
							: filterCount
								? "No tasks match these filters"
								: "No tasks yet"}
				</p>
			)}

			<TaskDetailsDialog />
		</section>
	);
}

function TaskRow({
	task,
	selected,
	showCheckbox,
	onToggle,
}: {
	task: Task;
	selected: boolean;
	showCheckbox: boolean;
	onToggle: () => void;
}) {
	const status =
		statusOptions.find((option) => option.value === task.taskStatus) ?? statusOptions[0];
	const priority =
		priorityOptions.find((option) => option.value === task.taskPriority) ?? priorityOptions[0];
	const StatusIcon = status.icon;
	const PriorityIcon = priority.icon;
	const days = spanInDays(task.taskStartDate, task.taskDueDate);

	return (
		<li
			className={cn(
				"group relative grid h-11 grid-cols-[1rem_auto_minmax(0,1fr)_3.25rem] items-center gap-x-4 px-3 hover:bg-canvas dark:hover:bg-highlight",
				"sm:grid-cols-[1rem_6.5rem_2rem_4.75rem_minmax(0,1fr)_3.25rem_3.25rem] sm:gap-x-5",
				selected && "bg-active hover:bg-active",
			)}
		>
			<label className="relative z-10 grid size-4 place-items-center">
				<input
					type="checkbox"
					aria-label={`Select ${task.taskName}`}
					checked={selected}
					onChange={onToggle}
					className={cn(
						"peer size-4 cursor-pointer appearance-none border border-stroke-strong bg-surface outline-none transition-opacity",
						"checked:border-primary checked:bg-primary focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/25",
						"opacity-0 group-hover:opacity-100 checked:opacity-100 max-sm:opacity-100 pointer-coarse:opacity-100",
						showCheckbox && "opacity-100",
					)}
				/>
				<Check
					className="pointer-events-none absolute size-3 text-primary-foreground opacity-0 peer-checked:opacity-100"
					strokeWidth={3}
				/>
			</label>

			<span className="flex items-center gap-2 text-sub">
				<StatusIcon className={cn("size-4 shrink-0", status.color)} />
				<span className="truncate">{status.label}</span>
			</span>

			<span
				className="hidden text-sub sm:block"
				title={`${days} ${days === 1 ? "day" : "days"} from start to due`}
			>
				{days}d
			</span>

			<span className="hidden items-center gap-2 text-sub sm:flex">
				<PriorityIcon className={cn("size-4 shrink-0", priority.color)} />
				{priority.label}
			</span>

			<DialogTrigger
				handle={taskDetailsHandle}
				payload={task}
				className={cn(
					"cursor-pointer truncate text-left font-semibold text-foreground outline-none",
					"after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring/25 focus-visible:after:ring-inset",
					task.taskStatus === "completed" && "font-medium text-soft",
				)}
			>
				{task.taskName}
			</DialogTrigger>

			<time dateTime={task.taskStartDate} className="hidden text-right text-sub sm:block">
				<span className="sr-only">Starts </span>
				{formatDate(task.taskStartDate)}
			</time>

			<time dateTime={task.taskDueDate} className="text-right text-sub">
				<span className="sr-only">Due </span>
				{formatDate(task.taskDueDate)}
			</time>
		</li>
	);
}
