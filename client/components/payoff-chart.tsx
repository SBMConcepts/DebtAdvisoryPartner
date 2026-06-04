/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import {
	LineChart,
	Line,
	AreaChart,
	Area,
	BarChart,
	Bar,
	Cell,
	XAxis,
	YAxis,
	Tooltip,
	ResponsiveContainer,
	CartesianGrid,
	Legend,
} from "recharts"
import type { SimulationResult, Debt } from "@/shared/index"
import { formatZAR } from "@/lib/debt"

// A set of accessible brand-aligned colors for the stacked charts
const CHART_COLORS = [
	"oklch(0.488 0.243 264.376)", // Brand Primary
	"oklch(0.70 0.15 45)", // Accent Orange/Warm
	"oklch(0.60 0.118 184.704)", // Teal/Cyan
	"oklch(0.398 0.07 227.392)", // Deep Blue
	"oklch(0.828 0.189 84.429)", // Yellow/Gold
]

type CompareProps = {
	avalanche: SimulationResult
	snowball: SimulationResult
	consolidation?: SimulationResult
	consolidationLabel?: string
}

// Helper to prevent the X-axis from cluttering if the target months are very high
function getResponsiveTicks(maxLen: number) {
	if (maxLen <= 24) return Array.from({ length: maxLen }, (_, i) => i + 1)
	const step = Math.ceil(maxLen / 12)
	const ticks = []
	for (let i = step; i <= maxLen; i += step) ticks.push(i)
	if (ticks[ticks.length - 1] !== maxLen) ticks.push(maxLen)
	return ticks
}

const getBalanceSum = (snapshot: any) => {
	if (!snapshot) return null
	if (typeof snapshot.totalBalance === "number") return snapshot.totalBalance
	if (snapshot.balances)
		return Object.values(snapshot.balances).reduce(
			(acc: number, val: any) => acc + (val as number),
			0,
		)
	return null
}

// 1. The Burndown Comparison (Line Chart)
export function ComparisonChart({
	avalanche,
	snowball,
	consolidation,
	consolidationLabel = "Consolidation",
}: CompareProps) {
	const avalancheHistory = avalanche.history ?? []
	const snowballHistory = snowball.history ?? []
	const consolidationHistory = consolidation?.history ?? []
	const maxLen = Math.max(
		avalancheHistory.length,
		snowballHistory.length,
		consolidationHistory.length,
	)

	const ticks = getResponsiveTicks(maxLen)

	const data = Array.from({ length: maxLen }, (_, i) => ({
		month: i + 1,
		Avalanche: getBalanceSum(avalancheHistory[i]),
		Snowball: getBalanceSum(snowballHistory[i]),
		...(consolidationHistory.length > 0 ?
			{ [consolidationLabel]: getBalanceSum(consolidationHistory[i]) }
		:	{}),
	}))

	return (
		<div className="space-y-4">
			<ResponsiveContainer width="100%" height={320}>
				<LineChart
					data={data}
					margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
					<CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 250)" />
					<XAxis
						dataKey="month"
						domain={[1, maxLen || 12]}
						ticks={ticks}
						tick={{ fontSize: 11 }}
						label={{
							value: "Month",
							position: "insideBottom",
							offset: -2,
							fontSize: 11,
						}}
					/>
					<YAxis
						tick={{ fontSize: 11 }}
						tickFormatter={(v) => `R${Math.round(v / 1000)}k`}
						width={56}
					/>
					<Tooltip
						labelFormatter={(l) => `Month ${l}`}
						formatter={(v: any, name: any) => [
							typeof v === "number" ? formatZAR(v) : String(v ?? ""),
							name,
						]}
						contentStyle={{ borderRadius: 8, fontSize: 12 }}
					/>
					<Legend wrapperStyle={{ fontSize: 12 }} />

					{/* Avalanche Line (Solid) */}
					<Line
						type="monotone"
						dataKey="Avalanche"
						stroke={CHART_COLORS[0]}
						strokeWidth={3}
						dot={false}
						connectNulls={false}
					/>

					{/* Snowball Line (Dashed for visual distinction) */}
					<Line
						type="monotone"
						dataKey="Snowball"
						stroke={CHART_COLORS[1]}
						strokeWidth={2}
						strokeDasharray="4 4"
						dot={false}
						connectNulls={false}
					/>

					{/* Consolidation Line (Dotted) */}
					{consolidationHistory.length > 0 && (
						<Line
							type="monotone"
							dataKey={consolidationLabel}
							stroke={CHART_COLORS[2]}
							strokeWidth={2}
							dot={false}
							strokeDasharray="2 2"
							connectNulls={false}
						/>
					)}
				</LineChart>
			</ResponsiveContainer>
			<p className="text-sm text-muted-foreground p-3 bg-secondary rounded-md">
				<strong>Strategy Comparison:</strong> This chart plots your total
				remaining balance over time[cite: 8]. The <strong>Avalanche</strong>{" "}
				method focuses on mathematical efficiency, while the{" "}
				<strong>Snowball</strong> method focuses on behavioral momentum[cite:
				8].
			</p>
		</div>
	)
}

// 2. The Debt Elimination Stack (Stacked Area Chart)
export function StackedBreakdownChart({
	result,
	debts,
	strategy = "avalanche",
}: {
	result: SimulationResult
	debts: Debt[]
	strategy?: "avalanche" | "snowball" | "comparison"
}) {
	if (!result.history) return null

	const maxMonths = result.history.length || 1
	const ticks = getResponsiveTicks(maxMonths)

	const data = result.history.map((snapshot) => ({
		month: snapshot.month,
		...snapshot.balances,
	}))

	return (
		<div className="space-y-4">
			<ResponsiveContainer width="100%" height={320}>
				<AreaChart
					data={data}
					margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
					<CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 250)" />
					<XAxis
						dataKey="month"
						domain={[1, maxMonths]}
						ticks={ticks}
						tick={{ fontSize: 11 }}
						label={{
							value: "Month",
							position: "insideBottom",
							offset: -2,
							fontSize: 11,
						}}
					/>
					<YAxis
						tick={{ fontSize: 11 }}
						tickFormatter={(v) => `R${Math.round(v / 1000)}k`}
						width={56}
					/>
					<Tooltip
						labelFormatter={(l) => `Month ${l} of ${maxMonths}`}
						formatter={(v: any, name: any) => [
							typeof v === "number" ? formatZAR(v) : String(v ?? ""),
							name,
						]}
						contentStyle={{ borderRadius: 8, fontSize: 12 }}
					/>
					<Legend wrapperStyle={{ fontSize: 12 }} />
					{debts.map((debt, index) => (
						<Area
							key={debt.id}
							type="monotone"
							dataKey={debt.name}
							stackId="1"
							stroke={CHART_COLORS[index % CHART_COLORS.length]}
							fill={CHART_COLORS[index % CHART_COLORS.length]}
							fillOpacity={0.7}
						/>
					))}
				</AreaChart>
			</ResponsiveContainer>
			<p className="text-sm text-muted-foreground p-3 bg-secondary rounded-md">
				{strategy === "avalanche" && (
					<span>
						<strong>Avalanche Method:</strong> This strategy minimizes total
						interest paid by aggressively targeting debts with the highest
						interest rates first[cite: 8].
					</span>
				)}
				{strategy === "snowball" && (
					<span>
						<strong>Snowball Method:</strong> This strategy builds psychological
						momentum by aggressively targeting debts with the smallest overall
						balances first[cite: 8].
					</span>
				)}
				{strategy === "comparison" && (
					<span>
						This breakdown shows how each specific debt balance decreases over
						time until you are entirely debt-free[cite: 8].
					</span>
				)}
			</p>
		</div>
	)
}

// 3. The Cost of Debt Summary (Bar Chart)
export function CostSummaryChart({
	avalanche,
	snowball,
	consolidation,
	consolidationLabel = "Consolidation",
}: CompareProps) {
	const data = [
		{
			name: `Avalanche (${avalanche.months ?? 0} mo)`,
			"Total Interest": Math.round(avalanche.totalInterest ?? 0),
		},
		{
			name: `Snowball (${snowball.months ?? 0} mo)`,
			"Total Interest": Math.round(snowball.totalInterest ?? 0),
		},
		...(consolidation?.success ?
			[
				{
					name: `${consolidationLabel} (${consolidation.months ?? 0} mo)`,
					"Total Interest": Math.round(consolidation.totalInterest ?? 0),
				},
			]
		:	[]),
	]

	const barColors = [CHART_COLORS[0], CHART_COLORS[1], CHART_COLORS[2]]

	return (
		<div className="space-y-6">
			<ResponsiveContainer width="100%" height={320}>
				<BarChart
					data={data}
					margin={{ top: 16, right: 16, left: 0, bottom: 0 }}>
					<CartesianGrid
						strokeDasharray="3 3"
						stroke="oklch(0.92 0.01 250)"
						vertical={false}
					/>
					<XAxis dataKey="name" tick={{ fontSize: 12, fontWeight: 600 }} />
					<YAxis
						tick={{ fontSize: 11 }}
						tickFormatter={(v) => `R${Math.round(v / 1000)}k`}
						width={56}
					/>
					<Tooltip
						formatter={(v: any) => [
							typeof v === "number" ? formatZAR(v) : String(v ?? ""),
							"Total Interest Paid",
						]}
						contentStyle={{ borderRadius: 8, fontSize: 12 }}
						cursor={{ fill: "oklch(0.92 0.01 250 / 0.4)" }}
					/>
					<Bar dataKey="Total Interest" radius={[4, 4, 0, 0]} maxBarSize={100}>
						{data.map((_, index) => (
							<Cell key={index} fill={barColors[index] ?? CHART_COLORS[0]} />
						))}
					</Bar>
				</BarChart>
			</ResponsiveContainer>
		</div>
	)
}
// Add to payoff-charts.tsx

export function StrategySummaryTable({
	avalanche,
	snowball,
	consolidation,
	showConsolidation,
}: {
	avalanche: SimulationResult
	snowball: SimulationResult
	consolidation?: SimulationResult
	showConsolidation: boolean
}) {
	return (
		<div className="overflow-hidden border border-border rounded-lg bg-card">
			<table className="w-full text-sm text-left">
				<thead className="bg-secondary/50 border-b border-border">
					<tr>
						<th className="p-3 font-semibold text-foreground">Strategy</th>
						<th className="p-3 font-semibold text-foreground">Months</th>
						<th className="p-3 font-semibold text-foreground">
							Total Interest
						</th>
					</tr>
				</thead>
				<tbody className="divide-y divide-border">
					{/* Avalanche Row */}
					<tr className="hover:bg-secondary/20 transition-colors">
						<td className="p-3 font-medium text-foreground">Avalanche</td>
						<td className="p-3">{avalanche?.months ?? 0}</td>
						<td className="p-3 font-mono">
							R{" "}
							{avalanche?.totalInterest?.toLocaleString("en-ZA", {
								maximumFractionDigits: 0,
							}) ?? 0}
						</td>
					</tr>

					{/* Snowball Row */}
					<tr className="hover:bg-secondary/20 transition-colors">
						<td className="p-3 font-medium text-foreground">Snowball</td>
						<td className="p-3">{snowball?.months ?? 0}</td>
						<td className="p-3 font-mono">
							R{" "}
							{snowball?.totalInterest?.toLocaleString("en-ZA", {
								maximumFractionDigits: 0,
							}) ?? 0}
						</td>
					</tr>

					{/* Consolidation Row (Conditional) */}
					{showConsolidation && consolidation && (
						<tr className="bg-primary/5 hover:bg-primary/10 transition-colors">
							<td className="p-3 font-medium text-primary flex items-center gap-2">
								Consolidation
								<span className="text-[10px] uppercase tracking-wider bg-primary/20 text-primary px-1.5 py-0.5 rounded-sm">
									Active
								</span>
							</td>
							<td className="p-3 text-primary">{consolidation.months ?? 0}</td>
							<td className="p-3 font-mono text-primary">
								R{" "}
								{consolidation.totalInterest?.toLocaleString("en-ZA", {
									maximumFractionDigits: 0,
								}) ?? 0}
							</td>
						</tr>
					)}
				</tbody>
			</table>
		</div>
	)
}
