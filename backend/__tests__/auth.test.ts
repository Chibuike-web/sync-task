import { Database } from "bun:sqlite";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { fork, type ChildProcess } from "node:child_process";
import { SignJWT } from "jose";

const testSecret = "integration-tests-only-secret";
let baseUrl: string;
let server: ChildProcess;
beforeAll(async () => {
	server = fork("./__tests__/server-fixture.ts", [], {
		execPath: Bun.which("node") ?? "node",
		execArgv: ["--import", "tsx"],
		env: { ...process.env, DATABASE_PATH: ":memory:", JWT_SECRET: testSecret },
		stdio: ["ignore", "ignore", "inherit", "ipc"],
	});
	const port = await new Promise<number>((resolve, reject) => {
		const timeout = setTimeout(() => {
			server.kill();
			reject(new Error("Test server startup timed out"));
		}, 15000);
		server.once("message", (message: { port: number }) => {
			clearTimeout(timeout);
			resolve(message.port);
		});
		server.once("error", (error) => {
			clearTimeout(timeout);
			reject(error);
		});
		server.once("exit", (code) => {
			clearTimeout(timeout);
			reject(new Error(`Test server exited: ${code}`));
		});
	});
	baseUrl = `http://127.0.0.1:${port}`;
	const { response } = await signUp({
		email: "sync.task.demo@example.com",
		password: "SyncTask2026!",
	});
	expect(response.status).toBe(200);
}, 20000);
afterAll(async () => {
	if (!server || server.exitCode !== null || server.killed) return;
	await new Promise<void>((resolve) => {
		const timeout = setTimeout(() => server.kill(), 3000);
		server.once("exit", () => {
			clearTimeout(timeout);
			resolve();
		});
		server.send("stop");
	});
});

type Credentials = { email: string; password: string; firstName?: string; lastName?: string };

function randomAddress() {
	const [first, second, third] = crypto.getRandomValues(new Uint8Array(3));
	return `10.${first}.${second}.${third}`;
}

async function signIn(credentials: Credentials, address = randomAddress()) {
	const response = await fetch(`${baseUrl}/sign-in`, {
		method: "POST",
		headers: { "Content-Type": "application/json", "X-Forwarded-For": address },
		body: JSON.stringify(credentials),
	});

	const body = await response.json();

	return { response, body };
}

async function signUp(credentials: Credentials, address = randomAddress()) {
	const response = await fetch(`${baseUrl}/sign-up`, {
		method: "POST",
		headers: { "Content-Type": "application/json", "X-Forwarded-For": address },
		body: JSON.stringify(credentials),
	});
	const body = await response.json();
	return { response, body };
}

async function profile(signInResponse: Response) {
	const cookie = signInResponse.headers.get("set-cookie")?.split(";")[0] ?? "";
	const response = await fetch(`${baseUrl}/user`, { headers: { Cookie: cookie } });
	return { response, body: await response.json() };
}

describe("POST /sign-up", () => {
	test("rejects a second account for an existing email without replacing the original password", async () => {
		const credentials = {
			email: `existing-${crypto.randomUUID()}@example.com`,
			password: "original-pass",
		};
		expect((await signUp(credentials)).response.status).toBe(200);

		const { response } = await signUp({ email: credentials.email, password: "replacement-pass" });
		expect(response.status).toBe(409);

		expect((await signIn(credentials)).response.status).toBe(200);
		expect(
			(await signIn({ email: credentials.email, password: "replacement-pass" })).response.status,
		).toBe(401);
	});

	test("registers a user who can then sign in and see their own profile", async () => {
		const credentials = {
			email: `signup-${crypto.randomUUID()}@example.com`,
			password: "password123",
		};
		const { response } = await signUp({ ...credentials, firstName: "Ada", lastName: "Lovelace" });
		expect(response.status).toBe(200);

		const { response: signInResponse, body: signInBody } = await signIn(credentials);
		expect(signInResponse.status).toBe(200);
		const { response: profileResponse, body } = await profile(signInResponse);
		expect(profileResponse.status).toBe(200);
		expect(body).toMatchObject({
			id: signInBody.id,
			email: credentials.email,
			name: "Ada Lovelace",
		});
	});

	test("a user who skips the optional names gets a profile without placeholder text", async () => {
		const credentials = {
			email: `nameless-${crypto.randomUUID()}@example.com`,
			password: "password123",
		};
		expect((await signUp(credentials)).response.status).toBe(200);

		const { response: signInResponse } = await signIn(credentials);
		const { response: profileResponse, body } = await profile(signInResponse);
		expect(profileResponse.status).toBe(200);
		expect(body.name).not.toMatch(/null|undefined/);
	});
});

describe("POST /sign-in", () => {
	test("issues a session cookie that scripts cannot read and that identifies the user", async () => {
		const credentials = { email: "sync.task.demo@example.com", password: "SyncTask2026!" };
		const { response, body } = await signIn(credentials);
		expect(response.status).toBe(200);

		const setCookie = response.headers.get("set-cookie") ?? "";
		expect(setCookie).toMatch(/HttpOnly/i);
		expect(setCookie).toMatch(/SameSite=Lax/i);
		const { body: user } = await profile(response);
		expect(user).toMatchObject({ id: body.id, email: credentials.email });
	});

	test("rejects a wrong password without issuing a session", async () => {
		const { response } = await signIn({
			email: "sync.task.demo@example.com",
			password: "wrong-password",
		});
		expect(response.status).toBe(401);
		expect(response.headers.get("set-cookie")).toBeNull();
	});

	test("rejects an unknown email address without issuing a session", async () => {
		const { response } = await signIn({
			email: `missing-${crypto.randomUUID()}@example.com`,
			password: "password123",
		});
		expect(response.status).toBe(404);
		expect(response.headers.get("set-cookie")).toBeNull();
	});
});

describe("POST /log-out", () => {
	test("tells the browser to discard the session cookie", async () => {
		const { response: signInResponse, body } = await signIn({
			email: "sync.task.demo@example.com",
			password: "SyncTask2026!",
		});
		expect(signInResponse.status).toBe(200);

		const response = await fetch(`${baseUrl}/log-out`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ id: body.id }),
		});
		expect(response.status).toBe(200);
		const cleared = response.headers.get("set-cookie") ?? "";
		expect(cleared).toStartWith(`token_tasks_${body.id}=;`);
		expect(cleared).toMatch(/Expires=Thu, 01 Jan 1970/);
	});
});

describe("GET /user", () => {
	test("returns the authenticated user without exposing the password", async () => {
		const credentials = { email: "sync.task.demo@example.com", password: "SyncTask2026!" };
		const { response: signInResponse, body: signInBody } = await signIn(credentials);
		const setCookie = signInResponse.headers.get("set-cookie");
		const cookie = setCookie?.split(";")[0];

		expect(signInResponse.status).toBe(200);
		expect(cookie).toBeTruthy();

		const response = await fetch(`${baseUrl}/user`, {
			headers: { Cookie: cookie ?? "" },
		});
		const body = await response.json();

		expect(response.status).toBe(200);
		expect(body.id).toBe(signInBody.id);
		expect(body.email).toBe(credentials.email);
		expect(body).not.toHaveProperty("password");
	});

	test("rejects a request without a cookie", async () => {
		const response = await fetch(`${baseUrl}/user`);
		expect(response.status).toBe(401);
	});

	test("rejects a request with an invalid cookie", async () => {
		const response = await fetch(`${baseUrl}/user`, {
			headers: { Cookie: "token_tasks_invalid=invalid-token" },
		});
		expect(response.status).toBe(401);
	});

	test("rejects an expired session that would otherwise be accepted", async () => {
		const credentials = { email: "sync.task.demo@example.com", password: "SyncTask2026!" };
		const { response: signInResponse, body: signInBody } = await signIn(credentials);
		expect(signInResponse.status).toBe(200);

		const sessionExpiringAt = (expiresAt: number | string) =>
			new SignJWT({ userId: signInBody.id })
				.setProtectedHeader({ alg: "HS256" })
				.setExpirationTime(expiresAt)
				.sign(new TextEncoder().encode(testSecret));

		const current = await fetch(`${baseUrl}/user`, {
			headers: { Cookie: `token_tasks_${signInBody.id}=${await sessionExpiringAt("1h")}` },
		});
		expect(current.status).toBe(200);

		const expired = await fetch(`${baseUrl}/user`, {
			headers: { Cookie: `token_tasks_${signInBody.id}=${await sessionExpiringAt(-1)}` },
		});
		expect(expired.status).toBe(401);
	});
});

describe("GET /tasks", () => {
	test("returns the authenticated user's tasks", async () => {
		const credentials = { email: "sync.task.demo@example.com", password: "SyncTask2026!" };
		const { response: signInResponse, body: signInBody } = await signIn(credentials);
		const cookie = signInResponse.headers.get("set-cookie")?.split(";")[0];

		expect(signInResponse.status).toBe(200);
		expect(cookie).toBeTruthy();

		const createResponse = await fetch(`${baseUrl}/tasks`, {
			method: "POST",
			headers: { "Content-Type": "application/json", Cookie: cookie ?? "" },
			body: JSON.stringify({
				taskName: `Owned task ${crypto.randomUUID()}`,
				taskDescription: "This task belongs to the signed-in user",
				taskStatus: "not started",
				taskPriority: "medium",
				taskStartDate: "2026-08-24",
				taskDueDate: "2026-08-25",
			}),
		});
		const createdTask = (await createResponse.json()).task;

		expect(createResponse.status).toBe(200);
		expect(createdTask.taskId).toBeTruthy();
		expect(createdTask.taskStatus).toBe("not-started");

		try {
			const response = await fetch(`${baseUrl}/tasks`, {
				headers: { Cookie: cookie ?? "" },
			});
			const { tasks: body } = await response.json();

			expect(response.status).toBe(200);
			expect(Array.isArray(body)).toBe(true);
			expect(body.some((task: { taskId: string }) => task.taskId === createdTask.taskId)).toBe(
				true,
			);
			expect(body.every((task: { userId: string }) => task.userId === signInBody.id)).toBe(true);
		} finally {
			await fetch(`${baseUrl}/${createdTask.taskId}`, {
				method: "DELETE",
				headers: { Cookie: cookie ?? "" },
			});
		}
	});

	test("rejects a request without a cookie", async () => {
		const response = await fetch(`${baseUrl}/tasks`);
		expect(response.status).toBe(401);
	});
});

describe("POST /tasks", () => {
	test("creates a task for the authenticated user", async () => {
		const credentials = { email: "sync.task.demo@example.com", password: "SyncTask2026!" };
		const { response: signInResponse, body: signInBody } = await signIn(credentials);
		const cookie = signInResponse.headers.get("set-cookie")?.split(";")[0];

		expect(signInResponse.status).toBe(200);
		expect(cookie).toBeTruthy();

		const taskData = {
			taskName: `Created task ${crypto.randomUUID()}`,
			taskDescription: "Created by the POST tasks integration test",
			taskStatus: "not-started",
			taskPriority: "medium",
			taskStartDate: "2026-08-24",
			taskDueDate: "2026-08-25",
		};
		const response = await fetch(`${baseUrl}/tasks`, {
			method: "POST",
			headers: { "Content-Type": "application/json", Cookie: cookie ?? "" },
			body: JSON.stringify(taskData),
		});
		const { task: body } = await response.json();

		try {
			expect(response.status).toBe(200);
			expect(body.taskId).toBeTruthy();
			expect(body.userId).toBe(signInBody.id);
			expect(body).toMatchObject(taskData);

			const tasksResponse = await fetch(`${baseUrl}/tasks`, {
				headers: { Cookie: cookie ?? "" },
			});
			const tasksBody = (await tasksResponse.json()).tasks;

			expect(tasksResponse.status).toBe(200);
			expect(tasksBody).toContainEqual({ ...taskData, taskId: body.taskId, userId: signInBody.id });
		} finally {
			if (body.taskId) {
				await fetch(`${baseUrl}/${body.taskId}`, {
					method: "DELETE",
					headers: { Cookie: cookie ?? "" },
				});
			}
		}
	});
	test("rejects a request without a cookie", async () => {
		const response = await fetch(`${baseUrl}/tasks`, {
			method: "POST",
		});
		expect(response.status).toBe(401);
	});

	test("rejects a task without a start date and stores nothing", async () => {
		const credentials = { email: "sync.task.demo@example.com", password: "SyncTask2026!" };
		const { response: signInResponse } = await signIn(credentials);
		const cookie = signInResponse.headers.get("set-cookie")?.split(";")[0];

		expect(signInResponse.status).toBe(200);
		expect(cookie).toBeTruthy();

		const taskData = {
			taskName: `Created task ${crypto.randomUUID()}`,
			taskDescription: "Created by the POST tasks integration test",
			taskStatus: "not-started",
			taskPriority: "medium",
			taskDueDate: "2026-08-25",
		};
		const response = await fetch(`${baseUrl}/tasks`, {
			method: "POST",
			headers: { "Content-Type": "application/json", Cookie: cookie ?? "" },
			body: JSON.stringify(taskData),
		});
		expect(response.status).toBe(400);

		const tasksResponse = await fetch(`${baseUrl}/tasks`, { headers: { Cookie: cookie ?? "" } });
		expect(tasksResponse.status).toBe(200);
		const tasks: { taskName: string }[] = (await tasksResponse.json()).tasks;
		expect(tasks.some((task) => task.taskName === taskData.taskName)).toBe(false);
	});
});

describe("PUT /:taskId", () => {
	test("updates a task owned by the authenticated user", async () => {
		const credentials = { email: "sync.task.demo@example.com", password: "SyncTask2026!" };
		const { response: signInResponse, body: signInBody } = await signIn(credentials);
		const cookie = signInResponse.headers.get("set-cookie")?.split(";")[0];

		expect(signInResponse.status).toBe(200);
		expect(cookie).toBeTruthy();

		const createResponse = await fetch(`${baseUrl}/tasks`, {
			method: "POST",
			headers: { "Content-Type": "application/json", Cookie: cookie ?? "" },
			body: JSON.stringify({
				taskName: `Task to update ${crypto.randomUUID()}`,
				taskDescription: "Original description",
				taskStatus: "not-started",
				taskPriority: "medium",
				taskStartDate: "2026-08-26",
				taskDueDate: "2026-08-27",
			}),
		});
		const createdTask = (await createResponse.json()).task;

		expect(createResponse.status).toBe(200);
		expect(createdTask.taskId).toBeTruthy();

		try {
			const updatedTaskName = `Updated task ${crypto.randomUUID()}`;
			const response = await fetch(`${baseUrl}/${createdTask.taskId}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json", Cookie: cookie ?? "" },
				body: JSON.stringify({
					data: {
						taskName: updatedTaskName,
						taskPriority: "high",
					},
				}),
			});
			const body = await response.json();
			const updatedTask = body.tasks?.[0];

			expect(response.status).toBe(200);

			expect(updatedTask.taskId).toBe(createdTask.taskId);
			expect(updatedTask.userId).toBe(signInBody.id);
			expect(updatedTask.taskName).toBe(updatedTaskName);
			expect(updatedTask.taskPriority).toBe("high");
			const persistedResponse = await fetch(`${baseUrl}/tasks`, { headers: { Cookie: cookie! } });
			expect(persistedResponse.status).toBe(200);
			const persisted = (await persistedResponse.json()).tasks.find(
				(task: { taskId: string }) => task.taskId === createdTask.taskId,
			);
			expect(persisted).toMatchObject({
				...createdTask,
				taskName: updatedTaskName,
				taskPriority: "high",
			});
		} finally {
			await fetch(`${baseUrl}/${createdTask.taskId}`, {
				method: "DELETE",
				headers: { Cookie: cookie ?? "" },
			});
		}
	});

	test("does not update another user's task", async () => {
		const userBCredentials = {
			email: `update-user-${crypto.randomUUID()}@example.com`,
			password: "password123",
		};
		const { response: userBSignUpResponse } = await signUp(userBCredentials);

		expect(userBSignUpResponse.status).toBe(200);

		const { response: userBSignInResponse } = await signIn(userBCredentials);
		const userBCookie = userBSignInResponse.headers.get("set-cookie")?.split(";")[0];

		expect(userBSignInResponse.status).toBe(200);
		expect(userBCookie).toBeTruthy();

		const originalTaskName = `User B task ${crypto.randomUUID()}`;
		const createResponse = await fetch(`${baseUrl}/tasks`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Cookie: userBCookie ?? "",
			},
			body: JSON.stringify({
				taskName: originalTaskName,
				taskDescription: "User B owns this task",
				taskStatus: "not-started",
				taskPriority: "medium",
				taskStartDate: "2026-08-27",
				taskDueDate: "2026-08-28",
			}),
		});
		const userBTask = (await createResponse.json()).task;

		expect(createResponse.status).toBe(200);
		expect(userBTask.taskId).toBeTruthy();

		try {
			const userACredentials = {
				email: "sync.task.demo@example.com",
				password: "SyncTask2026!",
			};
			const { response: userASignInResponse } = await signIn(userACredentials);
			const userACookie = userASignInResponse.headers.get("set-cookie")?.split(";")[0];

			expect(userASignInResponse.status).toBe(200);
			expect(userACookie).toBeTruthy();

			const response = await fetch(`${baseUrl}/${userBTask.taskId}`, {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
					Cookie: userACookie ?? "",
				},
				body: JSON.stringify({
					data: { taskName: "User A tried to change this task" },
				}),
			});
			expect(response.status).toBe(404);
			const userBTasksResponse = await fetch(`${baseUrl}/tasks`, {
				headers: { Cookie: userBCookie ?? "" },
			});
			const userBTasks = (await userBTasksResponse.json()).tasks;
			const unchangedTask = userBTasks.find(
				(task: { taskId: string }) => task.taskId === userBTask.taskId,
			);

			expect(userBTasksResponse.status).toBe(200);
			expect(unchangedTask).toEqual(userBTask);
		} finally {
			await fetch(`${baseUrl}/${userBTask.taskId}`, {
				method: "DELETE",
				headers: { Cookie: userBCookie ?? "" },
			});
		}
	});

	test("marks a task as completed", async () => {
		const credentials = { email: "sync.task.demo@example.com", password: "SyncTask2026!" };
		const { response: signInResponse } = await signIn(credentials);
		const cookie = signInResponse.headers.get("set-cookie")?.split(";")[0];

		expect(signInResponse.status).toBe(200);
		expect(cookie).toBeTruthy();

		const createResponse = await fetch(`${baseUrl}/tasks`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Cookie: cookie ?? "",
			},
			body: JSON.stringify({
				taskName: `Task to complete ${crypto.randomUUID()}`,
				taskDescription: "This task starts incomplete",
				taskStatus: "not-started",
				taskPriority: "medium",
				taskStartDate: "2026-08-28",
				taskDueDate: "2026-08-29",
			}),
		});
		const createdTask = (await createResponse.json()).task;

		expect(createResponse.status).toBe(200);
		expect(createdTask.taskId).toBeTruthy();

		try {
			const response = await fetch(`${baseUrl}/${createdTask.taskId}`, {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
					Cookie: cookie ?? "",
				},
				body: JSON.stringify({ completed: "completed" }),
			});
			const body = await response.json();
			const completedTask = body.tasks?.[0];

			expect(response.status).toBe(200);

			expect(completedTask.taskId).toBe(createdTask.taskId);
			expect(completedTask.taskStatus).toBe("completed");
			const persistedResponse = await fetch(`${baseUrl}/tasks`, { headers: { Cookie: cookie! } });
			expect(persistedResponse.status).toBe(200);
			expect((await persistedResponse.json()).tasks).toContainEqual({
				...createdTask,
				taskStatus: "completed",
			});
		} finally {
			await fetch(`${baseUrl}/${createdTask.taskId}`, {
				method: "DELETE",
				headers: { Cookie: cookie ?? "" },
			});
		}
	});

	test("rejects a request without a cookie", async () => {
		const response = await fetch(`${baseUrl}/missing-task-id`, {
			method: "PUT",
		});
		expect(response.status).toBe(401);
	});
});

describe("DELETE /:taskId", () => {
	test("deletes a task owned by the authenticated user", async () => {
		const credentials = { email: "sync.task.demo@example.com", password: "SyncTask2026!" };
		const { response: signInResponse } = await signIn(credentials);
		const cookie = signInResponse.headers.get("set-cookie")?.split(";")[0];

		expect(signInResponse.status).toBe(200);
		expect(cookie).toBeTruthy();

		const createResponse = await fetch(`${baseUrl}/tasks`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Cookie: cookie ?? "",
			},
			body: JSON.stringify({
				taskName: `Task to delete ${crypto.randomUUID()}`,
				taskDescription: "This task will be deleted",
				taskStatus: "not-started",
				taskPriority: "medium",
				taskStartDate: "2026-08-28",
				taskDueDate: "2026-08-29",
			}),
		});
		const createdTask = (await createResponse.json()).task;

		expect(createResponse.status).toBe(200);
		expect(createdTask.taskId).toBeTruthy();

		let taskWasDeleted = false;
		try {
			const response = await fetch(`${baseUrl}/${createdTask.taskId}`, {
				method: "DELETE",
				headers: { Cookie: cookie ?? "" },
			});
			const body = await response.json();

			taskWasDeleted = response.status === 200;
			expect(response.status).toBe(200);

			expect(body.tasks[0].taskId).toBe(createdTask.taskId);

			const tasksResponse = await fetch(`${baseUrl}/tasks`, {
				headers: { Cookie: cookie ?? "" },
			});
			const tasksBody = (await tasksResponse.json()).tasks;

			expect(tasksResponse.status).toBe(200);
			expect(tasksBody.some((task: { taskId: string }) => task.taskId === createdTask.taskId)).toBe(
				false,
			);
		} finally {
			if (!taskWasDeleted) {
				await fetch(`${baseUrl}/${createdTask.taskId}`, {
					method: "DELETE",
					headers: { Cookie: cookie ?? "" },
				});
			}
		}
	});

	test("does not delete another user's task", async () => {
		const userBCredentials = {
			email: `delete-user-${crypto.randomUUID()}@example.com`,
			password: "password123",
		};
		const { response: userBSignUpResponse } = await signUp(userBCredentials);

		expect(userBSignUpResponse.status).toBe(200);

		const { response: userBSignInResponse } = await signIn(userBCredentials);
		const userBCookie = userBSignInResponse.headers.get("set-cookie")?.split(";")[0];

		expect(userBSignInResponse.status).toBe(200);
		expect(userBCookie).toBeTruthy();

		const createResponse = await fetch(`${baseUrl}/tasks`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Cookie: userBCookie ?? "",
			},
			body: JSON.stringify({
				taskName: `User B delete task ${crypto.randomUUID()}`,
				taskDescription: "Only User B can delete this task",
				taskStatus: "not-started",
				taskPriority: "medium",
				taskStartDate: "2026-08-28",
				taskDueDate: "2026-08-29",
			}),
		});
		const userBTask = (await createResponse.json()).task;

		expect(createResponse.status).toBe(200);
		expect(userBTask.taskId).toBeTruthy();

		try {
			const userACredentials = {
				email: "sync.task.demo@example.com",
				password: "SyncTask2026!",
			};
			const { response: userASignInResponse } = await signIn(userACredentials);
			const userACookie = userASignInResponse.headers.get("set-cookie")?.split(";")[0];

			expect(userASignInResponse.status).toBe(200);
			expect(userACookie).toBeTruthy();

			const response = await fetch(`${baseUrl}/${userBTask.taskId}`, {
				method: "DELETE",
				headers: { Cookie: userACookie ?? "" },
			});
			expect(response.status).toBe(404);
			const userBTasksResponse = await fetch(`${baseUrl}/tasks`, {
				headers: { Cookie: userBCookie ?? "" },
			});
			const userBTasks = (await userBTasksResponse.json()).tasks;

			expect(userBTasksResponse.status).toBe(200);
			expect(userBTasks.some((task: { taskId: string }) => task.taskId === userBTask.taskId)).toBe(
				true,
			);
		} finally {
			await fetch(`${baseUrl}/${userBTask.taskId}`, {
				method: "DELETE",
				headers: { Cookie: userBCookie ?? "" },
			});
		}
	});
});

async function createSignedInOwner() {
	const credentials = {
		email: `owner-${crypto.randomUUID()}@example.com`,
		password: "password123",
	};
	const { response: registration } = await signUp(credentials);
	expect(registration.status).toBe(200);
	const { response, body } = await signIn(credentials);
	expect(response.status).toBe(200);
	return { id: body.id, cookie: response.headers.get("set-cookie")!.split(";")[0] };
}

describe("Session and ownership behavior", () => {
	test.each(["before", "after"])(
		"accepts a valid session with an unrelated cookie %s it",
		async (position) => {
			const { response, body } = await signIn({
				email: "sync.task.demo@example.com",
				password: "SyncTask2026!",
			});
			expect(response.status).toBe(200);
			const session = response.headers.get("set-cookie")!.split(";")[0];
			const cookie = position === "before" ? `theme=dark; ${session}` : `${session}; theme=dark`;
			const profileResponse = await fetch(`${baseUrl}/user`, { headers: { Cookie: cookie } });
			expect(profileResponse.status).toBe(200);
			expect(await profileResponse.json()).toMatchObject({
				id: body.id,
				email: "sync.task.demo@example.com",
			});
		},
	);

	test("each user receives exactly their own tasks, even when creation claims another owner", async () => {
		const userA = await createSignedInOwner();
		const userB = await createSignedInOwner();
		async function create(owner: typeof userA, claimedOwner: string) {
			const data = {
				taskName: `Private ${owner.id}`,
				taskDescription: "Private work",
				taskStatus: "not-started",
				taskPriority: "medium",
				taskStartDate: "2026-09-10",
				taskDueDate: "2026-09-11",
			};
			const response = await fetch(`${baseUrl}/tasks`, {
				method: "POST",
				headers: { Cookie: owner.cookie, "Content-Type": "application/json" },
				body: JSON.stringify({ ...data, userId: claimedOwner }),
			});
			expect(response.status).toBe(200);
			const { task: body } = await response.json();
			expect(body).toMatchObject({ ...data, userId: owner.id });
			return body;
		}
		const taskA = await create(userA, userB.id);
		const taskB = await create(userB, userA.id);
		for (const [owner, task] of [
			[userA, taskA],
			[userB, taskB],
		] as const) {
			const response = await fetch(`${baseUrl}/tasks`, { headers: { Cookie: owner.cookie } });
			expect(response.status).toBe(200);
			expect(await response.json()).toEqual({ status: "success", tasks: [task] });
		}
		for (const action of ["complete", "delete"]) {
			const response = await fetch(`${baseUrl}/tasks/bulk`, {
				method: "POST",
				headers: { Cookie: userA.cookie, "Content-Type": "application/json" },
				body: JSON.stringify({ action, taskIds: [taskA.taskId, taskB.taskId] }),
			});
			expect(response.status).toBe(404);
			for (const [owner, task] of [
				[userA, taskA],
				[userB, taskB],
			] as const) {
				const read = await fetch(`${baseUrl}/tasks`, { headers: { Cookie: owner.cookie } });
				expect((await read.json()).tasks).toEqual([task]);
			}
		}
		const rejectedDelete = await fetch(`${baseUrl}/${taskA.taskId}`, { method: "DELETE" });
		expect(rejectedDelete.status).toBe(401);
		const rejectedUpdate = await fetch(`${baseUrl}/${taskA.taskId}`, {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ data: { taskName: "Changed without a session" } }),
		});
		expect(rejectedUpdate.status).toBe(401);
		const remaining = await fetch(`${baseUrl}/tasks`, { headers: { Cookie: userA.cookie } });
		expect((await remaining.json()).tasks).toEqual([taskA]);
	});
});

describe("Task writes", () => {
	let headers: Record<string, string>;
	beforeEach(async () => {
		const credentials = { email: `${crypto.randomUUID()}@example.com`, password: "password123" };
		expect((await signUp(credentials)).response.status).toBe(200);
		const { response } = await signIn(credentials);
		expect(response.status).toBe(200);
		headers = {
			Cookie: response.headers.get("set-cookie")!.split(";")[0],
			"Content-Type": "application/json",
		};
	});
	const today = new Date().toISOString().slice(0, 10);
	const data = {
		taskName: "Review notes",
		taskPriority: "none",
		taskStatus: "not-started",
		taskStartDate: today,
	};
	test("creates a task without a description or deadline", async () => {
		const response = await fetch(baseUrl + "/tasks", {
			method: "POST",
			headers,
			body: JSON.stringify(data),
		});
		expect(response.status).toBe(200);
		const result = await response.json();
		expect(result).toMatchObject({
			status: "success",
			task: { ...data, taskDescription: "", taskDueDate: "" },
		});
		const read = await fetch(baseUrl + "/tasks", { headers });
		expect(await read.json()).toEqual({ status: "success", tasks: [result.task] });
	});
	test("rejects invalid fields without creating or changing records", async () => {
		const created = await fetch(baseUrl + "/tasks", {
			method: "POST",
			headers,
			body: JSON.stringify(data),
		});
		expect(created.status).toBe(200);
		const { task } = await created.json();
		for (const invalid of [
			{ taskStatus: "done" },
			{ taskPriority: "critical" },
			{ taskName: "  " },
			{ taskDueDate: "tomorrow" },
		]) {
			const create = await fetch(baseUrl + "/tasks", {
				method: "POST",
				headers,
				body: JSON.stringify({ ...data, ...invalid }),
			});
			expect(create.status).toBe(400);
			expect(await create.json()).toMatchObject({ status: "failed", error: expect.any(String) });
			const edit = await fetch(baseUrl + "/" + task.taskId, {
				method: "PUT",
				headers,
				body: JSON.stringify({ data: invalid }),
			});
			expect(edit.status).toBe(400);
			expect(await edit.json()).toMatchObject({ status: "failed", error: expect.any(String) });
		}
		const invalidCompletion = await fetch(baseUrl + "/" + task.taskId, {
			method: "PUT",
			headers,
			body: JSON.stringify({ completed: "invalid" }),
		});
		expect(invalidCompletion.status).toBe(400);
		const read = await fetch(baseUrl + "/tasks", { headers });
		expect(await read.json()).toEqual({ status: "success", tasks: [task] });
	});
	test.each(["complete", "delete"])("%s affects only selected tasks", async (action) => {
		for (const taskName of ["Review notes", "Publish notes", "Archive draft"]) {
			const response = await fetch(baseUrl + "/tasks", {
				method: "POST",
				headers,
				body: JSON.stringify({ ...data, taskName }),
			});
			expect(response.status).toBe(200);
		}
		const before = await fetch(baseUrl + "/tasks", { headers });
		const { tasks } = await before.json();
		expect(tasks).toHaveLength(3);
		const [first, second, untouched] = tasks;
		const body = JSON.stringify({ action, taskIds: [first.taskId, second.taskId] });
		const denied = await fetch(baseUrl + "/tasks/bulk", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body,
		});
		expect(denied.status).toBe(401);
		expect(await denied.json()).toMatchObject({ status: "failed", error: expect.any(String) });
		const unchanged = await fetch(baseUrl + "/tasks", { headers });
		expect((await unchanged.json()).tasks).toEqual(tasks);
		const response = await fetch(baseUrl + "/tasks/bulk", { method: "POST", headers, body });
		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({ status: "success" });
		const after = await fetch(baseUrl + "/tasks", { headers });
		const result = await after.json();
		expect(result.tasks).toContainEqual(untouched);
		if (action === "delete") expect(result.tasks).toEqual([untouched]);
		else {
			expect(result.tasks).toHaveLength(3);
			for (const task of [first, second])
				expect(result.tasks).toContainEqual({ ...task, taskStatus: "completed" });
		}
	});
});

test("malformed sign-in JSON never exposes parser details or credentials", async () => {
	const marker = crypto.randomUUID();
	const response = await fetch(baseUrl + "/sign-in", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ password: marker }) + "!",
	});
	expect(response.status).toBe(400);
	expect(await response.json()).toEqual({ status: "failed", error: "Invalid request body." });
});

test("legacy timestamps retain their local calendar day and a second conversion changes nothing", async () => {
	using database = new Database(":memory:");
	database.exec(
		"CREATE TABLE tasks (task_start_date TEXT NOT NULL, task_due_date TEXT NOT NULL, task_status TEXT NOT NULL)",
	);
	const midnight = new Date();
	midnight.setHours(0, 0, 0, 0);
	const localDate = midnight.toLocaleDateString("en-CA");
	const insert = database.prepare("INSERT INTO tasks VALUES (?, ?, ?)");
	insert.run(midnight.toISOString(), midnight.toISOString(), "started");
	insert.run(localDate, "", "not-started");
	const migration = await Bun.file("tasks/normalize-legacy-tasks.sql").text();
	expect(database.run(migration).changes).toBe(1);
	expect(database.query("SELECT * FROM tasks ORDER BY rowid").all()).toEqual([
		{ task_start_date: localDate, task_due_date: localDate, task_status: "in-progress" },
		{ task_start_date: localDate, task_due_date: "", task_status: "not-started" },
	]);
	expect(database.run(migration).changes).toBe(0);
});

describe("Rate limiting", () => {
	test("blocks an address after ten failed sign-ins, even with the right password", async () => {
		const credentials = {
			email: `guessed-${crypto.randomUUID()}@example.com`,
			password: "right-pass",
		};
		expect((await signUp(credentials)).response.status).toBe(200);
		const attacker = randomAddress();

		for (let attempt = 1; attempt <= 10; attempt++) {
			const { response } = await signIn({ ...credentials, password: "wrong-pass" }, attacker);
			expect(response.status).toBe(401);
		}

		const { response, body } = await signIn(credentials, attacker);
		expect(response.status).toBe(429);
		expect(response.headers.get("retry-after")).toBeTruthy();
		expect(response.headers.get("set-cookie")).toBeNull();
		expect(body).toEqual({ status: "failed", error: expect.stringMatching(/too many/i) });

		expect((await signIn(credentials)).response.status).toBe(200);
	});

	test("successful sign-ins do not count toward the limit", async () => {
		const credentials = {
			email: `regular-${crypto.randomUUID()}@example.com`,
			password: "right-pass",
		};
		expect((await signUp(credentials)).response.status).toBe(200);
		const address = randomAddress();

		for (let attempt = 1; attempt <= 11; attempt++) {
			expect((await signIn(credentials, address)).response.status).toBe(200);
		}
	});

	test("stops an address from creating an eleventh account within the hour", async () => {
		const address = randomAddress();
		const newCredentials = () => ({
			email: `bulk-${crypto.randomUUID()}@example.com`,
			password: "password123",
		});

		for (let attempt = 1; attempt <= 10; attempt++) {
			expect((await signUp(newCredentials(), address)).response.status).toBe(200);
		}

		const rejected = newCredentials();
		const { response, body } = await signUp(rejected, address);
		expect(response.status).toBe(429);
		expect(body.error).toMatch(/too many/i);

		expect((await signIn(rejected)).response.status).toBe(404);
	});
});
