import { Metadata } from "next"
import { ShieldCheck, Heart, BookOpen, Users } from "lucide-react"

export const metadata: Metadata = {
	title: "About Us — Tally Debt Advisory",
	description:
		"We help South Africans understand and conquer personal debt with transparent tools and honest education.",
}

export default function AboutPage() {
	return (
		<>
			<section className="border-b border-border bg-(--gradient-subtle)">
				<div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
					<p className="text-sm font-medium uppercase tracking-wider text-primary">
						About Us
					</p>
					<h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
						Financial clarity for every South African
					</h1>
					<p className="mt-6 text-lg text-muted-foreground">
						Personal debt is one of the heaviest burdens a household can carry.
						We built Tally to provide clear, evidence-based tools that cut
						through the noise and help you make the best financial decisions for
						your future.
					</p>
				</div>
			</section>

			<section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
				<div className="mt-8 rounded-2xl border border-border bg-card p-8 shadow-(--shadow-soft)">
					<h2 className="text-xl font-semibold tracking-tight text-foreground">
						Our methodology
					</h2>
					<p className="mt-3 text-sm text-muted-foreground">
						Tally simulates monthly compounding interest on every debt and
						applies payments using the strategy you select. The avalanche method
						directs all extra payments to the debt with the highest annual
						interest rate; the snowball method targets the smallest remaining
						balance. Consolidation estimates use a standard amortising loan
						formula.
					</p>
					<p className="mt-3 text-xs text-muted-foreground">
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
