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
		<div className="tool-section__card">
			<div className="flex items-center justify-between gap-3">
				<div className="tool-section__card-header">
					<h2 className="tool-section__card-title">Debt input calculator</h2>
					<p className="tool-section__card-description">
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
					className="tool-section__card-add-debt">
					<Plus className="tool-section__card-add-debt-icon" /> Add debt
				</button>
			</div>

			<div className="tool-section__card-body">
				<table className="tool-section__card-table">
					<thead className="tool-section__card-table-head">
						<tr className="tool-section__card-table-row">
							<th className="tool-section__card-table-cell">Account</th>
							<th className="tool-section__card-table-cell">Type</th>
							<th className="tool-section__card-table-cell">Balance</th>
							<th className="tool-section__card-table-cell">Rate %</th>
							<th className="tool-section__card-table-cell">Min/mo</th>
							<th className="pb-2"></th>
						</tr>
					</thead>
					<tbody className="tool-section__card-table-body">
						{debts.map((d) => (
							<tr key={d.id} className="tool-section__card-table-row">
								<td className="tool-section__card-table-cell">
									<input
										value={d.name}
										onChange={(e) => update(d.id, { name: e.target.value })}
										className="tool-section__card-table-body-input"
									/>
								</td>
								<td className="tool-section__card-table-cell">
									<select
										value={d.type}
										onChange={(e) =>
											update(d.id, { type: e.target.value as DebtType })
										}
										className="tool-section__card-table-body-input">
										{DEBT_TYPES.map((t) => (
											<option key={t.value} value={t.value}>
												{t.label}
											</option>
										))}
									</select>
								</td>
								<td className="tool-section__card-table-cell">
									<input
										type="number"
										value={d.balance}
										onChange={(e) =>
											update(d.id, { balance: Number(e.target.value) || 0 })
										}
										className="tool-section__card-table-body-input"
									/>
								</td>
								<td className="tool-section__card-table-cell">
									<input
										type="number"
										step="0.1"
										value={d.rate}
										onChange={(e) =>
											update(d.id, { rate: Number(e.target.value) || 0 })
										}
										className="tool-section__card-table-body-input"
									/>
								</td>
								<td className="tool-section__card-table-cell">
									<input
										type="number"
										value={d.minPayment}
										onChange={(e) =>
											update(d.id, { minPayment: Number(e.target.value) || 0 })
										}
										className="tool-section__card-table-body-input"
									/>
								</td>

								<td className="tool-section__card-table-cell text-right">
									<button
										onClick={() => onChange(debts.filter((x) => x.id !== d.id))}
										className="tool-section__card-table-body-btn-remove"
										aria-label={`Remove ${d.name}`}>
										<Trash2 className="tool-section__card-table-body-btn-remove-icon" />
									</button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<div className="tool-section__card-summary">
				<span className="tool-section__card-summary-item">
					Total debt:{" "}
					<strong className="tool-section__card-summary-item-value">
						{formatZAR(totalDebt)}
					</strong>
				</span>
				<span className="tool-section__card-summary-item">
					Total minimums:{" "}
					<strong className="tool-section__card-summary-item-value">
						{formatZAR(totalMin)}/mo
					</strong>
				</span>
				<span className="tool-section__card-summary-item">
					Fees &amp; premiums:{" "}
					<strong className="tool-section__card-summary-item-value">
						{formatZAR(totalFees)}/mo
					</strong>
				</span>
			</div>

			{warnings.length > 0 && (
				<ul className="mt-4 space-y-2">
					{warnings.map((w, i) => (
						<li
							key={`${w.debtId}-${i}`}
							className={`flex gap-2 rounded-md border p-3 text-xs ${
								w.level === "error" ?
									"border-destructive/40 bg-destructive/10 text-foreground"
								:	"border-warning/40 bg-warning/15 text-foreground"
							}`}>
							{w.level === "error" ?
								<AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
							:	<Info className="mt-0.5 h-4 w-4 shrink-0" />}
							<span>{w.message}</span>
						</li>
					))}
				</ul>
			)}
		</div>
	)
}
