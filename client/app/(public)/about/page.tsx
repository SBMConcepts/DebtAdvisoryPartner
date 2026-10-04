"use client"
/* eslint-disable @next/next/no-img-element */
import { Metadata } from "next"
import "./about.css"
import aboutEntrepreneurs from "../../../public/about-entrepreneurs.jpg"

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
			<section className="about-page__hero">
				<div className="about-page__hero-content">
					<div>
						<p className="about-page__hero-eyebrow">About Us</p>
						<h1 className="about-page__hero-title">
							The Financial clarity for every South African
						</h1>
						<p className="about-page__hero-description">
							<strong>
								Dawn Analytics helps South Africans understand and manage debt
								through free, plain-language educational tools.
							</strong>{" "}
							We help you understand what you owe, how much interest your debt
							costs, and when you could become debt-free. Our tools model proven
							debt strategies—including the avalanche, snowball and
							consolidation approaches—using real South African debt types and
							rates. Through our educational library and articles, we also
							explain topics such as debt review, garnishee orders, credit life
							insurance, NCR rate caps and dealing with creditors.
							<br />
							We don’t sell loans or provide financial or debt counselling. We
							provide clear, personalised education based on your numbers — so
							you can understand, plan and make informed decisions.
							<br />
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
						className="aspect-3/2 w-full rounded-lg border border-border object-cover shadow-(--shadow-elevated)"
					/>
				</div>
			</section>

			<section className="about-page__content">
				<div className="about-page__card">
					<h2 className="about-page__card-title">Our Mission</h2>
					<p className="about-page__card-text">
						Our mission is to provide South Africans with clear, practical tools
						and educational resources to understand and manage their debt
						effectively. We aim to empower individuals to make informed
						decisions about their financial future, without selling loans or
						providing financial advice.
					</p>
				</div>
			</section>
			<section className="about-page__content">
				<div className="about-page__card">
					<h2 className="about-page__card-title">Why South Africa?</h2>
					<p className="about-page__card-text">
						South Africa faces unique economic challenges, including high levels
						of personal debt and limited access to financial education. Our
						platform is designed specifically for South Africans, providing
						clear, practical tools and educational resources to help manage debt
						effectively and make informed financial decisions.
					</p>
				</div>
			</section>
			<section className="about-page__content">
				<div className="about-page__card">
					<h2 className="about-page__card-title">Our methodology</h2>
					<p className="about-page__card-text">
						Dawn Analytics simulates monthly compounding interest on every debt
						and applies payments using the strategy you select. The avalanche
						method directs all extra payments to the debt with the highest
						annual interest rate; the snowball method targets the smallest
						remaining balance. Consolidation estimates use a standard amortising
						loan formula.
					</p>
					<p className="about-page__card-disclaimer">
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
