import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const inter = localFont({
	src: [
		{ path: "./fonts/InterVariable.woff2", weight: "100 900", style: "normal" },
		{ path: "./fonts/InterVariable-Italic.woff2", weight: "100 900", style: "italic" },
	],
	variable: "--font-inter",
	display: "swap",
});

const geistMono = localFont({
	src: "./fonts/GeistMonoVariable.woff2",
	weight: "100 900",
	style: "normal",
	variable: "--font-geist-mono",
	display: "swap",
});

export const metadata: Metadata = {
	title: "SyncTask",
	description: "Task manager designed to sync with Google Calendar",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<script
					dangerouslySetInnerHTML={{
						__html: `
							const theme = localStorage.getItem("theme") ?? "system";
							document.documentElement.dataset.theme = theme;
							const shouldBeDark =
								theme === "dark" ||
								(theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
							if (shouldBeDark) {
								document.documentElement.classList.add("dark");
							}
						`,
					}}
				/>
			</head>
			<body className={`${inter.variable} ${geistMono.variable} antialiased`}>{children}</body>
		</html>
	);
}
