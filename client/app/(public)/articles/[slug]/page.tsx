import Link from "next/link"
import { notFound } from "next/navigation"
import { Metadata } from "next"
import { articles } from "@/lib/content"
import { ArrowLeft } from "lucide-react"
import { articleImages } from "../../../../lib/article-images"

interface Props {
	params: { slug: string }
}

export function generateMetadata({ params }: Props): Metadata {
	const article = articles.find((a) => a.slug === params.slug)
	if (!article) return { title: "Article Not Found" }

	return {
		title: `${article.title} —  Dawn Analytics SA - Educational debt-analysis tools and financial literacy resources for South Africans.`,
		description: article.excerpt,
		alternates: {
			canonical: `/articles/${article.slug}`,
		},
		openGraph: {
			title: article.title,
			description: article.excerpt,
			type: "article",
			url: `/articles/${article.slug}`,
			publishedTime: article.date,
			images: [
				{
					url: articleImages[article.slug].src,
					alt: articleImages[article.slug].alt,
				},
			],
		},
	}
}

export default function ArticlePage({ params }: Props) {
	const article = articles.find((a) => a.slug === params.slug)

	if (!article) {
		notFound()
	}

	const image = articleImages[article.slug]
	const siteUrl = "https://www.dawn-analytics.com"
	const articleUrl = `${siteUrl}/articles/${article.slug}`

	const articleStructuredData = {
		"@context": "https://schema.org",
		"@type": "Article",
		headline: article.title,
		description: article.excerpt,
		datePublished: article.date,
		dateModified: article.date,
		articleSection: article.category,
		mainEntityOfPage: {
			"@type": "WebPage",
			"@id": articleUrl,
		},
		author: {
			"@type": "Organization",
			name: "Dawn Analytics SA",
		},
		publisher: {
			"@type": "Organization",
			name: "Dawn Analytics SA",
		},
		image: new URL(image.src, siteUrl).toString(),
	}
	return (
		<article className="mx-auto max-w-3xl px-6 py-24">
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(articleStructuredData).replace(
						/</g,
						"\\u003c",
					),
				}}
			/>
			<Link
				href="/articles"
				prefetch={false}
				className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground mb-8">
				<ArrowLeft className="h-4 w-4" /> Back to articles
			</Link>

			<div className="mb-10">
				<span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
					{article.category}
				</span>
				<h1 className="mt-4 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
					{article.title}
				</h1>
				<div className="mt-4 flex items-center gap-3 text-sm text-muted-foreground">
					<span>
						{new Date(article.date).toLocaleDateString("en-ZA", {
							dateStyle: "long",
						})}
					</span>
					<span aria-hidden>·</span>
					<span>{article.readTime}</span>
				</div>
			</div>

			<div className="space-y-6 text-base leading-relaxed text-foreground/90">
				<p className="text-lg text-muted-foreground font-medium">
					{article.excerpt}
				</p>
				{article.body.map((p, i) => (
					<p key={i}>{p}</p>
				))}
			</div>

			<div className="mt-16 rounded-xl border border-border bg-secondary/40 p-6 text-center">
				<p className="text-base font-semibold text-foreground">
					Ready to put this into practice?
				</p>
				<p className="mt-1 text-sm text-muted-foreground mb-4">
					Open the Dawn-Debt Tool to plan your own payoff strategy.
				</p>
				<Link
					href="/tools"
					prefetch={false}
					className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground">
					Open Dawn-Debt Tool
				</Link>
			</div>
		</article>
	)
}
