/* eslint-disable @next/next/no-img-element */
"use client"
import Link from "next/link"
import { articles } from "@/lib/content"
import { ArrowRight } from "lucide-react"
import { articleImages } from "../../../lib/article-images"

export default function ArticlesPage() {
	const [feature, ...rest] = articles

	return (
		<>
			<section className="articles-page__section">
				<div className="articles-page__content">
					<p className="articles-page__content-eyebrow">Articles</p>
					<h1 className="articles-page__content-title">
						Financial literacy, explained simply.
					</h1>
					<p className="articles-page__content-description">
						Practical financial literacy for South Africans.
					</p>
				</div>
			</section>

			<section className="articles-page__articles">
				{feature && (
					<Link
						href={`/articles/${feature.slug}`}
						prefetch={false}
						className="articles-page__feature">
						<img
							src={articleImages[feature.slug].src}
							alt={articleImages[feature.slug].alt}
							width={1024}
							height={768}
							className="w-full object-cover"
						/>
						<div className="p-7 sm:p-9">
							<span className="articles-page__feature-badge--accent">
								Featured · {feature.category}
							</span>
							<h2 className="articles-page__feature-title">{feature.title}</h2>
							<p className="articles-page__feature-excerpt">
								{feature.excerpt}
							</p>
							<div className="articles-page__meta">
								<span className="articles-page__meta-date">
									{new Date(feature.date).toLocaleDateString("en-ZA", {
										dateStyle: "long",
									})}
								</span>
								<span className="articles-page__meta-dot" aria-hidden>
									·
								</span>
								<span className="articles-page__meta-readtime">
									{feature.readTime}
								</span>
								<span className="articles-page__feature-cta">
									Read article{" "}
									<ArrowRight className="articles-page__feature-cta-icon" />
								</span>
							</div>
						</div>
					</Link>
				)}

				<div className="articles-page__grid">
					{rest.map((a) => (
						<Link
							key={a.slug}
							href={`/articles/${a.slug}`}
							className="articles-page__card"
							prefetch={false}>
							<img
								src={articleImages[a.slug].src}
								alt={articleImages[a.slug].alt}
								width={1024}
								height={768}
								className="articles-page__card--image "
							/>
							<div className="flex flex-1 flex-col p-5">
								<span className="articles-page__badge--accent">
									{a.category}
								</span>
								<h3 className="articles-page__card-title">{a.title}</h3>
								<p className="articles-page__card-excerpt">{a.excerpt}</p>
								<div className="articles-page__card-footer-meta">
									<span className="articles-page__meta-date">
										{new Date(a.date).toLocaleDateString("en-ZA", {
											dateStyle: "medium",
										})}
									</span>
									<span className="articles-page__meta-dot" aria-hidden>
										·
									</span>
									<span className="articles-page__meta-readtime">
										{a.readTime}
									</span>
								</div>
							</div>
						</Link>
					))}
				</div>
			</section>
		</>
	)
}
