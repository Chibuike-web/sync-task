import AuthShell from "../auth-shell";
import SignUpClient from "./sign-up-client";

export default function SignUp() {
	return (
		<AuthShell
			title="Create your account"
			subtitle="A few details and your workspace is ready."
			footer={{ prompt: "Already have an account?", label: "Sign in", href: "/sign-in" }}
		>
			<SignUpClient />
		</AuthShell>
	);
}
