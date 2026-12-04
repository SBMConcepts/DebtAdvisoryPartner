// /client/next.config.ts
import type { NextConfig } from "next"

const nextConfig: NextConfig = {
	// Do NOT use output: "standalone" with opennextjs-cloudflare
	transpilePackages: ["@dawn/financial-domain"],
	experimental: {
		agentUpgrade: "security",
	},
	async rewrites() {
		const origin = process.env.AUTH_API_ORIGIN
		if (process.env.NODE_ENV !== "production" || !origin) return []
		const upstream = new URL(origin)
		if (upstream.hostname === "www.dawn-analytics.com") {
			throw new Error(
				"AUTH_API_ORIGIN must point to Nest, not the public website",
			)
		}
		return [{ source: "/api/:path*", destination: `${upstream.origin}/:path*` }]
	},
}

export default nextConfig
