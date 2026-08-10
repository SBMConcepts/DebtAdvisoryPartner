"use client"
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
						formatter={(v) =>
							formatZAR(typeof v === "number" ? v : Number(v) || 0)
						}
					/>
					<Legend wrapperStyle={{ fontSize: 12 }} />
					<Line
						type="monotone"
						dataKey="Avalanche"
						stroke="oklch(0.32 0.07 250)"
						strokeWidth={2.5}
						dot={false}
					/>
					<Line
						type="monotone"
						dataKey="Snowball"
						stroke="oklch(0.55 0.13 220)"
						strokeWidth={2.5}
						dot={false}
					/>
				</LineChart>
			</ResponsiveContainer>
		</div>
	)
}
