"use client"

import { useMemo, useState } from "react"
import {
	Plus,
	Trash2,
	TrendingDown,
	Snowflake,
	Layers,
	Info,
} from "lucide-react"
import { consolidationEstimate, simulate, type Debt } from "@/lib/debt"
import { PayoffChart } from "@/components/payoff-chart"

const sample: Debt[] = [
	{
		id: "1",
		name: "Credit Card",
		balance: 35000,
		rate: 22.5,
		minPayment: 1200,
	},
	{
		id: "2",
		name: "Personal Loan",
		balance: 80000,
		rate: 18,
		minPayment: 2400,
	},
	{ id: "3", name: "Store Account", balance: 8500, rate: 27, minPayment: 450 },
]

function uid() {
	return Math.random().toString(36).slice(2, 9)
}

export default function ToolPage() {
	const [debts, setDebts] = useState<Debt[]>(sample)
	const [income, setIncome] = useState<number>(28000)
	const [expenses, setExpenses] = useState<number>(20000)
	const [extra, setExtra] = useState<number>(2000)
	const [consolidationRate, setConsolidationRate] = useState<number>(15)
	const [consolidationTerm, setConsolidationTerm] = useState<number>(60)

	const surplus = income - expenses
	const totalMin = debts.reduce((s, d) => s + d.minPayment, 0)
	const affordableExtra = Math.max(0, surplus - totalMin)

	const avalanche = useMemo(
		() => simulate(debts, extra, "avalanche"),
		[debts, extra],
	)
	const snowball = useMemo(
		() => simulate(debts, extra, "snowball"),
		[debts, extra],
	)
	const consolidation = useMemo(
		() => consolidationEstimate(debts, consolidationRate, consolidationTerm),
		[debts, consolidationRate, consolidationTerm],
	)

	function update(id: string, patch: Partial<Debt>) {
		setDebts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)))
	}

	function remove(id: string) {
		setDebts((prev) => prev.filter((d) => d.id !== id))
	}

	function add() {
		setDebts((prev) => [
			...prev,
			{
				id: uid(),
				name: `Debt ${prev.length + 1}`,
				balance: 10000,
				rate: 18,
				minPayment: 500,
			},
		])
	}

	return (
		<div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
			<div className="mb-8">
				<h1 className="text-3xl font-bold tracking-tight text-foreground">
					Debt Payoff Planner
				</h1>
				<p className="mt-2 text-muted-foreground">
					Enter your debts below to compare avalanche, snowball, and
					consolidation strategies.
				</p>
			</div>

			<div className="grid gap-8 lg:grid-cols-3">
				<div className="lg:col-span-1 space-y-6">
					{/* DEBT INPUT SECTION */}
					<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
						<div className="flex items-center justify-between mb-4">
							<h2 className="font-semibold text-foreground">Your Debts</h2>
							<button
								onClick={add}
								className="inline-flex items-center gap-1 text-sm text-brand hover:underline">
								<Plus className="h-4 w-4" /> Add Debt
							</button>
						</div>
						<div className="space-y-4">
							{debts.map((d) => (
								<div
									key={d.id}
									className="relative rounded-md border border-border p-4">
									<button
										onClick={() => remove(d.id)}
										className="absolute right-2 top-2 text-muted-foreground hover:text-destructive">
										<Trash2 className="h-4 w-4" />
									</button>
									<input
										className="mb-2 w-full bg-transparent font-medium outline-none"
										value={d.name}
										onChange={(e) => update(d.id, { name: e.target.value })}
									/>
									<div className="grid grid-cols-2 gap-2 text-sm">
										<div>
											<label className="text-xs text-muted-foreground">
												Balance (R)
											</label>
											<input
												type="number"
												className="w-full rounded bg-secondary p-1"
												value={d.balance}
												onChange={(e) =>
													update(d.id, { balance: Number(e.target.value) })
												}
											/>
										</div>
										<div>
											<label className="text-xs text-muted-foreground">
												Rate (%)
											</label>
											<input
												type="number"
												className="w-full rounded bg-secondary p-1"
												value={d.rate}
												onChange={(e) =>
													update(d.id, { rate: Number(e.target.value) })
												}
											/>
										</div>
										<div className="col-span-2">
											<label className="text-xs text-muted-foreground">
												Min Payment (R)
											</label>
											<input
												type="number"
												className="w-full rounded bg-secondary p-1"
												value={d.minPayment}
												onChange={(e) =>
													update(d.id, { minPayment: Number(e.target.value) })
												}
											/>
										</div>
									</div>
								</div>
							))}
						</div>
					</div>

					{/* EXTRA PAYMENT SECTION */}
					<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
						<h2 className="font-semibold text-foreground mb-4">
							Extra Payment
						</h2>
						<label className="text-xs text-muted-foreground">
							Extra Monthly Contribution (R)
						</label>
						<input
							type="number"
							className="mt-1 w-full rounded bg-secondary p-2"
							value={extra}
							onChange={(e) => setExtra(Number(e.target.value))}
						/>
					</div>
				</div>

				{/* RESULTS SECTION */}
				<div className="lg:col-span-2 space-y-8">
					<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
						<h2 className="font-semibold text-foreground mb-6">
							Payoff Projection
						</h2>
						<PayoffChart avalanche={avalanche} snowball={snowball} />
					</div>
				</div>
			</div>
		</div>
	)
}
