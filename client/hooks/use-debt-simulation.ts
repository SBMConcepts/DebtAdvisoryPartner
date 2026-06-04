"use client"

import { useState, useMemo, useCallback } from "react"
import {
	Debt,
	simulateStrategy,
	requiredBudgetForTargetMonths,
	affordableMonthOptions,
	estimateConsolidation,
	getCoverageRatio,
	getAffordabilityStatus,
} from "../../packages/shared-debt-engine/src/index"

// Standardized initial mock setup corresponding to the Quant's Python script defaults
const DEFAULT_DEBTS: Debt[] = [
	{
		id: "default-1",
		name: "Credit Card",
		balance: 30000.0,
		rate: 22.0,
		currentPayment: 900.0,
		debtType: "Credit Card",
		monthsOverdue: 0,
	},
	{
		id: "default-2",
		name: "Personal Loan",
		balance: 80000.0,
		rate: 17.0,
		currentPayment: 2100.0,
		debtType: "Personal Loan",
		monthsOverdue: 0,
	},
	{
		id: "default-3",
		name: "Store Card",
		balance: 10000.0,
		rate: 24.0,
		currentPayment: 400.0,
		debtType: "Store Card",
		monthsOverdue: 0,
	},
]

export function useDebtSimulation() {
	// --- 1. CORE INPUT STATES ---
	const [debts, setDebts] = useState<Debt[]>(DEFAULT_DEBTS)
	const [income, setIncome] = useState<number>(25000.0)
	const [expenses, setExpenses] = useState<number>(18000.0)

	// Consolidation parameters state
	const [consolidationRate, setConsolidationRate] = useState<number>(16.0)
	const [consolidationTerm, setConsolidationTerm] = useState<number>(36)

	// Active user selections for bisection sensitivity analysis dropdowns
	const [avalancheTargetMonths, setAvalancheTargetMonths] = useState<
		number | null
	>(null)
	const [snowballTargetMonths, setSnowballTargetMonths] = useState<
		number | null
	>(null)

	// Global validation flag matching Python UI button behavior
	const [analysisDone, setAnalysisDone] = useState<boolean>(false)

	// --- 2. DEBT MUTATION ACTIONS (CRUD) ---
	const addDebt = useCallback(() => {
		const newId = `debt-${Date.now()}`
		const nextIndex = debts.length + 1
		setDebts((prev) => [
			...prev,
			{
				id: newId,
				name: `Debt ${nextIndex}`,
				balance: 0.0,
				rate: 18.0,
				currentPayment: 0.0,
				debtType: "General",
				monthsOverdue: 0,
			},
		])
	}, [debts.length])

	const removeDebt = useCallback((id: string) => {
		setDebts((prev) => prev.filter((d) => d.id !== id))
	}, [])

	const updateDebt = useCallback(
		(id: string, fields: Partial<Omit<Debt, "id">>) => {
			setDebts((prev) =>
				prev.map((d) => (d.id === id ? { ...d, ...fields } : d)),
			)
		},
		[],
	)

	const triggerAnalysis = useCallback(() => {
		setAnalysisDone(true)
	}, [])

	// --- 3. DERIVED METRICS & RATIOS ---
	const disposableIncome = useMemo(() => income - expenses, [income, expenses])

	const totalCurrentPayments = useMemo(() => {
		return debts.reduce(
			(sum, d) => sum + (d.balance > 0 ? d.currentPayment : 0),
			0,
		)
	}, [debts])

	const totalBalance = useMemo(() => {
		return debts.reduce((sum, d) => sum + (d.balance > 0 ? d.balance : 0), 0)
	}, [debts])

	const coverageRatio = useMemo(() => {
		return getCoverageRatio(disposableIncome, totalCurrentPayments)
	}, [disposableIncome, totalCurrentPayments])

	const affordabilityStatusMessage = useMemo(() => {
		return getAffordabilityStatus(coverageRatio)
	}, [coverageRatio])

	// --- 4. ENGINE WATERFALL SIMULATIONS ---
	// Accelerated Baseline Simulation: Assumes paying the full disposable income budget amount
	const avalancheBaseResult = useMemo(() => {
		return simulateStrategy(debts, disposableIncome, "avalanche")
	}, [debts, disposableIncome])

	const snowballBaseResult = useMemo(() => {
		return simulateStrategy(debts, disposableIncome, "snowball")
	}, [debts, disposableIncome])

	// Minimum Baseline Simulation: Assumes paying only the sum of current contractual minimums
	const avalancheAtMinimumResult = useMemo(() => {
		return simulateStrategy(debts, totalCurrentPayments, "avalanche")
	}, [debts, totalCurrentPayments])

	const snowballAtMinimumResult = useMemo(() => {
		return simulateStrategy(debts, totalCurrentPayments, "snowball")
	}, [debts, totalCurrentPayments])

	// Consolidation static calculation
	const consolidationScenario = useMemo(() => {
		return estimateConsolidation(debts, consolidationRate, consolidationTerm)
	}, [debts, consolidationRate, consolidationTerm])

	// --- 5. OPTIMIZATION RESOLUTIONS (BISECTION ROOT-FINDING) ---
	// Generate optimized steps down to the absolute fastest timeline limit
	const avalancheDropdownOptions = useMemo(() => {
		const currentM = avalancheAtMinimumResult.months ?? 120
		const fastestM = avalancheBaseResult.months ?? 1
		return affordableMonthOptions(currentM, fastestM, 3)
	}, [avalancheAtMinimumResult.months, avalancheBaseResult.months])

	const snowballDropdownOptions = useMemo(() => {
		const currentM = snowballAtMinimumResult.months ?? 120
		const fastestM = snowballBaseResult.months ?? 1
		return affordableMonthOptions(currentM, fastestM, 3)
	}, [snowballAtMinimumResult.months, snowballBaseResult.months])

	// Execute optimization algorithm dynamically on target modification
	const avalancheSensitivityResult = useMemo(() => {
		const activeTarget =
			avalancheTargetMonths ?? (avalancheDropdownOptions[0] || null)
		if (!activeTarget) return null
		return requiredBudgetForTargetMonths(
			debts,
			"avalanche",
			activeTarget,
			totalCurrentPayments,
			disposableIncome,
		)
	}, [
		debts,
		avalancheTargetMonths,
		avalancheDropdownOptions,
		totalCurrentPayments,
		disposableIncome,
	])

	const snowballSensitivityResult = useMemo(() => {
		const activeTarget =
			snowballTargetMonths ?? (snowballDropdownOptions[0] || null)
		if (!activeTarget) return null
		return requiredBudgetForTargetMonths(
			debts,
			"snowball",
			activeTarget,
			totalCurrentPayments,
			disposableIncome,
		)
	}, [
		debts,
		snowballTargetMonths,
		snowballDropdownOptions,
		totalCurrentPayments,
		disposableIncome,
	])

	// Automated algorithmic logic recommendation matching the python module criteria
	const strategicRecommendation = useMemo(() => {
		if (coverageRatio < 1.0) {
			return "You currently cannot cover all current payments. The priority should be restructuring, consolidation, or formal debt assistance."
		}
		if (!avalancheBaseResult.success && !snowballBaseResult.success) {
			return "The current repayment setup does not look affordable under the entered budget. Consider restructuring or reviewing expenses."
		}
		if (avalancheBaseResult.success && snowballBaseResult.success) {
			const avInterest = avalancheBaseResult.totalInterest ?? Infinity
			const sbInterest = snowballBaseResult.totalInterest ?? Infinity
			if (avInterest <= sbInterest) {
				return "Recommended: Avalanche strategy. It is likely to reduce total interest the most by attacking the highest-rate debt first."
			}
			return "Recommended: Snowball strategy. It may give faster behavioural wins by clearing smaller debts sooner."
		}
		if (avalancheBaseResult.success) return "Recommended: Avalanche strategy."
		if (snowballBaseResult.success) return "Recommended: Snowball strategy."
		return "No recommendation available."
	}, [coverageRatio, avalancheBaseResult, snowballBaseResult])

	return {
		// Input States & Setters
		debts,
		income,
		setIncome,
		expenses,
		setExpenses,
		consolidationRate,
		setConsolidationRate,
		consolidationTerm,
		setConsolidationTerm,
		analysisDone,
		triggerAnalysis,

		// CRUD Updaters
		addDebt,
		removeDebt,
		updateDebt,

		// Summary Metrics
		disposableIncome,
		totalCurrentPayments,
		totalBalance,
		coverageRatio,
		affordabilityStatusMessage,
		strategicRecommendation,

		// Base Results
		avalancheBaseResult,
		snowballBaseResult,
		consolidationScenario,

		// Bisection Dropdowns & Choices
		avalancheDropdownOptions,
		snowballDropdownOptions,
		avalancheTargetMonths,
		setAvalancheTargetMonths,
		snowballTargetMonths,
		setSnowballTargetMonths,

		// Sensitivity Calculated Structures
		avalancheSensitivityResult,
		snowballSensitivityResult,
	}
}
