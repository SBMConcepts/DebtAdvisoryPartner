import { formatZAR, type Debt } from "@/lib/debt"
import { Field, Row } from "./ui-bits"
import "../../app/(public)/tools/tools.css"

type Props = {
	debts: Debt[]
	income: number
	expenses: number
	extra: number
	onIncome: (n: number) => void
	onExpenses: (n: number) => void
	onExtra: (n: number) => void
}

export function AffordabilityPanel({
	debts,
	income,
	expenses,
	extra,
	onIncome,
	onExpenses,
	onExtra,
}: Props) {
	const surplus = income - expenses
	const totalMin = debts.reduce((s, d) => s + d.minPayment, 0)
	const affordableExtra = Math.max(0, surplus - totalMin)
	const totalDebt = debts.reduce((s, d) => s + d.balance, 0)
	const dti = income > 0 ? ((totalMin + extra) / income) * 100 : 0
	const dtiBand =
		dti < 20 ?
			"Healthy" // Less than 20% of income goes to debt
		: dti < 36 ?
			"Manageable" // 20% - 35% of income goes to debt
		: dti < 50 ?
			"Stretched" // 36% - 49% of income goes to debt
		:	"Distressed" // 50% or more of income goes to debt

	return (
		<div className="affordability-panel__card">
			<h2 className="affordability-panel__title">Affordability</h2>
			<p className="affordability-panel__description">
				Enter your values below to assess your monthly cash-flow.
			</p>

			<div className="affordability-panel__fields">
				<Field label="Monthly Income" value={income} onChange={onIncome} />
				<Field
					label="Monthly Expenses (debt included)"
					value={expenses}
					onChange={onExpenses}
				/>
				<Field
					label="Additional payments to debts"
					value={extra}
					onChange={onExtra}
				/>
			</div>

			<div className="affordability-panel__card affordability-panel__card--secondary">
				<div>Summary</div>
				{/* Overview of your financial situation */}
				<Row k="Income" v={formatZAR(income)} />
				<Row k="Surplus after expenses" v={formatZAR(surplus)} />
				<Row k="Required for minimums" v={formatZAR(totalMin)} />
				<Row
					k="Avail funds for extra payments"
					v={formatZAR(affordableExtra)}
					highlight={affordableExtra >= extra}
				/>
				<Row
					k={`Debt-To-Income (${dtiBand})`}
					v={`${dti.toFixed(1)}%`}
					highlight={dti < 36}
				/>
				<Row k="Total owed" v={formatZAR(totalDebt)} />
			</div>

			{extra > affordableExtra && (
				//Add link to tips or guidance page for managing extra payments
				<div className="affordability-panel__card affordability-panel__card--warning">
					<strong>Heads up:</strong> your extra payment exceeds what this budget
					supports. Reduce it to stay sustainable.
				</div>
			)}
		</div>
	)
}
