import bcrypt from "bcrypt";
import { and, count, eq, inArray } from "drizzle-orm";
import { type Request, type Response, Router } from "express";
import { rateLimit } from "express-rate-limit";
import { v4 as uuidv4 } from "uuid";
import { authSchema, userIdSchema } from "../../../schemas/auth-schema";
import {
	createTaskSchema,
	normalizeTaskStatus,
	taskIdSchema,
	taskSelectionSchema,
	updateTaskSchema,
} from "../../../schemas/task-schema";
import { db } from "../../../tasks/lib/index";
import { tasks, users } from "../../../tasks/lib/schema";
import { createSession } from "../lib/session";
import { middleware } from "./middleware";

type ApiResponse<T> = Response<({ status: "success" } & T) | { status: "failed"; error: string }>;

const router = Router();
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_REDIRECT_URI = process.env.REDIRECT_URI;
const FRONTEND_URL = process.env.FRONTEND_URL;

const signUpLimiter = rateLimit({
	windowMs: 60 * 60 * 1000,
	limit: 10,
	standardHeaders: "draft-8",
	legacyHeaders: false,
	message: { status: "failed", error: "Too many sign-up attempts. Try again in an hour." },
});

const signInLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 10,
	skipSuccessfulRequests: true,
	standardHeaders: "draft-8",
	legacyHeaders: false,
	message: { status: "failed", error: "Too many sign-in attempts. Try again in 15 minutes." },
});

router.post("/sign-up", signUpLimiter);
router.post("/sign-in", signInLimiter);

function splitName(fullName: string) {
	const trimmedName = fullName.trim();
	if (!trimmedName) return { firstName: "Google", lastName: "User" };
	const [firstName, ...rest] = trimmedName.split(" ");
	return { firstName, lastName: rest.join(" ") || "User" };
}

router.get("/auth/google", (_, res: ApiResponse<{ authUrl: string }>) => {
	if (!GOOGLE_CLIENT_ID || !GOOGLE_REDIRECT_URI) {
		return res
			.status(500)
			.json({ status: "failed", error: "Google sign-in is unavailable. Please try again later." });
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
	return res.status(200).json({ status: "success", authUrl });
});

router.get("/auth/google/callback", async (req: Request, res: ApiResponse<never>) => {
	try {
		if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI || !FRONTEND_URL) {
			return res.status(500).json({
				status: "failed",
				error: "Google sign-in is unavailable. Please try again later.",
			});
		}

		const code = typeof req.query.code === "string" ? req.query.code : "";
		if (!code) return res.status(400).json({ status: "failed", error: "Missing OAuth code" });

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
				status: "failed",
			});
		}

		const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
			headers: { Authorization: `Bearer ${tokenData.access_token}` },
		});
		const profile = await profileRes.json();

		if (!profileRes.ok || !profile?.email) {
			return res.status(400).json({
				error: "Failed to fetch Google profile",
				status: "failed",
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
			return res
				.status(500)
				.json({ status: "failed", error: "Could not sign in with Google. Please try again." });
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
		console.error(error);
		return res.status(500).json({
			status: "failed",
			error: "Could not sign in with Google. Please try again.",
		});
	}
});

router.post("/sign-up", async (req: Request, res: ApiResponse<{ message: string }>) => {
	try {
		const parsedInput = authSchema.safeParse(req.body);
		if (!parsedInput.success)
			return res.status(400).json({ status: "failed", error: "Invalid input" });

		const { firstName, lastName, email, password } = parsedInput.data;
		const existingUser = await db.query.users.findFirst({
			where: eq(users.email, email),
		});
		if (existingUser)
			return res
				.status(409)
				.json({ status: "failed", error: "User already exist. Log in instead" });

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

		return res.status(200).json({ status: "success", message: "User successfully registered" });
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			status: "failed",
			error: "Could not create your account. Please try again.",
		});
	}
});

router.post("/sign-in", async (req: Request, res: ApiResponse<{ id: string; message: string }>) => {
	try {
		const parsedInput = authSchema.safeParse(req.body);
		if (!parsedInput.success)
			return res.status(400).json({ status: "failed", error: "Invalid input" });

		const { email, password } = parsedInput.data;
		const existingUser = await db.query.users.findFirst({
			where: eq(users.email, email),
		});
		if (!existingUser)
			return res
				.status(404)
				.json({ status: "failed", error: "User doesn't exist. Sign up instead" });

		const isMatch = await bcrypt.compare(password, existingUser.password);
		if (!isMatch) return res.status(401).json({ status: "failed", error: "Wrong password" });

		const token = await createSession(existingUser.id);

		const cookieName = `token_tasks_${existingUser.id}`;
		res.cookie(cookieName, token, { httpOnly: true, secure: true, sameSite: "lax" });
		return res.json({ status: "success", id: existingUser.id, message: "Signed in successfully" });
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			status: "failed",
			error: "Could not sign in. Please try again.",
		});
	}
});

router.post("/log-out", (req, res: ApiResponse<{ status: "success" }>) => {
	const id = req.body?.id;
	if (!userIdSchema.safeParse(id).success)
		return res.status(400).json({ status: "failed", error: "Missing account ID." });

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

router.get(
	"/user",
	middleware,
	async (
		req: AuthenticatedRequest,
		res: ApiResponse<{ name: string; email: string; id: string }>,
	) => {
		try {
			if (!req.userId) return res.status(401).json({ status: "failed", error: "No id available" });

			const user = await db.query.users.findFirst({
				where: eq(users.id, req.userId),
			});
			if (!user) {
				return res.status(404).json({ status: "failed", error: "User does not exist" });
			}
			return res.status(200).json({
				status: "success",
				name: [user.firstName, user.lastName].filter(Boolean).join(" "),
				email: user.email,
				id: user.id,
			});
		} catch (error) {
			console.error(error);
			return res.status(500).json({
				status: "failed",
				error: "Could not load your profile. Please try again.",
			});
		}
	},
);

type TaskRecord = typeof tasks.$inferSelect;

router.get(
	"/tasks",
	middleware,
	async (req: AuthenticatedRequest, res: ApiResponse<{ tasks: TaskRecord[] }>) => {
		try {
			if (!req.userId) return res.status(401).json({ status: "failed", error: "No id available" });

			const userTasks = await db.query.tasks.findMany({
				where: eq(tasks.userId, req.userId),
			});
			return res.status(200).json({
				status: "success",
				tasks: userTasks.map((task) => ({
					...task,
					taskStatus: normalizeTaskStatus(task.taskStatus),
				})),
			});
		} catch (error) {
			console.error(error);
			return res.status(500).json({
				status: "failed",
				error: "Could not access tasks.",
			});
		}
	},
);

router.post(
	"/tasks",
	middleware,
	async (req: AuthenticatedRequest, res: ApiResponse<{ task: TaskRecord }>) => {
		const parsed = createTaskSchema.safeParse(req.body);
		if (!parsed.success)
			return res.status(400).json({ status: "failed", error: "Check the task fields and dates." });
		if (parsed.data.taskDueDate && parsed.data.taskDueDate < parsed.data.taskStartDate)
			return res
				.status(400)
				.json({ status: "failed", error: "Due date cannot precede the start date." });

		try {
			if (!req.userId) {
				return res.status(401).json({ status: "failed", error: "No id available" });
			}
			const newTask = db
				.insert(tasks)
				.values({
					taskId: uuidv4(),
					userId: req.userId,
					...parsed.data,
				})
				.returning()
				.get();

			return res.status(200).json({ status: "success", task: newTask });
		} catch (error) {
			console.error(error);
			return res.status(500).json({
				status: "failed",
				error: "Could not access tasks.",
			});
		}
	},
);

router.post(
	"/tasks/bulk",
	middleware,
	(req: AuthenticatedRequest, res: ApiResponse<{ message: string }>) => {
		if (!req.userId) return res.status(401).json({ status: "failed", error: "Sign in again." });
		const parsed = taskSelectionSchema.safeParse(req.body);
		if (!parsed.success)
			return res.status(400).json({ status: "failed", error: "Invalid task selection." });
		const { action, taskIds } = parsed.data;
		const owned = and(eq(tasks.userId, req.userId), inArray(tasks.taskId, taskIds));
		try {
			const changed = db.transaction((tx) => {
				if (tx.select({ total: count() }).from(tasks).where(owned).get()?.total !== taskIds.length)
					return false;
				if (action === "delete") tx.delete(tasks).where(owned).run();
				else tx.update(tasks).set({ taskStatus: "completed" }).where(owned).run();
				return true;
			});
			if (!changed)
				return res
					.status(404)
					.json({ status: "failed", error: "One or more tasks could not be found." });
			return res.json({
				status: "success",
				message: action === "delete" ? "Tasks deleted." : "Tasks completed.",
			});
		} catch (error) {
			console.error(error);
			return res.status(500).json({ status: "failed", error: "Could not change selected tasks." });
		}
	},
);

router.delete(
	"/:taskId",
	middleware,
	async (req: AuthenticatedRequest, res: ApiResponse<{ tasks: TaskRecord[] }>) => {
		const taskId = req.params.taskId;
		if (!taskIdSchema.safeParse(taskId).success)
			return res.status(400).json({ status: "failed", error: "Invalid task ID." });
		try {
			if (!req.userId) {
				return res.status(401).json({ status: "failed", error: "No id available" });
			}
			const deleted = await db
				.delete(tasks)
				.where(and(eq(tasks.userId, req.userId), eq(tasks.taskId, taskId)))
				.returning();
			if (deleted.length === 0) {
				return res.status(404).json({ status: "failed", error: "Task not found" });
			}
			return res.status(200).json({
				status: "success",
				tasks: deleted.map((task) => ({
					...task,
					taskStatus: normalizeTaskStatus(task.taskStatus),
				})),
			});
		} catch (error) {
			console.error(error);
			return res.status(500).json({
				status: "failed",
				error: "Could not access tasks.",
			});
		}
	},
);

router.put(
	"/:taskId",
	middleware,
	async (req: AuthenticatedRequest, res: ApiResponse<{ tasks: TaskRecord[] }>) => {
		const { taskId } = req.params;
		if (!taskIdSchema.safeParse(taskId).success)
			return res.status(400).json({ status: "failed", error: "Invalid task ID." });
		try {
			if (!req.userId) {
				return res.status(401).json({ status: "failed", error: "No id available" });
			}

			const parsed = updateTaskSchema.safeParse(req.body);
			if (!parsed.success)
				return res.status(400).json({ status: "failed", error: "Invalid task fields." });
			const updateData = parsed.data.data ?? {};
			if (parsed.data.completed) updateData.taskStatus = parsed.data.completed;
			if (!Object.keys(updateData).length)
				return res.status(400).json({ status: "failed", error: "No valid fields to update" });
			const owned = and(eq(tasks.userId, req.userId), eq(tasks.taskId, taskId));
			const current = db.select().from(tasks).where(owned).get();
			if (!current) return res.status(404).json({ status: "failed", error: "Task not found" });
			const dueDate = updateData.taskDueDate ?? current.taskDueDate;
			if (dueDate && dueDate < (updateData.taskStartDate ?? current.taskStartDate))
				return res
					.status(400)
					.json({ status: "failed", error: "Due date cannot precede the start date." });
			const updated = await db.update(tasks).set(updateData).where(owned).returning();
			if (updated.length === 0)
				return res.status(404).json({ status: "failed", error: "Task not found" });

			return res.status(200).json({
				status: "success",
				tasks: updated.map((task) => ({
					...task,
					taskStatus: normalizeTaskStatus(task.taskStatus),
				})),
			});
		} catch (error) {
			console.error(error);
			return res.status(500).json({
				status: "failed",
				error: "Could not access tasks.",
			});
		}
	},
);

export default router;
