import type { NextConfig } from "next"

const nextConfig: NextConfig = {
	output: "standalone",
	transpilePackages: ["@dawn/financial-domain"],
	experimental: {
		agentUpgrade: "security",
	},
}

export default nextConfig
