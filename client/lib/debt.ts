// lib/debt-engine.ts

export type Debt = {
	id: string
	name: string
	balance: number
	rate: number // annual %
	minPayment: number
}

export type Strategy = "avalanche" | "snowball"

export type MonthSnapshot = {
	month: number
	totalBalance: number
	totalInterestPaid: number
	totalPaid: number
}

export type StrategyResult = {
	months: number
	totalInterest: number
	totalPaid: number
	schedule: MonthSnapshot[]
	payoffOrder: string[] // debt names in order paid off
}

const MAX_MONTHS = 600

export function simulate(
	debts: Debt[],
	extraPayment: number,
	strategy: Strategy,
): StrategyResult {
	const working = debts.map((d) => ({ ...d }))
	const schedule: MonthSnapshot[] = []
	const payoffOrder: string[] = []
	let month = 0
	let totalInterest = 0
	let totalPaid = 0

	while (working.some((d) => d.balance > 0.01) && month < MAX_MONTHS) {
		month++
		// Accrue interest
		for (const d of working) {
			if (d.balance > 0) {
				const interest = (d.balance * (d.rate / 100)) / 12
				d.balance += interest
				totalInterest += interest
			}
		}

		// Pay minimums
		let pool = extraPayment
		for (const d of working) {
			if (d.balance > 0) {
				const pay = Math.min(d.minPayment, d.balance)
				d.balance -= pay
				totalPaid += pay
			} else {
				// freed-up minimum cascades into pool
				pool += d.minPayment
			}
		}

		// Apply extra to target debt
		const active = working.filter((d) => d.balance > 0)
		if (active.length > 0) {
			const sorted = [...active].sort((a, b) =>
				strategy === "avalanche" ? b.rate - a.rate : a.balance - b.balance,
			)
			for (const target of sorted) {
				if (pool <= 0) break
				const pay = Math.min(pool, target.balance)
				target.balance -= pay
				totalPaid += pay
				pool -= pay
			}
		}

		// Track payoffs this month
		for (const d of working) {
			if (d.balance <= 0.01 && !payoffOrder.includes(d.name)) {
				payoffOrder.push(d.name)
			}
		}

		const totalBalance = working.reduce((s, d) => s + Math.max(0, d.balance), 0)
		schedule.push({
			month,
			totalBalance,
			totalInterestPaid: totalInterest,
			totalPaid,
		})
	}

	return { months: month, totalInterest, totalPaid, schedule, payoffOrder }
}

export function consolidationEstimate(
	debts: Debt[],
	consolidationRate: number,
	termMonths: number,
) {
	const principal = debts.reduce((s, d) => s + d.balance, 0)
	const r = consolidationRate / 100 / 12
	const monthly =
		r === 0 ?
			principal / termMonths
		:	(principal * r) / (1 - Math.pow(1 + r, -termMonths))
	const totalPaid = monthly * termMonths
	const totalInterest = totalPaid - principal
	const weightedAvgRate =
		principal > 0 ?
			debts.reduce((s, d) => s + d.balance * d.rate, 0) / principal
		:	0
	return { principal, monthly, totalPaid, totalInterest, weightedAvgRate }
}

export function formatZAR(n: number): string {
	return new Intl.NumberFormat("en-ZA", {
		style: "currency",
		currency: "ZAR",
		maximumFractionDigits: 0,
	}).format(n)
}

export function formatMonths(m: number): string {
	if (m <= 0) return "0 months"
	const y = Math.floor(m / 12)
	const mm = m % 12
	if (y === 0) return `${mm} month${mm === 1 ? "" : "s"}`
	if (mm === 0) return `${y} year${y === 1 ? "" : "s"}`
	return `${y}y ${mm}m`
}
