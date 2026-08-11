import { Info } from "lucide-react"
import {
	formatMonths,
	formatZAR,
	type ConsolidationInput,
	type StrategyResult,
} from "@/lib/debt"
import { Field, Stat } from "./ui-bits"
import "../../app/(public)/tools/tools.css"

type ConsolidationResult = StrategyResult & {
	instalment: number
	settled: number
	effectiveApr: number
	upfrontFee: number
}

type Props = {
	input: ConsolidationInput
	onChange: (patch: Partial<ConsolidationInput>) => void
	consolidation: ConsolidationResult
	best: StrategyResult // cheapest self-managed strategy
	currentMonthly: number
	weightedAvgRate: number
}

export function ConsolidationEstimator({
	input,
	onChange,
	consolidation,
	best,
	currentMonthly,
	weightedAvgRate,
}: Props) {
	const cheaperMonthly = consolidation.instalment < currentMonthly
	const cheaperTotal = consolidation.totalPaid < best.totalPaid
	const totalDelta = consolidation.totalPaid - best.totalPaid

	// Crossover: first month where the consolidation route has paid out more in total.
	let breakEven: number | null = null
	const len = Math.max(consolidation.schedule.length, best.schedule.length)
	for (let i = 0; i < len; i++) {
		const c = consolidation.schedule[i]?.totalPaid ?? consolidation.totalPaid
		const b = best.schedule[i]?.totalPaid ?? best.totalPaid
		if (c > b) {
			breakEven = i + 1
			break
		}
	}

	const verdict =
		cheaperTotal ?
			{
				tone: "border-success/40 bg-success/10",
				title: `Consolidation is cheaper overall — saving ${formatZAR(Math.abs(totalDelta))}`,
				body: `You'd repay ${formatZAR(consolidation.totalPaid)} versus ${formatZAR(best.totalPaid)} on ${best.label}, and clear the debt in ${formatMonths(consolidation.months)}.`,
			}
		: cheaperMonthly ?
			{
				tone: "border-warning/40 bg-warning/15",
				title: `Lower monthly, but ${formatZAR(totalDelta)} more in total`,
				body: `The instalment drops by ${formatZAR(currentMonthly - consolidation.instalment)}/mo, but the longer term and fees add cost. ${breakEven ? `The consolidation route becomes more expensive from month ${breakEven}.` : ""}`,
			}
		:	{
				tone: "border-destructive/40 bg-destructive/10",
				title: "Worse on both monthly payment and total cost",
				body: `${best.label} beats this offer by ${formatZAR(Math.abs(totalDelta))} in total and costs ${formatZAR(consolidation.instalment - currentMonthly)}/mo less per month. Negotiate a lower rate or shorter term.`,
			}

	return (
		<div className="tool-section__consolidation">
			<div className="tool-section__consolidation-header">
				<h2 className="tool-section__consolidation-title">
					Consolidation estimator
				</h2>
				<p className="tool-section__consolidation-description">
					Model one loan of {formatZAR(consolidation.settled)} settling every
					account above, including fees.
				</p>
			</div>

			<div className="tool-section__consolidation-content">
				<Field
					label="New loan rate (% p.a.)"
					value={input.rate}
					step="0.1"
					onChange={(rate) => onChange({ rate })}
				/>
				<Field
					label="Term (months)"
					value={input.termMonths}
					onChange={(t) => onChange({ termMonths: Math.max(6, t) })}
				/>
				<Field
					label="Initiation fee"
					value={input.initiationFee}
					onChange={(initiationFee) => onChange({ initiationFee })}
				/>
			</div>
			<div className="tool-section__consolidation-estimator-fee">
				<input
					type="checkbox"
					checked={input.capitaliseFee}
					onChange={(e) => onChange({ capitaliseFee: e.target.checked })}
					className="tool-section__consolidation-estimator-fee-input"
				/>
				<label className="tool-section__consolidation-estimator-fee-label">
					Capitalise the initiation fee into the loan (otherwise paid upfront)
				</label>
			</div>

			<div className="tool-section__consolidation-estimator-summary ">
				<Stat
					label="Monthly instalment"
					value={formatZAR(consolidation.instalment)}
					hint="Capital + interest + fees"
				/>
				<Stat
					label="Effective annual cost"
					value={`${consolidation.effectiveApr.toFixed(2)}%`}
					hint="All fees included"
				/>
				<Stat
					label="Total cost of credit"
					value={formatZAR(consolidation.totalPaid - consolidation.settled)}
				/>
			</div>
			<div className="tool-section__consolidation-estimator-summary">
				<Stat
					label="Total interest"
					value={formatZAR(consolidation.totalInterest)}
				/>
				<Stat label="Total fees" value={formatZAR(consolidation.totalFees)} />
				<Stat
					label="Current weighted avg rate"
					value={`${weightedAvgRate.toFixed(1)}%`}
				/>
			</div>

			<div
				className={`tool-section__consolidation-estimator-verdict  ${verdict.tone}`}>
				<p className="tool-section__consolidation-estimator-verdict-title ">
					{verdict.title}
				</p>
				<p className="tool-section__consolidation-estimator-verdict-body ">
					{verdict.body}
				</p>
			</div>

			<div className=" tool-section__consolidation-note">
				<Info className="tool-section__consolidation-note-icon" />
				<p>
					Consolidation only helps if the effective rate beats your weighted
					average and you don&apos;t re-use the accounts you settle. Compare{" "}
					<strong>total repaid</strong>, not the instalment.
				</p>
			</div>
		</div>
	)
}
