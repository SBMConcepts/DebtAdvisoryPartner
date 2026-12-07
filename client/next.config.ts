import type { NextConfig } from "next"

const nextConfig: NextConfig = {
	// OpenNext Cloudflare forbids output: "standalone"; Node.js builds use it
	...(process.env.CF_BUILD === "1" ? {} : { output: "standalone" }),
	transpilePackages: ["@dawn/financial-domain"],
	experimental: {
		agentUpgrade: "security",
	},
}

export default nextConfig
