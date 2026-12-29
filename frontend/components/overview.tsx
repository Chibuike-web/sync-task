import { CircleCheck, CircleDashed, CircleDashedCheck, LayoutList } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Task } from "../lib/task";
import { CreateTaskDialog } from "./create-task-dialog";
import { PriorityDonut } from "./priority-donut";
import { TaskSchedule } from "./task-schedule";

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
			label: "In progress",
			color: "text-progress",
			icon: CircleDashedCheck,
			value: inProgress.length,
			note: highPriorityOpen
				? `${highPriorityOpen} high-priority open`
				: "No high-priority work open",
		},
		{
			label: "Not started",
			color: "text-soft",
			icon: CircleDashed,
			value: notStarted.length,
			note: urgentWaiting ? `${urgentWaiting} urgent waiting` : "Nothing urgent waiting",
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
			<div className="flex items-center justify-between gap-4">
				<h2 id="overview-heading" className="text-base font-medium text-foreground">
					Overview
				</h2>
				<CreateTaskDialog />
			</div>

			<dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
				{stats.map(({ label, color, icon: Icon, value, note }) => (
					<div key={label} className="flex flex-col bg-highlight p-4">
						<dt className="flex items-center justify-between gap-2 font-medium text-foreground">
							{label}
							<Icon className={cn("size-4", color)} />
						</dt>
						<dd className="tabular mt-2 text-2xl leading-7 font-semibold text-foreground">
							{value}
						</dd>
						<dd className="mt-1 text-xs text-sub">{note}</dd>
					</div>
				))}
			</dl>

			<div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-4">
				<TaskSchedule tasks={tasks} />
				<PriorityDonut tasks={tasks} />
			</div>
		</section>
	);
}
