export type TaskStatus = "not-started" | "in-progress" | "completed";
export type TaskPriority = "urgent" | "high" | "medium" | "low";

export type Task = {
	taskId: string;
	taskName: string;
	taskDescription: string;
	taskStatus: TaskStatus;
	taskPriority: TaskPriority;
	taskStartDate: string;
	taskDueDate: string;
};

export const sampleTasks: Task[] = [
	{
		taskId: "1",
		taskName: "Plan product roadmap",
		taskDescription: "Outline the next two quarters",
		taskStatus: "not-started",
		taskPriority: "urgent",
		taskStartDate: "2026-08-24",
		taskDueDate: "2026-08-30",
	},
	{
		taskId: "2",
		taskName: "Review onboarding copy",
		taskDescription: "Tighten the welcome emails",
		taskStatus: "in-progress",
		taskPriority: "high",
		taskStartDate: "2026-08-26",
		taskDueDate: "2026-09-02",
	},
	{
		taskId: "3",
		taskName: "Sync calendar events with tasks",
		taskDescription: "Map Google Calendar events to tasks",
		taskStatus: "in-progress",
		taskPriority: "urgent",
		taskStartDate: "2026-08-28",
		taskDueDate: "2026-09-12",
	},
	{
		taskId: "4",
		taskName: "Draft Q3 investor update",
		taskDescription: "Summarise growth and runway",
		taskStatus: "not-started",
		taskPriority: "medium",
		taskStartDate: "2026-09-01",
		taskDueDate: "2026-09-05",
	},
	{
		taskId: "5",
		taskName: "Fix sign-in error messages",
		taskDescription: "Make auth errors accessible",
		taskStatus: "completed",
		taskPriority: "high",
		taskStartDate: "2026-08-18",
		taskDueDate: "2026-08-21",
	},
	{
		taskId: "6",
		taskName: "Set up weekly team sync",
		taskDescription: "Recurring Monday meeting",
		taskStatus: "completed",
		taskPriority: "low",
		taskStartDate: "2026-08-19",
		taskDueDate: "2026-08-19",
	},
	{
		taskId: "7",
		taskName: "Write release notes",
		taskDescription: "Cover the new workspace",
		taskStatus: "not-started",
		taskPriority: "low",
		taskStartDate: "2026-09-08",
		taskDueDate: "2026-09-10",
	},
	{
		taskId: "8",
		taskName: "Audit notification settings",
		taskDescription: "Check defaults for new users",
		taskStatus: "not-started",
		taskPriority: "medium",
		taskStartDate: "2026-09-03",
		taskDueDate: "2026-09-17",
	},
];
