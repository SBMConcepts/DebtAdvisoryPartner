import { formatZAR, type Debt } from "@/lib/debt"
import { Field, Row } from "./ui-bits"
import "../../app/(public)/tools/tools.css"

type Props = {
	debts: Debt[]
	income: number
	expenses: number
	extra: number
	stress: boolean
	onIncome: (n: number) => void
	onExpenses: (n: number) => void
	onExtra: (n: number) => void
	onStress: (b: boolean) => void
}

export function AffordabilityPanel({
	debts,
	income,
	expenses,
	extra,
	stress,
	onIncome,
	onExpenses,
	onExtra,
	onStress,
}: Props) {
	const effIncome = stress ? income * 0.9 : income
	const surplus = effIncome - expenses
	const totalMin = debts.reduce((s, d) => s + d.minPayment, 0)
	const affordableExtra = Math.max(0, surplus - totalMin)
	const totalDebt = debts.reduce((s, d) => s + d.balance, 0)
	const dti = effIncome > 0 ? ((totalMin + extra) / effIncome) * 100 : 0
	const dtiBand =
		dti < 20 ? "Healthy"
		: dti < 36 ? "Manageable"
		: dti < 50 ? "Stretched"
		: "Distressed"

	return (
		<div className="tool-section__affordability-sidebar-card">
			<h2 className="tool-section__affordability-sidebar-card-title">
				Affordability
			</h2>
			<p className="tool-section__affordability-sidebar-card-description">
				Monthly cash-flow check.
			</p>

			<div className="field-content">
				<Field label="Monthly take-home" value={income} onChange={onIncome} />
				<Field
					label="Monthly essential expenses"
					value={expenses}
					onChange={onExpenses}
				/>
				<Field
					label="Extra payment to debts"
					value={extra}
					onChange={onExtra}
				/>
			</div>

			<div className="tool-section__affordability-sidebar-card tool-section__affordability-sidebar-card--primary">
				<div className="tool-section__affordability-sidebar-card-stress">
					<input
						type="checkbox"
						checked={stress}
						onChange={(e) => onStress(e.target.checked)}
						className="tool-section__affordability-sidebar-card-stress-checkbox"
					/>
					<h6 className="tool-section__affordability-sidebar-card-title">
						Stress test
					</h6>
				</div>

				<div className="tool-section__affordability-sidebar-card-stress-text">
					<p className="tool-section__affordability-sidebar-card-description">
						Rates +2 percentage points, take-home −10%. Tests whether the plan
						survives a rate hike or a lean month.
					</p>
				</div>
			</div>

			<div className="tool-section__affordability-sidebar-card tool-section__affordability-sidebar-card--secondary">
				<Row
					k={stress ? "Stressed take-home" : "Take-home"}
					v={formatZAR(effIncome)}
				/>
				<Row k="Surplus after expenses" v={formatZAR(surplus)} />
				<Row k="Required for minimums" v={formatZAR(totalMin)} />
				<Row
					k="Affordable extra"
					v={formatZAR(affordableExtra)}
					highlight={affordableExtra >= extra}
				/>
				<Row
					k={`Debt-to-income (${dtiBand})`}
					v={`${dti.toFixed(1)}%`}
					highlight={dti < 36}
				/>
				<Row k="Total owed" v={formatZAR(totalDebt)} />
			</div>

			{extra > affordableExtra && (
				<div className="tool-section__affordability-sidebar-card tool-section__affordability-sidebar-card--warning">
					<strong>Heads up:</strong> your extra payment exceeds what this budget
					supports
					{stress ? " under stress" : ""}. Reduce it to stay sustainable.
				</div>
			)}
		</div>
	)
}
