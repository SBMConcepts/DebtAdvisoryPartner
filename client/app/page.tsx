import Link from "next/link"
import { Metadata } from "next"
import { ArrowRight, Sparkles } from "lucide-react"
import ToolPage from "./(public)/tools/page"

export const metadata: Metadata = {
	title: "D.A.P - Take Control of Your Debt",
	description:
		"Evidence-based debt-payoff planning built for South African households and small entrepreneurs. Compare avalanche, snowball and consolidation in ZAR — privately, on your device.",
}

export default function HomePage() {
	return (
		<>
			<section className="relative overflow-hidden">
				<div className="pointer-events-none absolute inset-0 -z-10 bg-(--gradient-subtle)" />
				<div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
					<div className="mx-auto max-w-3xl text-center">
						<span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
							<Sparkles className="h-3.5 w-3.5 text-brand" />
							Built for South African households
						</span>
						<h1 className="mt-6 text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
							A clear path out of debt — backed by the maths.
						</h1>
						<p className="mt-6 text-lg text-muted-foreground sm:text-xl">
							Enter your debts once. Compare avalanche, snowball and
							consolidation side-by-side, and see exactly when you will be
							debt-free.
						</p>
						<div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
							<Link
								href="/tools"
								className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">
								Start your plan <ArrowRight className="ml-2 h-4 w-4" />
							</Link>
						</div>
					</div>
				</div>
			</section>

			<section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
				<div className="overflow-hidden rounded-2xl border border-border bg-secondary p-10 text-center shadow-(--shadow-elevated)">
					<h2 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">
						Ready to see your debt-free date?
					</h2>
					<p className="mx-auto mt-3 max-w-xl text-sm text-primary/80">
						Free, private, and built specifically for South African borrowers.
					</p>
					<Link
						href="/tools"
						className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-md bg-background px-6 text-sm font-semibold text-foreground transition-colors hover:bg-secondary">
						Go to Tools
					</Link>
				</div>
			</section>
			<section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
				<ToolPage />
			</section>
		</>
	)
}
