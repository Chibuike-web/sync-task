import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	reactCompiler: true,
	partialPrefetching: true,
	cacheComponents: true,
	allowedDevOrigins: ["10.146.104.239"],
	logging: { fetches: { fullUrl: true } },
	turbopack: { root: __dirname },
	experimental: {
		agentUpgrade: "security",
		turbopackRustReactCompiler: true,
	},
};

export default nextConfig;
