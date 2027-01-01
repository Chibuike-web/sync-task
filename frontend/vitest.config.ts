import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [react()],
	resolve: { tsconfigPaths: true },
	css: { postcss: {} },
	test: {
		environment: "jsdom",
		setupFiles: ["./__tests__/setup.ts"],
		env: { NEXT_PUBLIC_API_URL: "http://api.test" },
	},
});
