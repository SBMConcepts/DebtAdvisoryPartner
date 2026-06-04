import { Debt } from "./types"

export function getCoverageRatio(
	disposableIncome: number,
	totalCurrentPayments: number,
): number {
	if (totalCurrentPayments <= 0) return Infinity
	return disposableIncome / totalCurrentPayments
}

export function getAffordabilityStatus(ratio: number): string {
	if (ratio < 1.0) return "Over-indebted / cannot cover current payments"
	if (ratio < 1.2)
		return "Fragile / can cover current payments but with little room"
	return "Stable / can cover current payments and accelerate repayment"
}

export function validateBudget(
	debts: Debt[],
	monthlyBudget: number,
): { ok: boolean; msg: string } {
	const currentPayments = debts.reduce(
		(sum, d) => sum + (d.balance > 0 ? d.currentPayment : 0),
		0,
	)

	if (monthlyBudget <= 0) {
		return {
			ok: false,
			msg: "Monthly budget available for debt repayment must be greater than zero.",
		}
	}
	if (currentPayments > monthlyBudget) {
		return {
			ok: false,
			msg: `Monthly budget (R${monthlyBudget.toFixed(2)}) is below total current payments (R${currentPayments.toFixed(2)}). The current debts are not affordable under this budget.`,
		}
	}
	return { ok: true, msg: "" }
}
