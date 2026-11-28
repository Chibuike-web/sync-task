import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import GoogleAuthButton from "@/components/auth/google-auth-button";

const request = vi.fn<typeof fetch>();

beforeEach(() => {
	request.mockReset();
	vi.stubGlobal("fetch", request);
});

describe("Continue with Google", () => {
	test("asks the auth server for a Google sign-in link and blocks repeat clicks while waiting", async () => {
		let resolve!: (response: Response) => void;
		request.mockReturnValueOnce(new Promise<Response>((done) => { resolve = done; }));
		const user = userEvent.setup();
		render(<GoogleAuthButton />);
		await user.click(screen.getByRole("button", { name: "Google" }));
		const pending = screen.getByRole("button", { name: /redirecting/i });
		expect(pending).toBeDisabled();
		await user.click(pending);
		expect(request).toHaveBeenCalledTimes(1);
		const [url, options] = request.mock.calls[0];
		expect(new URL(String(url)).pathname).toBe("/auth/google");
		expect(options?.credentials).toBe("include");
		await act(async () => resolve(Response.json({ error: "Google sign-in is unavailable" }, { status: 500 })));
	});

	test("explains a failed start and lets the user try again", async () => {
		request.mockResolvedValueOnce(Response.json({ error: "Google sign-in is unavailable" }, { status: 500 }));
		const user = userEvent.setup();
		render(<GoogleAuthButton />);
		await user.click(screen.getByRole("button", { name: "Google" }));
		expect(await screen.findByText("Google sign-in is unavailable")).toBeVisible();
		expect(screen.getByRole("button", { name: "Google" })).toBeEnabled();
	});

	test("explains an unreachable auth server", async () => {
		request.mockRejectedValueOnce(new TypeError("Failed to fetch"));
		const user = userEvent.setup();
		render(<GoogleAuthButton />);
		await user.click(screen.getByRole("button", { name: "Google" }));
		expect(await screen.findByText(/unable to connect/i)).toBeVisible();
		expect(screen.getByRole("button", { name: "Google" })).toBeEnabled();
	});
});
