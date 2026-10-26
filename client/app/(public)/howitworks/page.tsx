"use client"
import { ListChecks, Compass, LineChart } from "lucide-react"
import "./howitworks.css"

export default function HowItWorksPage() {
	return (
		<section className="howitworks-section">
			<div className="howitworks-section-content">
				<div className="howitworks-section-header">
					<p className="howitworks-section-subtitle">How it works</p>
					<h2 className="howitworks-section-title">
						Three quiet steps to a plan you&apos;ll actually follow.
					</h2>
				</div>
				<ol className="howitworks-section-steps">
					{[
						{
							icon: ListChecks,
							step: "01",
							title: "List your debts",
							body: "Balance, minimum payment, interest rate. Nothing leaves your browser.",
						},
						{
							icon: Compass,
							step: "02",
							title: "Compare strategies",
							body: "See avalanche, snowball and consolidation side-by-side in ZAR.",
						},
						{
							icon: LineChart,
							step: "03",
							title: "Follow your plan",
							body: "Track your debt-free date and interest saved as you pay down.",
						},
					].map((s) => (
						<li key={s.step} className="howitworks-section-step">
							<div className="howitworks-section-step-header">
								<span className="howitworks-section-step-number">{s.step}</span>
								<span className="howitworks-section-step-icon">
									<s.icon className="h-5 w-5" />
								</span>
							</div>
							<h3 className="howitworks-section-step-title">{s.title}</h3>
							<p className="howitworks-section-step-body">{s.body}</p>
						</li>
					))}
				</ol>
			</div>
		</section>
	)
}
