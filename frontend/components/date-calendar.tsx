"use client";

import { ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { use, useState } from "react";
import { browser, flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const weekdays = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const monthFormat = new Intl.DateTimeFormat("en-GB", { month: "long" });

const dayLabelFormat = new Intl.DateTimeFormat("en-GB", {
	weekday: "long",
	day: "numeric",
	month: "long",
	year: "numeric",
});

const gridLabelFormat = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });

function shiftMonth(date: Date, months: number) {
	const lastDay = new Date(date.getFullYear(), date.getMonth() + months + 1, 0).getDate();
	return new Date(date.getFullYear(), date.getMonth() + months, Math.min(date.getDate(), lastDay));
}

export function DateCalendar({
	value,
	onSelect,
}: {
	value: string | null;
	onSelect: (date: string) => void;
}) {
	use(browser("Today and the starting month come from the user's clock."));

	const [activeDate, setActiveDate] = useState(() =>
		value ? new Date(`${value}T00:00`) : new Date(),
	);
	const [today] = useState(() => new Date().toLocaleDateString("en-CA"));

	const year = activeDate.getFullYear();
	const month = activeDate.getMonth();
	const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
	const days = Array.from({ length: 42 }).map(
		(_, i) => new Date(year, month, 1 - firstWeekday + i),
	);
	const years = Array.from({ length: 11 }).map((_, i) => year - 5 + i);
	const activeKey = activeDate.toLocaleDateString("en-CA");

	function handleDayKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
		const day = activeDate.getDate();
		const weekday = (activeDate.getDay() + 6) % 7;
		let next: Date;
		switch (event.key) {
			case "ArrowLeft":
				next = new Date(year, month, day - 1);
				break;
			case "ArrowRight":
				next = new Date(year, month, day + 1);
				break;
			case "ArrowUp":
				next = new Date(year, month, day - 7);
				break;
			case "ArrowDown":
				next = new Date(year, month, day + 7);
				break;
			case "Home":
				next = new Date(year, month, day - weekday);
				break;
			case "End":
				next = new Date(year, month, day + 6 - weekday);
				break;
			case "PageUp":
				next = shiftMonth(activeDate, event.shiftKey ? -12 : -1);
				break;
			case "PageDown":
				next = shiftMonth(activeDate, event.shiftKey ? 12 : 1);
				break;
			default:
				return;
		}
		event.preventDefault();
		const grid = event.currentTarget.closest("table");
		flushSync(() => setActiveDate(next));
		grid?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
	}

	return (
		<div className="flex w-fit flex-col gap-4 p-3">
			<div className="flex items-center justify-between">
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Previous month"
					className="text-foreground"
					onClick={() => setActiveDate(shiftMonth(activeDate, -1))}
				>
					<ChevronLeft />
				</Button>
				<div className="flex items-center gap-1">
					<span className="relative flex items-center">
						<select
							aria-label="Month"
							value={month}
							onChange={(event) =>
								setActiveDate(shiftMonth(activeDate, Number(event.target.value) - month))
							}
							className="h-8 appearance-none bg-transparent pr-6.5 pl-2 text-sm text-sub outline-none hover:bg-accent focus-visible:bg-accent"
						>
							{Array.from({ length: 12 }).map((_, i) => (
								<option key={i} value={i}>
									{monthFormat.format(new Date(year, i, 1))}
								</option>
							))}
						</select>
						<ChevronsUpDown className="pointer-events-none absolute right-2 size-4 text-foreground" />
					</span>
					<span className="relative flex items-center">
						<select
							aria-label="Year"
							value={year}
							onChange={(event) =>
								setActiveDate(shiftMonth(activeDate, (Number(event.target.value) - year) * 12))
							}
							className="h-8 appearance-none bg-transparent pr-6.5 pl-2 text-sm text-sub outline-none hover:bg-accent focus-visible:bg-accent"
						>
							{years.map((option) => (
								<option key={option} value={option}>
									{option}
								</option>
							))}
						</select>
						<ChevronsUpDown className="pointer-events-none absolute right-2 size-4 text-foreground" />
					</span>
				</div>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Next month"
					className="text-foreground"
					onClick={() => setActiveDate(shiftMonth(activeDate, 1))}
				>
					<ChevronRight />
				</Button>
			</div>

			<table aria-label={gridLabelFormat.format(activeDate)} className="border-collapse">
				<thead>
					<tr>
						{weekdays.map((weekday) => (
							<th key={weekday} scope="col" className="size-9 p-0 text-xs font-normal text-sub">
								{weekday}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{Array.from({ length: 6 }).map((_, week) => (
						<tr key={week}>
							{days.slice(week * 7, week * 7 + 7).map((day) => {
								const date = day.toLocaleDateString("en-CA");
								return (
									<td key={date} className="p-0">
										<button
											type="button"
											tabIndex={date === activeKey ? 0 : -1}
											aria-label={dayLabelFormat.format(day)}
											aria-pressed={date === value}
											onKeyDown={handleDayKeyDown}
											onClick={() => {
												setActiveDate(day);
												onSelect(date);
											}}
											className={cn(
												"flex size-9 items-center justify-center text-sm text-sub outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/25",
												day.getMonth() !== month && "opacity-50",
												date === today && "ring-1 ring-stroke-strong ring-inset",
												date === value &&
													"bg-primary text-primary-foreground opacity-100 hover:bg-primary",
											)}
										>
											{day.getDate()}
										</button>
									</td>
								);
							})}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
