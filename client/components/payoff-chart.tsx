"use client"

import {
	LineChart,
	Line,
	AreaChart,
	Area,
	BarChart,
	Bar,
	XAxis,
	YAxis,
	Tooltip,
	ResponsiveContainer,
	CartesianGrid,
	Legend,
} from "recharts"
import type { SimulationResult, Debt } from "@/lib/debt"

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
}

// 1. The Burndown Comparison (Line Chart)
export function ComparisonChart({ avalanche, snowball }: CompareProps) {
	const avalancheHistory = avalanche.history ?? []
	const snowballHistory = snowball.history ?? []
	const maxLen = Math.max(avalancheHistory.length, snowballHistory.length)

	const data = Array.from({ length: maxLen }, (_, i) => ({
		month: i + 1,
		Avalanche: avalancheHistory[i]?.totalBalance ?? 0,
		Snowball: snowballHistory[i]?.totalBalance ?? 0,
	}))

	return (
		<ResponsiveContainer width="100%" height="100%">
			<LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
				<CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 250)" />
				<XAxis
					dataKey="month"
					tick={{ fontSize: 11 }}
					label={{
						value: "Months",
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
					contentStyle={{ borderRadius: 8, fontSize: 12 }}
				/>
				<Legend wrapperStyle={{ fontSize: 12 }} />
				<Line
					type="monotone"
					dataKey="Avalanche"
					stroke={CHART_COLORS[0]}
					strokeWidth={2}
					dot={false}
				/>
				<Line
					type="monotone"
					dataKey="Snowball"
					stroke={CHART_COLORS[1]}
					strokeWidth={2}
					dot={false}
				/>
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
					tick={{ fontSize: 11 }}
					label={{
						value: "Months",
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
					/>
				))}
			</AreaChart>
		</ResponsiveContainer>
	)
}

// 3. The Cost of Debt Summary (Bar Chart)
export function CostSummaryChart({ avalanche, snowball }: CompareProps) {
	const data = [
		{
			name: "Avalanche",
			Interest: Math.round(avalanche.totalInterest ?? 0),
			Months: avalanche.months ?? 0,
		},
		{
			name: "Snowball",
			Interest: Math.round(snowball.totalInterest ?? 0),
			Months: snowball.months ?? 0,
		},
	]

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
					contentStyle={{ borderRadius: 8, fontSize: 12 }}
					cursor={{ fill: "oklch(0.92 0.01 250 / 0.4)" }}
				/>
				<Bar
					dataKey="Interest"
					fill={CHART_COLORS[0]}
					radius={[4, 4, 0, 0]}
					maxBarSize={100}
				/>
			</BarChart>
		</ResponsiveContainer>
	)
}
