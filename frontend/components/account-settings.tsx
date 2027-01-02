"use client";

import { Lock, Pencil } from "lucide-react";
import Image from "next/image";
import { type ReactNode, useState } from "react";
import { CollapsingError } from "@/components/collapsing-error";
import { PendingDots } from "@/components/pending-dots";
import { ThemeSwitch } from "@/components/theme-switch";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import type { User } from "@/lib/api/fetch-user";
import { useSignOut } from "@/lib/hooks/use-sign-out";
import { priorityOptions } from "./task-meta";

const weekStartOptions = [
	{ value: "monday", label: "Monday" },
	{ value: "sunday", label: "Sunday" },
];

const dateFormatOptions = [
	{ value: "month-first", label: "Sep 2, 2026" },
	{ value: "day-first", label: "2 Sep 2026" },
	{ value: "iso", label: "2026-09-02" },
];

export function AccountSettings({ user }: { user: User }) {
	const [savedFirstName, ...otherNames] = user.name.split(" ");
	const savedLastName = otherNames.join(" ");
	const [firstName, setFirstName] = useState(savedFirstName);
	const [lastName, setLastName] = useState(savedLastName);
	const [newImageUrl, setNewImageUrl] = useState<string | null>(null);
	const { isSigningOut, signOutError, handleSignOut } = useSignOut(user.id);

	const hasUnsavedChanges =
		firstName !== savedFirstName || lastName !== savedLastName || newImageUrl !== null;

	return (
		<>
			<SettingSection title="Profile">
				<SettingRow label="Profile image">
					<label className="group relative size-15 cursor-pointer has-focus-visible:ring-3 has-focus-visible:ring-ring/25">
						<input
							type="file"
							accept="image/png,image/jpeg,image/webp"
							aria-label="Change profile image"
							onChange={(event) => {
								const file = event.target.files?.[0];
								if (!file) return;
								if (newImageUrl) URL.revokeObjectURL(newImageUrl);
								setNewImageUrl(URL.createObjectURL(file));
							}}
							className="sr-only"
						/>
						<Image
							src={newImageUrl ?? "/default-profile-image.svg"}
							alt=""
							width={60}
							height={60}
							unoptimized
							className="size-full object-cover"
						/>
						<span className="absolute right-0 bottom-0 grid size-5 place-items-center bg-surface text-foreground group-hover:size-full group-hover:bg-black/60 group-hover:text-white group-has-focus-visible:size-full group-has-focus-visible:bg-black/60 group-has-focus-visible:text-white">
							<Pencil className="size-3 group-hover:size-5 group-has-focus-visible:size-5" />
						</span>
					</label>
				</SettingRow>
				<div className="grid gap-4 sm:grid-cols-2">
					<div className="space-y-2">
						<Label htmlFor="first-name">First name</Label>
						<Input
							id="first-name"
							autoComplete="given-name"
							value={firstName}
							onChange={(event) => setFirstName(event.target.value)}
							className="font-normal text-foreground"
						/>
					</div>
					<div className="space-y-2">
						<Label htmlFor="last-name">Last name</Label>
						<Input
							id="last-name"
							autoComplete="family-name"
							value={lastName}
							onChange={(event) => setLastName(event.target.value)}
							className="font-normal text-foreground"
						/>
					</div>
				</div>
				<div className="space-y-2">
					<Label htmlFor="email">Email</Label>
					<div className="relative">
						<Input
							id="email"
							type="email"
							readOnly
							value={user.email}
							aria-describedby="email-note"
							className="border-transparent bg-highlight pr-10 font-normal hover:border-transparent dark:bg-highlight"
						/>
						<Lock className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-sub" />
					</div>
					<p id="email-note" className="text-[13px] text-sub">
						You sign in with this email, so it can't be changed.
					</p>
				</div>
				<Button disabled={!hasUnsavedChanges} className="self-end">
					Save changes
				</Button>
			</SettingSection>

			<SettingSection title="Preferences">
				<SettingRow label="Theme">
					<ThemeSwitch showLabels />
				</SettingRow>
				<SettingRow label="Default priority">
					<Select items={priorityOptions} defaultValue="none">
						<SelectTrigger aria-label="Default priority" />
						<SelectContent>
							{priorityOptions.map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</SettingRow>
				<SettingRow label="Week starts on">
					<Select items={weekStartOptions} defaultValue="monday">
						<SelectTrigger aria-label="Week starts on" />
						<SelectContent>
							{weekStartOptions.map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</SettingRow>
				<SettingRow label="Date format">
					<Select items={dateFormatOptions} defaultValue="month-first">
						<SelectTrigger aria-label="Date format" />
						<SelectContent>
							{dateFormatOptions.map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</SettingRow>
			</SettingSection>

			<SettingSection title="Sign-in">
				<SettingRow label="Password">
					<Button variant="outline" className="border-stroke-strong">
						Change password
					</Button>
				</SettingRow>
				<div>
					<SettingRow label="This device">
						<Button
							variant="outline"
							disabled={isSigningOut}
							onClick={handleSignOut}
							className="border-stroke-strong"
						>
							{isSigningOut && <PendingDots />}
							Sign out
						</Button>
					</SettingRow>
					<CollapsingError message={signOutError}>
						{(message) => (
							<p role="alert" className="pt-4 text-right text-[13px] font-medium text-danger">
								{message}
							</p>
						)}
					</CollapsingError>
				</div>
			</SettingSection>

			<SettingSection title="Delete account">
				<SettingRow label="Deletes your account and every task in it. This can't be undone.">
					<Dialog>
						<DialogTrigger
							render={
								<Button
									variant="ghost"
									className="bg-danger-surface text-danger hover:bg-danger-surface hover:text-danger hover:brightness-95"
								/>
							}
						>
							Delete account
						</DialogTrigger>
						<DialogContent className="w-[calc(100vw-3rem)] max-w-100" showCloseButton={false}>
							<div className="p-5">
								<DialogTitle className="text-base">Delete account?</DialogTitle>
								<DialogDescription className="mt-2 leading-normal">
									Your account and every task in it will be permanently deleted. This can't be
									undone.
								</DialogDescription>
							</div>
							<DialogFooter className="flex-row justify-end">
								<DialogClose render={<Button variant="secondary">Cancel</Button>} />
								<Button variant="destructive">Delete account</Button>
							</DialogFooter>
						</DialogContent>
					</Dialog>
				</SettingRow>
			</SettingSection>
		</>
	);
}

function SettingSection({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className="grid gap-x-16 gap-y-4 border-t border-stroke py-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:items-baseline lg:grid-cols-[17.5rem_minmax(0,1fr)]">
			<h2 className="text-base font-medium tracking-normal text-foreground">{title}</h2>
			<div className="flex min-w-0 flex-col gap-4">{children}</div>
		</section>
	);
}

function SettingRow({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex min-h-9 items-center justify-between gap-4">
			<span>{label}</span>
			{children}
		</div>
	);
}
