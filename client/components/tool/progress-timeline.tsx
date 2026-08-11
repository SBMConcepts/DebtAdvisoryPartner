import { CheckCircle2, Flag } from "lucide-react"
import {
	formatMonths,
	formatZAR,
	monthLabel,
	type StrategyResult,
} from "@/lib/debt"
import "../../app/(public)/tools/tools.css"

type Props = { result: StrategyResult; comparison: StrategyResult }

export function ProgressTimeline({ result, comparison }: Props) {
	const total = Math.max(result.months, 1)
	const startBalance =
		result.schedule[0] ?
			result.schedule[0].totalBalance +
			result.schedule[0].payment -
			result.schedule[0].interest -
			result.schedule[0].fees
		:	0

	return (
		<div className="tool-section__progress-timeline">
			<div className="tool-section__progress-timeline-header">
				<h2 className="tool-section__progress-timeline-header-title">
					Debt-free progress timeline
				</h2>
				<p className="tool-section__progress-timeline-description">
					{result.label} · debt-free in {formatMonths(result.months)} (
					{monthLabel(result.months)})
				</p>
			</div>

			<div className="tool-section__progress-timeline-bar">
				<div className="tool-section__progress-timeline-bar-bg">
					<div
						className="tool-section__progress-timeline-bar-fill"
						style={{ width: "100%" }}
					/>
					{result.milestones.map((m) => (
						<span
							key={m.debtId}
							className="tool-section__progress-timeline-bar-milestone-marker"
							style={{ left: `${(m.month / total) * 100}%` }}
							title={`${m.name} — month ${m.month}`}
						/>
					))}
				</div>
				<div className="tool-section__progress-timeline-bar-labels">
					<span className="tool-section__progress-timeline-bar-label">
						{monthLabel(0)}
					</span>
					<span className="tool-section__progress-timeline-bar-label">
						{monthLabel(result.months)}
					</span>
				</div>
			</div>

			<ol className="tool-section__progress-timeline-milestones">
				{result.milestones.map((m, i) => {
					const snap = result.schedule[m.month - 1]
					const freed = result.schedule[m.month - 1]?.rows.find(
						(r) => r.debtId === m.debtId,
					)
					return (
						<li
							key={m.debtId}
							className="tool-section__progress-timeline-milestone">
							<CheckCircle2 className="tool-section__progress-timeline-milestone-icon" />
							<div className="tool-section__progress-timeline-milestone-content">
								<p className="tool-section__progress-timeline-milestone-title">
									{i + 1}. {m.name} settled
								</p>
								<p className="tool-section__progress-timeline-milestone-description">
									Month {m.month} · {monthLabel(m.month)} · interest paid to
									date {formatZAR(snap?.totalInterestPaid ?? 0)}
									{freed && i < result.milestones.length - 1 ?
										` · frees up ${formatZAR(freed.payment)}/mo for the next target`
									:	""}
								</p>
							</div>
						</li>
					)
				})}
				<li className="tool-section__progress-timeline-milestone">
					<Flag className="tool-section__progress-timeline-milestone-icon" />
					<div className="tool-section__progress-timeline-milestone-content">
						<p className="tool-section__progress-timeline-milestone-title">
							Debt free — {monthLabel(result.months)}
						</p>
						<p className="tool-section__progress-timeline-milestone-description">
							{formatZAR(startBalance)} cleared over{" "}
							{formatMonths(result.months)} at a total cost of{" "}
							{formatZAR(result.totalPaid)}
							{comparison.key !== result.key && (
								<>
									{" "}
									·{" "}
									{result.totalPaid <= comparison.totalPaid ?
										`${formatZAR(comparison.totalPaid - result.totalPaid)} less than ${comparison.label}`
									:	`${formatZAR(result.totalPaid - comparison.totalPaid)} more than ${comparison.label}`
									}
								</>
							)}
						</p>
					</div>
				</li>
			</ol>
		</div>
	)
}
