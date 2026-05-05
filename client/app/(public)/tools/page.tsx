"use client"
import { useMemo, useState } from "react"
import { Plus, Trash2, LineChart, Layers, BarChart3 } from "lucide-react"
import {
	simulateStrategy,
	getCoverageRatio,
	getAffordabilityStatus,
	//	getOverdueInterestAccrued,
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

type ChartView = "comparison" | "avalanche-stack" | "snowball-stack" | "cost"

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
				monthsOverdue: 0,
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
				<div className="lg:col-span-1 space-y-6">
					{/* ... (Keep your existing INCOME & EXPENSES, SUMMARY, and DEBT INPUT sections exactly as they were here) ... */}

					{/* INCOME & BUDGET (Collapsed for brevity, keep your original code) */}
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
										<div>
											<label className="text-xs text-muted-foreground">
												Months Overdue
											</label>
											<input
												type="number"
												min={0}
												className="w-full rounded bg-secondary p-1"
												value={d.monthsOverdue ?? 0}
												onChange={(e) =>
													update(d.id, {
														monthsOverdue: Number(e.target.value),
													})
												}
											/>
										</div>
									</div>
								</div>
							))}
						</div>
					</div>
				</div>

				{/* NEW RESULTS SECTION WITH VIEWS */}
				<div className="lg:col-span-2 space-y-6">
					{/* Tab Navigation */}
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
					</div>

					{/* Chart Rendering Container */}
					<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
						<h2 className="font-semibold text-foreground mb-6">
							{view === "comparison" && "Total Balance Burn-down"}
							{view === "avalanche-stack" &&
								"Debt Elimination (Avalanche Method)"}
							{view === "snowball-stack" &&
								"Debt Elimination (Snowball Method)"}
							{view === "cost" && "Total Interest Paid"}
						</h2>

						<div className="h-80">
							{/* Handle missing or unachievable simulations */}
							{!avalanche.success && !snowball.success && debts.length > 0 ?
								<div className="flex h-full items-center justify-center text-center text-muted-foreground">
									<p>
										Your current budget does not cover the minimum payments
										required to pay off your debts.
										<br />
										Increase your disposable income to see the projection.
									</p>
								</div>
							: debts.length === 0 ?
								<div className="flex h-full items-center justify-center text-muted-foreground">
									<p>Add your debts to see the payoff projections.</p>
								</div>
							:	<>
									{view === "comparison" && (
										<ComparisonChart
											avalanche={avalanche}
											snowball={snowball}
										/>
									)}
									{view === "avalanche-stack" && (
										<StackedBreakdownChart result={avalanche} debts={debts} />
									)}
									{view === "snowball-stack" && (
										<StackedBreakdownChart result={snowball} debts={debts} />
									)}
									{view === "cost" && (
										<CostSummaryChart
											avalanche={avalanche}
											snowball={snowball}
										/>
									)}
								</>
							}
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}
