"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PageNotFoundIllustration } from "@/components/illustrations";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
	const userId = usePathname().split("/")[1];

	return (
		<main className="grid min-h-screen place-items-center bg-canvas p-4 sm:px-6 sm:py-16">
			<div className="w-full max-w-sm text-center">
				<div className="mb-8">
					<PageNotFoundIllustration />
				</div>
				<h1 className="text-2xl font-semibold text-foreground">Page not found</h1>
				<p className="mt-1.5 text-sub">This page doesn't exist or has moved.</p>
				<Link href={`/${userId}`} className={buttonVariants({ className: "mt-6" })}>
					Go to your workspace
				</Link>
			</div>
		</main>
	);
}
