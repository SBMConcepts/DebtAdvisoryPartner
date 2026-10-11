import { TrendingDown, Snowflake, Layers } from "lucide-react"
import {
	formatMonths,
	formatZAR,
	type StrategyKey,
	type StrategyResult,
} from "@/lib/debt"
import "../../app/(public)/tools/tools.css"
import "../../app/(public)/tools/strategycard.css"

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
		<div className="strategy-cards-container">
			{results.map((r) => {
				const delta = r.totalPaid - bestCost
				return (
					<div
						key={r.key}
						onClick={() => onSelect(r.key)}
						aria-pressed={r.key === selected}
						className="strategy-cards__card">
						<div className="strategy-cards__card-header">
							<span
								className="strategy-cards__card-icon"
								style={{
									backgroundColor: STRATEGY_COLORS[r.key],
									color: "#ffffff",
								}}>
								{ICONS[r.key]}
							</span>
							<div>
								<p className="strategy-cards__card-label">{r.label}</p>
								<p className="strategy-cards__card-tagline">
									{TAGLINES[r.key]}
								</p>
							</div>
						</div>

						<dl className="strategy-cards__card-stats">
							<Cell label="Debt-free in" value={formatMonths(r.months)} />
							<Cell label="Total interest" value={formatZAR(r.totalInterest)} />
							<Cell label="Fees paid" value={formatZAR(r.totalFees)} />
							<Cell label="Total repaid" value={formatZAR(r.totalPaid)} />
						</dl>

						<p className="strategy-cards__card-cost-delta">
							{delta <= 1 ?
								<span className="text-green-500">Cheapest overall</span>
							:	<span className="text-red-500">
									<strong className="strategy-cards__card-cost-delta-amount">
										+{formatZAR(delta)}
									</strong>{" "}
									more than the cheapest option
								</span>
							}
						</p>

						{r.payoffOrder.length > 0 && (
							<div className="strategy-cards__card-payoff-order-container">
								<p className="strategy-cards__card-payoff-order-label">
									Payoff order
								</p>
								<ol className="strategy-cards__card-payoff-order-items">
									{r.payoffOrder.map((n, i) => (
										<li
											key={n}
											className="strategy-cards__card-payoff-order-item">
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
		<div className="strategy-cards__card-stat-item">
			<dt className="strategy-cards__card-stat-label">{label}</dt>
			<dd className="strategy-cards__card-stat-value">{value}</dd>
		</div>
	)
}
