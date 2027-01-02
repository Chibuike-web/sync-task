"use client";

import { startTransition, useOptimistic, useState } from "react";
import { CollapsingError } from "@/components/collapsing-error";
import { createTask } from "@/lib/api/create-task";
import { updateTask } from "@/lib/api/update-task";
import { completeTasks } from "@/lib/api/complete-tasks";
import { deleteTasks } from "@/lib/api/delete-tasks";

import TaskList from "./task-list";
import { CircleCheck, CircleDashed, CircleDashedCheck, LayoutList } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Task, NewTask, TaskEdit } from "../lib/task";
import { CreateTaskDialog } from "./create-task-dialog";
import { PriorityDonut } from "./priority-donut";
import { TaskSchedule } from "./task-schedule";

export default function WorkspaceTasks({
	userId,
	initialTasks,
}: {
	userId: string;
	initialTasks: Task[];
}) {
	const [tasks, setOptimisticTasks] = useOptimistic(initialTasks);
	const [taskError, setTaskError] = useState("");

	function handleCreateTask(data: NewTask) {
		setTaskError("");
		const task = { ...data, taskId: crypto.randomUUID(), isCreating: true };
		setOptimisticTasks((prev) => [...prev, task]);
		return createTask(userId, data);
	}

	function handleUpdateTask(taskId: string, data: TaskEdit) {
		setTaskError("");
		setOptimisticTasks((prev) =>
			prev.map((task) => (task.taskId === taskId ? { ...task, ...data } : task)),
		);
		return updateTask(userId, taskId, data);
	}

	function handleCompleteTasks(taskIds: string[]) {
		setTaskError("");
		startTransition(async () => {
			setOptimisticTasks((prev) =>
				prev.map((task) =>
					taskIds.includes(task.taskId) ? { ...task, taskStatus: "completed" } : task,
				),
			);
			try {
				const result = await completeTasks(userId, taskIds);
				if (result.status === "failed") setTaskError(result.error);
			} catch (error) {
				console.error(error);
				setTaskError("Could not confirm changes. Reload to check your tasks.");
			}
		});
	}

	function handleDeleteTasks(taskIds: string[]) {
		setTaskError("");
		startTransition(async () => {
			setOptimisticTasks((prev) => prev.filter((task) => !taskIds.includes(task.taskId)));
			try {
				const result = await deleteTasks(userId, taskIds);
				if (result.status === "failed") setTaskError(result.error);
			} catch (error) {
				console.error(error);
				setTaskError("Could not confirm changes. Reload to check your tasks.");
			}
		});
	}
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
		<>
			<section aria-labelledby="overview-heading" hidden={tasks.length === 0}>
				<div className="flex items-center justify-between gap-4">
					<h2 id="overview-heading" className="text-base font-medium text-foreground">
						Overview
					</h2>
					<CreateTaskDialog onCreate={handleCreateTask} />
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
			<div className={tasks.length ? "mt-12" : "grid min-h-[calc(100dvh-10rem)] content-center"}>
				<TaskList
					tasks={tasks}
					onEdit={handleUpdateTask}
					onComplete={handleCompleteTasks}
					onDelete={handleDeleteTasks}
				/>
			</div>
			<CollapsingError
				message={taskError}
				className={cn(
					"fixed bottom-6 left-1/2 z-50 w-max max-w-[calc(100vw-3rem)] -translate-x-1/2",
					taskError && "shadow-lg",
				)}
			>
				{(message) => (
					<div role="alert" className="flex items-center gap-4 bg-surface p-4 text-danger">
						{message}
						<button type="button" onClick={() => setTaskError("")}>
							Dismiss
						</button>
					</div>
				)}
			</CollapsingError>
		</>
	);
}
