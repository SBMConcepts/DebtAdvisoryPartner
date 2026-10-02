import type { MetadataRoute } from "next"

const siteUrl = "https://www.dawn-analytics.com"

export default function robots(): MetadataRoute.Robots {
	return {
		rules: {
			userAgent: "*",
			allow: "/",
			disallow: ["/login/", "/register/", "/consumer/", "/counsellor/"],
		},
		sitemap: `${siteUrl}/sitemap.xml`,
		host: siteUrl,
	}
}
