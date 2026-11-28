"use client";

import { LogOut, Monitor, Moon, Settings, Sun, SunMoon, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PendingDots } from "@/components/pending-dots";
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
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { cn } from "@/lib/utils";

type Account = { id: string; name: string; email: string; initials: string };

const links = [
	{ label: "Profile", icon: User },
	{ label: "Settings", icon: Settings },
];

const themes = [
	{ value: "system", label: "System", icon: Monitor },
	{ value: "light", label: "Light", icon: Sun },
	{ value: "dark", label: "Dark", icon: Moon },
];

export function AccountMenu(account: Account) {
	const isPhone = useMediaQuery("(width < 40rem)");
	const router = useRouter();
	const [isSigningOut, startTransition] = useTransition();
	const [signOutError, setSignOutError] = useState("");

	const handleSignOut = () => {
		setSignOutError("");
		startTransition(async () => {
			try {
				const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/log-out`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ id: account.id }),
					credentials: "include",
				});
				if (!response.ok) {
					setSignOutError("Something went wrong on our end. Please try again.");
					return;
				}
				startTransition(() => {
					router.replace("/sign-in");
					router.refresh();
				});
			} catch (error) {
				console.error("Issue signing out user", error);
				setSignOutError(
					"Can't connect to SyncTask right now. Check your connection and try again.",
				);
			}
		});
	};

	const trigger = (
		<Button
			size="icon"
			aria-label={`Account: ${account.name}`}
			title={account.name}
			className="text-[13px] font-semibold"
		/>
	);

	if (isPhone) {
		return (
			<Drawer onOpenChange={() => setSignOutError("")}>
				<DrawerTrigger render={trigger}>{account.initials}</DrawerTrigger>
				<DrawerContent>
					<DrawerTitle className="sr-only">Account</DrawerTitle>
					<AccountSummary {...account} className="px-4 pt-3 pb-4" />
					<div className="border-t border-stroke p-1">
						{links.map(({ label, icon: Icon }) => (
							<DrawerClose key={label} className={drawerRow}>
								<Icon className="size-4 shrink-0" />
								{label}
							</DrawerClose>
						))}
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
						{signOutError && (
							<p role="alert" className="px-3 pt-1 pb-2 text-xs font-medium text-danger">
								{signOutError}
							</p>
						)}
					</div>
				</DrawerContent>
			</Drawer>
		);
	}

	return (
		<DropdownMenu onOpenChange={() => setSignOutError("")}>
			<DropdownMenuTrigger render={trigger}>{account.initials}</DropdownMenuTrigger>
			<DropdownMenuContent align="end" sideOffset={8} className="w-64">
				<AccountSummary {...account} />
				<DropdownMenuSeparator />
				<DropdownMenuGroup>
					{links.map(({ label, icon: Icon }) => (
						<DropdownMenuItem key={label}>
							<Icon className="size-4 shrink-0" />
							{label}
						</DropdownMenuItem>
					))}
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
				{signOutError && (
					<p role="alert" className="px-2 pt-1 pb-2 text-xs font-medium text-danger">
						{signOutError}
					</p>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

const drawerRow =
	"flex h-9 w-full items-center gap-3 px-3 text-left text-sm text-sub outline-none select-none active:bg-highlight focus-visible:bg-highlight focus-visible:text-foreground";

function applyTheme(value: string) {
	document.documentElement.dataset.theme = value;
	const shouldBeDark =
		value === "dark" || (value === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
	if (shouldBeDark) {
		document.documentElement.classList.add("dark");
	} else {
		document.documentElement.classList.remove("dark");
	}
	localStorage.setItem("theme", value);
}

function ThemeSwitch() {
	const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? "system");
	const selectedIndex = themes.findIndex((option) => option.value === theme);

	return (
		<fieldset className="border border-stroke bg-canvas p-0.5">
			<legend className="sr-only">Theme</legend>
			<div className="relative grid grid-cols-3">
				<span
					aria-hidden="true"
					className="absolute inset-y-0 left-0 w-1/3 bg-surface shadow-xs transition-transform duration-200 ease-out motion-reduce:transition-none"
					style={{ transform: `translateX(${selectedIndex * 100}%)` }}
				/>
				{themes.map(({ value, label, icon: Icon }) => (
					<button
						key={value}
						type="button"
						aria-label={label}
						aria-pressed={theme === value}
						onClick={() => {
							setTheme(value);
							applyTheme(value);
						}}
						className={cn(
							"relative grid size-6 cursor-pointer place-items-center text-sub outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/25",
							theme === value && "text-foreground",
						)}
					>
						<Icon className="size-3.5" />
					</button>
				))}
			</div>
		</fieldset>
	);
}

function AccountSummary({ name, email, initials, className }: Account & { className?: string }) {
	return (
		<div className={cn("flex items-center gap-2 px-1 py-2", className)}>
			<span
				aria-hidden="true"
				className="grid size-9 shrink-0 place-items-center bg-primary text-[13px] font-semibold text-primary-foreground"
			>
				{initials}
			</span>
			<span className="min-w-0">
				<span className="block truncate text-sm font-semibold">{name}</span>
				<span className="block truncate text-xs text-sub">{email}</span>
			</span>
		</div>
	);
}
