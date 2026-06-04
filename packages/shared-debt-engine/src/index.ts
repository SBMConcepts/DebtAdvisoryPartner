// Export all core type definitions and domain interfaces
export * from "./types"

// Export budget validation and affordability underwriting metrics
export * from "./validation"

// Export core simulation execution engines and consolidation functions
export * from "./engine"

// Export quants optimization routines (Bisection numeric search & sensitivity limits)
export * from "./optimisation"

/**
 * Global Localized Helper (ZAR Formatting)
 * Included at the engine root layer to guarantee formatting alignment
 * between server-side generation (Node/NestJS) and client hydration (Next.js).
 */
export function formatZAR(amount: number): string {
	return new Intl.NumberFormat("en-ZA", {
		style: "currency",
		currency: "ZAR",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	}).format(amount)
}

/**
 * Quantitative Actuarial Helper
 * Computes historical missed/overdue interest indicators.
 */
export function getOverdueInterestAccrued(debt: {
	balance: number
	rate: number
	monthsOverdue?: number
}): number {
	const months = debt.monthsOverdue ?? 0
	if (months <= 0 || debt.balance <= 0) return 0

	const monthlyRate = debt.rate / 100 / 12
	// Compound interest calculation over the past overdue duration window
	return debt.balance * (Math.pow(1 + monthlyRate, months) - 1)
}
