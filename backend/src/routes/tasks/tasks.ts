import bcrypt from "bcrypt";
import { and, eq } from "drizzle-orm";
import { type Request, type Response, Router } from "express";
import { v4 as uuidv4 } from "uuid";
import { authSchema } from "../../../schemas/auth-schema";
import { db } from "../../../tasks/lib/index";
import { tasks, users } from "../../../tasks/lib/schema";
import { createSession } from "../lib/session";
import { middleware } from "./middleware";

const router = Router();
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_REDIRECT_URI = process.env.REDIRECT_URI;
const FRONTEND_URL = process.env.FRONTEND_URL;

function splitName(fullName: string) {
	const trimmedName = fullName.trim();
	if (!trimmedName) return { firstName: "Google", lastName: "User" };
	const [firstName, ...rest] = trimmedName.split(" ");
	return { firstName, lastName: rest.join(" ") || "User" };
}

router.get("/auth/google", (_, res: Response) => {
	if (!GOOGLE_CLIENT_ID || !GOOGLE_REDIRECT_URI) {
		return res.status(500).json({ error: "Google OAuth env variables are not configured" });
	}

	const params = new URLSearchParams({
		client_id: GOOGLE_CLIENT_ID,
		redirect_uri: GOOGLE_REDIRECT_URI,
		response_type: "code",
		scope: "openid email profile",
		access_type: "offline",
		prompt: "consent",
	});

	const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
	return res.status(200).json({ authUrl });
});

router.get("/auth/google/callback", async (req: Request, res: Response) => {
	try {
		if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI || !FRONTEND_URL) {
			return res.status(500).json({ error: "Google OAuth env variables are not configured" });
		}

		const code = typeof req.query.code === "string" ? req.query.code : "";
		if (!code) return res.status(400).json({ error: "Missing OAuth code" });

		const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({
				code,
				client_id: GOOGLE_CLIENT_ID,
				client_secret: GOOGLE_CLIENT_SECRET,
				redirect_uri: GOOGLE_REDIRECT_URI,
				grant_type: "authorization_code",
			}).toString(),
		});

		const tokenData = await tokenRes.json();
		if (!tokenRes.ok || !tokenData.access_token) {
			return res.status(400).json({
				error: "Failed to exchange Google auth code",
				details: tokenData?.error || "Invalid token response",
			});
		}

		const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
			headers: { Authorization: `Bearer ${tokenData.access_token}` },
		});
		const profile = await profileRes.json();

		if (!profileRes.ok || !profile?.email) {
			return res.status(400).json({
				error: "Failed to fetch Google profile",
				details: profile?.error || "Email is missing in profile",
			});
		}

		let existingUser = await db.query.users.findFirst({
			where: eq(users.email, profile.email),
		});

		if (!existingUser) {
			const name = splitName(profile.name || "");
			const hashedPassword = await bcrypt.hash(crypto.randomUUID(), 10);
			const userId = crypto.randomUUID();

			db.insert(users)
				.values({
					id: userId,
					firstName: name.firstName,
					lastName: name.lastName,
					email: profile.email,
					password: hashedPassword,
				})
				.run();

			existingUser = await db.query.users.findFirst({
				where: eq(users.id, userId),
			});
		}

		if (!existingUser) {
			return res.status(500).json({ error: "Failed to create or load user" });
		}

		const token = await createSession(existingUser.id);
		const cookieName = `token_tasks_${existingUser.id}`;

		res.cookie(cookieName, token, {
			httpOnly: true,
			secure: true,
			sameSite: "lax",
		});
		return res.redirect(`${FRONTEND_URL}/${existingUser.id}`);
	} catch (error) {
		return res.status(500).json({
			status: "failed",
			error: error instanceof Error ? error.message : "Internal server error",
		});
	}
});

router.post("/sign-up", async (req: Request, res: Response) => {
	try {
		const parsedInput = authSchema.safeParse(req.body);
		if (!parsedInput.success) return res.status(400).json({ error: "Invalid input" });

		const { firstName, lastName, email, password } = parsedInput.data;
		const existingUser = await db.query.users.findFirst({
			where: eq(users.email, email),
		});
		if (existingUser) return res.status(409).json({ error: "User already exist. Log in instead" });

		const hashedPassword = await bcrypt.hash(password, 10);
		const userId = crypto.randomUUID();
		db.insert(users)
			.values({
				id: userId,
				firstName,
				lastName,
				email,
				password: hashedPassword,
			})
			.run();

		return res.status(200).json({ message: "User successfully registered" });
	} catch (error) {
		return res.status(500).json({
			status: "failed",
			error: error instanceof Error ? error.message : "Internal server error",
		});
	}
});

router.post("/sign-in", async (req: Request, res: Response) => {
	try {
		const parsedInput = authSchema.safeParse(req.body);
		if (!parsedInput.success) return res.status(400).json({ error: "Invalid input" });

		const { email, password } = parsedInput.data;
		const existingUser = await db.query.users.findFirst({
			where: eq(users.email, email),
		});
		if (!existingUser)
			return res.status(404).json({ error: "User doesn't exist. Sign up instead" });

		const isMatch = await bcrypt.compare(password, existingUser.password);
		if (!isMatch) return res.status(401).json({ error: "Wrong password" });

		const token = await createSession(existingUser.id);

		const cookieName = `token_tasks_${existingUser.id}`;
		res.cookie(cookieName, token, { httpOnly: true, secure: true, sameSite: "lax" });
		return res.json({ id: existingUser.id, message: "Signed in successfully" });
	} catch (error) {
		return res.status(500).json({
			status: "failed",
			error: error instanceof Error ? error.message : "Internal server error",
		});
	}
});

router.post("/log-out", (req, res) => {
	const { id } = req.body;

	res.clearCookie(`token_tasks_${id}`, {
		httpOnly: true,
		secure: true,
		sameSite: "lax",
		path: "/",
	});

	return res.json({ status: "success" });
});
type AuthenticatedRequest = Request & {
	userId?: string;
};

router.get("/user", middleware, async (req: AuthenticatedRequest, res: Response) => {
	try {
		if (!req.userId) return res.status(401).json({ status: "failed", error: "No id available" });

		const user = await db.query.users.findFirst({
			where: eq(users.id, req.userId),
		});
		if (!user) {
			return res.status(404).json({ status: "failed", error: "User does not exist" });
		}
		return res.status(200).json({
			name: [user.firstName, user.lastName].filter(Boolean).join(" "),
			email: user.email,
			id: user.id,
		});
	} catch (error) {
		return res.status(500).json({
			status: "failed",
			error: error instanceof Error ? error.message : "Internal server error",
		});
	}
});

router.get("/tasks", middleware, async (req: AuthenticatedRequest, res: Response) => {
	try {
		if (!req.userId) return res.status(401).json({ status: "failed", error: "No id available" });

		const userTasks = await db.query.tasks.findMany({
			where: eq(tasks.userId, req.userId),
		});
		return res.status(200).json(userTasks || []);
	} catch (error) {
		return res.status(500).json({
			status: "failed",
			error: error instanceof Error ? error.message : "Internal server error",
		});
	}
});

router.post("/tasks", middleware, async (req: AuthenticatedRequest, res: Response) => {
	const { taskName, taskDescription, taskStatus, taskPriority, taskStartDate, taskDueDate } =
		req.body;
	if (
		!taskName ||
		!taskDescription ||
		!taskStatus ||
		!taskPriority ||
		!taskStartDate ||
		!taskDueDate
	) {
		return res.status(400).json({ error: "All fields are required" });
	}

	try {
		if (!req.userId) {
			return res.status(401).json({ status: "failed", error: "No id available" });
		}
		const newTask = db
			.insert(tasks)
			.values({
				taskId: uuidv4(),
				userId: req.userId,
				taskName,
				taskDescription,
				taskStatus,
				taskPriority,
				taskStartDate,
				taskDueDate,
			})
			.returning()
			.get();

		return res.status(200).json(newTask);
	} catch (error) {
		return res.status(500).json({
			status: "failed",
			error: error instanceof Error ? error.message : "Internal server error",
		});
	}
});

router.delete("/:taskId", middleware, async (req: AuthenticatedRequest, res: Response) => {
	const taskId = req.params.taskId;
	if (!taskId.trim()) return res.status(400).json({ error: "Task Id is required" });
	try {
		if (!req.userId) {
			return res.status(401).json({ status: "failed", error: "No id available" });
		}
		const deleted = await db
			.delete(tasks)
			.where(and(eq(tasks.userId, req.userId), eq(tasks.taskId, taskId)))
			.returning();
		if (deleted.length === 0) {
			return res.status(404).json({ message: "Task not found" });
		}
		return res.status(200).json({ message: "Task deleted successfully", tasks: deleted });
	} catch (error) {
		return res.status(500).json({
			status: "failed",
			error: error instanceof Error ? error.message : "Internal server error",
		});
	}
});

router.put("/:taskId", middleware, async (req: AuthenticatedRequest, res: Response) => {
	const { taskId } = req.params;
	if (!taskId) return res.status(400).json({ message: "Id is missing" });
	try {
		if (!req.userId) {
			return res.status(401).json({ status: "failed", error: "No id available" });
		}

		const { data, completed } = req.body;

		const updateData: Record<string, string> = {};

		if (data) {
			const { taskName, taskDescription, taskStatus, taskPriority, taskStartDate, taskDueDate } =
				data;
			if (taskName !== undefined) updateData.taskName = taskName;
			if (taskDescription !== undefined) updateData.taskDescription = taskDescription;
			if (taskStatus !== undefined) updateData.taskStatus = taskStatus;
			if (taskPriority !== undefined) updateData.taskPriority = taskPriority;
			if (taskStartDate !== undefined) updateData.taskStartDate = taskStartDate;
			if (taskDueDate !== undefined) updateData.taskDueDate = taskDueDate;
		}
		if (completed) {
			updateData.taskStatus = completed;
		}

		if (Object.keys(updateData).length === 0)
			return res.status(400).json({ error: "No valid fields to update" });
		const updated = await db
			.update(tasks)
			.set(updateData)
			.where(and(eq(tasks.userId, req.userId), eq(tasks.taskId, taskId)))
			.returning();
		if (updated.length === 0) return res.status(404).json({ message: "Task not found" });

		return res.status(200).json({ message: "Task updated successfully", tasks: updated });
	} catch (error) {
		return res.status(500).json({
			status: "failed",
			error: error instanceof Error ? error.message : "Internal server error",
		});
	}
});

export default router;
