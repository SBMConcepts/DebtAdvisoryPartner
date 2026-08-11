// lib/debt-engine.ts

export type DebtType =
	| "credit_card"
	| "store_card"
	| "personal_loan"
	| "home_loan"
	| "vehicle"
	| "educational"
	| "overdraft"
	| "consolidation"
	| "bank_loan"

export const DEBT_TYPES: { value: DebtType; label: string; rateCap: number }[] =
	[
		{ value: "credit_card", label: "Credit card", rateCap: 20.75 },
		{ value: "store_card", label: "Store card", rateCap: 20.75 },
		{ value: "personal_loan", label: "Personal loan", rateCap: 27.75 },
		{ value: "home_loan", label: "Home loan", rateCap: 18.75 },
		{ value: "educational", label: "Educational loan", rateCap: 33.75 },
		{ value: "vehicle", label: "Vehicle finance", rateCap: 23.75 },
		{ value: "overdraft", label: "Overdraft", rateCap: 20.75 },
		{ value: "consolidation", label: "Consolidation", rateCap: 27.75 },
		{ value: "bank_loan", label: "Bank loan", rateCap: 27.75 },
	]

export function rateCapFor(type: DebtType): number {
	return DEBT_TYPES.find((t) => t.value === type)?.rateCap ?? 28.75
}

export function debtTypeLabel(type: DebtType): string {
	return DEBT_TYPES.find((t) => t.value === type)?.label ?? "Other"
}

export type Debt = {
	id: string
	name: string
	type: DebtType
	balance: number
	rate: number // annual nominal %
	minPayment: number
	monthlyFee: number // monthly service fee, ZAR
	// creditLifeRate: number // ZAR per R1 000 outstanding, per month
}

export type Strategy = "avalanche" | "snowball"
export type StrategyKey = Strategy | "consolidation"

export type DebtMonthRow = {
	debtId: string
	name: string
	opening: number
	interest: number
	fees: number
	payment: number
	principal: number
	closing: number
}

export type MonthSnapshot = {
	month: number
	totalBalance: number
	interest: number
	fees: number
	payment: number
	totalInterestPaid: number
	totalFeesPaid: number
	totalPaid: number
	rows: DebtMonthRow[]
}

export type Milestone = { debtId: string; name: string; month: number }

export type StrategyResult = {
	key: StrategyKey
	label: string
	months: number
	totalInterest: number
	totalFees: number
	totalPaid: number
	firstMonthPayment: number
	schedule: MonthSnapshot[]
	milestones: Milestone[]
	payoffOrder: string[]
	incomplete: boolean // hit the cap without clearing
}

const MAX_MONTHS = 600

function monthlyCharges(d: {
	balance: number
	rate: number
	monthlyFee: number
	//creditLifeRate: number
}) {
	const interest = (d.balance * (d.rate / 100)) / 12
	const fees = d.monthlyFee + d.balance / 1000
	// const fees = d.monthlyFee + (d.balance / 1000) * d.creditLifeRate
	return { interest, fees }
}

export function simulate(
	debts: Debt[],
	extraPayment: number,
	strategy: Strategy,
): StrategyResult {
	const working = debts.filter((d) => d.balance > 0).map((d) => ({ ...d }))
	const schedule: MonthSnapshot[] = []
	const milestones: Milestone[] = []
	const done = new Set<string>()

	let month = 0
	let totalInterest = 0
	let totalFees = 0
	let totalPaid = 0
	let firstMonthPayment = 0

	while (working.some((d) => d.balance > 0.01) && month < MAX_MONTHS) {
		month++
		let monthInterest = 0
		let monthFees = 0
		let monthPayment = 0

		const rows = new Map<string, DebtMonthRow>()

		// 1. Accrue interest + fees
		for (const d of working) {
			const opening = Math.max(0, d.balance)
			let interest = 0
			let fees = 0
			if (d.balance > 0.01) {
				const c = monthlyCharges(d)
				interest = c.interest
				fees = c.fees
				d.balance += interest + fees
				monthInterest += interest
				monthFees += fees
			}
			rows.set(d.id, {
				debtId: d.id,
				name: d.name,
				opening,
				interest,
				fees,
				payment: 0,
				principal: 0,
				closing: 0,
			})
		}

		// 2. Minimum payments; freed-up minimums cascade into the pool
		let pool = extraPayment
		for (const d of working) {
			if (d.balance > 0.01) {
				const pay = Math.min(d.minPayment, d.balance)
				d.balance -= pay
				monthPayment += pay
				rows.get(d.id)!.payment += pay
			} else {
				pool += d.minPayment
			}
		}

		// 3. Apply the pool to the target debt, in strategy order
		const active = working.filter((d) => d.balance > 0.01)
		const sorted = [...active].sort((a, b) =>
			strategy === "avalanche" ?
				b.rate !== a.rate ?
					b.rate - a.rate
				:	a.balance - b.balance
			: a.balance !== b.balance ? a.balance - b.balance
			: b.rate - a.rate,
		)
		for (const target of sorted) {
			if (pool <= 0.01) break
			const pay = Math.min(pool, target.balance)
			target.balance -= pay
			pool -= pay
			monthPayment += pay
			rows.get(target.id)!.payment += pay
		}

		// 4. Close out rows + record milestones
		for (const d of working) {
			const row = rows.get(d.id)!
			row.closing = Math.max(0, d.balance)
			row.principal = Math.max(0, row.payment - row.interest - row.fees)
			if (d.balance <= 0.01 && !done.has(d.id)) {
				done.add(d.id)
				milestones.push({ debtId: d.id, name: d.name, month })
			}
		}

		totalInterest += monthInterest
		totalFees += monthFees
		totalPaid += monthPayment
		if (month === 1) firstMonthPayment = monthPayment

		schedule.push({
			month,
			totalBalance: working.reduce((s, d) => s + Math.max(0, d.balance), 0),
			interest: monthInterest,
			fees: monthFees,
			payment: monthPayment,
			totalInterestPaid: totalInterest,
			totalFeesPaid: totalFees,
			totalPaid,
			rows: [...rows.values()],
		})
	}

	return {
		key: strategy,
		label: strategy === "avalanche" ? "Avalanche" : "Snowball",
		months: month,
		totalInterest,
		totalFees,
		totalPaid,
		firstMonthPayment,
		schedule,
		milestones,
		payoffOrder: milestones.map((m) => m.name),
		incomplete: month >= MAX_MONTHS,
	}
}

export type ConsolidationInput = {
	rate: number // annual nominal %
	termMonths: number
	initiationFee: number
	capitaliseFee: boolean
	monthlyFee: number
	// creditLifeRate: number // per R1 000 of opening balance, monthly
}

export function annuityPayment(
	principal: number,
	annualRate: number,
	months: number,
) {
	const r = annualRate / 100 / 12
	if (months <= 0) return principal
	return r === 0 ?
			principal / months
		:	(principal * r) / (1 - Math.pow(1 + r, -months))
}

export function simulateConsolidation(
	debts: Debt[],
	input: ConsolidationInput,
): StrategyResult & {
	instalment: number
	settled: number
	effectiveApr: number
	upfrontFee: number
} {
	const settled = debts.reduce((s, d) => s + Math.max(0, d.balance), 0)
	const capitalised = input.capitaliseFee ? input.initiationFee : 0
	const upfrontFee = input.capitaliseFee ? 0 : input.initiationFee
	const principal = settled + capitalised
	const base = annuityPayment(principal, input.rate, input.termMonths)

	const schedule: MonthSnapshot[] = []
	let balance = principal
	let totalInterest = 0
	let totalFees = upfrontFee
	let totalPaid = upfrontFee
	let month = 0
	const cashflows: number[] = []

	while (balance > 0.01 && month < MAX_MONTHS) {
		month++
		const opening = balance
		const interest = (balance * (input.rate / 100)) / 12
		//const fees = input.monthlyFee + (principal / 1000) * input.creditLifeRate
		//balance += interest
		const fees = input.monthlyFee + principal / 1000
		balance += interest
		const capitalPortion = Math.min(base, balance)
		balance -= capitalPortion
		const payment = capitalPortion + fees

		totalInterest += interest
		totalFees += fees
		totalPaid += payment
		cashflows.push(payment)

		schedule.push({
			month,
			totalBalance: Math.max(0, balance),
			interest,
			fees,
			payment,
			totalInterestPaid: totalInterest,
			totalFeesPaid: totalFees,
			totalPaid,
			rows: [
				{
					debtId: "consolidated",
					name: "Consolidation loan",
					opening,
					interest,
					fees,
					payment,
					principal: capitalPortion,
					closing: Math.max(0, balance),
				},
			],
		})
	}

	const instalment =
		//base + input.monthlyFee + (principal / 1000) * input.creditLifeRate
		base + input.monthlyFee + principal / 1000
	const netAdvance = settled - upfrontFee
	const effectiveApr = solveApr(netAdvance, cashflows)

	return {
		key: "consolidation",
		label: "Consolidation",
		months: month,
		totalInterest,
		totalFees,
		totalPaid,
		firstMonthPayment: instalment,
		schedule,
		milestones:
			month > 0 ?
				[{ debtId: "consolidated", name: "Consolidation loan", month }]
			:	[],
		payoffOrder: ["Consolidation loan"],
		incomplete: month >= MAX_MONTHS,
		instalment,
		settled,
		effectiveApr,
		upfrontFee,
	}
}

/** Effective annual cost of credit: IRR of the payment stream vs the net advance. */
export function solveApr(netAdvance: number, cashflows: number[]): number {
	if (netAdvance <= 0 || cashflows.length === 0) return 0
	const npv = (r: number) =>
		cashflows.reduce((s, cf, i) => s + cf / Math.pow(1 + r, i + 1), 0) -
		netAdvance

	let lo = 0
	let hi = 1 // 100% monthly
	if (npv(lo) < 0) return 0
	for (let i = 0; i < 200; i++) {
		const mid = (lo + hi) / 2
		if (npv(mid) > 0) lo = mid
		else hi = mid
	}
	const monthly = (lo + hi) / 2
	return (Math.pow(1 + monthly, 12) - 1) * 100
}

export type DebtWarning = {
	debtId: string
	level: "error" | "warn"
	message: string
}

export function validateDebts(debts: Debt[]): DebtWarning[] {
	const out: DebtWarning[] = []
	for (const d of debts) {
		if (d.balance <= 0) {
			out.push({
				debtId: d.id,
				level: "warn",
				message: `${d.name}: balance is zero — it will be ignored.`,
			})
			continue
		}
		const { interest, fees } = monthlyCharges(d)
		if (d.minPayment <= interest + fees) {
			out.push({
				debtId: d.id,
				level: "error",
				message: `${d.name}: the minimum of ${formatZAR(d.minPayment)} doesn't cover ${formatZAR(interest + fees)} of monthly interest and fees — this account never amortises.`,
			})
		}
		const cap = rateCapFor(d.type)
		if (d.rate > cap) {
			out.push({
				debtId: d.id,
				level: "warn",
				message: `${d.name}: ${d.rate.toFixed(1)}% is above the typical NCR cap of ${cap}% for a ${debtTypeLabel(d.type).toLowerCase()}. Worth querying.`,
			})
		}
	}
	return out
}

export function stressDebts(debts: Debt[], ratePoints = 2): Debt[] {
	return debts.map((d) => ({ ...d, rate: d.rate + ratePoints }))
}

export function formatZAR(n: number): string {
	return new Intl.NumberFormat("en-ZA", {
		style: "currency",
		currency: "ZAR",
		maximumFractionDigits: 0,
	}).format(Number.isFinite(n) ? n : 0)
}

export function formatZAR2(n: number): string {
	return new Intl.NumberFormat("en-ZA", {
		style: "currency",
		currency: "ZAR",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	}).format(Number.isFinite(n) ? n : 0)
}

export function formatMonths(m: number): string {
	if (m <= 0) return "0 months"
	const y = Math.floor(m / 12)
	const mm = m % 12
	if (y === 0) return `${mm} month${mm === 1 ? "" : "s"}`
	if (mm === 0) return `${y} year${y === 1 ? "" : "s"}`
	return `${y}y ${mm}m`
}

export function monthLabel(offset: number, from = new Date()): string {
	const d = new Date(from.getFullYear(), from.getMonth() + offset, 1)
	return d.toLocaleDateString("en-ZA", { month: "short", year: "numeric" })
}
