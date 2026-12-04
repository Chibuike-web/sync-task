import { Bell } from "lucide-react";
import type { ReactNode } from "react";
import type { User } from "@/lib/api/fetch-user";
import { AccountMenu } from "./account-menu";
import { Button } from "./ui/button";

export function Header({
	displayName,
	user,
	initials,
}: {
	displayName: string;
	user: User;
	initials: string;
}) {
	return (
		<HeaderFrame>
			<Button variant="ghost" size="icon" aria-label="Notifications">
				<Bell />
			</Button>
			<AccountMenu id={user.id} name={displayName} email={user.email} initials={initials} />
		</HeaderFrame>
	);
}

export function HeaderSkeleton() {
	return (
		<HeaderFrame>
			<span className="size-9 animate-pulse bg-highlight" />
		</HeaderFrame>
	);
}

function HeaderFrame({ children }: { children: ReactNode }) {
	return (
		<header className="border-b border-stroke bg-surface">
			<div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
				<span className="text-lg font-semibold tracking-[-0.03em]">
					SyncTask<span className="text-primary">.</span>
				</span>
				<div className="flex items-center gap-3">{children}</div>
			</div>
		</header>
	);
}
