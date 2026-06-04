"use client"

import { useDebtSimulation } from "@/hooks/use-debt-simulation"
import { SensitivityAnalysisCard } from "@/components/sensitivity-analysis"
import {
	ComparisonChart,
	StackedBreakdownChart,
} from "@/components/payoff-chart"
import { useState } from "react"

export default function QuantToolsPage() {
	const state = useDebtSimulation()
	const [activeTab, setActiveTab] = useState<
		"comparison" | "avalanche" | "snowball"
	>("comparison")

	return (
		<div className="max-w-7xl mx-auto px-4 py-12 space-y-8">
			<div>
				<h1 className="text-3xl font-bold text-foreground">
					Strategic Debt Advisor
				</h1>
				<p className="text-muted-foreground mt-1 text-sm">
					Powered by optimized bisection models to locate real financial
					endpoints.
				</p>
			</div>

			{/* Inputs Overview Bar */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-card border border-border p-6 rounded-xl shadow-sm">
				<div>
					<label className="text-xs font-semibold text-muted-foreground block">
						Total Liability Balance
					</label>
					<span className="text-xl font-bold text-foreground">
						R {state.totalBalance.toLocaleString("en-ZA")}
					</span>
				</div>
				<div>
					<label className="text-xs font-semibold text-muted-foreground block">
						Disposable Cashflow
					</label>
					<span className="text-xl font-bold text-foreground">
						R {state.disposableIncome.toLocaleString("en-ZA")}
					</span>
				</div>
				<div>
					<label className="text-xs font-semibold text-muted-foreground block">
						Current Monthly Demand
					</label>
					<span className="text-xl font-bold text-foreground">
						R {state.totalCurrentPayments.toLocaleString("en-ZA")}
					</span>
				</div>
				<div>
					<label className="text-xs font-semibold text-muted-foreground block">
						Affordability Status
					</label>
					<span
						className={`text-xs font-bold inline-block px-2.5 py-1 rounded-full mt-1 ${state.coverageRatio < 1 ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800"}`}>
						{state.affordabilityStatusMessage}
					</span>
				</div>
			</div>

			{/* Lower Numerical Sensitivity Sandbox Grid */}
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
				<div className="lg:col-span-1 space-y-4">
					<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
						Optimization Search
					</h2>

					<SensitivityAnalysisCard
						strategyName="Avalanche"
						options={state.avalancheDropdownOptions}
						selectedTarget={state.avalancheTargetMonths}
						onTargetChange={state.setAvalancheTargetMonths}
						result={state.avalancheSensitivityResult}
						totalCurrentPayments={state.totalCurrentPayments}
					/>

					<SensitivityAnalysisCard
						strategyName="Snowball"
						options={state.snowballDropdownOptions}
						selectedTarget={state.snowballTargetMonths}
						onTargetChange={state.setSnowballTargetMonths}
						result={state.snowballSensitivityResult}
						totalCurrentPayments={state.totalCurrentPayments}
					/>
				</div>

				{/* Visual Projections Panel Container */}
				<div className="lg:col-span-2 space-y-4">
					<div className="flex justify-between items-center border-b border-border pb-2">
						<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
							Repayment Projections
						</h2>
						<div className="flex gap-2 text-xs font-medium">
							<button
								onClick={() => setActiveTab("comparison")}
								className={`px-3 py-1 rounded-md transition-all ${activeTab === "comparison" ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>
								Burndown Curve
							</button>
							<button
								onClick={() => setActiveTab("avalanche")}
								className={`px-3 py-1 rounded-md transition-all ${activeTab === "avalanche" ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>
								Avalanche Waterfall
							</button>
							<button
								onClick={() => setActiveTab("snowball")}
								className={`px-3 py-1 rounded-md transition-all ${activeTab === "snowball" ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>
								Snowball Waterfall
							</button>
						</div>
					</div>

					<div className="h-80 w-full bg-card border border-border rounded-xl p-6 shadow-sm">
						{activeTab === "comparison" && (
							<ComparisonChart
								avalanche={state.avalancheBaseResult}
								snowball={state.snowballBaseResult}
							/>
						)}
						{activeTab === "avalanche" && (
							<StackedBreakdownChart
								result={state.avalancheBaseResult}
								debts={state.debts}
							/>
						)}
						{activeTab === "snowball" && (
							<StackedBreakdownChart
								result={state.snowballBaseResult}
								debts={state.debts}
							/>
						)}
					</div>
				</div>
			</div>
		</div>
	)
}
