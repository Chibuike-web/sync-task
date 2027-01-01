"use server";

import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import { ZodError } from "zod";
import { failedResponseSchema, taskSelectionSchema, userIdSchema } from "@/lib/schemas/task-schema";
import type { TaskResult } from "@/lib/task";

export async function completeTasks(userId: string, taskIds: string[]): Promise<TaskResult> {
	try {
		if (!userIdSchema.safeParse(userId).success)
			return { status: "failed", error: "Sign in again to save changes." };

		if (!taskSelectionSchema.safeParse(taskIds).success)
			return { status: "failed", error: "Invalid task selection." };

		const cookieName = `token_tasks_${userId}`;
		const session = (await cookies()).get(cookieName);

		if (!session) return { status: "failed", error: "Sign in again to save changes." };

		const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tasks/bulk`, {
			method: "POST",
			headers: { "Content-Type": "application/json", Cookie: `${cookieName}=${session.value}` },
			body: JSON.stringify({ action: "complete", taskIds }),
		});

		if (!response.ok) {
			if (response.status === 401) {
				return { status: "failed", error: "Sign in again to save changes." };
			}

			if (response.status >= 500) {
				return { status: "failed", error: "Could not save changes. Please try again." };
			}

			const body = await response.json();
			return failedResponseSchema.parse(body);
		}

		updateTag(`tasks:${userId}`);
		return { status: "success", message: "Changes saved." };
	} catch (error) {
		console.error(error);

		if (error instanceof SyntaxError || error instanceof ZodError) {
			return { status: "failed", error: "Could not save changes. Please try again." };
		}

		return {
			status: "failed",
			error: "Could not reach SyncTask. Check your connection and try again.",
		};
	}
}
