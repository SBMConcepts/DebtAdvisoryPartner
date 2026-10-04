import type { NextConfig } from "next"
import path from "path"

const nextConfig: NextConfig = {
	turbopack: {
		root: path.resolve(__dirname, ".."),
		resolveAlias: {
			"@shared": path.resolve(__dirname, "shared"),
		},
	},
}

export default nextConfig
