import { cacheLife, cacheTag } from "next/cache";

export type User = { id: string; name: string; email: string };

export async function fetchUser(userId: string, session: string): Promise<User | null> {
	"use cache";
	cacheLife("max");
	cacheTag(`user:${userId}`);

	const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/user`, {
		method: "GET",
		headers: { Cookie: `token_tasks_${userId}=${session}` },
	});

	if (response.status === 401 || response.status === 404) return null;
	if (!response.ok) throw new Error(`Failed to load user (${response.status})`);

	return response.json();
}
