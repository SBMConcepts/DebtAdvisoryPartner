// /client/next.config.ts
import type { NextConfig } from "next"

const nextConfig: NextConfig = {
	// Do NOT use output: "standalone" with opennextjs-cloudflare
	transpilePackages: ["@dawn/financial-domain"],
	experimental: {
		agentUpgrade: "security",
	},
}

export default nextConfig
