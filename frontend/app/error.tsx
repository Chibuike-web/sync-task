"use client";

import { PageErrorIllustration } from "@/components/illustrations";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
	return (
		<main className="grid min-h-screen place-items-center bg-canvas px-6 py-16">
			<div className="w-full max-w-sm text-center">
				<span className="text-lg font-semibold tracking-[-0.03em]">
					SyncTask<span className="text-primary">.</span>
				</span>
				<div className="mt-10 mb-8">
					<PageErrorIllustration />
				</div>
				<h1 className="text-xl font-semibold text-foreground">Something went wrong</h1>
				<p className="mt-1.5 text-sub">
					SyncTask couldn't load this page. Check your connection and try again.
				</p>
				<Button className="mt-6" onClick={() => retry()}>
					Try again
				</Button>
			</div>
		</main>
	);
}
