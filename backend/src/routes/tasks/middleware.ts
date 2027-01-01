import { eq } from "drizzle-orm";
import type { NextFunction, Request, Response } from "express";
import { db } from "../../../tasks/lib";
import { users } from "../../../tasks/lib/schema";
import { verifySessionToken } from "../lib/session";

export async function middleware(
	req: Request & { userId?: string },
	res: Response,
	next: NextFunction,
) {
	try {
		const session = Object.entries(req.cookies ?? {}).find(([name]) =>
			name.startsWith("token_tasks_"),
		);
		if (!session)
			return res.status(401).json({ status: "failed", error: "Sign in again to save changes." });
		const [cookieName, token] = session;

		if (typeof token !== "string" || !token)
			return res.status(401).json({ status: "failed", error: "Please sign in again." });

		const payload = await verifySessionToken(token);
		const userId = payload.userId as string;

		const user = await db.query.users.findFirst({
			where: eq(users.id, userId),
		});
		if (!user) {
			res.clearCookie(cookieName);
			return res
				.status(404)
				.json({ status: "failed", error: "User not found", redirect: "/sign-up" });
		}

		req.userId = userId;
		return next();
	} catch (error) {
		const err = error as { code?: string };
		if (err.code === "ERR_JWT_EXPIRED") {
			console.error("Session expired");
			return res
				.status(401)
				.json({ status: "failed", error: "Your session expired. Please sign in again." });
		}
		return res
			.status(401)
			.json({
				status: "failed",
				error: "Your session is invalid or expired. Please sign in again.",
				redirect: "/sign-in",
			});
	}
}
