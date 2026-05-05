// lib/debt-engine.ts

export type Debt = {
	id: string
	name: string
	balance: number
	rate: number // Annual %
	minPayment: number
	monthsOverdue?: number // How many months the debt is currently overdue
	type?: string
}

export type Strategy = "avalanche" | "snowball"

export type Snapshot = {
	month: number
	totalBalance: number
	balances: Record<string, number> // Tracks individual balances per month
}

export type SimulationResult = {
	success: boolean
	message: string
	months: number | null
	totalInterest: number | null
	history: Snapshot[] | null
}

// --- 1. CORE VALIDATIONS (From Python) ---

export function getCoverageRatio(
	disposableIncome: number,
	totalMinimums: number,
): number {
	if (totalMinimums <= 0) return Infinity
	return disposableIncome / totalMinimums
}

export function getAffordabilityStatus(ratio: number): string {
	if (ratio < 1.0) return "Over-indebted / cannot cover minimum payments"
	if (ratio < 1.2) return "Fragile / can cover minimums but with little room"
	return "Stable / can cover minimums and accelerate repayment"
}

export function formatZAR(amount: number): string {
	return new Intl.NumberFormat("en-ZA", {
		style: "currency",
		currency: "ZAR",
		minimumFractionDigits: 0,
		maximumFractionDigits: 0,
	}).format(amount)
}

export function getTotalBalance(debts: Debt[]): number {
	return debts.reduce((sum, d) => sum + d.balance, 0)
}

export function getTotalMinimumPayments(debts: Debt[]): number {
	return debts.reduce((sum, d) => sum + d.minPayment, 0)
}

// Returns the interest that has accrued on a debt due to it being overdue.
// Compounds the balance for the number of overdue months at the debt's rate.
export function getOverdueInterestAccrued(debt: Debt): number {
	const months = debt.monthsOverdue ?? 0
	if (months <= 0) return 0
	const monthlyRate = debt.rate / 100 / 12
	return debt.balance * (Math.pow(1 + monthlyRate, months) - 1)
}

export function validateBudget(
	debts: Debt[],
	monthlyBudget: number,
): { ok: boolean; msg: string } {
	const minimums = debts.reduce((sum, d) => sum + d.minPayment, 0)

	if (monthlyBudget <= 0) {
		return { ok: false, msg: "Monthly budget must be greater than zero." }
	}
	if (minimums > monthlyBudget) {
		return {
			ok: false,
			msg: `Monthly budget (R${monthlyBudget}) is below total minimum payments (R${minimums}).`,
		}
	}
	return { ok: true, msg: "" }
}

// --- 2. THE SIMULATION ENGINE (Python Port) ---

export function simulateStrategy(
	debts: Debt[],
	monthlyBudget: number, // Using Fixed Budget instead of "Extra Payment"
	strategy: Strategy,
	maxMonths: number = 600,
): SimulationResult {
	const val = validateBudget(debts, monthlyBudget)
	if (!val.ok) {
		return {
			success: false,
			message: val.msg,
			months: null,
			totalInterest: null,
			history: null,
		}
	}

	// Deep clone to avoid mutating React state directly
	const working = debts.map((d) => ({ ...d }))
	let month = 0
	let totalInterest = 0
	const history: Snapshot[] = []

	while (working.some((d) => d.balance > 0.01) && month < maxMonths) {
		month++

		// 1. Apply Interest
		for (const d of working) {
			if (d.balance > 0) {
				const monthlyRate = d.rate / 100 / 12
				const interest = d.balance * monthlyRate
				d.balance += interest
				totalInterest += interest
			}
		}

		// 2. Pay Minimums across all active debts
		let remainingBudget = monthlyBudget
		for (const d of working) {
			if (d.balance <= 0) continue

			const payment = Math.min(d.minPayment, d.balance, remainingBudget)
			d.balance -= payment
			remainingBudget -= payment

			if (remainingBudget <= 0) break // Out of money just covering minimums
		}

		// 3. Allocate remaining budget to target debt
		if (remainingBudget > 0) {
			const active = working.filter((d) => d.balance > 0)
			const targets = active.sort(
				(a, b) =>
					strategy === "avalanche" ?
						b.rate - a.rate || b.balance - a.balance // Rate first, then balance
					:	a.balance - b.balance || b.rate - a.rate, // Balance first, then rate
			)

			for (const d of targets) {
				if (remainingBudget <= 0) break
				const extraPayment = Math.min(d.balance, remainingBudget)
				d.balance -= extraPayment
				remainingBudget -= extraPayment
			}
		}

		// 4. Floating Point Cleanup (Actuarial safeguard)
		for (const d of working) {
			if (d.balance < 0.01) d.balance = 0
		}

		// 5. Record Snapshot
		const totalBalance = working.reduce((sum, d) => sum + d.balance, 0)
		const balancesRecord: Record<string, number> = {}
		working.forEach((d) => {
			balancesRecord[d.name] = d.balance
		})

		history.push({ month, totalBalance, balances: balancesRecord })
	}

	if (month >= maxMonths) {
		return {
			success: false,
			message: `Simulation exceeded ${maxMonths} months (Possible negative amortization).`,
			months: null,
			totalInterest: null,
			history: null,
		}
	}

	return {
		success: true,
		message: "Success",
		months: month,
		totalInterest,
		history,
	}
}
