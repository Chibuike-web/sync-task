"use client";

import { useSyncExternalStore } from "react";

export function useVisibleHeight() {
	return useSyncExternalStore(
		(onChange) => {
			window.visualViewport?.addEventListener("resize", onChange);
			return () => window.visualViewport?.removeEventListener("resize", onChange);
		},
		() => {
			const viewport = window.visualViewport;
			return viewport ? Math.round(viewport.height * viewport.scale) : undefined;
		},
		() => undefined,
	);
}
