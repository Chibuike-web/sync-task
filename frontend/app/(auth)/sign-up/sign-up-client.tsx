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

export default function SignUpClient() {
	const {
		register,
		reset,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm({ resolver: zodResolver(authSchema) });

	const router = useRouter();
	const [signUpError, setSignUpError] = useState("");
	const { toggleVisibility, handleToggleVisibility } = useToggleVisibility();

	const onSubmit = async (data: FormData) => {
		setSignUpError("");
		try {
			const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sign-up`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(data),
			});

			const responseData = await response.json();
			if (!response.ok) {
				if (response.status === 400) {
					setSignUpError(responseData.error);
				} else if (response.status === 409) {
					setSignUpError(responseData.error);
					setTimeout(() => {
						router.push("/sign-in");
						reset();
					}, 1000);
				} else {
					setSignUpError(
						responseData.error || "Something went wrong on our end. Please try again.",
					);
				}
				return;
			}
			router.push("/sign-in?registered=true");
			startTransition(() => {
				reset();
			});
		} catch (error) {
			console.error("Issue registering user:", error);
			setSignUpError("Can't connect to SyncTask right now. Check your connection and try again.");
		}
	};

	return (
		<>
			<CollapsingError message={signUpError}>
				{(message) => (
					<div
						role="alert"
						className="mb-5 flex items-center justify-between gap-2 border border-danger/25 bg-danger-surface px-3 py-2.5 text-[13px] font-medium text-danger"
					>
						{message}
						<button
							type="button"
							aria-label="Dismiss error"
							onClick={() => setSignUpError("")}
							className="shrink-0 text-danger/70 outline-none hover:text-danger"
						>
							<X className="size-4" />
						</button>
					</div>
				)}
			</CollapsingError>
			<form onSubmit={handleSubmit(onSubmit)} onChange={() => signUpError && setSignUpError("")}>
				<div className="mb-6 flex w-full flex-col gap-6 sm:flex-row sm:gap-2">
					<div className="min-w-0 flex-1">
						<div className="mb-2 flex items-center gap-1.5">
							<Label htmlFor="firstName" className="mb-0">
								First name
							</Label>
							<span id="firstName-optional" className="text-sm font-normal text-soft">
								(optional)
							</span>
						</div>
						<Input
							type="text"
							id="firstName"
							autoComplete="given-name"
							{...register("firstName")}
							aria-describedby={errors.firstName ? "first-name-error" : "firstName-optional"}
							aria-invalid={!!errors.firstName}
							placeholder="Enter your first name"
						/>
						<CollapsingError message={errors.firstName?.message}>
							{(message) => (
								<p id="first-name-error" className="mt-1.5 text-sm font-medium text-danger">
									{message}
								</p>
							)}
						</CollapsingError>
					</div>
					<div className="min-w-0 flex-1">
						<div className="mb-2 flex items-center gap-1.5">
							<Label htmlFor="lastName" className="mb-0">
								Last name
							</Label>
							<span id="lastName-optional" className="text-sm font-normal text-soft">
								(optional)
							</span>
						</div>
						<Input
							type="text"
							id="lastName"
							autoComplete="family-name"
							placeholder="Enter your last name"
							{...register("lastName")}
							aria-describedby={errors.lastName ? "last-name-error" : "lastName-optional"}
							aria-invalid={!!errors.lastName}
						/>
						<CollapsingError message={errors.lastName?.message}>
							{(message) => (
								<p id="last-name-error" className="mt-1.5 text-sm font-medium text-danger">
									{message}
								</p>
							)}
						</CollapsingError>
					</div>
				</div>
				<div className="mb-6">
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
						aria-invalid={!!errors.email}
						aria-describedby="email-error"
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
							autoComplete="new-password"
							{...register("password")}
							placeholder="Enter your password"
							aria-describedby="password-error"
							aria-invalid={!!errors.password}
							className="pr-10"
						/>
						<button
							onClick={handleToggleVisibility}
							type="button"
							className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center text-soft outline-none hover:text-foreground focus-visible:text-foreground"
							aria-label={toggleVisibility ? "Hide password" : "Show password"}
							aria-pressed={toggleVisibility}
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
							Signing up...
						</span>
					) : (
						"Sign up"
					)}
				</Button>
			</form>
		</>
	);
}
