import { CircleCheck, CircleDashed, CircleDashedCheck, LayoutList } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Header, HeaderSkeleton } from "@/components/header";
import WorkspaceTasks from "@/components/workspace-tasks";
import { fetchUser } from "@/lib/api/fetch-user";
import { getSession } from "@/lib/api/get-session";
import type { Task } from "@/lib/task";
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
	const { userId } = await params;
	const session = await getSession(userId);
	if (!session) redirect("/sign-in");

	const user = await fetchUser(userId, session);
	if (!user || user.id !== userId) redirect("/sign-in");

	const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tasks`, {
		headers: { Cookie: `token_tasks_${userId}=${session}` },
	});
	if (response.status === 401 || response.status === 404) redirect("/sign-in");
	if (!response.ok) throw new Error("Could not load tasks.");
	const { tasks }: { tasks: Task[] } = await response.json();

	return (
		<>
			<Header user={user} />
			<main className="mx-auto max-w-5xl px-6 pt-8 pb-16">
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
				className="mx-auto max-w-5xl px-6 pt-8 pb-16"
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
