import { TrendingDown, Snowflake, Layers } from "lucide-react"
import {
	formatMonths,
	formatZAR,
	type StrategyKey,
	type StrategyResult,
} from "@/lib/debt"
import "../../app/(public)/tools/tools.css"

export const STRATEGY_COLORS: Record<StrategyKey, string> = {
	avalanche: "oklch(0.32 0.07 250)",
	snowball: "oklch(0.55 0.13 220)",
	consolidation: "oklch(0.62 0.14 55)",
}

const ICONS: Record<StrategyKey, React.ReactNode> = {
	avalanche: <TrendingDown className="h-5 w-5" />,
	snowball: <Snowflake className="h-5 w-5" />,
	consolidation: <Layers className="h-5 w-5" />,
}

const TAGLINES: Record<StrategyKey, string> = {
	avalanche: "Highest interest rate first",
	snowball: "Smallest balance first",
	consolidation: "One loan replaces them all",
}

type Props = {
	results: StrategyResult[]
	selected: StrategyKey
	onSelect: (k: StrategyKey) => void
}

export function StrategyCards({ results, selected, onSelect }: Props) {
	const bestCost = Math.min(...results.map((r) => r.totalPaid))

	return (
		<div className="tool-section__strategy-cards">
			{results.map((r) => {
				const delta = r.totalPaid - bestCost
				return (
					<div
						key={r.key}
						onClick={() => onSelect(r.key)}
						aria-pressed={r.key === selected}
						className="strategy-card">
						<div className="strategy-card__header">
							<span
								className="strategy-card__icon"
								style={{
									backgroundColor: STRATEGY_COLORS[r.key],
									color: "#fff",
								}}>
								{ICONS[r.key]}
							</span>
							<div>
								<p className="strategy-card__title">{r.label}</p>
								<p className="strategy-card__tagline">{TAGLINES[r.key]}</p>
							</div>
						</div>

						<dl className="strategy-card__stats">
							<Cell label="Debt-free in" value={formatMonths(r.months)} />
							<Cell label="Total interest" value={formatZAR(r.totalInterest)} />
							<Cell label="Fees paid" value={formatZAR(r.totalFees)} />
							<Cell label="Total repaid" value={formatZAR(r.totalPaid)} />
						</dl>

						<p className="mt-2 text-xs text-muted-foreground">
							{delta <= 1 ?
								<span className="text-green-500">Cheapest overall</span>
							:	<span className="text-red-500">
									<strong className="text-foreground">
										+{formatZAR(delta)}
									</strong>{" "}
									more than the cheapest option
								</span>
							}
						</p>

						{r.payoffOrder.length > 0 && (
							<div className="strategy-card__payoff-order-container">
								<p className="strategy-card__payoff-order-label">
									Payoff order
								</p>
								<ol className="strategy-card__payoff-order">
									{r.payoffOrder.map((n, i) => (
										<li key={n} className="strategy-card__payoff-order-item">
											{i + 1}. {n}
										</li>
									))}
								</ol>
							</div>
						)}
					</div>
				)
			})}
		</div>
	)
}

function Cell({ label, value }: { label: string; value: string }) {
	return (
		<div className="stat-item">
			<dt className="stat-label">{label}</dt>
			<dd className="stat-value">{value}</dd>
		</div>
	)
}
