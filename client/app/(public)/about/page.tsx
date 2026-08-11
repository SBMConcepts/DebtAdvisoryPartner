import { Metadata } from "next"
import "./about.css"
export const metadata: Metadata = {
	title: "About Us — Tally Debt Advisory",
	description:
		"We help South Africans understand and conquer personal debt with transparent tools and honest education.",
}

export default function AboutPage() {
	return (
		<>
			<section className="about-page__hero">
				<div className="about-page__hero-content">
					<p className="about-page__hero-eyebrow">About Us</p>
					<h1 className="about-page__hero-title">
						Financial clarity for every South African
					</h1>
					<p className="about-page__hero-description">
						Personal debt is one of the heaviest burdens a household can carry.
						We built Tally to provide clear, evidence-based tools that cut
						through the noise and help you make the best financial decisions for
						your future.
					</p>
				</div>
			</section>

			<section className="about-page__content">
				<div className="about-page__card">
					<h2 className="about-page__card-title">Our methodology</h2>
					<p className="about-page__card-text">
						Tally simulates monthly compounding interest on every debt and
						applies payments using the strategy you select. The avalanche method
						directs all extra payments to the debt with the highest annual
						interest rate; the snowball method targets the smallest remaining
						balance. Consolidation estimates use a standard amortising loan
						formula.
					</p>
					<p className="about-page__card-disclaimer">
						Tally provides educational information only and is not a registered
						financial services provider. For regulated advice, consult an
						FSCA-registered advisor or a National Credit Regulator (NCR) debt
						counsellor.
					</p>
				</div>
			</section>
		</>
	)
}
