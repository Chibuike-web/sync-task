import { cn } from "@/lib/utils";
import type { Task } from "../lib/task";
import { priorityOptions } from "./task-meta";

export function PriorityDonut({ tasks }: { tasks: Task[] }) {
	const openTasks = tasks.filter((task) => task.taskStatus !== "completed");

	const slices = priorityOptions
		.filter(
			(option) => option.value !== "none" || openTasks.some((task) => task.taskPriority === "none"),
		)
		.map((option) => {
			const count = openTasks.filter((task) => task.taskPriority === option.value).length;
			const share = openTasks.length ? (count / openTasks.length) * 100 : 0;
			return { ...option, count, share };
		});

	return (
		<section
			aria-labelledby="priority-chart-heading"
			className="flex h-80 flex-col bg-highlight p-4 text-xs text-sub"
		>
			<h3 id="priority-chart-heading" className="text-sm leading-7 font-medium text-foreground">
				Open tasks by priority
			</h3>
			<div className={cn("relative mx-auto mt-2", slices.length > 4 ? "size-32" : "size-36")}>
				<svg
					viewBox="0 0 144 144"
					fill="none"
					strokeWidth={15}
					aria-hidden="true"
					className="-rotate-90"
				>
					<circle cx={72} cy={72} r={64} className="stroke-highlight" />
					{slices.map((slice, index) => {
						if (slice.count === 0) return null;
						const start = slices.slice(0, index).reduce((total, { share }) => total + share, 0);
						const gap = slice.share === 100 ? 0 : 1;

						return (
							<circle
								key={slice.value}
								cx={72}
								cy={72}
								r={64}
								pathLength={100}
								stroke="currentColor"
								strokeDasharray={`${slice.share - gap} ${100 - slice.share + gap}`}
								strokeDashoffset={-(start + gap / 2)}
								className={slice.color}
							/>
						);
					})}
				</svg>
				<p className="absolute inset-0 flex flex-col items-center justify-center">
					<span className="text-2xl leading-7 font-semibold tracking-[-0.02em] text-foreground">
						{openTasks.length}
					</span>{" "}
					{openTasks.length === 1 ? "open task" : "open tasks"}
				</p>
			</div>
			<ul className="mt-auto space-y-1">
				{slices.map((slice) => (
					<li key={slice.value} className="flex h-5 items-center gap-2">
						<span className={cn("size-2 bg-current", slice.color)} />
						<span className="flex-1">{slice.label}</span>
						<span className="font-medium text-foreground">{slice.count}</span>
						<span className="w-8 text-right">{Math.round(slice.share)}%</span>
					</li>
				))}
			</ul>
		</section>
	);
}
