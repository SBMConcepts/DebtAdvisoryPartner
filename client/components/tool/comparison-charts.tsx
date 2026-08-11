import { useState } from "react"
import {
	Area,
	AreaChart,
	CartesianGrid,
	Legend,
	Line,
	LineChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts"
import {
	formatZAR,
	type Debt,
	type StrategyKey,
	type StrategyResult,
} from "@/lib/debt"
import { STRATEGY_COLORS } from "./strategy-cards"
import "../../app/(public)/tools/tools.css"

const GRID = "oklch(0.92 0.01 250)"
const AXIS = "oklch(0.50 0.025 250)"

const TOOLTIP_STYLE = {
	borderRadius: 8,
	border: `1px solid ${GRID}`,
	fontSize: 12,
} as const

type View = "balance" | "interest" | "composition"

const SERIES_COLORS = [
	"oklch(0.32 0.07 250)",
	"oklch(0.55 0.13 220)",
	"oklch(0.62 0.14 55)",
	"oklch(0.60 0.12 160)",
	"oklch(0.50 0.14 320)",
	"oklch(0.45 0.10 30)",
]

type Props = {
	results: StrategyResult[]
	selected: StrategyKey
	debts: Debt[]
}

export function ComparisonCharts({ results, selected, debts }: Props) {
	const [view, setView] = useState<View>("balance")
	const maxLen = Math.max(...results.map((r) => r.schedule.length), 1)
	const selectedResult = results.find((r) => r.key === selected)!

	const seriesData = Array.from({ length: maxLen }, (_, i) => {
		const row: Record<string, number> = { month: i + 1 }
		for (const r of results) {
			const snap = r.schedule[i]
			row[r.label] =
				view === "interest" ?
					(snap?.totalInterestPaid ?? r.totalInterest)
				:	(snap?.totalBalance ?? 0)
		}
		return row
	})

	const compositionData = selectedResult.schedule.map((snap) => {
		const row: Record<string, number> = { month: snap.month }
		for (const r of snap.rows) row[r.name] = Math.max(0, r.closing)
		return row
	})
	const compositionKeys =
		selected === "consolidation" ?
			["Consolidation loan"]
		:	debts.map((d) => d.name)

	return (
		<div className="tool-section__consolidation">
			<div className="flex items-center justify-between">
				<div className="tool-section__consolidation-header">
					<h2 className="tool-section__consolidation-title">
						Strategy comparison
					</h2>
					<p className="tool-section__consolidation-description">
						{view === "balance" &&
							"Outstanding balance over time, all three strategies."}
						{view === "interest" &&
							"Cumulative interest paid — where the real cost difference shows."}
						{view === "composition" &&
							`Account-by-account balances under ${selectedResult.label}.`}
					</p>
				</div>
				<div className="flex rounded-md border border-border p-0.5 text-xs">
					{(
						[
							["balance", "Balance"],
							["interest", "Interest"],
							["composition", "By account"],
						] as [View, string][]
					).map(([k, label]) => (
						<button
							key={k}
							onClick={() => setView(k)}
							className={`rounded px-2.5 py-1 font-medium transition ${
								view === k ?
									"bg-primary text-primary-foreground"
								:	"text-muted-foreground hover:bg-secondary"
							}`}>
							{label}
						</button>
					))}
				</div>
			</div>

			<div className="tool-section__chart">
				<ResponsiveContainer>
					{view === "composition" ?
						<AreaChart
							data={compositionData}
							margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
							<CartesianGrid strokeDasharray="3 3" stroke={GRID} />
							<XAxis dataKey="month" tick={{ fontSize: 11, fill: AXIS }} />
							<YAxis
								tick={{ fontSize: 11, fill: AXIS }}
								tickFormatter={(v) => `R${Math.round(v / 1000)}k`}
								width={56}
							/>
							<Tooltip
								formatter={(v) =>
									formatZAR(typeof v === "number" ? Number(v) : 0)
								}
								labelFormatter={(l) => `Month ${l}`}
								contentStyle={TOOLTIP_STYLE}
							/>
							<Legend wrapperStyle={{ fontSize: 12 }} />
							{compositionKeys.map((name, i) => (
								<Area
									key={name}
									type="monotone"
									dataKey={name}
									stackId="1"
									stroke={SERIES_COLORS[i % SERIES_COLORS.length]}
									fill={SERIES_COLORS[i % SERIES_COLORS.length]}
									fillOpacity={0.25}
								/>
							))}
						</AreaChart>
					:	<LineChart
							data={seriesData}
							margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
							<CartesianGrid strokeDasharray="3 3" stroke={GRID} />
							<XAxis
								dataKey="month"
								tick={{ fontSize: 11, fill: AXIS }}
								label={{
									value: "Months",
									position: "insideBottom",
									offset: -4,
									fill: AXIS,
									fontSize: 11,
								}}
							/>
							<YAxis
								tick={{ fontSize: 11, fill: AXIS }}
								tickFormatter={(v) => `R${Math.round(v / 1000)}k`}
								width={56}
							/>
							<Tooltip
								formatter={(v) =>
									formatZAR(typeof v === "number" ? Number(v) : 0)
								}
								labelFormatter={(l) => `Month ${l}`}
								contentStyle={TOOLTIP_STYLE}
							/>
							<Legend wrapperStyle={{ fontSize: 12 }} />
							{results.map((r) => (
								<Line
									key={r.key}
									type="monotone"
									dataKey={r.label}
									stroke={STRATEGY_COLORS[r.key]}
									strokeWidth={r.key === selected ? 3 : 1.75}
									strokeOpacity={r.key === selected ? 1 : 0.55}
									dot={false}
								/>
							))}
						</LineChart>
					}
				</ResponsiveContainer>
			</div>
		</div>
	)
}
