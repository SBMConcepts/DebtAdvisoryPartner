"use client"
import { TrendingDown, Snowflake, Layers } from "lucide-react"
import "./strategiespage.css"

export default function StrategiesPage() {
	return (
		<section className="strategies-section">
			<div className="strategies-header">
				<p className="strategies-subtitle ">Three strategies</p>
				<h2 className="strategies-title">
					One honest comparison, in rands and cents.
				</h2>
				<p className="strategies-description">
					Most people pick a payoff method by feel. Dawn-Debt Tool shows you the
					real trade-off between each option for <em>your</em> debts.
				</p>
			</div>

			<div className="strategies-grid">
				{[
					{
						icon: TrendingDown,
						title: "Avalanche",
						body: "Target the highest interest rate first. Mathematically the cheapest path — saves the most on interest.",
						example: "e.g. save R14,600 vs minimums only",
						tag: "Lowest cost",
					},
					{
						icon: Snowflake,
						title: "Snowball",
						body: "Knock out the smallest balance first. Wins on motivation through quick, visible progress.",
						example: "e.g. clear first account in 4 months",
						tag: "Best motivation",
					},
					{
						icon: Layers,
						title: "Consolidation",
						body: "See if one loan at a lower rate would actually save money once fees and term are counted.",
						example: "e.g. R2,400 → R1,860/mo",
						tag: "Simplifies admin",
					},
				].map((f) => (
					<div key={f.title} className="strategies-card">
						<span className="strategies-icon">
							<f.icon className="h-5 w-5" />
						</span>
						<h3 className="strategies-card-title">{f.title}</h3>
						<p className="strategies-card-body">{f.body}</p>
						<p className="strategies-card-example">{f.example}</p>
						<span className="strategies-card-tag px-1">{f.tag}</span>
					</div>
				))}
			</div>
		</section>
	)
}
