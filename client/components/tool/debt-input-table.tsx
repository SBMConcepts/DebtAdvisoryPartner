import { Plus, Trash2, AlertTriangle, Info } from "lucide-react"
import {
	DEBT_TYPES,
	formatZAR,
	validateDebts,
	type Debt,
	type DebtType,
} from "@/lib/debt"
import "../../app/(public)/tools/tools.css"

type Props = {
	debts: Debt[]
	onChange: (debts: Debt[]) => void
}

function uid() {
	return Math.random().toString(36).slice(2, 9)
}

export function DebtInputTable({ debts, onChange }: Props) {
	const warnings = validateDebts(debts)
	const totalDebt = debts.reduce((s, d) => s + d.balance, 0)
	const totalMin = debts.reduce((s, d) => s + d.minPayment, 0)
	const totalFees = debts.reduce(
		(s, d) => s + d.monthlyFee + d.balance / 1000,
		0,
	)

	function update(id: string, patch: Partial<Debt>) {
		onChange(debts.map((d) => (d.id === id ? { ...d, ...patch } : d)))
	}

	return (
		<div className="debt-input-table__container">
			<div className="debt-input-table__toolbar">
				<div className="debt-input-table__header">
					<h2 className="debt-input-table__title">Debt input calculator</h2>
					<p className="debt-input-table__description">
						All amounts in ZAR. Rate is the annual nominal rate on your
						statement.
					</p>
				</div>
				<button
					onClick={() =>
						onChange([
							...debts,
							{
								id: uid(),
								name: `Debt ${debts.length + 1}`,
								type: "personal_loan",
								balance: 10000,
								rate: 18,
								minPayment: 500,
								monthlyFee: 69,
							},
						])
					}
					className="debt-input-table__add-btn">
					<Plus className="debt-input-table__add-icon" /> Add debt
				</button>
			</div>

			<div className="debt-input-table__body">
				<table className="debt-input-table__table">
					<thead className="debt-input-table__head">
						<tr className="debt-input-table__head-row">
							<th className="debt-input-table__head-cell">Account</th>
							<th className="debt-input-table__head-cell">Type</th>
							<th className="debt-input-table__head-cell">Balance (R)</th>
							<th className="debt-input-table__head-cell">Rate %</th>
							<th className="debt-input-table__head-cell">Min/mo</th>
							<th className="debt-input-table__head-cell"></th>
						</tr>
					</thead>
					<tbody className="debt-input-table__tbody">
						{debts.map((d) => (
							<tr key={d.id} className="debt-input-table__row">
								<td className="debt-input-table__cell">
									<input
										value={d.name}
										onChange={(e) => update(d.id, { name: e.target.value })}
										className="debt-input-table__input"
									/>
								</td>
								<td className="debt-input-table__cell">
									<select
										value={d.type}
										onChange={(e) =>
											update(d.id, { type: e.target.value as DebtType })
										}
										className="debt-input-table__input">
										{DEBT_TYPES.map((t) => (
											<option key={t.value} value={t.value}>
												{t.label}
											</option>
										))}
									</select>
								</td>
								<td className="debt-input-table__cell">
									<input
										type="number"
										value={d.balance}
										onChange={(e) =>
											update(d.id, { balance: Number(e.target.value) || 0 })
										}
										className="debt-input-table__input"
									/>
								</td>
								<td className="debt-input-table__cell">
									<input
										type="number"
										step="0.1"
										value={d.rate}
										onChange={(e) =>
											update(d.id, { rate: Number(e.target.value) || 0 })
										}
										className="debt-input-table__input"
									/>
								</td>
								<td className="debt-input-table__cell">
									<input
										type="number"
										value={d.minPayment}
										onChange={(e) =>
											update(d.id, { minPayment: Number(e.target.value) || 0 })
										}
										className="debt-input-table__input"
									/>
								</td>

								<td className="debt-input-table__cell debt-input-table__cell--right">
									<button
										onClick={() => onChange(debts.filter((x) => x.id !== d.id))}
										className="debt-input-table__remove-btn"
										aria-label={`Remove ${d.name}`}>
										<Trash2 className="debt-input-table__remove-icon" />
									</button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<div className="debt-input-table__summary">
				<span className="debt-input-table__summary-item">
					Total debt:{" "}
					<strong className="debt-input-table__summary-value">
						{formatZAR(totalDebt)}
					</strong>
				</span>
				<span className="debt-input-table__summary-item">
					Total minimums:{" "}
					<strong className="debt-input-table__summary-value">
						{formatZAR(totalMin)}/mo
					</strong>
				</span>
				<span className="debt-input-table__summary-item">
					Fees &amp; premiums:{" "}
					<strong className="debt-input-table__summary-value">
						{formatZAR(totalFees)}/mo
					</strong>
				</span>
			</div>

			{warnings.length > 0 && (
				<ul className="debt-input-table__warnings">
					{warnings.map((w, i) => (
						<li
							key={`${w.debtId}-${i}`}
							className={`debt-input-table__warning ${
								w.level === "error" ?
									"debt-input-table__warning--error"
								:	"debt-input-table__warning--info"
							}`}>
							{w.level === "error" ?
								<AlertTriangle className="debt-input-table__warning-icon debt-input-table__warning-icon--error" />
							:	<Info className="debt-input-table__warning-icon" />}
							<span>{w.message}</span>
						</li>
					))}
				</ul>
			)}
		</div>
	)
}
