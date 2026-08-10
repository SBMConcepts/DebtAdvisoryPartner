"use client"
import { useMemo, useState } from "react"
import {
	Plus,
	Trash2,
	TrendingDown,
	Snowflake,
	Layers,
	Info,
} from "lucide-react"
import {
	consolidationEstimate,
	formatMonths,
	formatZAR,
	simulate,
	type Debt,
} from "@/lib/debt"
import { PayoffChart } from "@/components/payoff-chart"
import "./tools.css"
import "./strategycard.css"

const sample: Debt[] = [
	{
		id: "1",
		name: "Credit Card",
		balance: 35000,
		rate: 22.5,
		minPayment: 1200,
	},
	{
		id: "2",
		name: "Personal Loan",
		balance: 80000,
		rate: 18,
		minPayment: 2400,
	},
]

function uid() {
	return Math.random().toString(36).slice(2, 9)
}

export default function ToolPage() {
	const [debts, setDebts] = useState<Debt[]>(sample)
	const [income, setIncome] = useState<number>(28000)
	const [expenses, setExpenses] = useState<number>(20000)
	const [extra, setExtra] = useState<number>(2000)
	const [consolidationRate, setConsolidationRate] = useState<number>(15)
	const [consolidationTerm, setConsolidationTerm] = useState<number>(60)

	const surplus = income - expenses
	const totalMin = debts.reduce((s, d) => s + d.minPayment, 0)
	const affordableExtra = Math.max(0, surplus - totalMin)

	const avalanche = useMemo(
		() => simulate(debts, extra, "avalanche"),
		[debts, extra],
	)
	const snowball = useMemo(
		() => simulate(debts, extra, "snowball"),
		[debts, extra],
	)
	const consolidation = useMemo(
		() => consolidationEstimate(debts, consolidationRate, consolidationTerm),
		[debts, consolidationRate, consolidationTerm],
	)

	const totalDebt = debts.reduce((s, d) => s + d.balance, 0)
	const interestSavings = snowball.totalInterest - avalanche.totalInterest
	const consolMonthly = consolidation.monthly
	const currentMonthly = totalMin + extra

	function update(id: string, patch: Partial<Debt>) {
		setDebts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)))
	}
	function remove(id: string) {
		setDebts((prev) => prev.filter((d) => d.id !== id))
	}
	function add() {
		setDebts((prev) => [
			...prev,
			{
				id: uid(),
				name: `Debt ${prev.length + 1}`,
				balance: 10000,
				rate: 18,
				minPayment: 500,
			},
		])
	}

	return (
		<>
			<section className="tool-section">
				<div className="tool-section-header">
					<p className="tool-section-subtitle">Debt Tool</p>
					<h1 className="tool-section-title">Build your debt payoff plan</h1>
					<p className="tool-section-description">
						Enter your debts and monthly cash flow. We&apos;ll compare
						avalanche, snowball and consolidation in real time.
					</p>
				</div>
			</section>

			<section className="tool-section__content">
				<div className="tool-section__grid">
					{/* LEFT: Inputs + Results */}
					<div className="tool-section__main">
						{/* Debts table */}
						<div className="tool-section__card ">
							<div className="tool-section__card-header ">
								<div className="space-y-0.5">
									<h2 className="tool-section__card-title">Your debts</h2>
									<p className="tool-section__card-description">
										All amounts in ZAR. Rate is annual %.
									</p>
								</div>
								<button onClick={add} className="tool-section__card-add-debt ">
									<Plus className="tool-section__card-add-debt-icon " /> Add
									debt
								</button>
							</div>

							<div className="tool-section__card-body">
								<table className="tool-section__card-table">
									<thead className="tool-section__card-table-head">
										<tr className="tool-section__card-table-row">
											<th className="tool-section__card-table-cell">Name</th>
											<th className="tool-section__card-table-cell">Balance</th>
											<th className="tool-section__card-table-cell">Rate %</th>
											<th className="tool-section__card-table-cell">Min/mo</th>
											<th className="tool-section__card-table-cell pb-2"></th>
										</tr>
									</thead>
									<tbody className="tool-section__card-table-body">
										{debts.map((d) => (
											<tr
												key={d.id}
												className="tool-section__card-table-body-row">
												<td className="tool-section__card-table-body-cell">
													<input
														value={d.name}
														onChange={(e) =>
															update(d.id, { name: e.target.value })
														}
														className="tool-section__card-table-body-input"
													/>
												</td>
												<td className="tool-section__card-table-body-cell ">
													<input
														type="number"
														value={d.balance}
														onChange={(e) =>
															update(d.id, {
																balance: Number(e.target.value) || 0,
															})
														}
														className="tool-section__card-table-body-input"
													/>
												</td>
												<td className="tool-section__card-table-body-cell ">
													<input
														type="number"
														step="0.1"
														value={d.rate}
														onChange={(e) =>
															update(d.id, {
																rate: Number(e.target.value) || 0,
															})
														}
														className="tool-section__card-table-body-input"
													/>
												</td>
												<td className="tool-section__card-table-body-cell ">
													<input
														type="number"
														value={d.minPayment}
														onChange={(e) =>
															update(d.id, {
																minPayment: Number(e.target.value) || 0,
															})
														}
														className="tool-section__card-table-body-input"
													/>
												</td>
												<td className="tool-section__card-table-body-cell text-right">
													<button
														onClick={() => remove(d.id)}
														className="tool-section__card-table-body-btn-remove"
														aria-label={`Remove ${d.name}`}>
														<Trash2 className="tool-section__card-table-body-btn-remove-icon" />
													</button>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>

							<div className="tool-section__card-summary ">
								<span className="tool-section__card-summary-item">
									Total debt:{" "}
									<strong className="tool-section__card-summary-item-value ">
										{formatZAR(totalDebt)}
									</strong>
								</span>
								<span className="tool-section__card-summary-item">
									Total minimums:{" "}
									<strong className="tool-section__card-summary-item-value ">
										{formatZAR(totalMin)}/mo
									</strong>
								</span>
							</div>
						</div>

						{/* Strategy cards */}
						<div className="tool-section__strategy-cards">
							<StrategyCard
								icon={<TrendingDown className="h-5 w-5" />}
								title="Avalanche"
								tagline="Highest interest rate first"
								accent="primary"
								months={avalanche.months}
								interest={avalanche.totalInterest}
								paid={avalanche.totalPaid}
								payoffOrder={avalanche.payoffOrder}
							/>
							<StrategyCard
								icon={<Snowflake className="h-5 w-5" />}
								title="Snowball"
								tagline="Smallest balance first"
								accent="secondary"
								months={snowball.months}
								interest={snowball.totalInterest}
								paid={snowball.totalPaid}
								payoffOrder={snowball.payoffOrder}
							/>
						</div>

						{interestSavings > 0 && (
							<div className="tool-section__interest-savings ">
								<span className="tool-section__interest-savings-value ">
									Avalanche saves you {formatZAR(interestSavings)} in interest
								</span>{" "}
								<span className="tool-section__interest-savings-text">
									vs snowball — and finishes{" "}
									{formatMonths(
										Math.max(0, snowball.months - avalanche.months),
									)}{" "}
									sooner.
								</span>
							</div>
						)}

						{/* Chart */}
						<div className="tool-section__chart">
							<h2 className="tool-section__chart-title">Path to debt-free</h2>
							<p className="tool-section__chart-description">
								Total balance over time, by strategy.
							</p>
							<div className="tool-section__chart-content">
								<PayoffChart avalanche={avalanche} snowball={snowball} />
							</div>
						</div>

						{/* Consolidation */}
						<div className="tool-section__consolidation">
							<div className="tool-section__consolidation-header ">
								<Layers className="h-5 w-5 text-primary" />
								<h2 className="tool-section__consolidation-title ">
									Consolidation estimate
								</h2>
							</div>
							<p className="tool-section__consolidation-description">
								Estimate one combined loan replacing all the debts above.
							</p>

							<div className="tool-section__consolidation-content">
								<label className="tool-section__consolidation-content-label">
									<span className="tool-section__consolidation-content-label-text">
										New loan rate (% p.a.)
									</span>
									<input
										type="number"
										step="0.1"
										value={consolidationRate}
										onChange={(e) =>
											setConsolidationRate(Number(e.target.value) || 0)
										}
										className="tool-section__consolidation-content-input"
									/>
								</label>
								<label className="tool-section__consolidation-content-label">
									<span className="tool-section__consolidation-content-label-text">
										Term (months)
									</span>
									<input
										type="number"
										value={consolidationTerm}
										onChange={(e) =>
											setConsolidationTerm(
												Math.max(6, Number(e.target.value) || 6),
											)
										}
										className="tool-section__consolidation-content-input"
									/>
								</label>
							</div>

							<div className="tool-section__consolidation-stats">
								<Stat
									label="Monthly payment"
									value={formatZAR(consolMonthly)}
								/>
								<Stat
									label="Total interest"
									value={formatZAR(consolidation.totalInterest)}
								/>
								<Stat
									label="Total repaid"
									value={formatZAR(consolidation.totalPaid)}
								/>
							</div>
							<div className="tool-section__consolidation-stats ">
								<Stat
									label="Current weighted avg rate"
									value={`${consolidation.weightedAvgRate.toFixed(1)}%`}
								/>
								<Stat
									label="vs current monthly outflow"
									value={`${consolMonthly < currentMonthly ? "−" : "+"}${formatZAR(Math.abs(consolMonthly - currentMonthly))}/mo`}
								/>
							</div>

							<div className="tool-section__consolidation-note">
								<Info className="tool-section__consolidation-note-icon" />
								<p className="tool-section__consolidation-note-text">
									Consolidation lowers your monthly payment, but a longer term
									can mean more interest overall. Compare{" "}
									<strong>total repaid</strong> against the avalanche strategy
									above before deciding.
								</p>
							</div>
						</div>
					</div>

					{/* RIGHT: Affordability sidebar */}
					<aside className="tool-section__affordability-sidebar">
						<div className="tool-section__affordability-sidebar-card tool-section__affordability-sidebar-card--primary ">
							<h2 className="tool-section__affordability-sidebar-card-title">
								Affordability
							</h2>
							<p className="tool-section__affordability-sidebar-card-description">
								A simple monthly check.
							</p>

							<div className="mt-4 space-y-3">
								<Field
									label="Monthly take-home"
									value={income}
									onChange={setIncome}
									prefix="R"
								/>
								<Field
									label="Monthly essential expenses"
									value={expenses}
									onChange={setExpenses}
									prefix="R"
								/>
								<Field
									label="Extra payment to debts"
									value={extra}
									onChange={setExtra}
									prefix="R"
								/>
							</div>

							<div className="tool-section__affordability-sidebar-card-info">
								<Row k="Surplus after expenses" v={formatZAR(surplus)} />
								<Row k="Required for minimums" v={formatZAR(totalMin)} />
								<Row
									k="Affordable extra"
									v={formatZAR(affordableExtra)}
									highlight={affordableExtra >= extra}
								/>
							</div>

							{extra > affordableExtra && (
								<div className="tool-section__affordability-sidebar-card-warning">
									<strong>Heads up:</strong> Your extra payment exceeds what
									your budget supports. Consider reducing it to stay
									sustainable.
								</div>
							)}
						</div>

						<div className="tool-section__affordability-sidebar-card tool-section__affordability-sidebar-card--secondary">
							<p className="tool-section__affordability-sidebar-card-coming-soon-title">
								Coming soon
							</p>
							<p className="tool-section__affordability-sidebar-card-coming-soon-subtitle ">
								Save & track your plan
							</p>
							<p className="tool-section__affordability-sidebar-card-coming-soon-description">
								Subscriptions will let you save scenarios, track monthly
								progress and get alerts.
							</p>
						</div>
					</aside>
				</div>
			</section>
		</>
	)
}

function StrategyCard({
	icon,
	title,
	tagline,
	accent,
	months,
	interest,
	paid,
	payoffOrder,
}: {
	icon: React.ReactNode
	title: string
	tagline: string
	accent: "primary" | "secondary"
	months: number
	interest: number
	paid: number
	payoffOrder: string[]
}) {
	return (
		<div className="strategy-card">
			<div className="strategy-card__header ">
				<span
					className={`strategy-card__icon ${
						accent === "primary" ? "strategy-card__icon--primary"
						: accent === "secondary" ? "strategy-card__icon--secondary"
						: ""
					}	
					`}>
					{icon}
				</span>
				<div>
					<p className="strategy-card__title ">{title}</p>
					<p className="strategy-card__tagline ">{tagline}</p>
				</div>
			</div>
			<dl className="strategy-card__stats">
				<Stat label="Debt-free in" value={formatMonths(months)} />
				<Stat label="Total interest" value={formatZAR(interest)} />
				<Stat label="Total repaid" value={formatZAR(paid)} />
			</dl>
			{payoffOrder.length > 0 && (
				<div className="strategy-card__payoff-order-container">
					<p className="strategy-card__payoff-order-label">Payoff order</p>
					<ol className="strategy-card__payoff-order">
						{payoffOrder.map((n, i) => (
							<li key={n} className="strategy-card__payoff-order-item ">
								{i + 1}. {n}
							</li>
						))}
					</ol>
				</div>
			)}
		</div>
	)
}

function Stat({ label, value }: { label: string; value: string }) {
	return (
		<div className="stat-item">
			<dt className="stat-label ">{label}</dt>
			<dd className="stat-value ">{value}</dd>
		</div>
	)
}

function Field({
	label,
	value,
	onChange,
	prefix,
}: {
	label: string
	value: number
	onChange: (n: number) => void
	prefix?: string
}) {
	return (
		<label className="field-content">
			<span className="field-content-label ">{label}</span>
			<div className="field-content-input">
				{prefix && (
					<span className="field-content-input-prefix ">{prefix}</span>
				)}
				<input
					type="number"
					value={value}
					onChange={(e) => onChange(Number(e.target.value) || 0)}
					className={`field-content-input-field  ${prefix ? " pl-7" : "pl-3"} pr-3 text-sm outline-none focus:ring-2 focus:ring-ring`}
				/>
			</div>
		</label>
	)
}

function Row({
	k,
	v,
	highlight,
}: {
	k: string
	v: string
	highlight?: boolean
}) {
	return (
		<div className="row-item flex items-center justify-between">
			<span className="row-item-key text-muted-foreground">{k}</span>
			<span
				className={`row-item-value font-semibold ${highlight ? "text-success" : "text-foreground"}`}>
				{v}
			</span>
		</div>
	)
}
