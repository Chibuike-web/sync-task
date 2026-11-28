import AuthShell from "../auth-shell";
import SignInClient from "./sign-in-client";

export default function SignIn() {
	return (
		<AuthShell
			title="Sign in to SyncTask"
			subtitle="Welcome back. Pick up where you left off."
			footer={{ prompt: "Don't have an account?", label: "Sign up", href: "/sign-up" }}
		>
			<SignInClient />
		</AuthShell>
	);
}
