import Link from "next/link"
import { Metadata } from "next"
import { articles } from "@/lib/content"
import { ArrowRight } from "lucide-react"

export const metadata: Metadata = {
	title: "Articles & Insights — Tally",
	description:
		"Articles, think pieces and explainers on personal finance and financial literacy in South Africa.",
}

export default function BlogPage() {
	const [feature, ...rest] = articles

	return (
		<>
			<section className="border-b border-border bg-(--gradient-subtle)">
				<div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
					<p className="text-sm font-medium uppercase tracking-wider text-primary">
						Articles
					</p>
					<h1 className="mt-2 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
						Financial literacy, explained simply.
					</h1>
					<p className="mt-4 max-w-2xl text-lg text-muted-foreground">
						Practical financial literacy for South Africans.
					</p>
				</div>
			</section>

			<section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
				{feature && (
					<Link
						href={`/blog/${feature.slug}`}
						className="group grid gap-8 overflow-hidden rounded-2xl border border-border bg-card shadow-(--shadow-soft) transition-shadow hover:shadow-(--shadow-elevated) md:grid-cols-2">
						<div className="flex flex-col justify-center p-8 md:p-12">
							<span className="inline-flex w-fit items-center rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
								{feature.category}
							</span>
							<h2 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
								{feature.title}
							</h2>
							<p className="mt-4 text-muted-foreground">{feature.excerpt}</p>
							<div className="mt-8 flex items-center gap-3 text-sm text-muted-foreground">
								<span>
									{new Date(feature.date).toLocaleDateString("en-ZA", {
										dateStyle: "medium",
									})}
								</span>
								<span aria-hidden>·</span>
								<span>{feature.readTime}</span>
							</div>
							<span className="mt-6 flex items-center gap-2 text-sm font-semibold text-primary group-hover:underline">
								Read article <ArrowRight className="h-4 w-4" />
							</span>
						</div>
					</Link>
				)}

				<div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
					{rest.map((a) => (
						<Link
							key={a.slug}
							href={`/blog/${a.slug}`}
							className="group flex flex-col rounded-xl border border-border bg-card p-6 shadow-(--shadow-soft) transition-shadow hover:shadow-(--shadow-elevated)">
							<span className="inline-flex w-fit items-center rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
								{a.category}
							</span>
							<h3 className="mt-3 text-lg font-semibold tracking-tight text-foreground">
								{a.title}
							</h3>
							<p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
								{a.excerpt}
							</p>
							<div className="mt-auto flex items-center gap-3 pt-4 text-xs text-muted-foreground">
								<span>
									{new Date(a.date).toLocaleDateString("en-ZA", {
										dateStyle: "medium",
									})}
								</span>
								<span aria-hidden>·</span>
								<span>{a.readTime}</span>
							</div>
						</Link>
					))}
				</div>
			</section>
		</>
	)
}
