import { z } from "zod";

export function normalizeTaskStatus(value: string) {
	if (value === "not started") return "not-started";
	if (value === "in progress" || value === "started") return "in-progress";
	return value;
}

export const taskIdSchema = z.uuid();

const taskFields = z.object({
	taskName: z.string().trim().min(1),
	taskDescription: z.string(),
	taskStatus: z
		.string()
		.transform(normalizeTaskStatus)
		.pipe(z.enum(["not-started", "in-progress", "completed"])),
	taskPriority: z.enum(["none", "urgent", "high", "medium", "low"]),
	taskStartDate: z.iso.date(),
	taskDueDate: z.union([z.iso.date(), z.literal("")]),
});

export const createTaskSchema = taskFields.extend({
	taskDueDate: taskFields.shape.taskDueDate.default(""),
	taskDescription: taskFields.shape.taskDescription.default(""),
});

export const updateTaskSchema = z.object({
	data: taskFields.partial().optional(),
	completed: z.literal("completed").optional(),
});

export const taskSelectionSchema = z.object({
	action: z.enum(["complete", "delete"]),
	taskIds: z.array(taskIdSchema).min(1),
});
