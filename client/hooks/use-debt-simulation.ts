import { useState, useMemo, useCallback } from "react"
import {
	Debt,
	simulateStrategy,
	requiredBudgetForTargetMonths,
	affordableMonthOptions,
	//estimateConsolidation,
	getCoverageRatio,
	getAffordabilityStatus,
	Strategy,
} from "@/shared/index"

// Standardized initial mock setup corresponding to the Quant's Python script defaults
const DEFAULT_DEBTS: Debt[] = [
	{
		id: "1",
		name: "Credit Card",
		balance: 30000,
		rate: 22,
		currentPayment: 900,
		debtType: "Credit Card",
		monthsOverdue: 0,
	},
	{
		id: "2",
		name: "Personal Loan",
		balance: 80000,
		rate: 17,
		currentPayment: 2100,
		debtType: "Personal Loan",
		monthsOverdue: 0,
	},
]

export const DEBT_CATEGORIES = [
	"Credit Card",
	"Personal Loan",
	"Store Card",
	"Vehicle Finance",
	"Mortgage",
	"Overdraft",
	"General",
]

export function useDebtSimulation() {
	// --- 1. CORE INPUT STATES ---
	const [debts, setDebts] = useState<Debt[]>(DEFAULT_DEBTS)
	const [income, setIncome] = useState<number>(25000.0)
	const [livingExpenses, setLivingExpenses] = useState<number>(18000) // Excludes debt
	// Consolidation parameters state
	//const [consolidationRate, setConsolidationRate] = useState<number>(16.0)
	//const [consolidationTerm, setConsolidationTerm] = useState<number>(36)

	// Target Sensitivity States
	const [avalancheTargetMonths, setAvalancheTargetMonths] = useState<
		number | null
	>(null)
	const [snowballTargetMonths, setSnowballTargetMonths] = useState<
		number | null
	>(null)

	// The budget actively powering the charts. Null means use default max budget.
	const [appliedBudget, setAppliedBudget] = useState<number | null>(null)

	// Global validation flag matching Python UI button behavior
	//const [analysisDone, setAnalysisDone] = useState<boolean>(false)

	// --- 2. DEBT MUTATION ACTIONS (CRUD) ---
	// --- CRUD HANDLERS ---
	const addDebt = useCallback(() => {
		setDebts((prev) => [
			...prev,
			{
				id: crypto.randomUUID(),
				name: `New Debt`,
				balance: 0,
				rate: 15,
				currentPayment: 0,
				debtType: "General",
				monthsOverdue: 0,
			},
		])
	}, [])
	const removeDebt = useCallback(
		(id: string) => setDebts((prev) => prev.filter((d) => d.id !== id)),
		[],
	)
	const updateDebt = useCallback(
		(id: string, fields: Partial<Debt>) =>
			setDebts((prev) =>
				prev.map((d) => (d.id === id ? { ...d, ...fields } : d)),
			),
		[],
	)

	// --- DERIVED CASHFLOW METRICS ---
	const totalCurrentPayments = useMemo(
		() => debts.reduce((s, d) => s + (d.balance > 0 ? d.currentPayment : 0), 0),
		[debts],
	)
	const totalBalance = useMemo(
		() => debts.reduce((s, d) => s + Math.max(0, d.balance), 0),
		[debts],
	)

	const totalExpensesIncludingDebt = livingExpenses + totalCurrentPayments
	const leftAfterAllExpenses = income - totalExpensesIncludingDebt
	const maxDebtRepaymentBudget = income - livingExpenses // Income minus living expenses only

	// The budget currently used for the charts (either max available, or user-applied via recalculate)
	const activeChartBudget = appliedBudget ?? maxDebtRepaymentBudget

	// Update the ratio to use the new nomenclature
	const coverageRatio = getCoverageRatio(
		maxDebtRepaymentBudget,
		totalCurrentPayments,
	)
	const affordabilityStatusMessage = getAffordabilityStatus(coverageRatio)

	// --- NEW: CONSOLIDATION METRICS ---
	const blendedRate = useMemo(() => {
		if (totalBalance === 0) return 0
		return debts.reduce(
			(acc, d) => acc + d.rate * (d.balance / totalBalance),
			0,
		)
	}, [debts, totalBalance])

	// Standard finance metric: If minimum payments consume > 80% of disposable budget, recommend consolidation
	const isConsolidationRecommended =
		coverageRatio < 1.25 && totalBalance > 10000

	// --- 4. ENGINE WATERFALL SIMULATIONS ---
	// Accelerated Baseline Simulation: Assumes paying the full disposable income budget amount
	// --- SIMULATIONS ---
	const avalancheBaseResult = useMemo(() => {
		// Pass a deep clone to prevent the engine from mutating the shared state
		const clonedDebts = debts.map((d) => ({ ...d }))
		return simulateStrategy(clonedDebts, activeChartBudget, "avalanche")
	}, [debts, activeChartBudget])

	const snowballBaseResult = useMemo(() => {
		// Pass a deep clone so Snowball calculates completely independently
		const clonedDebts = debts.map((d) => ({ ...d }))
		return simulateStrategy(clonedDebts, activeChartBudget, "snowball")
	}, [debts, activeChartBudget])

	const consolidationBaseResult = useMemo(() => {
		const simDebt: Debt = {
			id: "consolidation-1",
			name: "Consolidation Loan",
			balance: totalBalance,
			rate: Math.max(10, blendedRate - 3),
			currentPayment: totalCurrentPayments,
			debtType: "General",
			monthsOverdue: 0,
		}
		return simulateStrategy([simDebt], activeChartBudget, "avalanche")
	}, [totalBalance, blendedRate, totalCurrentPayments, activeChartBudget])

	const avalancheAtMinimumResult = useMemo(
		() => simulateStrategy(debts, totalCurrentPayments, "avalanche"),
		[debts, totalCurrentPayments],
	)
	const snowballAtMinimumResult = useMemo(
		() => simulateStrategy(debts, totalCurrentPayments, "snowball"),
		[debts, totalCurrentPayments],
	)

	// --- 5. OPTIMIZATION RESOLUTIONS (BISECTION ROOT-FINDING) ---
	// Generate optimized steps down to the absolute fastest timeline limit
	// --- SENSITIVITY BISECTION ---
	const avalancheDropdownOptions = useMemo(
		() =>
			affordableMonthOptions(
				avalancheAtMinimumResult.months ?? 120,
				simulateStrategy(debts, maxDebtRepaymentBudget, "avalanche").months ??
					1,
				3,
			),
		[avalancheAtMinimumResult, maxDebtRepaymentBudget, debts],
	)
	const snowballDropdownOptions = useMemo(
		() =>
			affordableMonthOptions(
				snowballAtMinimumResult.months ?? 120,
				simulateStrategy(debts, maxDebtRepaymentBudget, "snowball").months ?? 1,
				3,
			),
		[snowballAtMinimumResult, maxDebtRepaymentBudget, debts],
	)

	const consolidationDropdownOptions = useMemo(
		() =>
			affordableMonthOptions(
				consolidationBaseResult.months ?? 120,
				simulateStrategy(
					[
						{
							id: "consolidation-1",
							name: "Consolidation Loan",
							balance: totalBalance,
							rate: Math.max(10, blendedRate - 3),
							currentPayment: totalCurrentPayments,
							debtType: "General",
							monthsOverdue: 0,
						},
					],
					maxDebtRepaymentBudget,
					"avalanche",
				).months ?? 1,
				3,
			),
		[
			consolidationBaseResult,
			maxDebtRepaymentBudget,
			totalBalance,
			blendedRate,
			totalCurrentPayments,
		],
	)
	// Execute optimization algorithm dynamically on target modification
	const avalancheSensitivityResult = useMemo(() => {
		const target = avalancheTargetMonths ?? avalancheDropdownOptions[0]
		if (!target) return null
		return requiredBudgetForTargetMonths(
			debts,
			"avalanche",
			target,
			totalCurrentPayments,
			maxDebtRepaymentBudget,
		)
	}, [
		debts,
		avalancheTargetMonths,
		avalancheDropdownOptions,
		totalCurrentPayments,
		maxDebtRepaymentBudget,
	])

	const snowballSensitivityResult = useMemo(() => {
		const target = snowballTargetMonths ?? snowballDropdownOptions[0]
		if (!target) return null
		return requiredBudgetForTargetMonths(
			debts,
			"snowball",
			target,
			totalCurrentPayments,
			maxDebtRepaymentBudget,
		)
	}, [
		debts,
		snowballTargetMonths,
		snowballDropdownOptions,
		totalCurrentPayments,
		maxDebtRepaymentBudget,
	])

	// --- SUGGESTED PER-DEBT ALLOCATOR (Month 1) ---
	// Showcase suggested payments for the first month based on the selected strategy
	const getSuggestedPayments = useCallback(
		(strategy: Strategy) => {
			const suggestions: Record<
				string,
				{ current: number; suggested: number; diff: number }
			> = {}
			let remainingBudget = activeChartBudget

			// 1. Pay everyone their minimums first
			debts.forEach((d) => {
				if (d.balance > 0) {
					const payment = Math.min(d.currentPayment, d.balance, remainingBudget)
					suggestions[d.id] = {
						current: d.currentPayment,
						suggested: payment,
						diff: 0,
					}
					remainingBudget -= payment
				}
			})

			// 2. Dump all extra remaining cash into the target debt based on strategy
			if (remainingBudget > 0) {
				const active = debts.filter((d) => d.balance > 0).map((d) => ({ ...d }))
				active.sort((a, b) =>
					strategy === "avalanche" ?
						b.rate - a.rate || b.balance - a.balance
					:	a.balance - b.balance || b.rate - a.rate,
				)

				if (active.length > 0) {
					const targetDebt = active[0]
					const extra = Math.min(
						targetDebt.balance - suggestions[targetDebt.id].suggested,
						remainingBudget,
					)
					suggestions[targetDebt.id].suggested += extra
					suggestions[targetDebt.id].diff =
						suggestions[targetDebt.id].suggested -
						suggestions[targetDebt.id].current
				}
			}
			return suggestions
		},
		[debts, activeChartBudget],
	)

	return {
		debts,
		setDebts,
		income,
		setIncome,
		livingExpenses,
		setLivingExpenses,
		totalCurrentPayments,
		totalBalance,
		totalExpensesIncludingDebt,
		leftAfterAllExpenses,
		maxDebtRepaymentBudget,
		activeChartBudget,
		appliedBudget,
		setAppliedBudget,
		coverageRatio,
		affordabilityStatusMessage,
		blendedRate,
		isConsolidationRecommended,
		consolidationBaseResult,
		addDebt,
		removeDebt,
		updateDebt,
		avalancheBaseResult,
		snowballBaseResult,
		avalancheDropdownOptions,
		snowballDropdownOptions,
		avalancheTargetMonths,
		setAvalancheTargetMonths,
		snowballTargetMonths,
		setSnowballTargetMonths,
		avalancheSensitivityResult,
		snowballSensitivityResult,
		getSuggestedPayments,
		consolidationDropdownOptions,
	}
}
