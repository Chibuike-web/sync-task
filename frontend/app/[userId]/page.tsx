import { CircleCheck, CircleDashed, CircleDashedCheck, LayoutList } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Header, HeaderSkeleton } from "@/components/header";
import Overview from "@/components/overview";
import TaskList from "@/components/task-list";
import { fetchUser } from "@/lib/api/fetch-user";
import { getSession } from "@/lib/api/get-session";
import { sampleTasks } from "@/lib/task";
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
	if (!user) redirect("/sign-in");

	const displayName = user.name.trim() || user.email;
	const initials = initialsOf(user.name) || user.email.slice(0, 1).toUpperCase();

	return (
		<>
			<Header displayName={displayName} user={user} initials={initials} />
			<main className="mx-auto max-w-5xl px-6 pt-8 pb-16">
				<h1 className="sr-only">Workspace</h1>
				<Overview tasks={sampleTasks} />
				<div className="mt-14">
					<TaskList tasks={sampleTasks} />
				</div>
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
				<h2 className="text-base font-medium text-foreground">Overview</h2>
				<p className="mt-1 text-sub">See a quick summary of your tasks, progress, and workload</p>
				<div className="mt-4 grid grid-cols-1 border border-stroke sm:grid-cols-2 lg:grid-cols-4">
					{[
						{ label: "Total tasks", icon: LayoutList, color: "text-primary" },
						{ label: "Not started", icon: CircleDashed, color: "text-soft" },
						{ label: "In progress", icon: CircleDashedCheck, color: "text-progress" },
						{ label: "Completed", icon: CircleCheck, color: "text-success" },
					].map(({ label, icon: Icon, color }, index) => (
						<div
							key={label}
							className={cn(
								"flex flex-col border-stroke p-4",
								index > 0 && "border-t",
								index === 1 && "sm:border-t-0 sm:border-l",
								index === 2 && "lg:border-t-0 lg:border-l",
								index === 3 && "sm:border-l lg:border-t-0",
							)}
						>
							<div className="flex items-center justify-between gap-2 font-medium text-foreground">
								{label}
								<Icon className={cn("size-4", color)} />
							</div>
							<span className="mt-2 block h-8 w-10 animate-pulse bg-highlight" />
							<span className="mt-3 block h-4 w-24 animate-pulse bg-highlight" />
						</div>
					))}
				</div>
				<h2 className="mt-14 text-base font-medium text-foreground">Tasks</h2>
				<p className="mt-1 text-sub">
					View, organize, and keep track of everything you need to get done
				</p>
				<div className="mt-6 space-y-2">
					{[1, 2, 3, 4, 5].map((row) => (
						<span key={row} className="block h-9 animate-pulse bg-highlight" />
					))}
				</div>
			</main>
		</>
	);
}

function initialsOf(name: string) {
	return name
		.trim()
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part[0]?.toUpperCase())
		.join("");
}
