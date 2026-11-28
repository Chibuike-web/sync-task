import { cacheLife } from "next/cache";
import { cookies } from "next/headers";

export async function getSession(userId: string) {
	"use cache: private";
	cacheLife("max");

	const cookieStore = await cookies();
	return cookieStore.get(`token_tasks_${userId}`)?.value ?? null;
}
