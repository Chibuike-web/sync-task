"use client";

import { useState, useTransition } from "react";
import GoogleIcon from "@/app/(auth)/icons/google-icon";
import { CollapsingError } from "@/components/collapsing-error";
import { PendingDots } from "@/components/pending-dots";
import { Button } from "@/components/ui/button";

type GoogleAuthResponse = {
	authUrl?: string;
	error?: string;
};

export default function GoogleAuthButton() {
	const [isPending, startTransition] = useTransition();
	const [error, setError] = useState("");

	const handleGoogleAuth = () => {
		setError("");
		startTransition(async () => {
			try {
				const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/google`, {
					method: "GET",
					credentials: "include",
				});
				const responseData: GoogleAuthResponse = await response.json();

				if (!response.ok || !responseData.authUrl) {
					setError(responseData.error || "Failed to initialize Google auth");
					return;
				}

				window.location.href = responseData.authUrl;
			} catch {
				setError("Unable to connect to auth server");
			}
		});
	};

	return (
		<div className="w-full">
			<Button
				variant="outline"
				className="w-full flex items-center gap-2 font-medium"
				onClick={handleGoogleAuth}
				disabled={isPending}
				aria-busy={isPending}
			>
				{isPending ? (
					<PendingDots />
				) : (
					<span>
						<GoogleIcon />
					</span>
				)}
				<span className="leading-0">Google</span>
			</Button>
			<CollapsingError message={error}>
				{(message) => <p className="mt-1.5 text-xs font-medium text-danger">{message}</p>}
			</CollapsingError>
		</div>
	);
}
