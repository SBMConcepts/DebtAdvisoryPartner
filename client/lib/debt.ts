// lib/debt-engine.ts

export type Debt = {
	id: string
	name: string
	balance: number
	rate: number // Annual %
	minPayment: number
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

	//coverage addition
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

// --- 2. CONSOLIDATION ---

export type ConsolidationEstimate = {
	monthlyPayment: number
	totalPaid: number
	totalInterest: number
}

// Static estimate: monthly payment and total cost to consolidate all debts into one loan.
export function estimateConsolidation(
	debts: Debt[],
	annualRate: number,
	termMonths: number,
): ConsolidationEstimate {
	const totalBalance = debts.reduce((sum, d) => sum + Math.max(d.balance, 0), 0)
	const r = annualRate / 100 / 12

	if (totalBalance <= 0)
		return { monthlyPayment: 0, totalPaid: 0, totalInterest: 0 }

	const monthlyPayment =
		r === 0 ?
			totalBalance / termMonths
		:	(totalBalance * r) / (1 - Math.pow(1 + r, -termMonths))

	const totalPaid = monthlyPayment * termMonths
	const totalInterest = totalPaid - totalBalance

	return { monthlyPayment, totalPaid, totalInterest }
}

// Full month-by-month simulation of a single consolidated loan.
export function simulateConsolidation(
	debts: Debt[],
	annualRate: number,
	termMonths: number,
): SimulationResult {
	const totalBalance = debts.reduce((sum, d) => sum + Math.max(d.balance, 0), 0)
	const r = annualRate / 100 / 12

	if (totalBalance <= 0) {
		return {
			success: false,
			message: "No debt available for consolidation.",
			months: null,
			totalInterest: null,
			history: null,
		}
	}

	const monthlyPayment =
		r === 0 ?
			totalBalance / termMonths
		:	(totalBalance * r) / (1 - Math.pow(1 + r, -termMonths))

	let balance = totalBalance
	let totalInterest = 0
	const history: Snapshot[] = []

	for (let month = 1; month <= termMonths; month++) {
		const interest = balance * r
		balance = balance + interest - monthlyPayment
		if (balance < 0) balance = 0
		totalInterest += interest

		history.push({
			month,
			totalBalance: balance,
			balances: { Consolidation: balance },
		})

		if (balance <= 0.01) break
	}

	return {
		success: true,
		message: "Consolidation simulation completed.",
		months: termMonths,
		totalInterest,
		history,
	}
}

// --- 3. RECOMMENDATION ENGINE ---

// Mirrors the Python recommend_strategy logic.
export function recommendStrategy(
	disposableIncome: number,
	minimums: number,
	avalancheResult: SimulationResult,
	snowballResult: SimulationResult,
): string {
	const ratio = getCoverageRatio(disposableIncome, minimums)

	if (ratio < 1.0) {
		return (
			"You currently cannot cover all minimum payments. " +
			"The priority should be restructuring, consolidation, or formal debt assistance."
		)
	}

	if (avalancheResult.success && snowballResult.success) {
		const avInt = avalancheResult.totalInterest ?? Infinity
		const snInt = snowballResult.totalInterest ?? Infinity
		if (avInt <= snInt) {
			return (
				"Recommended: Avalanche strategy. " +
				"It reduces total interest the most by attacking the highest-rate debt first."
			)
		}
		return (
			"Recommended: Snowball strategy. " +
			"It may give faster wins by clearing smaller debts sooner."
		)
	}

	if (avalancheResult.success) return "Recommended: Avalanche strategy."
	if (snowballResult.success) return "Recommended: Snowball strategy."
	return "No recommendation available."
}

export type ActionPlan = {
	bullets: string[]
	summary: string
}

// Mirrors the Python Action Plan tab — tiered advice + plain-language summary.
export function getActionPlan(
	ratio: number,
	totalBalance: number,
	disposableIncome: number,
	totalMinimums: number,
	consolidationRate: number,
	avalancheResult: SimulationResult,
	snowballResult: SimulationResult,
): ActionPlan {
	const bullets: string[] = []

	if (ratio < 1.0) {
		bullets.push(
			"You are currently not covering all minimum debt payments from disposable income. Your first priority is reducing monthly pressure.",
		)
		bullets.push(
			`Consider restructuring or consolidation if you can secure a rate near ${consolidationRate.toFixed(1)}%.`,
		)
		bullets.push("Review expenses for immediate cuts.")
		bullets.push(
			"Consider speaking to a formal debt counsellor if arrears are already building.",
		)
	} else if (ratio < 1.2) {
		bullets.push(
			"You can cover minimum payments, but your budget is tight. A small shock could push you into arrears.",
		)
		bullets.push("Keep a small emergency buffer if possible.")
		bullets.push("Avoid taking on new credit.")
		bullets.push("Focus on the recommended payoff strategy consistently.")
	} else {
		bullets.push(
			"You appear able to cover minimum payments and accelerate debt repayment.",
		)
		bullets.push("Follow the recommended strategy consistently.")
		bullets.push(
			"Increase your monthly repayment whenever your income improves.",
		)
		bullets.push(
			"After debt is cleared, redirect the same amount into savings or investments.",
		)
	}

	const ratioStr = isFinite(ratio) ? ratio.toFixed(2) : "∞"
	let summary =
		`You entered total debt of ${formatZAR(totalBalance)}. ` +
		`Your disposable income is ${formatZAR(disposableIncome)} per month, ` +
		`and your minimum debt payments total ${formatZAR(totalMinimums)}. ` +
		`This gives a coverage ratio of ${ratioStr}.`

	if (avalancheResult.success && snowballResult.success) {
		const avInt = avalancheResult.totalInterest ?? Infinity
		const snInt = snowballResult.totalInterest ?? Infinity
		const better = avInt <= snInt ? "Avalanche" : "Snowball"
		summary += ` Between the two simulated repayment strategies, ${better} looks stronger for your current numbers.`
	}

	return { bullets, summary }
}

// --- 4. THE SIMULATION ENGINE ---

// Computes the fixed monthly payment required to clear a debt in exactly 12 months.
function amortizedPayment(balance: number, annualRate: number): number {
	const r = annualRate / 100 / 12
	if (r === 0) return balance / 12
	return (balance * r) / (1 - Math.pow(1 + r, -12))
}

export function simulateStrategy(
	debts: Debt[],
	monthlyBudget: number,
	strategy: Strategy,
): SimulationResult {
	if (debts.length === 0 || monthlyBudget <= 0) {
		return {
			success: false,
			message: "Add debts and ensure your disposable income is positive.",
			months: null,
			totalInterest: null,
			history: null,
		}
	}

	const MONTHS = 12

	// Deep clone and pre-compute each debt's required 12-month amortized payment.
	// This is the monthly amount needed to fully clear each debt in exactly 12 months.
	const working = debts.map((d) => ({
		...d,
		requiredPayment: amortizedPayment(d.balance, d.rate),
	}))

	let totalInterest = 0
	const history: Snapshot[] = []

	for (let month = 1; month <= MONTHS; month++) {
		// 1. Apply monthly interest to each active debt
		for (const d of working) {
			if (d.balance > 0) {
				const monthlyRate = d.rate / 100 / 12
				const interest = d.balance * monthlyRate
				d.balance += interest
				totalInterest += interest
			}
		}

		// 2. Pay each debt its 12-month amortized amount from the available budget.
		//    Strategy ordering determines priority when the budget is insufficient
		//    to cover all amortized payments simultaneously.
		let remainingBudget = monthlyBudget
		const active = working
			.filter((d) => d.balance > 0)
			.sort(
				(a, b) =>
					strategy === "avalanche" ?
						b.rate - a.rate || b.balance - a.balance // Highest rate first
					:	a.balance - b.balance || b.rate - a.rate, // Lowest balance first
			)

		for (const d of active) {
			if (remainingBudget <= 0) break
			const payment = Math.min(d.requiredPayment, d.balance, remainingBudget)
			d.balance -= payment
			remainingBudget -= payment
		}

		// 3. Allocate any surplus budget by the same strategy priority
		if (remainingBudget > 0) {
			const surplus = working
				.filter((d) => d.balance > 0)
				.sort((a, b) =>
					strategy === "avalanche" ?
						b.rate - a.rate || b.balance - a.balance
					:	a.balance - b.balance || b.rate - a.rate,
				)
			for (const d of surplus) {
				if (remainingBudget <= 0) break
				const extra = Math.min(d.balance, remainingBudget)
				d.balance -= extra
				remainingBudget -= extra
			}
		}

		// 4. Floating point cleanup
		for (const d of working) {
			if (d.balance < 0.01) d.balance = 0
		}

		// 5. Record snapshot
		const totalBalance = working.reduce((sum, d) => sum + d.balance, 0)
		const balancesRecord: Record<string, number> = {}
		working.forEach((d) => {
			balancesRecord[d.name] = d.balance
		})
		history.push({ month, totalBalance, balances: balancesRecord })
	}

	const allPaidOff = working.every((d) => d.balance === 0)
	return {
		success: true,
		message:
			allPaidOff ?
				"All debts paid off within 12 months"
			:	"12-month repayment projection — additional budget needed to fully clear all debts",
		months: MONTHS,
		totalInterest,
		history,
	}
}
