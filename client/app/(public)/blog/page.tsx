"use client"
/* eslint-disable @next/next/no-img-element */
import Link from "next/link"
import { Metadata } from "next"
import { articles } from "@/lib/content"
import { ArrowRight } from "lucide-react"
import "./blogpage.css"
import { articleImages } from "../../../lib/article-images"

export const metadata: Metadata = {
	title: "Dawn Analytics SA — Articles & Insights",
	description:
		"Articles, think pieces and explainers on personal finance and financial literacy in South Africa.",
	openGraph: {
		type: "website",
	},
}

export default function BlogPage() {
	const [feature, ...rest] = articles

	return (
		<>
			<section className="blog-page__hero">
				<div className="blog-page__hero-content">
					<p className="blog-page__hero-eyebrow">Articles</p>
					<h1 className="blog-page__hero-title">
						Financial literacy, explained simply.
					</h1>
					<p className="blog-page__hero-description">
						Practical financial literacy for South Africans.
					</p>
				</div>
			</section>

			<section className="blog-page__articles">
				{feature && (
					<Link href={`/blog/${feature.slug}`} className="blog-page__feature">
						<span className="blog-page__badge blog-page__badge--accent">
							Featured · {feature.category}
						</span>
						<h2 className="blog-page__feature-title">{feature.title}</h2>
						<p className="blog-page__feature-excerpt">{feature.excerpt}</p>
						<div className="blog-page__meta">
							<span className="blog-page__meta-date">
								{new Date(feature.date).toLocaleDateString("en-ZA", {
									dateStyle: "long",
								})}
							</span>
							<span className="blog-page__meta-dot" aria-hidden>
								·
							</span>
							<span className="blog-page__meta-readtime">
								{feature.readTime}
							</span>
							<span className="blog-page__feature-cta">
								Read article{" "}
								<ArrowRight className="blog-page__feature-cta-icon" />
							</span>
						</div>
					</Link>
				)}

				<div className="blog-page__grid">
					{rest.map((a) => (
						<Link
							key={a.slug}
							href={`/blog/${a.slug}`}
							className="blog-page__card">
							<img
								src={articleImages[a.slug].src}
								alt={articleImages[a.slug].alt}
								width={1536}
								height={1024}
								className="h-full min-h-72 w-full object-cover"
							/>
							<span className="blog-page__badge">{a.category}</span>
							<h3 className="blog-page__card-title">{a.title}</h3>
							<p className="blog-page__card-excerpt">{a.excerpt}</p>
							<div className="blog-page__meta blog-page__meta--card">
								<span className="blog-page__meta-date">
									{new Date(a.date).toLocaleDateString("en-ZA", {
										dateStyle: "medium",
									})}
								</span>
								<span className="blog-page__meta-dot" aria-hidden>
									·
								</span>
								<span className="blog-page__meta-readtime">{a.readTime}</span>
							</div>
						</Link>
					))}
				</div>
			</section>
		</>
	)
}
