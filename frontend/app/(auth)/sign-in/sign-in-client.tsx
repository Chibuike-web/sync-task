"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { useForm } from "react-hook-form";
import { CollapsingError } from "@/components/collapsing-error";
import { PendingDots } from "@/components/pending-dots";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToggleVisibility } from "@/lib/hooks/use-toggle-visibility";
import { authSchema, type FormData } from "@/lib/schemas/auth-schema";

export default function SignInClient() {
	const {
		register,
		reset,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm({ resolver: zodResolver(authSchema) });
	const router = useRouter();
	const { toggleVisibility, handleToggleVisibility } = useToggleVisibility();
	const [signInError, setSignInError] = useState("");

	const onSubmit = async (data: FormData) => {
		setSignInError("");
		try {
			const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sign-in`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(data),
				credentials: "include",
			});

			const responseData = await response.json();
			if (!response.ok) {
				setSignInError(responseData.error);
				return;
			}
			router.replace(`/${responseData.id}`);

			startTransition(() => {
				router.refresh();
				reset();
			});
		} catch (error) {
			console.error("Issue authenticating user", error);
			setSignInError("Can't connect to SyncTask right now. Check your connection and try again.");
		}
	};

	return (
		<>
			<CollapsingError message={signInError}>
				{(message) => (
					<div
						role="alert"
						className="mb-5 flex items-center justify-between gap-2 border border-danger/25 bg-danger-surface px-3 py-2.5 text-[13px] font-medium text-danger"
					>
						{message}
						<button
							type="button"
							aria-label="Dismiss error"
							onClick={() => setSignInError("")}
							className="shrink-0 text-danger/70 outline-none hover:text-danger"
						>
							<X className="size-4" />
						</button>
					</div>
				)}
			</CollapsingError>
			<form onSubmit={handleSubmit(onSubmit)} onChange={() => signInError && setSignInError("")}>
				<div className="mb-4">
					<div className="mb-2 flex items-center gap-1.5">
						<Label htmlFor="email" className="mb-0">
							Email
						</Label>
						<span className="text-sm font-normal text-soft" aria-hidden="true">
							(required)
						</span>
					</div>
					<Input
						type="email"
						id="email"
						autoComplete="email"
						{...register("email")}
						placeholder="you@example.com"
						aria-describedby="email-error"
						aria-invalid={!!errors.email}
					/>
					<CollapsingError message={errors.email?.message}>
						{(message) => (
							<p id="email-error" className="mt-1.5 text-sm font-medium text-danger">
								{message}
							</p>
						)}
					</CollapsingError>
				</div>

				<div className="mb-8 relative">
					<div className="mb-2 flex items-center gap-1.5">
						<Label htmlFor="password" className="mb-0">
							Password
						</Label>
						<span className="text-sm font-normal text-soft" aria-hidden="true">
							(required)
						</span>
					</div>
					<div className="relative">
						<Input
							type={toggleVisibility ? "text" : "password"}
							id="password"
							autoComplete="current-password"
							{...register("password")}
							placeholder="Enter your password"
							aria-describedby="password-error"
							aria-invalid={!!errors.password}
							className="pr-10"
						/>
						<button
							onClick={handleToggleVisibility}
							type="button"
							aria-label={toggleVisibility ? "Hide password" : "Show password"}
							aria-pressed={toggleVisibility}
							className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center text-soft outline-none hover:text-foreground focus-visible:text-foreground"
						>
							{toggleVisibility ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
						</button>
					</div>

					<CollapsingError message={errors.password?.message}>
						{(message) => (
							<p id="password-error" className="mt-1.5 text-sm font-medium text-danger">
								{message}
							</p>
						)}
					</CollapsingError>
				</div>

				<Button className="w-full" type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
					{isSubmitting ? (
						<span className="flex items-center gap-2" aria-live="polite">
							<PendingDots />
							Signing in…
						</span>
					) : (
						"Sign in"
					)}
				</Button>
			</form>
		</>
	);
}
