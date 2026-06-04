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
import type {
	SimulationResult,
	Debt,
} from "../../packages/shared-debt-engine/src"
import { formatZAR } from "@/lib/debt"

// A set of accessible brand-aligned colors for the stacked charts
const CHART_COLORS = [
	"oklch(0.488 0.243 264.376)", // Brand Primary
	"oklch(0.70 0.15 45)", // Accent Orange/Warm
	"oklch(0.60 0.118 184.704)", // Teal/Cyan
	"oklch(0.398 0.07 227.392)", // Deep Blue
	"oklch(0.828 0.189 84.429)", // Yellow/Gold
]

//Addition, add description/defintion of strategy underneath each graph, and also add a summary of the results (months to payoff, total interest paid) underneath the cost summary chart. This will help users understand the implications of the charts and make informed decisions about their debt payoff strategy.
type CompareProps = {
	avalanche: SimulationResult
	snowball: SimulationResult
	consolidation?: SimulationResult
	consolidationLabel?: string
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
	const ticks = Array.from({ length: maxLen }, (_, i) => i + 1)

	const data = Array.from({ length: maxLen }, (_, i) => ({
		month: i + 1,
		Avalanche: avalancheHistory[i]?.totalBalance ?? null,
		Snowball: snowballHistory[i]?.totalBalance ?? null,
		...(consolidationHistory.length > 0 ?
			{ [consolidationLabel]: consolidationHistory[i]?.totalBalance ?? null }
		:	{}),
	}))

	return (
		<ResponsiveContainer width="100%" height="100%">
			<LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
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
					// eslint-disable-next-line @typescript-eslint/no-explicit-any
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
	)
}

// 2. The Debt Elimination Stack (Stacked Area Chart)
export function StackedBreakdownChart({
	result,
	debts,
}: {
	result: SimulationResult
	debts: Debt[]
}) {
	if (!result.history) return null

	// Map the history dicts directly to recharts data format
	const data = result.history.map((snapshot) => ({
		month: snapshot.month,
		...snapshot.balances, // Spreads out {'Credit Card': 5000, 'Loan': 10000}
	}))

	return (
		<ResponsiveContainer width="100%" height="100%">
			<AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
				<CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 250)" />
				<XAxis
					dataKey="month"
					domain={[6, 24]}
					ticks={[
						6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
						24,
					]}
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
					labelFormatter={(l) => `Month ${l} of 24`}
					// eslint-disable-next-line @typescript-eslint/no-explicit-any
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
	)
}

// 3. The Cost of Debt Summary (Bar Chart)
// Compares total interest paid over the repayment period for all strategies.
export function CostSummaryChart({
	avalanche,
	snowball,
	consolidation,
	consolidationLabel = "Consolidation",
}: CompareProps) {
	const data = [
		{
			name: "Avalanche (24 mo)",
			"Total Interest": Math.round(avalanche.totalInterest ?? 0),
		},
		{
			name: "Snowball (24 mo)",
			"Total Interest": Math.round(snowball.totalInterest ?? 0),
		},
		...(consolidation?.success ?
			[
				{
					name: consolidationLabel,
					"Total Interest": Math.round(consolidation.totalInterest ?? 0),
				},
			]
		:	[]),
	]

	const barColors = [CHART_COLORS[0], CHART_COLORS[1], CHART_COLORS[2]]

	return (
		<ResponsiveContainer width="100%" height="100%">
			<BarChart data={data} margin={{ top: 16, right: 16, left: 0, bottom: 0 }}>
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
					// eslint-disable-next-line @typescript-eslint/no-explicit-any
					formatter={(v: any) => [
						typeof v === "number" ? formatZAR(v) : String(v ?? ""),
						"Total Interest over 24 months",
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
	)
}
