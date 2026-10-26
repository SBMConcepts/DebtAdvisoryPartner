import type { Metadata } from "next"
import { Link } from "@tanstack/react-router"
import { ArrowLeft } from "lucide-react"
import { notFound } from "next/navigation"
import { getPolicy, policies } from "../policy-content"
import "../policy.css"

type PolicyPageProps = {
	params: Promise<{ slug: string }>
}

export function generateStaticParams() {
	return policies.map((policy) => ({ slug: policy.slug }))
}

export async function generateMetadata({
	params,
}: PolicyPageProps): Promise<Metadata> {
	const { slug } = await params
	const policy = getPolicy(slug)

	if (!policy) {
		return { title: "Policy Not Found" }
	}

	return {
		title: policy.title,
		description: policy.description,
		alternates: {
			canonical: `/policy/${policy.slug}`,
		},
	}
}

export default async function PolicyPage({ params }: PolicyPageProps) {
	const { slug } = await params
	const policy = getPolicy(slug)

	if (!policy) {
		notFound()
	}

	return (
		<article className="policy-document">
			<div className="policy-container policy-document__layout">
				<div className="policy-document__heading">
					<Link to="/policy" className="policy-document__back-link">
						<ArrowLeft aria-hidden="true" />
						All policies
					</Link>
					<p className="policy-eyebrow">Legal document</p>
					<h1>{policy.title}</h1>
					<p className="policy-document__lede">{policy.description}</p>
					<p className="policy-document__date">
						Effective date: {policy.effectiveDate}
					</p>
				</div>

				<div className="policy-document__sections">
					{policy.sections.map((section) => (
						<section key={section.heading}>
							<h2>{section.heading}</h2>
							{section.paragraphs.map((paragraph) => (
								<p key={paragraph}>{paragraph}</p>
							))}
						</section>
					))}
				</div>
			</div>
		</article>
	)
}
