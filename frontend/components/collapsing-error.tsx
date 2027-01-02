"use client";

import { type ReactNode, useState } from "react";
import { cn } from "@/lib/utils";

export function CollapsingError({
	message,
	className,
	children,
}: {
	message: string | undefined;
	className?: string;
	children: (message: string) => ReactNode;
}) {
	const [shownMessage, setShownMessage] = useState(message);
	if (message && message !== shownMessage) setShownMessage(message);

	return (
		<div
			inert={!message}
			aria-hidden={!message}
			onTransitionEnd={(event) => {
				if (!message && event.target === event.currentTarget) setShownMessage(undefined);
			}}
			className={cn(
				"grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:duration-[1ms]",
				message ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
				className,
			)}
		>
			<div className="overflow-hidden">{shownMessage && children(shownMessage)}</div>
		</div>
	);
}
