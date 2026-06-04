import type { NextConfig } from "next"
import path from "path"

const nextConfig: NextConfig = {
	// swcMinify: true,
	/* config options here */
	turbopack: {
		resolveAlias: {
			"@shared": "../packages/shared-debt-engine/src",
		},
	},
	webpack(config) {
		config.resolve.alias["@shared"] = path.resolve(
			__dirname,
			"../packages/shared-debt-engine/src",
		)
		return config
	},
}

export default nextConfig
