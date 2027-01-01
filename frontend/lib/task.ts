export type TaskStatus = "not-started" | "in-progress" | "completed";
export type TaskPriority = "none" | "urgent" | "high" | "medium" | "low";

export type NewTask = {
	taskName: string;
	taskDescription: string;
	taskStatus: TaskStatus;
	taskPriority: TaskPriority;
	taskStartDate: string;
	taskDueDate: string;
};

export type Task = NewTask & { taskId: string; isCreating?: boolean };
export type TaskEdit = Omit<NewTask, "taskStartDate">;

export type TaskResult =
	| { status: "success"; message: string }
	| { status: "failed"; error: string };
