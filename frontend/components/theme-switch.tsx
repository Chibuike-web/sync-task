"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const themes = [
	{ value: "system", label: "System", icon: Monitor },
	{ value: "light", label: "Light", icon: Sun },
	{ value: "dark", label: "Dark", icon: Moon },
];

function subscribeToTheme(onChange: () => void) {
	window.addEventListener("themechange", onChange);
	return () => window.removeEventListener("themechange", onChange);
}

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
	window.dispatchEvent(new Event("themechange"));
}

export function ThemeSwitch({ showLabels = false }: { showLabels?: boolean }) {
	const theme = useSyncExternalStore(
		subscribeToTheme,
		() => document.documentElement.dataset.theme ?? "system",
		() => null,
	);
	const selectedIndex = themes.findIndex((option) => option.value === theme);

	return (
		<fieldset className="bg-highlight p-0.5">
			<legend className="sr-only">Theme</legend>
			<div className="relative grid grid-cols-3">
				{theme && (
					<span
						aria-hidden="true"
						className="absolute inset-y-0 left-0 w-1/3 border border-stroke-strong bg-surface transition-transform duration-200 ease-out motion-reduce:transition-none dark:bg-stroke-strong"
						style={{ transform: `translateX(${selectedIndex * 100}%)` }}
					/>
				)}
				{themes.map(({ value, label, icon: Icon }) => (
					<button
						key={value}
						type="button"
						aria-label={label}
						aria-pressed={theme === value}
						onClick={() => applyTheme(value)}
						className={cn(
							"relative flex cursor-pointer items-center justify-center gap-2 font-medium text-sub outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/25",
							showLabels ? "h-8 px-3" : "size-6",
							theme === value && "text-foreground",
						)}
					>
						<Icon className={showLabels ? "size-4 max-sm:hidden" : "size-3.5"} />
						{showLabels && label}
					</button>
				))}
			</div>
		</fieldset>
	);
}
