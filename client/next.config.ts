import type { NextConfig } from "next"
import path from "path"

const nextConfig: NextConfig = {
	async rewrites() {
		const origin = process.env.AUTH_API_ORIGIN
		if (process.env.NODE_ENV !== "development" || !origin) return []
		const upstream = new URL(origin)
		if (upstream.hostname === "www.dawn-analytics.com") {
			throw new Error(
				"AUTH_API_ORIGIN must point to Nest, not the public website",
			)
		}
		return [{ source: "/api/:path*", destination: `${upstream.origin}/:path*` }]
	},
	turbopack: {
		root: path.resolve(__dirname, ".."),
		resolveAlias: {
			"@shared": path.resolve(__dirname, "shared"),
		},
	},
}

export default nextConfig
