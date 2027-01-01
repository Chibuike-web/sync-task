import { z } from "zod";

export const userIdSchema = z.uuid();

export const taskIdSchema = z.uuid();

export const taskSelectionSchema = z.array(taskIdSchema).min(1);

export const failedResponseSchema = z.object({
	status: z.literal("failed"),
	error: z.string().trim().min(1),
});
