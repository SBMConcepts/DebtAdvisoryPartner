import type { MetadataRoute } from "next"
import { articles } from "@/lib/content"

const siteUrl = "https://www.dawn-analytics.com"

export default function sitemap(): MetadataRoute.Sitemap {
	const publicPages = [
		"",
		"/about",
		"/blog",
		"/faq",
		"/howitworks",
		"/library",
		"/policy",
		"/policy/privacy",
		"/policy/terms-and-conditions",
		"/policy/terms-of-service",
		"/policy/ai-governance",
		"/strategies",
		"/tools",
	]

	return [
		...publicPages.map((path) => ({
			url: `${siteUrl}${path}`,
			changeFrequency: (path === "" ? "weekly" : "monthly") as
				"weekly" | "monthly",
			priority: path === "" || path === "/tools" ? 1 : 0.7,
		})),
		...articles.map((article) => ({
			url: `${siteUrl}/blog/${article.slug}`,
			lastModified: new Date(article.date),
			changeFrequency: "monthly" as const,
			priority: 0.8,
		})),
	]
}
