import {
	Calendar,
	CircleCheck,
	CircleDashed,
	CircleDashedCheck,
	type LucideIcon,
	SignalHigh,
	SignalLow,
	SignalMedium,
	SquareExclamationPoint,
} from "lucide-react";

import type { TaskStatus, TaskPriority } from "@/lib/task";
export const statusOptions = [
	{ value: "not-started", label: "Not started", icon: CircleDashed, color: "text-soft" },
	{ value: "in-progress", label: "In progress", icon: CircleDashedCheck, color: "text-progress" },
	{ value: "completed", label: "Completed", icon: CircleCheck, color: "text-success" },
] satisfies { value: TaskStatus; label: string; icon: LucideIcon; color: string }[];

export const priorityOptions = [
	{ value: "none", label: "No priority", icon: CircleDashed, color: "text-soft" },
	{ value: "urgent", label: "Urgent", icon: SquareExclamationPoint, color: "text-priority-urgent" },
	{ value: "high", label: "High", icon: SignalHigh, color: "text-priority-high" },
	{ value: "medium", label: "Medium", icon: SignalMedium, color: "text-priority-medium" },
	{ value: "low", label: "Low", icon: SignalLow, color: "text-priority-low" },
] satisfies { value: TaskPriority; label: string; icon: LucideIcon; color: string }[];

const hintFormat = new Intl.DateTimeFormat("en-GB", {
	weekday: "short",
	day: "numeric",
	month: "short",
});

function daysFromToday(days: number) {
	const date = new Date();
	date.setDate(date.getDate() + days);
	return date;
}

export function dueDateOptions(): {
	value: string;
	label: string;
	icon: LucideIcon;
	hint?: string;
	date?: string;
}[] {
	const untilSunday = (7 - new Date().getDay()) % 7;
	return [
		{ value: "custom", label: "Custom", icon: Calendar },
		{ value: "none", label: "No due date", icon: Calendar, date: "" },
		{
			value: "tomorrow",
			label: "Tomorrow",
			icon: Calendar,
			hint: hintFormat.format(daysFromToday(1)),
			date: daysFromToday(1).toLocaleDateString("en-CA"),
		},
		{
			value: "end-of-week",
			label: "End of this week",
			icon: Calendar,
			hint: hintFormat.format(daysFromToday(untilSunday)),
			date: daysFromToday(untilSunday).toLocaleDateString("en-CA"),
		},
		{
			value: "one-week",
			label: "In one week",
			icon: Calendar,
			hint: hintFormat.format(daysFromToday(7)),
			date: daysFromToday(7).toLocaleDateString("en-CA"),
		},
	];
}

export function customDueDateOption(date: string) {
	return {
		value: date,
		label: "Custom",
		icon: Calendar,
		hint: hintFormat.format(new Date(`${date}T00:00`)),
		date,
	};
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	timeZone: "UTC",
});

const longDateFormat = new Intl.DateTimeFormat("en-GB", {
	day: "numeric",
	month: "long",
	year: "numeric",
	timeZone: "UTC",
});

export function formatDate(isoDate: string) {
	return dateFormat.format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatLongDate(isoDate: string) {
	return longDateFormat.format(new Date(`${isoDate}T00:00:00Z`));
}

export function spanInDays(startDate: string, dueDate: string) {
	const start = Date.parse(`${startDate}T00:00:00Z`);
	const due = Date.parse(`${dueDate}T00:00:00Z`);
	return Math.max(1, Math.round((due - start) / 86_400_000) + 1);
}
