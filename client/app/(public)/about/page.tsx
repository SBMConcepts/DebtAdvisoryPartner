/* eslint-disable @next/next/no-img-element */
import { Metadata } from "next"
import "./about.css"
import aboutEntrepreneurs from "../../../public/about-entrepreneurs.jpg"
import { BookOpen, Heart, ShieldCheck, Users } from "lucide-react"

export const metadata: Metadata = {
	title:
		"Dawn Analytics SA — About Us - Educational debt-analysis tools and financial literacy resources for South Africans.",
	description:
		"We help South Africans understand and conquer personal debt with transparent tools and honest education.",
	openGraph: {
		title: "About Dawn Analytics",
		description:
			"Our mission, methodology, and commitment to clearer debt decisions.",
		type: "website",
	},
}

export default function AboutPage() {
	return (
		<>
			<section className="about-page__section">
				<div className="about-page__section-content">
					<div>
						<p className="about-page__section-eyebrow">About Us</p>
						<h1 className="about-page__section-title">
							The Financial clarity for every South African
						</h1>
						<p className="about-page__section-description">
							Dawn Analytics helps South Africans understand and manage debt
							through free, plain-language educational tools. We built Dawn
							Analytics to make the maths transparent - so you can choose the
							right strategy with confidence, not guesswork.
							<em>
								Built in South Africa, for South Africans. Educational
								information, not financial advice.
							</em>
						</p>
					</div>
					<img
						src={aboutEntrepreneurs.src}
						alt="South African professionals and a small business owner planning together"
						width={1536}
						height={1024}
						className="about-page__section-image "
					/>
				</div>
			</section>

			<section className="about-page__body-section">
				<div className="about-page__body-card">
					<div>
						<h2 className="about-page__body-card-title">Our Mission</h2>
						<p className="about-page__body-card-text">
							Our mission is to provide South Africans with clear, practical
							tools and educational resources to understand and manage their
							debt effectively. We aim to empower individuals to make informed
							decisions about their financial future, without selling loans or
							providing financial advice.
						</p>
					</div>
					<div>
						<h2 className="about-page__body-card-title">Why South Africa?</h2>
						<p className="about-page__body-card-text">
							South Africa faces unique economic challenges, including high
							levels of personal debt and limited access to financial education.
							Our platform is designed specifically for South Africans,
							providing clear, practical tools and educational resources to help
							manage debt effectively and make informed financial decisions.
						</p>
					</div>
				</div>

				<div className="about-page__body-card-grid">
					{[
						{
							icon: ShieldCheck,
							title: "Honest",
							body: "We never sell your data. Calculations stay in your browser.",
						},
						{
							icon: BookOpen,
							title: "Educational",
							body: "We explain the why behind every number.",
						},
						{
							icon: Heart,
							title: "Human",
							body: "Debt is stressful. Our tone is supportive, never judgemental.",
						},
						{
							icon: Users,
							title: "Inclusive",
							body: "Designed for first-time and experienced borrowers alike.",
						},
					].map((v) => (
						<div key={v.title} className="about-page__body-card-grid-item">
							<span className="about-page__body-card-grid-item-icon">
								<v.icon className="h-5 w-5" />
							</span>
							<p className="about-page__body-card-grid-item-title">{v.title}</p>
							<p className="about-page__body-card-grid-item-body">{v.body}</p>
						</div>
					))}
				</div>

				<div className="about-page__body-disclaimer-section">
					<h2 className="about-page__body-disclaimer-section-title">
						Our methodology
					</h2>
					<p className="about-page__body-disclaimer-section-text">
						Dawn Analytics simulates monthly compounding interest on every debt
						and applies payments using the strategy you select. The avalanche
						method directs all extra payments to the debt with the highest
						annual interest rate; the snowball method targets the smallest
						remaining balance. Consolidation estimates use a standard amortising
						loan formula.
					</p>
					<p className="about-page__body-disclaimer-section-text-final">
						Dawn Analytics provides educational information only and is not a
						registered financial services provider. For regulated advice,
						consult an FSCA-registered advisor or a National Credit Regulator
						(NCR) debt counsellor.
					</p>
				</div>
			</section>
		</>
	)
}
