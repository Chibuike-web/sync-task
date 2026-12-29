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

export function DoubleDateCalendar({
	value,
	earliestDate = "",
	onSelect,
}: {
	value: string | null;
	earliestDate?: string;
	onSelect: (date: string) => void;
}) {
	use(browser("Today and the starting month come from the user's clock."));

	const [activeDate, setActiveDate] = useState(() =>
		value ? new Date(`${value}T00:00`) : new Date(),
	);
	const [shownMonth, setShownMonth] = useState(
		() => new Date(activeDate.getFullYear(), activeDate.getMonth(), 1),
	);
	const [today] = useState(() => new Date().toLocaleDateString("en-CA"));

	const activeKey = activeDate.toLocaleDateString("en-CA");

	function shiftView(months: number) {
		setShownMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + months, 1));
		setActiveDate((prev) => shiftMonth(prev, months));
	}

	function handleDayKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
		const year = activeDate.getFullYear();
		const month = activeDate.getMonth();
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
		const calendar = event.currentTarget.closest('[data-slot="double-date-calendar"]');
		const lastShownDay = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 2, 0);
		flushSync(() => {
			setActiveDate(next);
			if (next < shownMonth) setShownMonth(new Date(next.getFullYear(), next.getMonth(), 1));
			if (next > lastShownDay) setShownMonth(new Date(next.getFullYear(), next.getMonth() - 1, 1));
		});
		calendar?.querySelector<HTMLButtonElement>('table button[tabindex="0"]')?.focus();
	}

	return (
		<div data-slot="double-date-calendar" className="flex flex-col gap-6 p-3 sm:w-fit sm:flex-row">
			{[0, 1].map((offset) => {
				const gridMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + offset, 1);
				const year = gridMonth.getFullYear();
				const month = gridMonth.getMonth();
				const firstWeekday = (gridMonth.getDay() + 6) % 7;
				const days = Array.from({ length: 42 }).map(
					(_, i) => new Date(year, month, 1 - firstWeekday + i),
				);
				const years = Array.from({ length: 11 }).map((_, i) => year - 5 + i);
				return (
					<div key={offset} className="flex flex-col gap-4">
						<div className="flex items-center justify-between">
							{offset === 0 ? (
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label="Previous month"
									className="text-foreground"
									onClick={() => shiftView(-1)}
								>
									<ChevronLeft />
								</Button>
							) : (
								<span className="size-8" />
							)}
							<div className="flex items-center gap-1">
								<span className="relative flex items-center">
									<select
										aria-label="Month"
										value={month}
										onChange={(event) => shiftView(Number(event.target.value) - month)}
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
										onChange={(event) => shiftView((Number(event.target.value) - year) * 12)}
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
							{offset === 1 ? (
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label="Next month"
									className="text-foreground"
									onClick={() => shiftView(1)}
								>
									<ChevronRight />
								</Button>
							) : (
								<span className="size-8" />
							)}
						</div>

						<table
							aria-label={gridLabelFormat.format(gridMonth)}
							className="table-fixed border-collapse"
						>
							<thead>
								<tr>
									{weekdays.map((weekday) => (
										<th
											key={weekday}
											scope="col"
											className="size-9 p-0 text-xs font-normal text-sub"
										>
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
											const isTooEarly = date < earliestDate;
											return (
												<td key={date} className="size-9 p-0">
													{day.getMonth() === month && (
														<button
															type="button"
															tabIndex={date === activeKey ? 0 : -1}
															aria-label={dayLabelFormat.format(day)}
															aria-pressed={date === value}
															aria-disabled={isTooEarly}
															onKeyDown={handleDayKeyDown}
															onClick={() => {
																if (isTooEarly) return;
																setActiveDate(day);
																onSelect(date);
															}}
															className={cn(
																"mx-auto flex size-9 items-center justify-center text-sm text-sub outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/25",
																date === today && "ring-1 ring-stroke-strong ring-inset",
																date === value &&
																	"bg-primary text-primary-foreground hover:bg-primary",
																isTooEarly && "cursor-not-allowed opacity-40 hover:bg-transparent",
															)}
														>
															{day.getDate()}
														</button>
													)}
												</td>
											);
										})}
									</tr>
								))}
							</tbody>
						</table>
					</div>
				);
			})}
		</div>
	);
}
