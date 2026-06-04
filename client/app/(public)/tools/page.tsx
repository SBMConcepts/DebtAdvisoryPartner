"use client"
import { useMemo, useState } from "react"
import {
	Plus,
	Trash2,
	LineChart,
	Layers,
	BarChart3,
	ClipboardList,
} from "lucide-react"
import {
	simulateStrategy,
	simulateConsolidation,
	estimateConsolidation,
	recommendStrategy,
	getActionPlan,
	getCoverageRatio,
	getAffordabilityStatus,
	getTotalBalance,
	getTotalMinimumPayments,
	formatZAR,
	type Debt,
} from "@/lib/debt"
import {
	ComparisonChart,
	StackedBreakdownChart,
	CostSummaryChart,
} from "@/components/payoff-chart"

type ChartView =
	| "comparison"
	| "avalanche-stack"
	| "snowball-stack"
	| "cost"
	| "plan"

function affordabilityStyles(ratio: number) {
	if (ratio < 1.0)
		return {
			card: "bg-red-50 border-red-200",
			heading: "text-red-700",
			badge: "bg-red-100 text-red-800",
		}
	if (ratio < 1.2)
		return {
			card: "bg-amber-50 border-amber-200",
			heading: "text-amber-700",
			badge: "bg-amber-100 text-amber-800",
		}
	return {
		card: "bg-green-50 border-green-200",
		heading: "text-green-700",
		badge: "bg-green-100 text-green-800",
	}
}

export default function ToolPage() {
	const [debts, setDebts] = useState<Debt[]>([])
	const [income, setIncome] = useState<number>(25000)
	const [expenses, setExpenses] = useState<number>(18000)
	const [consolidationRate, setConsolidationRate] = useState<number>(16)
	const [consolidationTerm, setConsolidationTerm] = useState<number>(36)
	const [view, setView] = useState<ChartView>("comparison")

	const disposableIncome = income - expenses
	const totalMinimums = getTotalMinimumPayments(debts)
	const totalBalance = getTotalBalance(debts)
	const coverageRatio = getCoverageRatio(disposableIncome, totalMinimums)
	const statusMsg = getAffordabilityStatus(coverageRatio)
	const styles = affordabilityStyles(coverageRatio)

	const avalanche = useMemo(
		() => simulateStrategy(debts, disposableIncome, "avalanche"),
		[debts, disposableIncome],
	)
	const snowball = useMemo(
		() => simulateStrategy(debts, disposableIncome, "snowball"),
		[debts, disposableIncome],
	)
	const consolidation = useMemo(
		() => simulateConsolidation(debts, consolidationRate, consolidationTerm),
		[debts, consolidationRate, consolidationTerm],
	)
	const consolidationEstimate = useMemo(
		() => estimateConsolidation(debts, consolidationRate, consolidationTerm),
		[debts, consolidationRate, consolidationTerm],
	)

	// Direct computation — lightweight string functions, no memoization needed
	const recommendation = recommendStrategy(
		disposableIncome,
		totalMinimums,
		avalanche,
		snowball,
	)
	const actionPlan = getActionPlan(
		coverageRatio,
		totalBalance,
		disposableIncome,
		totalMinimums,
		consolidationRate,
		avalanche,
		snowball,
	)
	const consolidationLabel = `Consolidation (${consolidationTerm} mo)`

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
				id: crypto.randomUUID(),
				name: `Debt ${prev.length + 1}`,
				balance: 10000,
				rate: 18,
				minPayment: 500,
			},
		])
	}

	return (
		<div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
			<div className="mb-8">
				<h1 className="text-3xl font-bold tracking-tight text-foreground">
					Debt Payoff Planner
				</h1>
				<p className="mt-2 text-muted-foreground">
					Enter your income, expenses, and debts to compare avalanche and
					snowball payoff strategies.
				</p>
			</div>

			<div className="grid gap-8 lg:grid-cols-3">
				{/* LEFT COLUMN */}
				<div className="lg:col-span-1 space-y-6">
					{/* Income & Budget */}
					<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
						<h2 className="font-semibold text-foreground mb-4">
							Income & Budget
						</h2>
						<div className="space-y-3 text-sm">
							<div>
								<label className="text-xs text-muted-foreground">
									Monthly Income (R)
								</label>
								<input
									type="number"
									className="mt-1 w-full rounded bg-secondary p-2"
									value={income}
									onChange={(e) => setIncome(Number(e.target.value))}
								/>
							</div>
							<div>
								<label className="text-xs text-muted-foreground">
									Monthly Expenses (R)
								</label>
								<input
									type="number"
									className="mt-1 w-full rounded bg-secondary p-2"
									value={expenses}
									onChange={(e) => setExpenses(Number(e.target.value))}
								/>
							</div>
							<div className="flex items-center justify-between border-t border-border pt-3">
								<span className="text-muted-foreground">Disposable Income</span>
								<span
									className={`font-semibold ${disposableIncome < 0 ? "text-red-600" : "text-foreground"}`}>
									{formatZAR(disposableIncome)}
								</span>
							</div>
						</div>
					</div>

					{/* Financial Summary */}
					{debts.length > 0 && (
						<div className={`rounded-xl border p-6 shadow-sm ${styles.card}`}>
							<h2 className={`font-semibold mb-4 ${styles.heading}`}>
								Financial Summary
							</h2>
							<div className="space-y-2 text-sm">
								<div className="flex justify-between">
									<span className="text-muted-foreground">Total Debt</span>
									<span className="font-medium">{formatZAR(totalBalance)}</span>
								</div>
								<div className="flex justify-between">
									<span className="text-muted-foreground">Min. Payments</span>
									<span className="font-medium">
										{formatZAR(totalMinimums)}
									</span>
								</div>
								<div className="pt-3 border-t border-black/10">
									<span
										className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${styles.badge}`}>
										{statusMsg}
									</span>
								</div>
							</div>
						</div>
					)}

					{/* Your Debts */}
					<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
						<div className="flex items-center justify-between mb-4">
							<h2 className="font-semibold text-foreground">Your Debts</h2>
							<button
								onClick={add}
								className="inline-flex items-center gap-1 text-sm text-brand hover:underline">
								<Plus className="h-4 w-4" /> Add Debt
							</button>
						</div>
						<div className="space-y-4">
							{debts.map((d) => (
								<div
									key={d.id}
									className="relative rounded-md border border-border p-4">
									<button
										onClick={() => remove(d.id)}
										className="absolute right-2 top-2 text-muted-foreground hover:text-destructive">
										<Trash2 className="h-4 w-4" />
									</button>
									<input
										className="mb-2 w-full bg-transparent font-medium outline-none pr-6"
										value={d.name}
										onChange={(e) => update(d.id, { name: e.target.value })}
									/>
									<div className="grid grid-cols-2 gap-2 text-sm">
										<div>
											<label className="text-xs text-muted-foreground">
												Balance (R)
											</label>
											<input
												type="number"
												className="w-full rounded bg-secondary p-1"
												value={d.balance}
												onChange={(e) =>
													update(d.id, { balance: Number(e.target.value) })
												}
											/>
										</div>
										<div>
											<label className="text-xs text-muted-foreground">
												Rate (%)
											</label>
											<input
												type="number"
												className="w-full rounded bg-secondary p-1"
												value={d.rate}
												onChange={(e) =>
													update(d.id, { rate: Number(e.target.value) })
												}
											/>
										</div>
										<div>
											<label className="text-xs text-muted-foreground">
												Min Payment
											</label>
											<input
												type="number"
												className="w-full rounded bg-secondary p-1"
												value={d.minPayment}
												onChange={(e) =>
													update(d.id, { minPayment: Number(e.target.value) })
												}
											/>
										</div>
									</div>
								</div>
							))}
						</div>
					</div>

					{/* Consolidation Scenario */}
					<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
						<h2 className="font-semibold text-foreground mb-4">
							Consolidation Scenario
						</h2>
						<div className="space-y-3 text-sm">
							<div>
								<label className="text-xs text-muted-foreground">
									Consolidation Rate (%)
								</label>
								<input
									type="number"
									className="mt-1 w-full rounded bg-secondary p-2"
									value={consolidationRate}
									min={0}
									step={0.5}
									onChange={(e) => setConsolidationRate(Number(e.target.value))}
								/>
							</div>
							<div>
								<label className="text-xs text-muted-foreground">
									Term (months)
								</label>
								<input
									type="number"
									className="mt-1 w-full rounded bg-secondary p-2"
									value={consolidationTerm}
									min={1}
									step={6}
									onChange={(e) => setConsolidationTerm(Number(e.target.value))}
								/>
							</div>
							{debts.length > 0 && (
								<div className="border-t border-border pt-3 space-y-1">
									<div className="flex justify-between">
										<span className="text-muted-foreground">
											Monthly Payment
										</span>
										<span className="font-medium">
											{formatZAR(consolidationEstimate.monthlyPayment)}
										</span>
									</div>
									<div className="flex justify-between">
										<span className="text-muted-foreground">
											Total Interest
										</span>
										<span className="font-medium">
											{formatZAR(consolidationEstimate.totalInterest)}
										</span>
									</div>
									<div className="flex justify-between">
										<span className="text-muted-foreground">Total Paid</span>
										<span className="font-medium">
											{formatZAR(consolidationEstimate.totalPaid)}
										</span>
									</div>
								</div>
							)}
						</div>
					</div>
				</div>

				{/* RIGHT COLUMN */}
				<div className="lg:col-span-2 space-y-6">
					{/* Recommendation */}
					{debts.length > 0 && (
						<div className="rounded-xl border border-border bg-card p-4 shadow-sm text-sm">
							<p className="font-semibold text-foreground mb-1">
								Recommendation
							</p>
							<p className="text-muted-foreground">{recommendation}</p>
						</div>
					)}

					{/* Strategy Comparison Table */}
					{debts.length > 0 && (
						<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
							<h2 className="font-semibold text-foreground mb-4">
								Strategy Comparison
							</h2>
							<div className="overflow-x-auto">
								<table className="w-full text-sm">
									<thead>
										<tr className="border-b border-border text-left text-xs text-muted-foreground">
											<th className="pb-2 font-medium">Strategy</th>
											<th className="pb-2 font-medium text-right">
												12-mo Interest
											</th>
											<th className="pb-2 font-medium text-right">
												Total Paid
											</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-border">
										<tr>
											<td className="py-2">Avalanche</td>
											<td className="py-2 text-right">
												{avalanche.totalInterest != null ?
													formatZAR(avalanche.totalInterest)
												:	"—"}
											</td>
											<td className="py-2 text-right">
												{avalanche.totalInterest != null ?
													formatZAR(totalBalance + avalanche.totalInterest)
												:	"—"}
											</td>
										</tr>
										<tr>
											<td className="py-2">Snowball</td>
											<td className="py-2 text-right">
												{snowball.totalInterest != null ?
													formatZAR(snowball.totalInterest)
												:	"—"}
											</td>
											<td className="py-2 text-right">
												{snowball.totalInterest != null ?
													formatZAR(totalBalance + snowball.totalInterest)
												:	"—"}
											</td>
										</tr>
										<tr>
											<td className="py-2">{consolidationLabel}</td>
											<td className="py-2 text-right">
												{formatZAR(consolidationEstimate.totalInterest)}
											</td>
											<td className="py-2 text-right">
												{formatZAR(consolidationEstimate.totalPaid)}
											</td>
										</tr>
									</tbody>
								</table>
							</div>
						</div>
					)}

					{/* View Tabs */}
					<div className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-2 shadow-sm">
						<button
							onClick={() => setView("comparison")}
							className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${view === "comparison" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}>
							<LineChart className="h-4 w-4" /> Comparison
						</button>
						<button
							onClick={() => setView("avalanche-stack")}
							className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${view === "avalanche-stack" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}>
							<Layers className="h-4 w-4" /> Avalanche Stack
						</button>
						<button
							onClick={() => setView("snowball-stack")}
							className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${view === "snowball-stack" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}>
							<Layers className="h-4 w-4" /> Snowball Stack
						</button>
						<button
							onClick={() => setView("cost")}
							className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${view === "cost" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}>
							<BarChart3 className="h-4 w-4" /> Total Cost
						</button>
						<button
							onClick={() => setView("plan")}
							className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${view === "plan" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}>
							<ClipboardList className="h-4 w-4" /> Action Plan
						</button>
					</div>

					{/* Chart / Action Plan container */}
					<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
						{view === "plan" ?
							<div className="space-y-4 text-sm">
								<h2 className="font-semibold text-foreground">Action Plan</h2>
								{debts.length === 0 ?
									<p className="text-muted-foreground">
										Add your debts to generate a personalised action plan.
									</p>
								:	<>
										<p className="text-muted-foreground leading-relaxed">
											{actionPlan.summary}
										</p>
										<ul className="space-y-2 mt-4">
											{actionPlan.bullets.map((b, i) => (
												<li
													key={i}
													className="flex gap-2 text-muted-foreground">
													<span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
													{b}
												</li>
											))}
										</ul>
									</>
								}
							</div>
						:	<>
								<h2 className="font-semibold text-foreground mb-6">
									{view === "comparison" && "Total Balance Burn-down"}
									{view === "avalanche-stack" &&
										"Debt Elimination (Avalanche Method)"}
									{view === "snowball-stack" &&
										"Debt Elimination (Snowball Method)"}
									{view === "cost" && "Total Interest Paid"}
								</h2>
								<div className="h-80">
									{debts.length === 0 ?
										<div className="flex h-full items-center justify-center text-muted-foreground">
											<p>Add your debts to see the payoff projections.</p>
										</div>
									:	<>
											{view === "comparison" && (
												<ComparisonChart
													avalanche={avalanche}
													snowball={snowball}
													consolidation={consolidation}
													consolidationLabel={consolidationLabel}
												/>
											)}
											{view === "avalanche-stack" && (
												<StackedBreakdownChart
													result={avalanche}
													debts={debts}
												/>
											)}
											{view === "snowball-stack" && (
												<StackedBreakdownChart
													result={snowball}
													debts={debts}
												/>
											)}
											{view === "cost" && (
												<CostSummaryChart
													avalanche={avalanche}
													snowball={snowball}
													consolidation={consolidation}
													consolidationLabel={consolidationLabel}
												/>
											)}
										</>
									}
								</div>
							</>
						}
					</div>
				</div>
			</div>
		</div>
	)
}
