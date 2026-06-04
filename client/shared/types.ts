export type Debt = {
	id: string
	name: string
	balance: number
	rate: number // Annual percentage (e.g., 22 for 22%)
	currentPayment: number
	debtType?: string
	monthsOverdue?: number
}

export type Strategy = "avalanche" | "snowball"

export type Snapshot = {
	month: number
	totalBalance: number
	balances: Record<string, number>
}

export type SimulationResult = {
	success: boolean
	message: string
	months: number | null
	totalInterest: number | null
	history: Snapshot[] | null
}

export type OptimizationResult = {
	success: boolean
	monthlyPayment: number
	months: number | null
	totalInterest: number | null
	message: string
}
