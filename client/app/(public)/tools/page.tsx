"use client"

import { useState } from "react"
import { Plus, Trash2, ArrowRight, RotateCcw } from "lucide-react"
import { useDebtSimulation, DEBT_CATEGORIES } from "@/hooks/use-debt-simulation"
import {
	ComparisonChart,
	StackedBreakdownChart,
	CostSummaryChart,
	StrategySummaryTable, // Implemented unused import
} from "@/components/payoff-chart"

export default function QuantToolsPage() {
	const state = useDebtSimulation()

	const [showConsolidation, setShowConsolidation] = useState(false)
	const [activeTab, setActiveTab] = useState<
		"avalanche" | "snowball" | "comparison"
	>("avalanche")

	// Dynamically pull the correct sensitivity targets and results based on the active tab
	const activeOptions =
		activeTab === "snowball" ?
			state.snowballDropdownOptions
		:	state.avalancheDropdownOptions
	const activeTarget =
		activeTab === "snowball" ?
			state.snowballTargetMonths
		:	state.avalancheTargetMonths
	const setTarget =
		activeTab === "snowball" ?
			state.setSnowballTargetMonths
		:	state.setAvalancheTargetMonths
	const sensitivityResult =
		activeTab === "snowball" ?
			state.snowballSensitivityResult
		:	state.avalancheSensitivityResult

	// Fetch the suggested month 1 payments based on the active tab's strategy
	const suggestedPayments = state.getSuggestedPayments(
		activeTab === "comparison" ? "avalanche" : activeTab,
	)

	return (
		<div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
			<div>
				<h1 className="text-3xl font-bold text-foreground">
					Strategic Debt Planner
				</h1>
				<p className="text-muted-foreground mt-2">
					Map out your exact payments based on targeted completion dates.
				</p>
			</div>

			<div className="grid lg:grid-cols-3 gap-8">
				{/* LEFT COLUMN: BUDGET & DEBT CAPTURE */}
				<div className="space-y-6 lg:col-span-1">
					<div className="bg-card border border-border p-6 rounded-xl shadow-sm space-y-4">
						<h2 className="font-semibold text-foreground">Monthly Budget</h2>
						<div>
							<label className="text-xs text-muted-foreground">
								Monthly Income (R)
							</label>
							<input
								type="number"
								className="w-full mt-1 rounded bg-secondary p-2 text-sm"
								value={state.income}
								onChange={(e) => state.setIncome(Number(e.target.value))}
							/>
						</div>
						<div>
							<label className="text-xs text-muted-foreground">
								Living Expenses (Excl. Debt) (R)
							</label>
							<input
								type="number"
								className="w-full mt-1 rounded bg-secondary p-2 text-sm"
								value={state.livingExpenses}
								onChange={(e) =>
									state.setLivingExpenses(Number(e.target.value))
								}
							/>
						</div>

						<div className="pt-4 border-t border-border space-y-3">
							<div>
								<div className="flex justify-between font-medium text-sm">
									<span>Total Expenses</span>
									<span>
										R {state.totalExpensesIncludingDebt.toLocaleString("en-ZA")}
									</span>
								</div>
								<p className="text-[10px] text-muted-foreground italic leading-tight mt-0.5">
									*Includes your living expenses + your current minimum debt
									payments[cite: 7].
								</p>
							</div>

							<div className="p-3 bg-primary/5 border border-primary/20 rounded-md">
								<div className="flex justify-between font-bold text-primary text-sm">
									<span>Calculated Debt Budget</span>
									<span>
										R {state.maxDebtRepaymentBudget.toLocaleString("en-ZA")}
									</span>
								</div>
								<p className="text-[10px] text-primary/70 italic leading-tight mt-0.5">
									*Calculated as Income minus Living Expenses[cite: 7]. This is
									your maximum available cash to throw at debt.
								</p>
							</div>
						</div>
					</div>

					<div className="bg-card border border-border p-6 rounded-xl shadow-sm space-y-4">
						<div className="flex justify-between items-center">
							<h2 className="font-semibold text-foreground">Your Debts</h2>
							<button
								onClick={state.addDebt}
								className="text-xs text-brand hover:underline flex items-center gap-1">
								<Plus className="w-3 h-3" /> Add
							</button>
						</div>

						<div className="space-y-4">
							{state.debts.map((d) => (
								<div
									key={d.id}
									className="relative border border-border rounded-lg p-3 bg-background">
									<button
										onClick={() => state.removeDebt(d.id)}
										className="absolute right-2 top-2 text-muted-foreground hover:text-destructive">
										<Trash2 className="w-4 h-4" />
									</button>

									<input
										className="font-semibold bg-transparent w-4/5 text-sm outline-none mb-2"
										value={d.name}
										onChange={(e) =>
											state.updateDebt(d.id, { name: e.target.value })
										}
										placeholder="Debt Name"
									/>

									<select
										className="w-full text-xs bg-secondary border-none rounded p-1.5 mb-2 outline-none"
										value={d.debtType}
										onChange={(e) =>
											state.updateDebt(d.id, { debtType: e.target.value })
										}>
										{DEBT_CATEGORIES.map((cat) => (
											<option key={cat} value={cat}>
												{cat}
											</option>
										))}
									</select>

									<div className="grid grid-cols-2 gap-2 text-xs">
										<div>
											<label className="text-muted-foreground block mb-1">
												Balance (R)
											</label>
											<input
												type="number"
												className="w-full bg-secondary rounded p-1"
												value={d.balance}
												onChange={(e) =>
													state.updateDebt(d.id, {
														balance: Number(e.target.value),
													})
												}
											/>
										</div>
										<div>
											<label className="text-muted-foreground block mb-1">
												Rate (%)
											</label>
											<input
												type="number"
												className="w-full bg-secondary rounded p-1"
												value={d.rate}
												onChange={(e) =>
													state.updateDebt(d.id, {
														rate: Number(e.target.value),
													})
												}
											/>
										</div>
										<div className="col-span-2">
											<label className="text-muted-foreground block mb-1">
												Current Min Payment (R)
											</label>
											<input
												type="number"
												className="w-full bg-secondary rounded p-1"
												value={d.currentPayment}
												onChange={(e) =>
													state.updateDebt(d.id, {
														currentPayment: Number(e.target.value),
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

				{/* RIGHT COLUMN: STRATEGY VIEWS, CHARTS & SENSITIVITY */}
				<div className="lg:col-span-2 space-y-6">
					{/* Strategy Tabs & Consolidation Toggle */}
					<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
						<div className="flex gap-2 p-1 bg-secondary rounded-lg border border-border w-fit">
							<button
								onClick={() => setActiveTab("avalanche")}
								className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === "avalanche" ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
								Avalanche
							</button>
							<button
								onClick={() => setActiveTab("snowball")}
								className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === "snowball" ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
								Snowball
							</button>
							<button
								onClick={() => setActiveTab("comparison")}
								className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === "comparison" ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
								Compare Both
							</button>
						</div>

						{/* Consolidation Toggle in Comparison View */}
						{activeTab === "comparison" && (
							<label className="flex items-center gap-2 text-sm font-medium cursor-pointer bg-secondary/50 py-1.5 px-3 rounded-md border border-border">
								<input
									type="checkbox"
									checked={showConsolidation}
									onChange={(e) => setShowConsolidation(e.target.checked)}
									className="rounded border-border text-primary focus:ring-primary"
								/>
								Simulate Consolidation
							</label>
						)}
					</div>

					{/* Sensitivity Target Selector */}
					{activeTab !== "comparison" && (
						<div className="bg-card border border-border p-6 rounded-xl shadow-sm flex flex-col md:flex-row gap-6 items-center justify-between">
							<div className="flex-1 w-full">
								<label className="text-xs font-semibold text-muted-foreground block mb-2">
									Set Target: Months to Debt-Free
								</label>
								<select
									className="w-full text-sm bg-secondary rounded-md p-2.5 border-r-8 border-transparent outline-none"
									value={activeTarget ?? activeOptions[0] ?? ""}
									onChange={(e) => setTarget(Number(e.target.value))}>
									{activeOptions.map((m) => (
										<option key={m} value={m}>
											{m} Months
										</option>
									))}
								</select>
							</div>

							<div className="flex-1 w-full text-sm border-l border-border pl-6">
								<span className="text-muted-foreground block text-xs mb-1">
									Required Monthly Budget:
								</span>
								<span className="font-bold text-2xl text-foreground">
									R{" "}
									{sensitivityResult?.monthlyPayment?.toLocaleString("en-ZA", {
										maximumFractionDigits: 0,
									}) ?? "---"}
								</span>
								{state.appliedBudget && (
									<span className="text-xs text-emerald-600 font-semibold block mt-1">
										✓ Budget Applied to Charts
									</span>
								)}
							</div>

							<div className="flex flex-col gap-2 w-full md:w-auto">
								<button
									onClick={() => {
										if (sensitivityResult?.monthlyPayment) {
											state.setAppliedBudget(sensitivityResult.monthlyPayment)
										}
									}}
									disabled={!sensitivityResult?.success}
									className="w-full md:w-auto bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-2.5 px-6 rounded-md transition-colors disabled:opacity-50">
									Recalculate Charts
								</button>
								{state.appliedBudget && (
									<button
										onClick={() => state.setAppliedBudget(null)}
										className="text-xs text-muted-foreground hover:text-foreground flex items-center justify-center gap-1">
										<RotateCcw className="w-3 h-3" /> Reset to Max Budget
									</button>
								)}
							</div>
						</div>
					)}

					{/* Primary Charts Container */}
					<div className="bg-card border border-border p-6 rounded-xl shadow-sm flex flex-col">
						<h3 className="font-semibold text-sm mb-6">
							{activeTab === "avalanche" && "Avalanche Timeline Projection"}
							{activeTab === "snowball" && "Snowball Timeline Projection"}
							{activeTab === "comparison" && "Strategy Trajectory Overview"}
						</h3>

						<div className="flex-1 min-h-[320px]">
							{activeTab === "avalanche" && (
								<StackedBreakdownChart
									result={state.avalancheBaseResult}
									debts={state.debts}
									strategy={"avalanche"}
								/>
							)}
							{activeTab === "snowball" && (
								<StackedBreakdownChart
									result={state.snowballBaseResult}
									debts={state.debts}
									strategy={"snowball"}
								/>
							)}
							{activeTab === "comparison" && (
								<ComparisonChart
									avalanche={state.avalancheBaseResult}
									snowball={state.snowballBaseResult}
									consolidation={
										showConsolidation ?
											state.consolidationBaseResult
										:	undefined
									}
								/>
							)}
						</div>
					</div>

					{/* Secondary Charts & Table for Comparison Tab */}
					{activeTab === "comparison" && (
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<div className="bg-card border border-border p-6 rounded-xl shadow-sm">
								<h3 className="font-semibold text-sm mb-6">
									Total Cost Comparison
								</h3>
								<CostSummaryChart
									avalanche={state.avalancheBaseResult}
									snowball={state.snowballBaseResult}
									consolidation={
										showConsolidation ?
											state.consolidationBaseResult
										:	undefined
									}
								/>
							</div>

							<div className="bg-card border border-border p-6 rounded-xl shadow-sm flex flex-col justify-center">
								<h3 className="font-semibold text-sm mb-4">
									Strategy Breakdown Summary
								</h3>
								<div className="overflow-hidden border border-border rounded-lg">
									<table className="w-full text-sm text-left">
										<thead className="bg-secondary/50 border-b border-border">
											<tr>
												<th className="p-3 font-semibold text-foreground">
													Strategy
												</th>
												<th className="p-3 font-semibold text-foreground">
													Months
												</th>
												<th className="p-3 font-semibold text-foreground">
													Total Interest
												</th>
											</tr>
										</thead>
										<tbody className="divide-y divide-border">
											<tr>
												<td className="p-3 font-medium text-foreground">
													Avalanche
												</td>
												<td className="p-3">
													{state.avalancheBaseResult?.months ?? 0}
												</td>
												<td className="p-3">
													R{" "}
													{state.avalancheBaseResult?.totalInterest?.toLocaleString(
														"en-ZA",
														{ maximumFractionDigits: 0 },
													) ?? 0}
												</td>
											</tr>
											<tr>
												<td className="p-3 font-medium text-foreground">
													Snowball
												</td>
												<td className="p-3">
													{state.snowballBaseResult?.months ?? 0}
												</td>
												<td className="p-3">
													R{" "}
													{state.snowballBaseResult?.totalInterest?.toLocaleString(
														"en-ZA",
														{ maximumFractionDigits: 0 },
													) ?? 0}
												</td>
											</tr>
											{showConsolidation && state.consolidationBaseResult && (
												<tr className="bg-primary/5">
													<td className="p-3 font-medium text-primary">
														Consolidation
													</td>
													<td className="p-3">
														{state.consolidationBaseResult.months ?? 0}
													</td>
													<td className="p-3">
														R{" "}
														{state.consolidationBaseResult.totalInterest?.toLocaleString(
															"en-ZA",
															{ maximumFractionDigits: 0 },
														) ?? 0}
													</td>
												</tr>
											)}
										</tbody>
									</table>
								</div>
								<p className="text-xs text-muted-foreground mt-4 italic leading-tight">
									*The table above summarizes the cost and duration differences
									between strategies based on your provided inputs.
								</p>
							</div>
							<div className="bg-card border border-border p-6 rounded-xl shadow-sm flex flex-col justify-center">
								<h3 className="font-semibold text-sm mb-4">
									Strategy Breakdown Summary
								</h3>

								<StrategySummaryTable
									avalanche={state.avalancheBaseResult}
									snowball={state.snowballBaseResult}
									consolidation={state.consolidationBaseResult}
									showConsolidation={showConsolidation}
								/>

								<p className="text-xs text-muted-foreground mt-4 italic leading-tight">
									*The table above summarizes the cost and duration differences
									between strategies based on your provided inputs.
								</p>
							</div>
						</div>
					)}

					{/* Consolidation Analysis Explanation Section */}
					<div
						className={`p-5 rounded-xl border ${state.isConsolidationRecommended ? "bg-primary/5 border-primary/20" : "bg-secondary/50 border-border"}`}>
						<h3 className="font-semibold text-foreground flex items-center gap-2">
							Consolidation Analysis
							{state.isConsolidationRecommended && (
								<span className="bg-primary text-primary-foreground text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full">
									Recommended
								</span>
							)}
						</h3>

						<div className="mt-3 text-sm text-muted-foreground space-y-3">
							<p>
								Debt consolidation involves taking out a single new loan to pay
								off all your existing debts[cite: 7]. Instead of managing
								multiple payments, you make one monthly payment[cite: 7].
							</p>

							<div className="grid grid-cols-2 gap-4 py-3 border-y border-border my-3">
								<div>
									<span className="block text-xs uppercase tracking-wider mb-1">
										Your Blended Rate
									</span>
									<span className="font-bold text-foreground text-lg">
										{state.blendedRate?.toFixed(1) ?? 0}%
									</span>
								</div>
								<div>
									<span className="block text-xs uppercase tracking-wider mb-1">
										Financial Health (Coverage)
									</span>
									<span
										className={`font-bold text-lg ${state.coverageRatio < 1.25 ? "text-destructive" : "text-emerald-600"}`}>
										{state.coverageRatio?.toFixed(2) ?? 0}x
									</span>
								</div>
							</div>

							{state.isConsolidationRecommended ?
								<p className="text-foreground font-medium">
									Based on your Coverage Ratio (falling below the 1.25x safety
									margin), a repayment strategy alone might be difficult to
									maintain in real life[cite: 7]. We highly recommend utilizing
									the &quot;Simulate Consolidation&quot; toggle in the
									Comparison tab to see if combining your debts can lower your
									monthly burden and protect your cash flow[cite: 7].
								</p>
							:	<p>
									Your current Coverage Ratio indicates you have enough
									disposable income to aggressively pay down these debts using a
									Snowball or Avalanche method without strictly needing to
									consolidate them[cite: 7].
								</p>
							}
						</div>
					</div>

					{/* Action Plan: Suggested Payments */}
					{activeTab !== "comparison" && (
						<div className="bg-card border border-border p-6 rounded-xl shadow-sm">
							<h3 className="font-semibold text-sm mb-4">
								Suggested Action Plan (Month 1)
							</h3>
							<p className="text-xs text-muted-foreground mb-4">
								To achieve your timeline, you must apply your active debt budget
								of{" "}
								<strong className="text-foreground">
									R{" "}
									{state.activeChartBudget.toLocaleString("en-ZA", {
										maximumFractionDigits: 0,
									})}
								</strong>{" "}
								strategically based on the{" "}
								<strong className="capitalize">{activeTab}</strong> method[cite:
								7]. Pay the exact amounts below:
							</p>

							<div className="space-y-2">
								{state.debts.map((d) => {
									const sugg = suggestedPayments[d.id]
									if (!sugg || d.balance <= 0) return null

									return (
										<div
											key={d.id}
											className="flex items-center justify-between p-3 rounded-md bg-secondary text-sm border border-transparent hover:border-border transition-colors">
											<span className="font-medium w-1/3 truncate pr-2">
												{d.name}
											</span>
											<span className="text-muted-foreground w-1/4">
												R {sugg.current.toLocaleString("en-ZA")}
											</span>
											<ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
											<div className="w-1/3 text-right">
												<span className="font-bold text-foreground text-base">
													R{" "}
													{sugg.suggested.toLocaleString("en-ZA", {
														maximumFractionDigits: 0,
													})}
												</span>
												{sugg.diff > 0 && (
													<span className="text-[11px] font-bold text-emerald-600 block leading-tight uppercase tracking-wide mt-0.5">
														+
														{sugg.diff.toLocaleString("en-ZA", {
															maximumFractionDigits: 0,
														})}{" "}
														Extra
													</span>
												)}
											</div>
										</div>
									)
								})}
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	)
}
