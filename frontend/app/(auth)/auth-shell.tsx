import Link from "next/link";
import GoogleAuthButton from "@/components/auth/google-auth-button";
import { Button } from "@/components/ui/button";
import GithubIcon from "./icons/github-icon";

export default function AuthShell({
	title,
	subtitle,
	footer,
	children,
}: {
	title: string;
	subtitle: string;
	footer: { prompt: string; label: string; href: string };
	children: React.ReactNode;
}) {
	return (
		<main className="grid min-h-screen place-items-center bg-canvas px-6 py-16">
			<div className="w-full max-w-[450px]">
				<div className="mb-6 flex items-center justify-center gap-2.5">
					<span className="text-lg font-semibold tracking-[-0.03em]">
						SyncTask<span className="text-primary">.</span>
					</span>
				</div>

				<div className="border border-stroke bg-surface px-8 py-10 shadow-xs">
					<div className="text-center">
						<h1 className="text-foreground text-xl font-semibold tracking-[-0.02em]">{title}</h1>
						<p className="mt-1.5 text-sub">{subtitle}</p>
					</div>

					<div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
						<GoogleAuthButton />
						<Button variant="outline" className="w-full text-sub">
							<GithubIcon />
							<span>Github</span>
						</Button>
					</div>

					<div className="my-6 flex items-center gap-3">
						<span className="h-px w-full bg-stroke" />
						<span className="text-xs font-medium uppercase tracking-[0.1em] text-soft">or</span>
						<span className="h-px w-full bg-stroke" />
					</div>

					{children}

					<p className="mt-8 text-center text-sub">
						{footer.prompt}{" "}
						<Link
							href={footer.href}
							className="font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:underline"
						>
							{footer.label}
						</Link>
					</p>
				</div>
			</div>
		</main>
	);
}
