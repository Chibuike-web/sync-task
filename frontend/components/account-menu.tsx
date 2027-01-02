"use client";

import { LogOut, Settings, SunMoon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { CollapsingError } from "@/components/collapsing-error";
import { PendingDots } from "@/components/pending-dots";
import { ThemeSwitch } from "@/components/theme-switch";
import { Button } from "@/components/ui/button";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/ui/drawer";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { User } from "@/lib/api/fetch-user";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { useSignOut } from "@/lib/hooks/use-sign-out";
import { cn } from "@/lib/utils";

export function AccountMenu({ user }: { user: User }) {
	const isPhone = useMediaQuery("(width < 40rem)");
	const { isSigningOut, signOutError, setSignOutError, handleSignOut } = useSignOut(user.id);
	const displayName = user.name.trim() || user.email;

	const trigger = (
		<Button
			variant="ghost"
			size="icon"
			aria-label={`Account: ${displayName}`}
			title={displayName}
			className="border-0"
		/>
	);
	const profileImage = (
		<Image src="/default-profile-image.svg" alt="" width={36} height={36} unoptimized />
	);
	const summary = (
		<div className="flex items-center gap-2 px-1 py-2 max-sm:px-4 max-sm:pt-3 max-sm:pb-4">
			{profileImage}
			<span className="min-w-0">
				<span className="block truncate text-sm font-semibold">{displayName}</span>
				<span className="block truncate text-xs text-sub">{user.email}</span>
			</span>
		</div>
	);

	if (isPhone) {
		return (
			<Drawer onOpenChange={() => setSignOutError("")}>
				<DrawerTrigger render={trigger}>{profileImage}</DrawerTrigger>
				<DrawerContent className="mb-2 w-[calc(100vw-3rem)]">
					<DrawerTitle className="sr-only">Account</DrawerTitle>
					{summary}
					<div className="border-t border-stroke p-1">
						<DrawerClose
							nativeButton={false}
							render={<Link href={`/${user.id}/account`} />}
							className={drawerRow}
						>
							<Settings className="size-4 shrink-0" />
							Account
						</DrawerClose>
						<div className="flex h-9 items-center gap-3 pr-1 pl-3 text-sm text-sub">
							<SunMoon className="size-4 shrink-0" />
							<span className="flex-1">Theme</span>
							<ThemeSwitch />
						</div>
					</div>
					<div className="border-t border-stroke p-1">
						<button
							type="button"
							disabled={isSigningOut}
							onClick={handleSignOut}
							className={cn(
								drawerRow,
								"text-destructive active:bg-danger-surface disabled:opacity-50",
							)}
						>
							{isSigningOut ? (
								<span className="grid size-4 shrink-0 place-items-center">
									<PendingDots />
								</span>
							) : (
								<LogOut className="size-4 shrink-0" />
							)}
							Sign out
						</button>
						<CollapsingError message={signOutError}>
							{(message) => (
								<p role="alert" className="px-3 pt-1 pb-2 text-xs font-medium text-danger">
									{message}
								</p>
							)}
						</CollapsingError>
					</div>
				</DrawerContent>
			</Drawer>
		);
	}

	return (
		<DropdownMenu onOpenChange={() => setSignOutError("")}>
			<DropdownMenuTrigger render={trigger}>{profileImage}</DropdownMenuTrigger>
			<DropdownMenuContent align="end" sideOffset={8} className="w-64">
				{summary}
				<DropdownMenuSeparator />
				<DropdownMenuGroup>
					<DropdownMenuItem render={<Link href={`/${user.id}/account`} />}>
						<Settings className="size-4 shrink-0" />
						Account
					</DropdownMenuItem>
					<div className="flex h-9 items-center gap-3 pr-0.5 pl-2 text-sm text-sub">
						<SunMoon className="size-4 shrink-0" />
						<span className="flex-1">Theme</span>
						<ThemeSwitch />
					</div>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuItem
					variant="destructive"
					closeOnClick={false}
					disabled={isSigningOut}
					onClick={handleSignOut}
				>
					{isSigningOut ? (
						<span className="grid size-4 shrink-0 place-items-center">
							<PendingDots />
						</span>
					) : (
						<LogOut className="size-4 shrink-0" />
					)}
					Sign out
				</DropdownMenuItem>
				<CollapsingError message={signOutError}>
					{(message) => (
						<p role="alert" className="px-2 pt-1 pb-2 text-xs font-medium text-danger">
							{message}
						</p>
					)}
				</CollapsingError>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

const drawerRow =
	"flex h-9 w-full items-center gap-3 px-3 text-left text-sm text-sub outline-none select-none active:bg-highlight focus-visible:bg-highlight focus-visible:text-foreground";
