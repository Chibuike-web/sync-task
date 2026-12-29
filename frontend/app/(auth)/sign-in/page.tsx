import { Suspense } from "react";
import AuthShell from "../auth-shell";
import SignInClient from "./sign-in-client";

export default function SignIn({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
	return (
		<AuthShell
			title="Sign in to SyncTask"
			subtitle="Welcome back. Pick up where you left off."
			footer={{ prompt: "Don't have an account?", label: "Sign up", href: "/sign-up" }}
		>
			<Suspense>
				<RegisteredMessage searchParams={searchParams} />
			</Suspense>
			<SignInClient />
		</AuthShell>
	);
}

async function RegisteredMessage({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
	const { registered } = await searchParams;
	if (!registered) return null;

	return (
		<output className="mb-5 block border border-success/25 bg-success-surface px-3 py-2.5 text-[13px] font-medium text-foreground">
			Your account was created. Sign in to continue.
		</output>
	);
}
