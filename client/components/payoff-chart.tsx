"use client" // Required for Recharts in Next.js App Router

import {
	LineChart,
	Line,
	XAxis,
	YAxis,
	Tooltip,
	ResponsiveContainer,
	CartesianGrid,
	Legend,
} from "recharts"
import type { StrategyResult } from "@/lib/debt"
import { formatZAR } from "@/lib/debt"

type Props = {
	avalanche: StrategyResult
	snowball: StrategyResult
}

export function PayoffChart({ avalanche, snowball }: Props) {
	const maxLen = Math.max(avalanche.schedule.length, snowball.schedule.length)
	const data = Array.from({ length: maxLen }, (_, i) => ({
		month: i + 1,
		Avalanche: avalanche.schedule[i]?.totalBalance ?? 0,
		Snowball: snowball.schedule[i]?.totalBalance ?? 0,
	}))

	return (
		<div className="h-72 w-full">
			<ResponsiveContainer>
				<LineChart
					data={data}
					margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
					<CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 250)" />
					<XAxis
						dataKey="month"
						tick={{ fontSize: 11, fill: "oklch(0.50 0.025 250)" }}
						label={{
							value: "Months",
							position: "insideBottom",
							offset: -2,
							fill: "oklch(0.50 0.025 250)",
							fontSize: 11,
						}}
					/>
					<YAxis
						tick={{ fontSize: 11, fill: "oklch(0.50 0.025 250)" }}
						tickFormatter={(v) => `R${Math.round(v / 1000)}k`}
						width={56}
					/>
					<Tooltip
						formatter={(v: number) => formatZAR(v)}
						labelFormatter={(l) => `Month ${l}`}
						contentStyle={{
							borderRadius: 8,
							border: "1px solid oklch(0.92 0.01 250)",
							fontSize: 12,
						}}
					/>
					<Legend wrapperStyle={{ fontSize: 12 }} />
					<Line
						type="monotone"
						dataKey="Avalanche"
						stroke="oklch(0.488 0.243 264.376)" // var(--chart-1) equivalent
						strokeWidth={2}
						dot={false}
					/>
					<Line
						type="monotone"
						dataKey="Snowball"
						stroke="oklch(0.55 0.20 20)" // Example contrasting color for Snowball
						strokeWidth={2}
						dot={false}
					/>
				</LineChart>
			</ResponsiveContainer>
		</div>
	)
}
