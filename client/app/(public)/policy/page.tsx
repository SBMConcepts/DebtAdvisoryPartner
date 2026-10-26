"use client"
import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, FileText } from "lucide-react"
import { policies } from "./policy-content"
import "./policy.css"

export const metadata: Metadata = {
	title: "Policies",
	description:
		"Read Dawn Analytics SA's privacy, service, and AI governance policies.",
	alternates: {
		canonical: "/policy",
	},
}

export default function PolicyIndexPage() {
	return (
		<>
			<section className="policy-hero">
				<div className="policy-container">
					<p className="policy-eyebrow">Legal</p>
					<h1>Policies and terms</h1>
					<p>
						The commitments and rules that guide Dawn Analytics, our tools, and
						your use of the platform.
					</p>
				</div>
			</section>

			<section className="policy-index" aria-label="Legal documents">
				<div className="policy-container policy-index__grid">
					{policies.map((policy) => (
						<Link
							key={policy.slug}
							href={`/policy/${policy.slug}`}
							className="policy-index__item">
							<FileText aria-hidden="true" />
							<div>
								<h2>{policy.title}</h2>
								<p>{policy.description}</p>
								<span>
									Read policy <ArrowRight aria-hidden="true" />
								</span>
							</div>
						</Link>
					))}
				</div>
			</section>
		</>
	)
}
