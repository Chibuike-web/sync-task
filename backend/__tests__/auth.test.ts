import { afterAll, beforeAll, describe, expect, test } from "bun:test";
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
		const timeout = setTimeout(() => { server.kill(); reject(new Error("Test server startup timed out")); }, 15000);
		server.once("message", (message: { port: number }) => { clearTimeout(timeout); resolve(message.port); });
		server.once("error", (error) => { clearTimeout(timeout); reject(error); });
		server.once("exit", (code) => { clearTimeout(timeout); reject(new Error(`Test server exited: ${code}`)); });
	});
	baseUrl = `http://127.0.0.1:${port}`;
	const { response } = await signUp({ email: "sync.task.demo@example.com", password: "SyncTask2026!" });
	expect(response.status).toBe(200);
}, 20000);
afterAll(async () => {
	if (!server || server.exitCode !== null || server.killed) return;
	await new Promise<void>((resolve) => {
		const timeout = setTimeout(() => server.kill(), 3000);
		server.once("exit", () => { clearTimeout(timeout); resolve(); });
		server.send("stop");
	});
});

type Credentials = { email: string; password: string; firstName?: string; lastName?: string };

async function signIn(credentials: Credentials) {
	const response = await fetch(`${baseUrl}/sign-in`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(credentials),
	});

	const body = await response.json();

	return { response, body };
}

async function signUp(credentials: Credentials) {
	const response = await fetch(`${baseUrl}/sign-up`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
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
		const credentials = { email: `existing-${crypto.randomUUID()}@example.com`, password: "original-pass" };
		expect((await signUp(credentials)).response.status).toBe(200);

		const { response } = await signUp({ email: credentials.email, password: "replacement-pass" });
		expect(response.status).toBe(409);

		expect((await signIn(credentials)).response.status).toBe(200);
		expect((await signIn({ email: credentials.email, password: "replacement-pass" })).response.status).toBe(401);
	});

	test("registers a user who can then sign in and see their own profile", async () => {
		const credentials = { email: `signup-${crypto.randomUUID()}@example.com`, password: "password123" };
		const { response } = await signUp({ ...credentials, firstName: "Ada", lastName: "Lovelace" });
		expect(response.status).toBe(200);

		const { response: signInResponse, body: signInBody } = await signIn(credentials);
		expect(signInResponse.status).toBe(200);
		const { response: profileResponse, body } = await profile(signInResponse);
		expect(profileResponse.status).toBe(200);
		expect(body).toMatchObject({ id: signInBody.id, email: credentials.email, name: "Ada Lovelace" });
	});

	test("a user who skips the optional names gets a profile without placeholder text", async () => {
		const credentials = { email: `nameless-${crypto.randomUUID()}@example.com`, password: "password123" };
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
		const createdTask = await createResponse.json();

		expect(createResponse.status).toBe(200);
		expect(createdTask.taskId).toBeTruthy();

		try {
			const response = await fetch(`${baseUrl}/tasks`, {
				headers: { Cookie: cookie ?? "" },
			});
			const body = await response.json();

			expect(response.status).toBe(200);
			expect(Array.isArray(body)).toBe(true);
			expect(body.some((task: { taskId: string }) => task.taskId === createdTask.taskId)).toBe(true);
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
			taskStatus: "not started",
			taskPriority: "medium",
			taskStartDate: "2026-08-24",
			taskDueDate: "2026-08-25",
		};
		const response = await fetch(`${baseUrl}/tasks`, {
			method: "POST",
			headers: { "Content-Type": "application/json", Cookie: cookie ?? "" },
			body: JSON.stringify(taskData),
		});
		const body = await response.json();

		try {
			expect(response.status).toBe(200);
			expect(body.taskId).toBeTruthy();
			expect(body.userId).toBe(signInBody.id);
			expect(body).toMatchObject(taskData);

			const tasksResponse = await fetch(`${baseUrl}/tasks`, {
				headers: { Cookie: cookie ?? "" },
			});
			const tasksBody = await tasksResponse.json();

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
			taskStatus: "not started",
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
		const tasks: { taskName: string }[] = await tasksResponse.json();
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
				taskStatus: "not started",
				taskPriority: "medium",
				taskStartDate: "2026-08-26",
				taskDueDate: "2026-08-27",
			}),
		});
		const createdTask = await createResponse.json();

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
			const persisted = (await persistedResponse.json()).find((task: { taskId: string }) => task.taskId === createdTask.taskId);
			expect(persisted).toMatchObject({ ...createdTask, taskName: updatedTaskName, taskPriority: "high" });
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
				taskStatus: "not started",
				taskPriority: "medium",
				taskStartDate: "2026-08-27",
				taskDueDate: "2026-08-28",
			}),
		});
		const userBTask = await createResponse.json();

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
			const userBTasks = await userBTasksResponse.json();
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
				taskStatus: "not started",
				taskPriority: "medium",
				taskStartDate: "2026-08-28",
				taskDueDate: "2026-08-29",
			}),
		});
		const createdTask = await createResponse.json();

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
			expect(await persistedResponse.json()).toContainEqual({ ...createdTask, taskStatus: "completed" });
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
				taskStatus: "not started",
				taskPriority: "medium",
				taskStartDate: "2026-08-28",
				taskDueDate: "2026-08-29",
			}),
		});
		const createdTask = await createResponse.json();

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
			const tasksBody = await tasksResponse.json();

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
				taskStatus: "not started",
				taskPriority: "medium",
				taskStartDate: "2026-08-28",
				taskDueDate: "2026-08-29",
			}),
		});
		const userBTask = await createResponse.json();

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
			const userBTasks = await userBTasksResponse.json();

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

describe("Session and ownership behavior", () => {
 test.each(["before", "after"])("accepts a valid session with an unrelated cookie %s it", async (position) => {
  const { response, body } = await signIn({ email: "sync.task.demo@example.com", password: "SyncTask2026!" });
  expect(response.status).toBe(200);
  const session = response.headers.get("set-cookie")!.split(";")[0];
  const cookie = position === "before" ? `theme=dark; ${session}` : `${session}; theme=dark`;
  const profile = await fetch(`${baseUrl}/user`, { headers: { Cookie: cookie } });
  expect(profile.status).toBe(200);
  expect(await profile.json()).toMatchObject({ id: body.id, email: "sync.task.demo@example.com" });
 });

 test("each user receives exactly their own tasks, even when creation claims another owner", async () => {
  async function account() {
   const credentials = { email: `owner-${crypto.randomUUID()}@example.com`, password: "password123" };
   const { response: registration } = await signUp(credentials);
   expect(registration.status).toBe(200);
   const { response, body } = await signIn(credentials);
   expect(response.status).toBe(200);
   return { id: body.id, cookie: response.headers.get("set-cookie")!.split(";")[0] };
  }
  const userA = await account();
  const userB = await account();
  async function create(owner: typeof userA, claimedOwner: string) {
   const data = { taskName: `Private ${owner.id}`, taskDescription: "Private work", taskStatus: "not started", taskPriority: "medium", taskStartDate: "2026-09-10", taskDueDate: "2026-09-11" };
   const response = await fetch(`${baseUrl}/tasks`, { method: "POST", headers: { Cookie: owner.cookie, "Content-Type": "application/json" }, body: JSON.stringify({ ...data, userId: claimedOwner }) });
   expect(response.status).toBe(200);
   const body = await response.json();
   expect(body).toMatchObject({ ...data, userId: owner.id });
   return body;
  }
  const taskA = await create(userA, userB.id);
  const taskB = await create(userB, userA.id);
  for (const [owner, task] of [[userA, taskA], [userB, taskB]] as const) {
   const response = await fetch(`${baseUrl}/tasks`, { headers: { Cookie: owner.cookie } });
   expect(response.status).toBe(200);
   expect(await response.json()).toEqual([task]);
  }
  const rejectedDelete = await fetch(`${baseUrl}/${taskA.taskId}`, { method: "DELETE" });
  expect(rejectedDelete.status).toBe(401);
  const rejectedUpdate = await fetch(`${baseUrl}/${taskA.taskId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: { taskName: "Changed without a session" } }) });
  expect(rejectedUpdate.status).toBe(401);
  const remaining = await fetch(`${baseUrl}/tasks`, { headers: { Cookie: userA.cookie } });
  expect(await remaining.json()).toEqual([taskA]);
 });
});
