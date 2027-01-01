import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import SignInClient from "@/app/(auth)/sign-in/sign-in-client";
import SignUpClient from "@/app/(auth)/sign-up/sign-up-client";

const router = vi.hoisted(() => ({
	replace: vi.fn<(href: string) => void>(),
	push: vi.fn<(href: string) => void>(),
	refresh: vi.fn<() => void>(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
const request = vi.fn<typeof fetch>();

beforeEach(() => {
	vi.clearAllMocks();
	request.mockReset();
	vi.stubGlobal("fetch", request);
});

function expectNoNavigation() {
	expect(router.replace).not.toHaveBeenCalled();
	expect(router.push).not.toHaveBeenCalled();
}

async function fill(user: ReturnType<typeof userEvent.setup>) {
	await user.type(screen.getByLabelText("Email"), "user@example.com");
	await user.type(screen.getByLabelText("Password"), "password123");
}

describe.each([
	{
		name: "Sign in",
		Component: SignInClient,
		endpoint: "/sign-in",
		requestOptions: { method: "POST", credentials: "include" },
		navigate: router.replace,
		destination: "/signed-in-user",
	},
	{
		name: "Sign up",
		Component: SignUpClient,
		endpoint: "/sign-up",
		requestOptions: { method: "POST" },
		navigate: router.push,
		destination: "/sign-in?registered=true",
	},
])("$name form", ({ name, Component, endpoint, requestOptions, navigate, destination }) => {
	test("explains missing credentials and prevents a request", async () => {
		const user = userEvent.setup();
		render(<Component />);
		await user.click(screen.getByRole("button", { name }));
		await screen.findByText(/email is required/i);
		expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(/email is required/i);
		expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(/password is required/i);
		expect(request).not.toHaveBeenCalled();
		expectNoNavigation();
	});

	test("sends entered credentials once while pending and navigates after success", async () => {
		let resolve!: (response: Response) => void;
		request.mockReturnValueOnce(
			new Promise<Response>((done) => {
				resolve = done;
			}),
		);
		const user = userEvent.setup();
		render(<Component />);
		await fill(user);
		const submit = screen.getByRole("button", { name });
		await user.click(submit);
		expect(submit).toBeDisabled();
		await user.click(submit);
		expect(request).toHaveBeenCalledTimes(1);
		const [url, options] = request.mock.calls[0];
		expect(new URL(String(url)).pathname).toBe(endpoint);
		expect(options).toMatchObject(requestOptions);
		expect(JSON.parse(String(options?.body))).toMatchObject({
			email: "user@example.com",
			password: "password123",
		});
		expectNoNavigation();
		await act(async () => resolve(Response.json({ id: "signed-in-user" })));
		await waitFor(() => expect(navigate).toHaveBeenCalledWith(destination));
	});

	test("announces a rejection, keeps entered credentials, and a successful retry continues", async () => {
		request
			.mockResolvedValueOnce(
				Response.json({ error: "Please check your credentials" }, { status: 400 }),
			)
			.mockResolvedValueOnce(Response.json({ id: "signed-in-user" }));
		const user = userEvent.setup();
		render(<Component />);
		await fill(user);
		await user.click(screen.getByRole("button", { name }));
		expect(await screen.findByRole("alert")).toHaveTextContent("Please check your credentials");
		expect(screen.getByLabelText("Email")).toHaveValue("user@example.com");
		expect(screen.getByLabelText("Password")).toHaveValue("password123");
		expectNoNavigation();
		await user.click(screen.getByRole("button", { name }));
		await waitFor(() => expect(navigate).toHaveBeenCalledWith(destination));
		expect(request).toHaveBeenCalledTimes(2);
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	test("explains an unreachable server without losing input or navigating", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		request.mockRejectedValueOnce(new TypeError("Failed to fetch"));
		const user = userEvent.setup();
		render(<Component />);
		await fill(user);
		await user.click(screen.getByRole("button", { name }));
		expect(await screen.findByRole("alert")).toHaveTextContent(/can't connect/i);
		expect(screen.getByLabelText("Email")).toHaveValue("user@example.com");
		expect(screen.getByRole("button", { name })).toBeEnabled();
		expectNoNavigation();
	});

	test("lets the user dismiss an error and keep editing", async () => {
		request.mockResolvedValueOnce(
			Response.json({ error: "Please check your credentials" }, { status: 400 }),
		);
		const user = userEvent.setup();
		render(<Component />);
		await fill(user);
		await user.click(screen.getByRole("button", { name }));
		await screen.findByRole("alert");
		await user.click(screen.getByRole("button", { name: "Dismiss error" }));
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
		expect(screen.getByLabelText("Email")).toHaveValue("user@example.com");
		expect(request).toHaveBeenCalledTimes(1);
	});

	test("lets the user reveal and hide a password without submitting", async () => {
		const user = userEvent.setup();
		render(<Component />);
		await user.type(screen.getByLabelText("Password"), "password123");
		expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
		await user.click(screen.getByRole("button", { name: "Show password" }));
		expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
		expect(screen.getByLabelText("Password")).toHaveValue("password123");
		await user.click(screen.getByRole("button", { name: "Hide password" }));
		expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
		expect(request).not.toHaveBeenCalled();
	});
});

describe("Sign up form", () => {
	test("sends an existing account holder to sign in after explaining why", async () => {
		request.mockResolvedValueOnce(
			Response.json({ error: "User already exist. Log in instead" }, { status: 409 }),
		);
		const user = userEvent.setup();
		render(<SignUpClient />);
		await user.type(screen.getByLabelText("Email"), "existing@example.com");
		await user.type(screen.getByLabelText("Password"), "password123");
		await user.click(screen.getByRole("button", { name: "Sign up" }));
		expect(await screen.findByRole("alert")).toHaveTextContent(
			"User already exist. Log in instead",
		);
		await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sign-in"), { timeout: 2000 });
	});

	test("explains an invalid optional name on that field and sends nothing", async () => {
		const user = userEvent.setup();
		render(<SignUpClient />);
		await user.type(screen.getByLabelText("First name"), "Ada99");
		await user.type(screen.getByLabelText("Email"), "user@example.com");
		await user.type(screen.getByLabelText("Password"), "password123");
		await user.click(screen.getByRole("button", { name: "Sign up" }));
		await waitFor(() =>
			expect(screen.getByLabelText("First name")).toHaveAccessibleDescription(/only letters/i),
		);
		expect(screen.getByLabelText("First name")).toHaveAttribute("aria-invalid", "true");
		expect(request).not.toHaveBeenCalled();
	});

	test("includes the entered names in the registration", async () => {
		request.mockResolvedValueOnce(Response.json({ message: "User successfully registered" }));
		const user = userEvent.setup();
		render(<SignUpClient />);
		await user.type(screen.getByLabelText("First name"), "Zoë");
		await user.type(screen.getByLabelText("Last name"), "O'Brien-Smith");
		await user.type(screen.getByLabelText("Email"), "ada@example.com");
		await user.type(screen.getByLabelText("Password"), "password123");
		await user.click(screen.getByRole("button", { name: "Sign up" }));
		await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sign-in?registered=true"));
		expect(JSON.parse(String(request.mock.calls[0][1]?.body))).toMatchObject({
			firstName: "Zoë",
			lastName: "O'Brien-Smith",
			email: "ada@example.com",
		});
	});
});
