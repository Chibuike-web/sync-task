"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import type { TaskResult } from "@/lib/task";

export async function completeTasks(userId: string, taskIds: string[]): Promise<TaskResult> {
	if (!z.uuid().safeParse(userId).success)
		return { status: "failed", error: "Sign in again to save changes." };
	if (!z.array(z.uuid()).min(1).safeParse(taskIds).success)
		return { status: "failed", error: "Invalid task selection." };
	const cookieName = `token_tasks_${userId}`;
	const session = (await cookies()).get(cookieName);
	if (!session) return { status: "failed", error: "Sign in again to save changes." };
	const failed = { status: "failed", error: "Could not save changes. Please try again." } as const;
	try {
		const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tasks/bulk`, {
			method: "POST",
			headers: { "Content-Type": "application/json", Cookie: `${cookieName}=${session.value}` },
			body: JSON.stringify({ action: "complete", taskIds }),
		});
		if (!response.ok) {
			if (response.status === 404) refresh();
			if (response.status >= 500) return failed;
			const result = z
				.object({ status: z.literal("failed"), error: z.string().trim().min(1) })
				.safeParse(await response.json().catch(() => null));
			if (result.success) return result.data;
			if (response.status === 401)
				return { status: "failed", error: "Sign in again to save changes." };
			return failed;
		}
	} catch (error) {
		console.error(error);
		return {
			status: "failed",
			error: "Could not reach SyncTask. Check your connection and try again.",
		};
	}
	refresh();
	return { status: "success", message: "Changes saved." };
}
