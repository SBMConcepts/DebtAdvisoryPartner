"use client"

import React from "react"

type SensitivityProps = {
	strategyName: string
	options: number[]
	selectedTarget: number | null
	onTargetChange: (val: number) => void
	result: {
		success: boolean
		monthlyPayment: number | null
		message: string
	} | null
	totalCurrentPayments: number
}

export function SensitivityAnalysisCard({
	strategyName,
	options,
	selectedTarget,
	onTargetChange,
	result,
	totalCurrentPayments,
}: SensitivityProps) {
	const currentSelection = selectedTarget ?? options[0] ?? 0

	return (
		<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
			<h3 className="font-semibold text-sm mb-4 text-foreground">
				{strategyName} Sensitivity
			</h3>

			{options.length === 0 ?
				<p className="text-xs text-muted-foreground">
					Repayment metrics unavailable under current limits.
				</p>
			:	<div className="space-y-4">
					<div>
						<label className="text-xs text-muted-foreground block mb-1">
							Target Months to Debt-Free
						</label>
						<select
							value={currentSelection}
							onChange={(e) => onTargetChange(Number(e.target.value))}
							className="w-full text-sm rounded-lg border border-input bg-background p-2 font-medium focus:outline-none">
							{options.map((o) => (
								<option key={o} value={o}>
									{o} Months
								</option>
							))}
						</select>
					</div>

					{result?.success ?
						<div className="grid grid-cols-2 gap-3 pt-2 text-xs border-t border-border">
							<div>
								<span className="text-muted-foreground block">
									Required Payment:
								</span>
								<span className="font-semibold text-sm block text-foreground">
									R{" "}
									{(result.monthlyPayment ?? 0).toLocaleString("en-ZA", {
										maximumFractionDigits: 2,
									})}
								</span>
							</div>
							<div>
								<span className="text-muted-foreground block">
									Budget Premium Increase:
								</span>
								<span className="font-semibold text-sm block text-emerald-600">
									+ R{" "}
									{(
										(result.monthlyPayment ?? 0) - totalCurrentPayments
									).toLocaleString("en-ZA", { maximumFractionDigits: 2 })}
								</span>
							</div>
						</div>
					:	<div className="p-2 bg-destructive/10 rounded text-xs text-destructive mt-2">
							{result?.message || "Calculation pending validation bounds."}
						</div>
					}
				</div>
			}
		</div>
	)
}
