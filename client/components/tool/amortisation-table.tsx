"use client"

import { Fragment, useState } from "react"
import { Download, ChevronDown } from "lucide-react"
import { formatZAR2, monthLabel, type StrategyResult } from "@/lib/debt"
import "../../app/(public)/tools/tools.css"

function toCsv(result: StrategyResult): string {
	const head = [
		"Month",
		"Date",
		"Account",
		"Opening",
		"Interest",
		"Fees",
		"Payment",
		"Principal",
		"Closing",
	]
	const lines = [head.join(",")]
	for (const snap of result.schedule) {
		for (const r of snap.rows) {
			lines.push(
				[
					snap.month,
					monthLabel(snap.month - 1),
					`"${r.name.replace(/"/g, '""')}"`,
					r.opening.toFixed(2),
					r.interest.toFixed(2),
					r.fees.toFixed(2),
					r.payment.toFixed(2),
					r.principal.toFixed(2),
					r.closing.toFixed(2),
				].join(","),
			)
		}
	}
	return lines.join("\n")
}

export function AmortisationTable({ result }: { result: StrategyResult }) {
	const [open, setOpen] = useState(false)
	const [year, setYear] = useState(0)

	const years = Math.max(1, Math.ceil(result.months / 12))
	const months = result.schedule.filter(
		(s) => s.month > year * 12 && s.month <= (year + 1) * 12,
	)

	function download() {
		const blob = new Blob([toCsv(result)], { type: "text/csv;charset=utf-8" })
		const url = URL.createObjectURL(blob)
		const a = document.createElement("a")
		a.href = url
		a.download = `${result.key}-amortisation.csv`
		a.click()
		URL.revokeObjectURL(url)
	}

	return (
		<div className="amortisation-table">
			<div className="amortisation-table__header">
				<div className="amortisation-table__header-content">
					<h2 className="amortisation-table__title">
						Month-by-month breakdown — {result.label}
					</h2>
					<p className="amortisation-table__description">
						Interest, fees and principal for every month until you&apos;re debt
						free.
					</p>
				</div>
				<div className="amortisation-table__actions">
					<button onClick={download} className="amortisation-table__download">
						<Download className="amortisation-table__download-icon" /> CSV
					</button>
					<button
						onClick={() => setOpen((o) => !o)}
						aria-expanded={open}
						className="amortisation-table__toggle">
						{open ? "Hide" : "Show"} schedule
						<ChevronDown
							className={`amortisation-table__toggle-icon ${open ? "amortisation-table__toggle-icon--open" : ""}`}
						/>
					</button>
				</div>
			</div>

			{open && (
				<div className="amortisation-table__content">
					{years > 1 && (
						<div className="amortisation-table__years">
							{Array.from({ length: years }, (_, y) => (
								<button
									key={y}
									onClick={() => setYear(y)}
									className={`amortisation-table__year-btn ${
										y === year ? "amortisation-table__year-btn--active" : ""
									}`}>
									Year {y + 1}
								</button>
							))}
						</div>
					)}

					<div className="amortisation-table__scroll">
						<table className="amortisation-table__table">
							<thead>
								<tr className="amortisation-table__head-row">
									<th className="amortisation-table__head-cell">Month</th>
									<th className="amortisation-table__head-cell">Account</th>
									<th className="amortisation-table__head-cell amortisation-table__head-cell--right">
										Opening
									</th>
									<th className="amortisation-table__head-cell amortisation-table__head-cell--right">
										Interest
									</th>
									<th className="amortisation-table__head-cell amortisation-table__head-cell--right">
										Fees
									</th>
									<th className="amortisation-table__head-cell amortisation-table__head-cell--right">
										Payment
									</th>
									<th className="amortisation-table__head-cell amortisation-table__head-cell--right">
										Principal
									</th>
									<th className="amortisation-table__head-cell amortisation-table__head-cell--right">
										Closing
									</th>
								</tr>
							</thead>
							<tbody>
								{months.map((snap) => (
									<Fragment key={snap.month}>
										{snap.rows
											.filter((r) => r.opening > 0.01 || r.payment > 0.01)
											.map((r, i) => (
												<tr
													key={`${snap.month}-${r.debtId}`}
													className={`amortisation-table__row ${i === 0 ? "amortisation-table__row--divider" : ""}`}>
													<td className="amortisation-table__cell amortisation-table__cell--muted">
														{i === 0 ?
															`${snap.month} · ${monthLabel(snap.month - 1)}`
														:	""}
													</td>
													<td className="amortisation-table__cell">{r.name}</td>
													<td className="amortisation-table__cell amortisation-table__cell--right">
														{formatZAR2(r.opening)}
													</td>
													<td className="amortisation-table__cell amortisation-table__cell--right amortisation-table__cell--destructive">
														{formatZAR2(r.interest)}
													</td>
													<td className="amortisation-table__cell amortisation-table__cell--right">
														{formatZAR2(r.fees)}
													</td>
													<td className="amortisation-table__cell amortisation-table__cell--right">
														{formatZAR2(r.payment)}
													</td>
													<td className="amortisation-table__cell amortisation-table__cell--right amortisation-table__cell--positive">
														{formatZAR2(r.principal)}
													</td>
													<td className="amortisation-table__cell amortisation-table__cell--right amortisation-table__cell--strong">
														{formatZAR2(r.closing)}
													</td>
												</tr>
											))}
										<tr className="amortisation-table__row amortisation-table__row--summary">
											<td className="amortisation-table__cell"></td>
											<td className="amortisation-table__cell">Month total</td>
											<td className="amortisation-table__cell"></td>
											<td className="amortisation-table__cell amortisation-table__cell--right">
												{formatZAR2(snap.interest)}
											</td>
											<td className="amortisation-table__cell amortisation-table__cell--right">
												{formatZAR2(snap.fees)}
											</td>
											<td className="amortisation-table__cell amortisation-table__cell--right">
												{formatZAR2(snap.payment)}
											</td>
											<td className="amortisation-table__cell"></td>
											<td className="amortisation-table__cell amortisation-table__cell--right">
												{formatZAR2(snap.totalBalance)}
											</td>
										</tr>
									</Fragment>
								))}
							</tbody>
						</table>
					</div>
				</div>
			)}
		</div>
	)
}
