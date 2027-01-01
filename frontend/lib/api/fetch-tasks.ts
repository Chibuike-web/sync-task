import { cacheLife, cacheTag } from "next/cache";
import type { Task } from "@/lib/task";

export async function fetchTasks(userId: string, session: string): Promise<Task[] | null> {
	"use cache";

	cacheLife("max");
	cacheTag(`tasks:${userId}`);

	const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tasks`, {
		headers: { Cookie: `token_tasks_${userId}=${session}` },
	});

	if (response.status === 401 || response.status === 404) return null;
	if (!response.ok) throw new Error("Could not load tasks.");

	const { tasks } = await response.json();
	return tasks;
}
