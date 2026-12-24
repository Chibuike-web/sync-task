"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function useSignOut(userId: string) {
	const router = useRouter();
	const [isSigningOut, startTransition] = useTransition();
	const [signOutError, setSignOutError] = useState("");

	const handleSignOut = () => {
		setSignOutError("");
		startTransition(async () => {
			try {
				const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/log-out`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ id: userId }),
					credentials: "include",
				});
				if (!response.ok) {
					setSignOutError("Something went wrong on our end. Please try again.");
					return;
				}
				startTransition(() => {
					router.replace("/sign-in");
					router.refresh();
				});
			} catch (error) {
				console.error("Issue signing out user", error);
				setSignOutError(
					"Can't connect to SyncTask right now. Check your connection and try again.",
				);
			}
		});
	};

	return { isSigningOut, signOutError, setSignOutError, handleSignOut };
}
