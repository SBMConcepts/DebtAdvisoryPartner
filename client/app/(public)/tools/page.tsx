"use client"

/* eslint-disable @next/next/no-img-element */
import dynamic from "next/dynamic"
import { useMemo, useState } from "react"

import {
	simulate,
	simulateConsolidation,
	stressDebts,
	formatZAR,
	type ConsolidationInput,
	type Debt,
	type StrategyKey,
} from "@/lib/debt"
import { DebtInputTable } from "@/components/tool/debt-input-table"
import { AffordabilityPanel } from "@/components/tool/affordability-panel"
import { StrategyCards } from "@/components/tool/strategy-cards"
import { ConsolidationEstimator } from "@/components/tool/consolidation-estimator"
import { ProgressTimeline } from "@/components/tool/progress-timeline"
import { AmortisationTable } from "@/components/tool/amortisation-table"
import "./tools.css"
import "./strategycard.css"
import toolReassurance from "../../../public/tool-reassurance.jpg"

const ComparisonCharts = dynamic(
	() =>
		import("@/components/tool/comparison-charts").then(
			(module) => module.ComparisonCharts,
		),
	{ ssr: false },
)

const sample: Debt[] = [
	{
		id: "1",
		name: "Credit Card",
		type: "credit_card",
		balance: 35000,
		rate: 20.5,
		minPayment: 1200,
		monthlyFee: 45,
	},
	{
		id: "2",
		name: "Personal Loan",
		type: "personal_loan",
		balance: 80000,
		rate: 24,
		minPayment: 2400,
		monthlyFee: 69,
	},
	{
		id: "3",
		name: "Store Account",
		type: "store_card",
		balance: 8500,
		rate: 26.5,
		minPayment: 450,
		monthlyFee: 55,
	},
]

export default function ToolPage() {
	const [debts, setDebts] = useState<Debt[]>(sample)
	const [income, setIncome] = useState(28000)
	const [expenses, setExpenses] = useState(20000)
	const [extra, setExtra] = useState(2000)
	const [stress, setStress] = useState(false)
	const [selected, setSelected] = useState<StrategyKey>("avalanche")
	const [consolidationInput, setConsolidationInput] =
		useState<ConsolidationInput>({
			rate: 15,
			termMonths: 60,
			initiationFee: 1207.5,
			capitaliseFee: true,
			monthlyFee: 69,
		})

	const modelled = useMemo(
		() => (stress ? stressDebts(debts, 2) : debts),
		[debts, stress],
	)

	const avalanche = useMemo(
		() => simulate(modelled, extra, "avalanche"),
		[modelled, extra],
	)
	const snowball = useMemo(
		() => simulate(modelled, extra, "snowball"),
		[modelled, extra],
	)
	const consolidation = useMemo(
		() => simulateConsolidation(modelled, consolidationInput),
		[modelled, consolidationInput],
	)

	const results = [avalanche, snowball, consolidation]
	const selectedResult = results.find((r) => r.key === selected) ?? avalanche
	const bestSelfManaged =
		avalanche.totalPaid <= snowball.totalPaid ? avalanche : snowball
	const bestOverall = results.reduce((a, b) =>
		a.totalPaid <= b.totalPaid ? a : b,
	)

	const totalMin = debts.reduce((s, d) => s + d.minPayment, 0)
	const principal = modelled.reduce((s, d) => s + d.balance, 0)
	const weightedAvgRate =
		principal > 0 ?
			modelled.reduce((s, d) => s + d.balance * d.rate, 0) / principal
		:	0

	return (
		<>
			<div className="tool-page">
				<section className="tool-page__hero">
					<div className="tool-page__hero-header">
						<p className="tool-page__hero-subtitle">Debt Tool</p>
						<h1 className="tool-page__hero-title">
							Build and compare your debt payoff plan
						</h1>
						<p className="tool-page__hero-description">
							Enter your accounts and cash flow. We model avalanche, snowball
							and consolidation month by month - including interest, service
							fees and credit life - so you can see the real cost of each route
						</p>
						<img
							src={toolReassurance.src}
							alt="South African customer reviewing a clear debt plan at home"
							width={1536}
							height={1024}
							className="aspect-3/2 w-full rounded-lg border border-border object-cover shadow-(--shadow-soft)"
						/>
					</div>
				</section>

				<section className="tool-page__content">
					<div className="tool-page__grid">
						{/* LEFT: Inputs + Results */}
						<div className="tool-page__main">
							{/* Debts table */}
							<DebtInputTable debts={debts} onChange={setDebts} />

							{/* Strategy cards */}
							<div className="tool-page__strategy-section">
								<StrategyCards
									results={results}
									selected={selected}
									onSelect={setSelected}
								/>
								<p className="tool-page__strategy-note">
									Cheapest route:{" "}
									<strong className="tool-page__strategy-note-highlight">
										{bestOverall.label}
									</strong>{" "}
									at {formatZAR(bestOverall.totalPaid)} repaid. Select a card to
									drive the charts, timeline and schedule below.
								</p>
							</div>

							{/* Chart */}
							<ComparisonCharts
								results={results}
								selected={selected}
								debts={debts}
							/>

							<ProgressTimeline
								result={selectedResult}
								comparison={
									selectedResult.key === bestOverall.key ?
										bestSelfManaged
									:	bestOverall
								}
							/>

							<AmortisationTable result={selectedResult} />

							{/* Consolidation */}
							<ConsolidationEstimator
								input={consolidationInput}
								onChange={(patch) =>
									setConsolidationInput((prev) => ({ ...prev, ...patch }))
								}
								consolidation={consolidation}
								best={bestSelfManaged}
								currentMonthly={totalMin + extra}
								weightedAvgRate={weightedAvgRate}
							/>
						</div>

						{/* RIGHT: Affordability sidebar */}
						<aside className="tool-page__sidebar">
							<AffordabilityPanel
								debts={debts}
								income={income}
								expenses={expenses}
								extra={extra}
								stress={stress}
								onIncome={setIncome}
								onExpenses={setExpenses}
								onExtra={setExtra}
								onStress={setStress}
							/>

							<div className="tool-page__sidebar-card tool-page__sidebar-card--secondary">
								<p className="tool-page__coming-soon-title">Coming soon</p>
								<p className="tool-page__coming-soon-subtitle">
									Save & track your plan
								</p>
								<p className="tool-page__coming-soon-description">
									Subscriptions will let you save scenarios, track monthly
									progress and get alerts.
								</p>
							</div>
						</aside>
					</div>
				</section>
			</div>
		</>
	)
}
