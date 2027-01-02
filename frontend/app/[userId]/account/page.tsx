import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountSettings } from "@/components/account-settings";
import { Header, HeaderSkeleton } from "@/components/header";
import { fetchUser } from "@/lib/api/fetch-user";
import { getSession } from "@/lib/api/get-session";

export default function Account({ params }: Pick<PageProps<"/[userId]/account">, "params">) {
	return (
		<div className="min-h-screen bg-surface">
			<Suspense fallback={<AccountSkeleton />}>
				<AuthenticatedAccount params={params} />
			</Suspense>
		</div>
	);
}

async function AuthenticatedAccount({ params }: Pick<PageProps<"/[userId]/account">, "params">) {
	const { userId } = await params;
	const session = await getSession(userId);
	if (!session) redirect("/sign-in");

	const user = await fetchUser(userId, session);
	if (!user) redirect("/sign-in");

	return (
		<>
			<Header user={user} />
			<main className="mx-auto max-w-5xl px-4 pt-4 pb-16 sm:px-6 sm:pt-8">
				<Link
					href={`/${user.id}`}
					className="inline-flex items-center gap-2 font-medium text-sub outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/25"
				>
					<ArrowLeft className="size-4" />
					Workspace
				</Link>
				<h1 className="mt-4 mb-6 text-2xl font-semibold text-foreground">Account</h1>
				<AccountSettings user={user} />
			</main>
		</>
	);
}

function AccountSkeleton() {
	return (
		<>
			<HeaderSkeleton />
			<main
				className="mx-auto max-w-5xl px-4 pt-4 pb-16 sm:px-6 sm:pt-8"
				aria-busy="true"
				aria-label="Loading account"
			>
				<span className="block h-5 w-24 animate-pulse bg-highlight" />
				<h1 className="mt-4 mb-6 text-2xl font-semibold text-foreground">Account</h1>
				<div className="space-y-6 border-t border-stroke pt-6">
					{[1, 2, 3, 4].map((section) => (
						<span key={section} className="block h-24 animate-pulse bg-highlight" />
					))}
				</div>
			</main>
		</>
	);
}
