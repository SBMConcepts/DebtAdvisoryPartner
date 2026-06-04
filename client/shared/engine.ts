import { Debt, Strategy, SimulationResult, Snapshot } from "./types"
import { validateBudget } from "./validation"

export function simulateStrategy(
	debts: Debt[],
	monthlyBudget: number,
	strategy: Strategy,
	maxMonths: number = 600,
): SimulationResult {
	const validation = validateBudget(debts, monthlyBudget)
	if (!validation.ok) {
		return {
			success: false,
			message: validation.msg,
			months: null,
			totalInterest: null,
			history: null,
		}
	}

	// Deep clone tracking state natively to protect immutability
	const working = debts.map((d) => ({ ...d }))
	let month = 0
	let totalInterest = 0
	const history: Snapshot[] = []

	while (working.some((d) => d.balance > 0.01)) {
		month++
		if (month > maxMonths) {
			return {
				success: false,
				message: `Simulation exceeded ${maxMonths} months.`,
				months: null,
				totalInterest: null,
				history: null,
			}
		}

		// 1. Accrue Monthly Interest
		for (const d of working) {
			if (d.balance > 0) {
				const monthlyRate = d.rate / 100 / 12
				const interest = d.balance * monthlyRate
				d.balance += interest
				totalInterest += interest
			}
		}

		// 2. Pay Base Current Payments
		let remainingBudget = monthlyBudget
		for (const d of working) {
			if (d.balance <= 0) continue
			const payment = Math.min(d.currentPayment, d.balance, remainingBudget)
			d.balance -= payment
			remainingBudget -= payment
			if (remainingBudget <= 0) break
		}

		// 3. Waterfall Extra Surplus Allocations
		if (remainingBudget > 0) {
			const active = working.filter((d) => d.balance > 0)
			const targets = active.sort((a, b) => {
				if (strategy === "avalanche") {
					return b.rate - a.rate || b.balance - a.balance
				} else {
					return a.balance - b.balance || b.rate - a.rate
				}
			})

			for (const d of targets) {
				if (remainingBudget <= 0) break
				if (d.balance <= 0) continue
				const extraPayment = Math.min(d.balance, remainingBudget)
				d.balance -= extraPayment
				remainingBudget -= extraPayment
			}
		}

		// Clean floating point errors
		for (const d of working) {
			if (d.balance < 0) d.balance = 0
		}

		// 4. Capture Time-Series Point
		const totalBalance = working.reduce((sum, d) => sum + d.balance, 0)
		const balancesRecord: Record<string, number> = {}
		working.forEach((d) => {
			balancesRecord[d.name] = d.balance
		})

		history.push({ month, totalBalance, balances: balancesRecord })
	}

	return {
		success: true,
		message: "Simulation completed successfully.",
		months: month,
		totalInterest,
		history,
	}
}

export function estimateConsolidation(
	debts: Debt[],
	annualRate: number,
	termMonths: number,
) {
	const totalBalance = debts.reduce(
		(sum, d) => sum + (d.balance > 0 ? d.balance : 0),
		0,
	)
	const monthlyRate = annualRate / 100 / 12

	if (totalBalance <= 0)
		return { monthlyPayment: 0, totalPaid: 0, totalInterest: 0 }

	const monthlyPayment =
		monthlyRate === 0 ?
			totalBalance / termMonths
		:	(totalBalance * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -termMonths))

	const totalPaid = monthlyPayment * termMonths
	const totalInterest = totalPaid - totalBalance

	return { monthlyPayment, totalPaid, totalInterest }
}
