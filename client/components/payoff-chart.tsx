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

// Inside payoff-charts.tsx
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
	consolidationLabel = "Consolidation Strategy",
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
					<Line
						type="monotone"
						dataKey="Avalanche"
						stroke={CHART_COLORS[0]}
						strokeWidth={2}
						dot={false}
						connectNulls={false}
					/>
					<Line
						type="monotone"
						dataKey="Snowball"
						stroke={CHART_COLORS[1]}
						strokeWidth={2}
						dot={false}
						connectNulls={false}
					/>
					{consolidationHistory.length > 0 && (
						<Line
							type="monotone"
							dataKey={consolidationLabel}
							stroke={CHART_COLORS[2]}
							strokeWidth={2}
							dot={false}
							strokeDasharray="5 3"
							connectNulls={false}
						/>
					)}
				</LineChart>
			</ResponsiveContainer>
			<p className="text-sm text-muted-foreground p-3 bg-secondary rounded-md">
				<strong>Strategy Comparison:</strong> This chart plots your total
				remaining balance over time. The <strong>Avalanche</strong> method
				focuses on mathematical efficiency, while the <strong>Snowball</strong>{" "}
				method focuses on behavioral momentum.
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

	// Map the history dicts directly to recharts data format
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
						interest rates first.
					</span>
				)}
				{strategy === "snowball" && (
					<span>
						<strong>Snowball Method:</strong> This strategy builds psychological
						momentum by aggressively targeting debts with the smallest overall
						balances first.
					</span>
				)}
				{strategy === "comparison" && (
					<span>
						This breakdown shows how each specific debt balance decreases over
						time until you are entirely debt-free.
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

			{/* Detailed Summary Results */}
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-border pt-6">
				<div className="bg-secondary/50 p-4 rounded-xl border border-border">
					<h4 className="font-semibold text-foreground mb-2">
						Avalanche Projection
					</h4>
					<ul className="text-sm text-muted-foreground space-y-1.5">
						<li className="flex justify-between">
							<span>Time to Debt-Free:</span>
							<span className="font-medium text-foreground">
								{avalanche.months} months
							</span>
						</li>
						<li className="flex justify-between">
							<span>Total Interest Paid:</span>
							<span className="font-medium text-foreground">
								{formatZAR(avalanche.totalInterest ?? 0)}
							</span>
						</li>
					</ul>
				</div>

				<div className="bg-secondary/50 p-4 rounded-xl border border-border">
					<h4 className="font-semibold text-foreground mb-2">
						Snowball Projection
					</h4>
					<ul className="text-sm text-muted-foreground space-y-1.5">
						<li className="flex justify-between">
							<span>Time to Debt-Free:</span>
							<span className="font-medium text-foreground">
								{snowball.months} months
							</span>
						</li>
						<li className="flex justify-between">
							<span>Total Interest Paid:</span>
							<span className="font-medium text-foreground">
								{formatZAR(snowball.totalInterest ?? 0)}
							</span>
						</li>
					</ul>
				</div>
			</div>
		</div>
	)
}
