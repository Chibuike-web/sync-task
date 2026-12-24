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

function daysFromToday(days: number) {
	return new Date(Date.now() + days * 86_400_000).toLocaleDateString("en-CA");
}

export function sampleTasks(): Task[] {
	return [
		{
			taskId: "1",
			taskName: "Plan product roadmap",
			taskDescription: "Outline the next two quarters",
			taskStatus: "not-started",
			taskPriority: "urgent",
			taskStartDate: daysFromToday(-10),
			taskDueDate: daysFromToday(-4),
		},
		{
			taskId: "2",
			taskName: "Review onboarding copy",
			taskDescription: "Tighten the welcome emails",
			taskStatus: "in-progress",
			taskPriority: "high",
			taskStartDate: daysFromToday(-8),
			taskDueDate: daysFromToday(-1),
		},
		{
			taskId: "3",
			taskName: "Sync calendar events with tasks",
			taskDescription: "Map Google Calendar events to tasks",
			taskStatus: "in-progress",
			taskPriority: "urgent",
			taskStartDate: daysFromToday(-6),
			taskDueDate: daysFromToday(9),
		},
		{
			taskId: "4",
			taskName: "Draft Q3 investor update",
			taskDescription: "Summarise growth and runway",
			taskStatus: "not-started",
			taskPriority: "medium",
			taskStartDate: daysFromToday(-2),
			taskDueDate: daysFromToday(2),
		},
		{
			taskId: "5",
			taskName: "Fix sign-in error messages",
			taskDescription: "Make auth errors accessible",
			taskStatus: "completed",
			taskPriority: "high",
			taskStartDate: daysFromToday(-16),
			taskDueDate: daysFromToday(-13),
		},
		{
			taskId: "6",
			taskName: "Set up weekly team sync",
			taskDescription: "Recurring Monday meeting",
			taskStatus: "completed",
			taskPriority: "low",
			taskStartDate: daysFromToday(-15),
			taskDueDate: daysFromToday(-15),
		},
		{
			taskId: "7",
			taskName: "Write release notes",
			taskDescription: "Cover the new workspace",
			taskStatus: "not-started",
			taskPriority: "low",
			taskStartDate: daysFromToday(5),
			taskDueDate: daysFromToday(7),
		},
		{
			taskId: "8",
			taskName: "Audit notification settings",
			taskDescription: "Check defaults for new users",
			taskStatus: "not-started",
			taskPriority: "medium",
			taskStartDate: daysFromToday(0),
			taskDueDate: daysFromToday(14),
		},
	];
}
