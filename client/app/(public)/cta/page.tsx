"use client"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

export default function ClosingCTA() {
	return (
		<section className="closingcta-section">
			<div className="closingcta-section-content ">
				<div className="closingcta-section-content-inner">
					<h2 className="closingcta-section-content-inner-heading">
						Ready to understand your finances and see your debt-free date?
					</h2>
					<p className="closingcta-section-content-inner-description">
						Free, private, and built specifically for South African borrowers.
						No sign-up, no bank connection, no upsell.
					</p>
					<Link
						href="/tools"
						className="closingcta-section-content-inner-cta "
						prefetch={false}>
						Launch the Dawn-Debt Tool
						<ArrowRight className="closingcta-section-content-inner-cta-icon" />
					</Link>
				</div>
			</div>
		</section>
	)
}
