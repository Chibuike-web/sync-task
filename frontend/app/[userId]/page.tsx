import { CircleCheck, CircleDashed, CircleDashedCheck, LayoutList } from "lucide-react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Header, HeaderSkeleton } from "@/components/header";
import WorkspaceTasks from "@/components/workspace-tasks";
import { fetchTasks } from "@/lib/api/fetch-tasks";
import { fetchUser } from "@/lib/api/fetch-user";
import { getSession } from "@/lib/api/get-session";
import { cn } from "@/lib/utils";

export default function Workspace({ params }: Pick<PageProps<"/[userId]">, "params">) {
	return (
		<div className="min-h-screen bg-surface">
			<Suspense fallback={<WorkspaceSkeleton />}>
				<AuthenticatedWorkspace params={params} />
			</Suspense>
		</div>
	);
}

async function AuthenticatedWorkspace({ params }: Pick<PageProps<"/[userId]">, "params">) {
	await io();

	const { userId } = await params;
	const session = await getSession(userId);
	if (!session) redirect("/sign-in");

	// Cached profile and task reads can outlive the session that populated them.
	const access = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/user`, {
		method: "HEAD",
		headers: { Cookie: `token_tasks_${userId}=${session}` },
	});

	if (access.status === 401 || access.status === 404) redirect("/sign-in");
	if (!access.ok) throw new Error("Could not verify your session.");

	const user = await fetchUser(userId, session);
	if (!user || user.id !== userId) redirect("/sign-in");

	const tasks = await fetchTasks(userId, session);
	if (!tasks) redirect("/sign-in");

	return (
		<>
			<Header user={user} />
			<main className="mx-auto max-w-5xl px-4 pt-4 pb-16 sm:px-6 sm:pt-8">
				<h1 className="sr-only">Workspace</h1>
				<WorkspaceTasks key={userId} userId={userId} initialTasks={tasks} />
			</main>
		</>
	);
}

function WorkspaceSkeleton() {
	return (
		<>
			<HeaderSkeleton />
			<main
				className="mx-auto max-w-5xl px-4 pt-4 pb-16 sm:px-6 sm:pt-8"
				aria-busy="true"
				aria-label="Loading workspace"
			>
				<h2 className="text-base leading-9 font-medium text-foreground">Overview</h2>
				<div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
					{[
						{ label: "Total tasks", icon: LayoutList, color: "text-primary" },
						{ label: "In progress", icon: CircleDashedCheck, color: "text-progress" },
						{ label: "Not started", icon: CircleDashed, color: "text-soft" },
						{ label: "Completed", icon: CircleCheck, color: "text-success" },
					].map(({ label, icon: Icon, color }) => (
						<div key={label} className="flex flex-col bg-highlight p-4">
							<div className="flex items-center justify-between gap-2 font-medium text-foreground">
								{label}
								<Icon className={cn("size-4", color)} />
							</div>
							<span className="mt-2 block h-7 w-10 animate-pulse bg-highlight" />
							<span className="mt-1 block h-4 w-24 animate-pulse bg-highlight" />
						</div>
					))}
				</div>
				<div className="mt-3 grid gap-3 lg:grid-cols-4">
					<span className="h-80 animate-pulse bg-highlight lg:col-span-3" />
					<span className="h-80 animate-pulse bg-highlight" />
				</div>
				<h2 className="mt-12 text-base leading-9 font-medium text-foreground">Tasks</h2>
				<div className="mt-3 space-y-2">
					{[1, 2, 3, 4, 5].map((row) => (
						<span key={row} className="block h-9 animate-pulse bg-highlight" />
					))}
				</div>
			</main>
		</>
	);
}
