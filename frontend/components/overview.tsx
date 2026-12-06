import { CircleCheck, CircleDashed, CircleDashedCheck, LayoutList } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Task } from "../lib/task";
import { CreateTaskDialog } from "./create-task-dialog";

export default function Overview({ tasks }: { tasks: Task[] }) {
	const notStarted = tasks.filter((task) => task.taskStatus === "not-started");
	const inProgress = tasks.filter((task) => task.taskStatus === "in-progress");
	const completed = tasks.filter((task) => task.taskStatus === "completed");
	const open = tasks.length - completed.length;
	const urgentWaiting = notStarted.filter((task) => task.taskPriority === "urgent").length;
	const highPriorityOpen = inProgress.filter(
		(task) => task.taskPriority === "urgent" || task.taskPriority === "high",
	).length;
	const completedShare = tasks.length ? Math.round((completed.length / tasks.length) * 100) : 0;

	const stats = [
		{
			label: "Total tasks",
			color: "text-primary",
			icon: LayoutList,
			value: tasks.length,
			note: open ? `${open} still open` : "Nothing open",
		},
		{
			label: "Not started",
			color: "text-soft",
			icon: CircleDashed,
			value: notStarted.length,
			note: urgentWaiting ? `${urgentWaiting} urgent waiting` : "Nothing urgent waiting",
		},
		{
			label: "In progress",
			color: "text-progress",
			icon: CircleDashedCheck,
			value: inProgress.length,
			note: highPriorityOpen
				? `${highPriorityOpen} high-priority open`
				: "No high-priority work open",
		},
		{
			label: "Completed",
			color: "text-success",
			icon: CircleCheck,
			value: completed.length,
			note: completed.length ? `${completedShare}% of all tasks` : "Nothing completed yet",
		},
	];

	return (
		<section aria-labelledby="overview-heading">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<h2 id="overview-heading" className="text-base font-medium text-foreground">
						Overview
					</h2>
					<p className="mt-1 text-sub">See a quick summary of your tasks, progress, and workload</p>
				</div>
				<CreateTaskDialog />
			</div>

			<dl className="mt-4 grid grid-cols-1 border border-stroke sm:grid-cols-2 lg:grid-cols-4">
				{stats.map(({ label, color, icon: Icon, value, note }, index) => (
					<div
						key={label}
						className={cn(
							"flex flex-col border-stroke p-4",
							index > 0 && "border-t",
							index === 1 && "sm:border-t-0 sm:border-l",
							index === 2 && "lg:border-t-0 lg:border-l",
							index === 3 && "sm:border-l lg:border-t-0",
						)}
					>
						<dt className="flex items-center justify-between gap-2 font-medium text-foreground">
							{label}
							<Icon className={cn("size-4", color)} />
						</dt>
						<dd className="tabular mt-2 text-2xl font-semibold text-foreground">{value}</dd>
						<dd className="mt-3 text-xs text-soft">{note}</dd>
					</div>
				))}
			</dl>
		</section>
	);
}
