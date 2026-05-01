import Link from "next/link"
import { ShieldCheck } from "lucide-react"

export function SiteFooter() {
	return (
		<footer className="mt-24 border-t border-border bg-secondary/40">
			<div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
				<div className="md:col-span-2">
					<div className="flex items-center gap-2">
						<span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
							<ShieldCheck className="h-4 w-4" />
						</span>
						<span className="text-base font-semibold tracking-tight">
							Tally Debt Advisory
						</span>
					</div>
					<p className="mt-3 max-w-md text-sm text-muted-foreground">
						Clear, evidence-based tools to help South Africans understand their
						debt, choose a payoff strategy, and reach financial freedom.
					</p>
				</div>
				<div>
					<p className="text-sm font-semibold text-foreground">Product</p>
					<ul className="mt-3 space-y-2 text-sm text-muted-foreground">
						<li>
							<Link href="/tools" className="hover:text-foreground">
								Debt Tool
							</Link>
						</li>
						<li>
							<Link href="/library" className="hover:text-foreground">
								Resource Library
							</Link>
						</li>
						<li>
							<Link href="/blog" className="hover:text-foreground">
								Articles
							</Link>
						</li>
					</ul>
				</div>
				<div>
					<p className="text-sm font-semibold text-foreground">Company</p>
					<ul className="mt-3 space-y-2 text-sm text-muted-foreground">
						<li>
							<Link href="/about" className="hover:text-foreground">
								About Us
							</Link>
						</li>
						<li>
							<a
								href="mailto:hello@tallydebt.co.za"
								className="hover:text-foreground">
								Contact
							</a>
						</li>
					</ul>
				</div>
			</div>
			<div className="border-t border-border">
				<div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
					<p>
						© {new Date().getFullYear()} Tally Debt Advisory. Information only —
						not financial advice.
					</p>
					<p>Made for South Africa 🇿🇦</p>
				</div>
			</div>
		</footer>
	)
}
