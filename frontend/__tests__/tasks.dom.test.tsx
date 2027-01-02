import { fork, type ChildProcess } from "node:child_process";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import WorkspaceTasks from "@/components/workspace-tasks";
import { createTask } from "@/lib/api/create-task";
import { updateTask } from "@/lib/api/update-task";
import { completeTasks } from "@/lib/api/complete-tasks";
import { deleteTasks } from "@/lib/api/delete-tasks";
import type { Task } from "@/lib/task";

let server: ChildProcess;
let api: string;
let userId: string;
let session: string;
let cookie: string;
let registrationCount = 0;
vi.mock("next/cache", () => ({ updateTag: vi.fn<(tag: string) => void>() }));
vi.mock("next/headers", () => ({
	cookies: async () => ({
		get: (name: string) => (name === "token_tasks_" + userId ? { value: session } : undefined),
	}),
}));

beforeAll(async () => {
	server = fork("./__tests__/server-fixture.ts", [], {
		cwd: "../backend",
		execArgv: ["--import", "tsx"],
		env: { ...process.env, DATABASE_PATH: ":memory:", JWT_SECRET: crypto.randomUUID() },
		stdio: ["ignore", "ignore", "inherit", "ipc"],
	});
	const port = await new Promise<number>((resolve, reject) => {
		server.once("message", (message: { port: number }) => resolve(message.port));
		server.once("error", reject);
		server.once("exit", (code) => reject(new Error("Test API exited: " + code)));
	});
	api = "http://127.0.0.1:" + port;
}, 20000);
afterAll(async () => {
	if (!server?.connected) return;
	await new Promise<void>((resolve) => {
		server.once("exit", () => resolve());
		server.send("stop");
	});
});
beforeEach(async () => {
	vi.clearAllMocks();
	vi.stubEnv("NEXT_PUBLIC_API_URL", api);
	const credentials = { email: crypto.randomUUID() + "@example.com", password: "password123" };
	const request = {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(credentials),
	};
	registrationCount += 1;

	const registration = await fetch(api + "/sign-up", {
		...request,
		headers: { ...request.headers, "X-Forwarded-For": `10.0.0.${registrationCount}` },
	});
	if (!registration.ok) throw new Error("Test registration failed");
	const login = await fetch(api + "/sign-in", request);
	if (!login.ok) throw new Error("Test sign-in failed");
	userId = (await login.json()).id;
	cookie = login.headers.get("set-cookie")!.split(";")[0];
	session = cookie.split("=")[1];
});
afterEach(() => vi.unstubAllEnvs());

async function readTasks(): Promise<Task[]> {
	const response = await fetch(api + "/tasks", { headers: { Cookie: cookie } });
	expect(response.status).toBe(200);
	return (await response.json()).tasks;
}

test("the shortened task ID copies the full ID and reports clipboard failures", async () => {
	const user = userEvent.setup();
	const task: Task = {
		taskId: crypto.randomUUID(),
		taskName: "Review notes",
		taskDescription: "",
		taskPriority: "none",
		taskStatus: "not-started",
		taskStartDate: new Date().toLocaleDateString("en-CA"),
		taskDueDate: "",
	};
	render(<WorkspaceTasks userId={userId} initialTasks={[task]} />);
	await user.click(screen.getByRole("button", { name: task.taskName }));
	const dialog = within(await screen.findByRole("dialog"));
	const copy = dialog.getByRole("button", { name: "Copy task ID" });
	expect(copy).toHaveTextContent("#" + task.taskId.slice(0, 8) + "…");
	copy.focus();
	await user.keyboard("{Enter}");
	expect(await navigator.clipboard.readText()).toBe(task.taskId);
	expect(await dialog.findByText("Task ID copied")).toBeInTheDocument();
	const write = vi
		.spyOn(navigator.clipboard, "writeText")
		.mockRejectedValueOnce(new Error("Denied"));
	try {
		await user.click(copy);
		expect(await dialog.findByText("Could not copy ID")).toBeVisible();
	} finally {
		write.mockRestore();
	}
});

test("a workspace with no tasks shows only the empty state", () => {
	render(<WorkspaceTasks userId={userId} initialTasks={[]} />);
	expect(screen.getByText("No tasks yet")).toBeVisible();
	expect(screen.queryByRole("heading", { name: "Overview" })).not.toBeInTheDocument();
	expect(screen.queryByRole("searchbox", { name: "Search tasks" })).not.toBeInTheDocument();
	expect(screen.getAllByRole("button", { name: "Create task" })).toHaveLength(1);
});

test("clicking a status row collapses and expands its tasks", async () => {
	const user = userEvent.setup();
	render(
		<WorkspaceTasks
			userId={userId}
			initialTasks={[
				{
					taskId: crypto.randomUUID(),
					taskName: "Review copy",
					taskDescription: "",
					taskStatus: "in-progress",
					taskPriority: "low",
					taskStartDate: "2026-12-29",
					taskDueDate: "",
				},
			]}
		/>,
	);
	const row = screen.getByRole("button", { name: /In progress/ });
	const task = screen.getByRole("button", { name: "Review copy" });
	expect(task.closest("[inert]")).toBeNull();
	await user.click(row);
	expect(row).toHaveAttribute("aria-expanded", "false");
	expect(task.closest("[inert]")).not.toBeNull();
	row.focus();
	await user.keyboard("{Enter}");
	expect(row).toHaveAttribute("aria-expanded", "true");
	expect(task.closest("[inert]")).toBeNull();
});

test("switching to Board shows a column for every status", async () => {
	const user = userEvent.setup();
	render(
		<WorkspaceTasks
			userId={userId}
			initialTasks={[
				{
					taskId: crypto.randomUUID(),
					taskName: "Review copy",
					taskDescription: "",
					taskStatus: "in-progress",
					taskPriority: "low",
					taskStartDate: "2026-12-29",
					taskDueDate: "",
				},
			]}
		/>,
	);
	expect(screen.queryByRole("heading", { name: /Completed 0/ })).not.toBeInTheDocument();
	await user.click(screen.getByRole("button", { name: "View and filter tasks" }));
	await user.click(await screen.findByRole("menuitemradio", { name: "Board" }));
	const column = screen.getByRole("region", { name: /In progress 1/ });
	expect(within(column).getByRole("button", { name: "Review copy" })).toBeInTheDocument();
	expect(screen.getByRole("region", { name: /Not started 0/ })).toBeInTheDocument();
	expect(screen.getByRole("region", { name: /Completed 0/ })).toBeInTheDocument();
});

test("deleting from the task details moves focus to the Tasks heading", async () => {
	const user = userEvent.setup();
	render(
		<WorkspaceTasks
			userId={userId}
			initialTasks={[
				{
					taskId: crypto.randomUUID(),
					taskName: "Review copy",
					taskDescription: "",
					taskStatus: "in-progress",
					taskPriority: "low",
					taskStartDate: "2026-12-29",
					taskDueDate: "",
				},
			]}
		/>,
	);
	await user.click(screen.getByRole("button", { name: "Review copy" }));
	await user.click(await screen.findByRole("button", { name: "Delete task" }));
	const confirm = await screen.findByRole("dialog", { name: "Delete task?" });
	await user.click(within(confirm).getByRole("button", { name: "Delete task" }));
	await waitFor(() => expect(screen.getByRole("heading", { name: "Tasks" })).toHaveFocus());
});

test("creating the first task keeps the draft after a failed save and persists a retry without a deadline", async () => {
	const user = userEvent.setup();
	const view = render(<WorkspaceTasks userId={userId} initialTasks={await readTasks()} />);
	const trigger = within(screen.getByRole("region", { name: "Tasks" })).getByRole("button", {
		name: "Create task",
	});
	trigger.focus();
	await user.keyboard("{Enter}");
	const dialog = within(await screen.findByRole("dialog"));
	const name = dialog.getByRole("textbox", { name: "Task name" });
	await waitFor(() => expect(name).toHaveFocus());
	const submit = dialog.getAllByRole("button", { name: "Create task" }).at(-1)!;
	expect(submit).toBeDisabled();
	await user.type(name, "Review launch notes");
	const pending = Promise.withResolvers<Response>();
	const request = vi.spyOn(globalThis, "fetch").mockImplementationOnce(() => pending.promise);
	await user.click(submit);
	await waitFor(() => expect(dialog.getByRole("button", { name: "Close" })).toBeDisabled());
	await user.keyboard("{Escape}");
	expect(screen.getByRole("dialog")).toBeInTheDocument();
	expect(name).toHaveValue("Review launch notes");
	pending.resolve(new Response(null, { status: 401 }));
	request.mockRestore();
	expect(await dialog.findByRole("alert")).toHaveTextContent(/sign in/i);
	expect(name).toHaveValue("Review launch notes");
	expect(await readTasks()).toEqual([]);
	await waitFor(() => expect(submit).toBeEnabled());
	await user.click(submit);
	await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
	const saved = await readTasks();
	expect(saved).toMatchObject([
		{
			taskName: "Review launch notes",
			taskStartDate: new Date().toLocaleDateString("en-CA"),
			taskDueDate: "",
			taskDescription: "",
		},
	]);
	view.rerender(<WorkspaceTasks userId={userId} initialTasks={saved} />);
	const row = screen.getByRole("button", { name: "Review launch notes" }).closest("li")!;
	expect(within(row).getByText("No due date")).toBeInTheDocument();
	expect(within(row).queryByText(/overdue/i)).not.toBeInTheDocument();
});

test("editing keeps a failed draft and saves the retry to the same task", async () => {
	const user = userEvent.setup();
	const response = await fetch(api + "/tasks", {
		method: "POST",
		headers: { Cookie: cookie, "Content-Type": "application/json" },
		body: JSON.stringify({
			taskName: "Draft notes",
			taskPriority: "high",
			taskStatus: "in-progress",
			taskStartDate: new Date().toLocaleDateString("en-CA"),
		}),
	});
	expect(response.status).toBe(200);
	const tasks = await readTasks();
	render(<WorkspaceTasks userId={userId} initialTasks={tasks} />);
	await user.click(screen.getByRole("button", { name: "Draft notes" }));
	const dialog = within(await screen.findByRole("dialog"));
	const name = dialog.getByRole("textbox", { name: "Task name" });
	await user.clear(name);
	await user.type(name, "Publish notes");
	const pending = Promise.withResolvers<Response>();
	const request = vi.spyOn(globalThis, "fetch").mockImplementationOnce(() => pending.promise);
	await user.click(dialog.getByRole("button", { name: "Save changes" }));
	await waitFor(() => expect(dialog.getByRole("button", { name: "Close" })).toBeDisabled());
	await user.keyboard("{Escape}");
	expect(screen.getByRole("dialog")).toBeInTheDocument();
	expect(name).toHaveValue("Publish notes");
	pending.resolve(new Response(null, { status: 401 }));
	request.mockRestore();
	expect(await dialog.findByRole("alert")).toHaveTextContent(/sign in/i);
	expect(name).toHaveValue("Publish notes");
	expect(await readTasks()).toEqual(tasks);
	await waitFor(() => expect(dialog.getByRole("button", { name: "Save changes" })).toBeEnabled());
	await user.click(dialog.getByRole("button", { name: "Save changes" }));
	await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
	expect(await readTasks()).toEqual([{ ...tasks[0], taskName: "Publish notes" }]);
});

test("a failed completion restores the open task and a retry persists", async () => {
	const user = userEvent.setup();
	const response = await fetch(api + "/tasks", {
		method: "POST",
		headers: { Cookie: cookie, "Content-Type": "application/json" },
		body: JSON.stringify({
			taskName: "Review copy",
			taskPriority: "low",
			taskStatus: "not-started",
			taskStartDate: new Date().toLocaleDateString("en-CA"),
		}),
	});
	expect(response.status).toBe(200);
	const tasks = await readTasks();
	render(<WorkspaceTasks userId={userId} initialTasks={tasks} />);
	const checkbox = screen.getByRole("checkbox", { name: "Select Review copy" });
	checkbox.focus();
	await user.keyboard(" ");
	session = "expired";
	await user.click(screen.getByRole("button", { name: "Mark complete" }));
	expect(await screen.findByRole("alert")).toHaveTextContent(/sign in/i);
	const group = await screen.findByRole("region", { name: /Not started/ });
	expect(within(group).getByRole("button", { name: "Review copy" })).toBeInTheDocument();
	expect(await readTasks()).toEqual(tasks);
	session = cookie.split("=")[1];
	await user.click(within(group).getByRole("checkbox", { name: "Select Review copy" }));
	await user.click(screen.getByRole("button", { name: "Mark complete" }));
	await waitFor(async () =>
		expect(await readTasks()).toEqual([{ ...tasks[0], taskStatus: "completed" }]),
	);
});

test("cancel keeps the selected task and confirming deletion removes it", async () => {
	const user = userEvent.setup();
	const response = await fetch(api + "/tasks", {
		method: "POST",
		headers: { Cookie: cookie, "Content-Type": "application/json" },
		body: JSON.stringify({
			taskName: "Archive draft",
			taskPriority: "low",
			taskStatus: "not-started",
			taskStartDate: new Date().toLocaleDateString("en-CA"),
		}),
	});
	expect(response.status).toBe(200);
	const tasks = await readTasks();
	const view = render(<WorkspaceTasks userId={userId} initialTasks={tasks} />);
	await user.click(screen.getByRole("checkbox", { name: "Select Archive draft" }));
	await user.click(screen.getByRole("button", { name: "Delete" }));
	const confirmation = await screen.findByRole("dialog");
	await user.click(within(confirmation).getByRole("button", { name: "Cancel" }));
	expect(await readTasks()).toEqual(tasks);
	await user.click(screen.getByRole("button", { name: "Delete" }));
	const dialog = await screen.findByRole("dialog");
	await user.click(within(dialog).getByRole("button", { name: "Delete task" }));
	await waitFor(async () => expect(await readTasks()).toEqual([]));
	view.rerender(<WorkspaceTasks userId={userId} initialTasks={await readTasks()} />);
	expect(await screen.findByText(/no tasks yet/i)).toBeInTheDocument();
	expect(screen.queryByRole("button", { name: "Archive draft" })).not.toBeInTheDocument();
});

test("task actions keep the API's validation and missing-task messages", async () => {
	const start = new Date();
	const yesterday = new Date(start);
	yesterday.setDate(start.getDate() - 1);
	const data = {
		taskName: "Check dates",
		taskDescription: "",
		taskStatus: "not-started",
		taskPriority: "none",
		taskStartDate: start.toLocaleDateString("en-CA"),
		taskDueDate: yesterday.toLocaleDateString("en-CA"),
	} as const;
	const invalidDates = { status: "failed", error: "Due date cannot precede the start date." };
	expect(await createTask(userId, data)).toEqual(invalidDates);
	expect(await readTasks()).toEqual([]);
	expect((await createTask(userId, { ...data, taskDueDate: "" })).status).toBe("success");
	const tasks = await readTasks();
	expect(tasks).toHaveLength(1);
	expect(await updateTask(userId, tasks[0].taskId, data)).toEqual(invalidDates);
	const missing = crypto.randomUUID();
	const missingSelection = { status: "failed", error: "One or more tasks could not be found." };
	expect(await completeTasks(userId, [missing])).toEqual(missingSelection);
	expect(await deleteTasks(userId, [missing])).toEqual(missingSelection);
	expect(await readTasks()).toEqual(tasks);
});

test("unexpected or malformed task errors never reach the user verbatim", async () => {
	const id = crypto.randomUUID();
	vi.spyOn(globalThis, "fetch")
		.mockResolvedValueOnce(
			Response.json({ status: "failed", error: "internal database details" }, { status: 500 }),
		)
		.mockResolvedValueOnce(new Response("upstream details", { status: 400 }))
		.mockResolvedValueOnce(Response.json({ details: "private diagnostic" }, { status: 400 }))
		.mockRejectedValueOnce(new Error("internal connection details"));
	vi.spyOn(console, "error").mockImplementation(() => {});
	const fallback = { status: "failed", error: "Could not save changes. Please try again." };
	expect(await completeTasks(userId, [id])).toEqual(fallback);
	expect(await deleteTasks(userId, [id])).toEqual(fallback);
	expect(await completeTasks(userId, [id])).toEqual(fallback);

	expect(await deleteTasks(userId, [id])).toEqual({
		status: "failed",
		error: expect.stringMatching(/check your connection/i),
	});
});

test("an edit shows the API error and keeps the draft if the task was deleted elsewhere", async () => {
	const user = userEvent.setup();
	const data = {
		taskName: "Confirm venue",
		taskDescription: "",
		taskPriority: "medium",
		taskStatus: "in-progress",
		taskStartDate: new Date().toLocaleDateString("en-CA"),
		taskDueDate: "",
	} as const;
	expect((await createTask(userId, data)).status).toBe("success");
	const tasks = await readTasks();
	expect(tasks).toHaveLength(1);
	render(<WorkspaceTasks userId={userId} initialTasks={tasks} />);
	await user.click(screen.getByRole("button", { name: data.taskName }));
	const dialog = within(await screen.findByRole("dialog"));
	const description = dialog.getByRole("textbox", { name: "Description" });
	await user.type(description, "Call the venue");
	expect((await deleteTasks(userId, [tasks[0].taskId])).status).toBe("success");
	expect(await readTasks()).toEqual([]);
	await user.click(dialog.getByRole("button", { name: "Save changes" }));
	expect(await dialog.findByRole("alert")).toHaveTextContent("Task not found");
	expect(description).toHaveValue("Call the venue");
	expect(await readTasks()).toEqual([]);
});

test("a task using the old started status shows up in the In progress group", async () => {
	const today = new Date().toLocaleDateString("en-CA");
	const response = await fetch(api + "/tasks", {
		method: "POST",
		headers: { Cookie: cookie, "Content-Type": "application/json" },
		body: JSON.stringify({
			taskName: "Review venue options",
			taskPriority: "high",
			taskStatus: "started",
			taskStartDate: today,
			taskDueDate: today,
		}),
	});
	expect(response.status).toBe(200);
	const tasks = await readTasks();
	expect(tasks).toMatchObject([{ taskStatus: "in-progress", taskDueDate: today }]);
	render(<WorkspaceTasks userId={userId} initialTasks={tasks} />);
	const group = screen.getByRole("region", { name: /In progress/ });
	expect(within(group).getByRole("button", { name: "Review venue options" })).toBeInTheDocument();
});

test("invalid task identifiers and empty selections fail before sending a request", async () => {
	const request = vi.spyOn(globalThis, "fetch");

	const invalidSelection = { status: "failed", error: "Invalid task selection." };
	expect(await completeTasks(userId, [])).toEqual(invalidSelection);
	expect(await deleteTasks(userId, ["invalid"])).toEqual(invalidSelection);
	expect(
		await updateTask(userId, "invalid", {
			taskName: "Review venue options",
			taskDescription: "",
			taskPriority: "high",
			taskStatus: "in-progress",
			taskDueDate: "",
		}),
	).toEqual(invalidSelection);

	expect(request).not.toHaveBeenCalled();
});
