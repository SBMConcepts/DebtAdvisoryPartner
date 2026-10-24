import type { MetadataRoute } from "next"

const siteUrl = "https://www.dawn-analytics.com"

export default function robots(): MetadataRoute.Robots {
	return {
		rules: {
			userAgent: "*",
			allow: "/",
		},
		sitemap: `${siteUrl}/sitemap.ts`,
		host: siteUrl,
	}
}
