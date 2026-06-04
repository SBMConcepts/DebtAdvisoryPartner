import { Debt, Strategy, OptimizationResult } from "./types"
import { simulateStrategy } from "./engine"

/**
 * Quant Core: High-performance Bisection numerical search implementation.
 * Finds the minimum absolute monthly installment required to meet target timeline limits.
 */
export function requiredBudgetForTargetMonths(
	debts: Debt[],
	strategy: Strategy,
	targetMonths: number,
	lowerBound: number,
	upperBound: number,
	maxIterations: number = 40,
): OptimizationResult {
	if (targetMonths <= 0) {
		return {
			success: false,
			monthlyPayment: 0,
			months: 0,
			totalInterest: 0,
			message: "Target months must be greater than zero.",
		}
	}
	if (upperBound < lowerBound) {
		return {
			success: false,
			monthlyPayment: 0,
			months: 0,
			totalInterest: 0,
			message: "Upper bound is below the current payment level.",
		}
	}

	const upperResult = simulateStrategy(debts, upperBound, strategy)
	if (!upperResult.success || (upperResult.months ?? Infinity) > targetMonths) {
		return {
			success: false,
			monthlyPayment: 0,
			months: 0,
			totalInterest: 0,
			message: `Not affordable within ${targetMonths} months using the available budget.`,
		}
	}

	let low = lowerBound
	let high = upperBound

	for (let i = 0; i < maxIterations; i++) {
		const mid = (low + high) / 2
		const result = simulateStrategy(debts, mid, strategy)

		if (result.success && (result.months ?? Infinity) <= targetMonths) {
			high = mid // Payment is high enough to meet/beat target. Try lower.
		} else {
			low = mid // Payment was insufficient. Must pay more.
		}
	}

	const finalResult = simulateStrategy(debts, high, strategy)
	return {
		success: true,
		monthlyPayment: high,
		months: finalResult.months,
		totalInterest: finalResult.totalInterest,
		message: "Required payment calculated successfully.",
	}
}

export function affordableMonthOptions(
	currentMonths: number,
	fastestMonths: number,
	step: number = 3,
): number[] {
	if (currentMonths <= 0 || fastestMonths <= 0) return []
	const options = new Set<number>()

	for (let m = currentMonths; m >= fastestMonths; m -= step) {
		options.add(m)
	}
	options.add(fastestMonths)

	return Array.from(options).sort((a, b) => b - a)
}
