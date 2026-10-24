import type { MetadataRoute } from "next"
import { articles } from "@/lib/content"

const siteUrl = "https://www.dawn-analytics.com"

export default function sitemap(): MetadataRoute.Sitemap {
	const publicPages = [
		"",
		"/about",
		"/articles",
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
		"/portal",
	]

	return [
		...publicPages.map((path) => ({
			url: `${siteUrl}${path}`,
			changeFrequency: (path === "" ? "weekly" : "monthly") as
				"weekly" | "monthly",
			priority: path === "" || path === "/tools" ? 1 : 0.7,
		})),
		...articles.map((article) => ({
			url: `${siteUrl}/articles/${article.slug}`,
			lastModified: new Date(article.date),
			changeFrequency: "monthly" as const,
			priority: 0.8,
		})),
	]
}
