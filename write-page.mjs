import { writeFileSync } from "fs"

const content = `"use client"
import { useMemo, useState } from "react"
import { Plus, Trash2, LineChart, Layers, BarChart3, ClipboardList } from "lucide-react"
import {
\tsimulateStrategy,
\tsimulateConsolidation,
\testimateConsolidation,
\trecommendStrategy,
\tgetActionPlan,
\tgetCoverageRatio,
\tgetAffordabilityStatus,
\tgetTotalBalance,
\tgetTotalMinimumPayments,
\tformatZAR,
\ttype Debt,
} from "@/lib/debt"
import {
\tComparisonChart,
\tStackedBreakdownChart,
\tCostSummaryChart,
} from "@/components/payoff-chart"

type ChartView = "comparison" | "avalanche-stack" | "snowball-stack" | "cost" | "plan"

function affordabilityStyles(ratio: number) {
\tif (ratio < 1.0)
\t\treturn {
\t\t\tcard: "bg-red-50 border-red-200",
\t\t\theading: "text-red-700",
\t\t\tbadge: "bg-red-100 text-red-800",
\t\t}
\tif (ratio < 1.2)
\t\treturn {
\t\t\tcard: "bg-amber-50 border-amber-200",
\t\t\theading: "text-amber-700",
\t\t\tbadge: "bg-amber-100 text-amber-800",
\t\t}
\treturn {
\t\tcard: "bg-green-50 border-green-200",
\t\theading: "text-green-700",
\t\tbadge: "bg-green-100 text-green-800",
\t}
}

export default function ToolPage() {
\tconst [debts, setDebts] = useState<Debt[]>([])
\tconst [income, setIncome] = useState<number>(25000)
\tconst [expenses, setExpenses] = useState<number>(18000)
\tconst [consolidationRate, setConsolidationRate] = useState<number>(16)
\tconst [consolidationTerm, setConsolidationTerm] = useState<number>(36)
\tconst [view, setView] = useState<ChartView>("comparison")

\tconst disposableIncome = income - expenses
\tconst totalMinimums = getTotalMinimumPayments(debts)
\tconst totalBalance = getTotalBalance(debts)
\tconst coverageRatio = getCoverageRatio(disposableIncome, totalMinimums)
\tconst statusMsg = getAffordabilityStatus(coverageRatio)
\tconst styles = affordabilityStyles(coverageRatio)

\tconst avalanche = useMemo(
\t\t() => simulateStrategy(debts, disposableIncome, "avalanche"),
\t\t[debts, disposableIncome],
\t)
\tconst snowball = useMemo(
\t\t() => simulateStrategy(debts, disposableIncome, "snowball"),
\t\t[debts, disposableIncome],
\t)
\tconst consolidation = useMemo(
\t\t() => simulateConsolidation(debts, consolidationRate, consolidationTerm),
\t\t[debts, consolidationRate, consolidationTerm],
\t)
\tconst consolidationEstimate = useMemo(
\t\t() => estimateConsolidation(debts, consolidationRate, consolidationTerm),
\t\t[debts, consolidationRate, consolidationTerm],
\t)

\t// Direct computation — lightweight string functions, no memoization needed
\tconst recommendation = recommendStrategy(disposableIncome, totalMinimums, avalanche, snowball)
\tconst actionPlan = getActionPlan(
\t\tcoverageRatio,
\t\ttotalBalance,
\t\tdisposableIncome,
\t\ttotalMinimums,
\t\tconsolidationRate,
\t\tavalanche,
\t\tsnowball,
\t)
\tconst consolidationLabel = \`Consolidation (\${consolidationTerm} mo)\`

\tfunction update(id: string, patch: Partial<Debt>) {
\t\tsetDebts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)))
\t}

\tfunction remove(id: string) {
\t\tsetDebts((prev) => prev.filter((d) => d.id !== id))
\t}

\tfunction add() {
\t\tsetDebts((prev) => [
\t\t\t...prev,
\t\t\t{
\t\t\t\tid: crypto.randomUUID(),
\t\t\t\tname: \`Debt \${prev.length + 1}\`,
\t\t\t\tbalance: 10000,
\t\t\t\trate: 18,
\t\t\t\tminPayment: 500,
\t\t\t},
\t\t])
\t}

\treturn (
\t\t<div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
\t\t\t<div className="mb-8">
\t\t\t\t<h1 className="text-3xl font-bold tracking-tight text-foreground">
\t\t\t\t\tDebt Payoff Planner
\t\t\t\t</h1>
\t\t\t\t<p className="mt-2 text-muted-foreground">
\t\t\t\t\tEnter your income, expenses, and debts to compare avalanche and snowball payoff strategies.
\t\t\t\t</p>
\t\t\t</div>

\t\t\t<div className="grid gap-8 lg:grid-cols-3">
\t\t\t\t{/* LEFT COLUMN */}
\t\t\t\t<div className="lg:col-span-1 space-y-6">

\t\t\t\t\t{/* Income & Budget */}
\t\t\t\t\t<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
\t\t\t\t\t\t<h2 className="font-semibold text-foreground mb-4">Income & Budget</h2>
\t\t\t\t\t\t<div className="space-y-3 text-sm">
\t\t\t\t\t\t\t<div>
\t\t\t\t\t\t\t\t<label className="text-xs text-muted-foreground">Monthly Income (R)</label>
\t\t\t\t\t\t\t\t<input
\t\t\t\t\t\t\t\t\ttype="number"
\t\t\t\t\t\t\t\t\tclassName="mt-1 w-full rounded bg-secondary p-2"
\t\t\t\t\t\t\t\t\tvalue={income}
\t\t\t\t\t\t\t\t\tonChange={(e) => setIncome(Number(e.target.value))}
\t\t\t\t\t\t\t\t/>
\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t<div>
\t\t\t\t\t\t\t\t<label className="text-xs text-muted-foreground">Monthly Expenses (R)</label>
\t\t\t\t\t\t\t\t<input
\t\t\t\t\t\t\t\t\ttype="number"
\t\t\t\t\t\t\t\t\tclassName="mt-1 w-full rounded bg-secondary p-2"
\t\t\t\t\t\t\t\t\tvalue={expenses}
\t\t\t\t\t\t\t\t\tonChange={(e) => setExpenses(Number(e.target.value))}
\t\t\t\t\t\t\t\t/>
\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t<div className="flex items-center justify-between border-t border-border pt-3">
\t\t\t\t\t\t\t\t<span className="text-muted-foreground">Disposable Income</span>
\t\t\t\t\t\t\t\t<span className={\`font-semibold \${disposableIncome < 0 ? "text-red-600" : "text-foreground"}\`}>
\t\t\t\t\t\t\t\t\t{formatZAR(disposableIncome)}
\t\t\t\t\t\t\t\t</span>
\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t</div>
\t\t\t\t\t</div>

\t\t\t\t\t{/* Financial Summary */}
\t\t\t\t\t{debts.length > 0 && (
\t\t\t\t\t\t<div className={\`rounded-xl border p-6 shadow-sm \${styles.card}\`}>
\t\t\t\t\t\t\t<h2 className={\`font-semibold mb-4 \${styles.heading}\`}>Financial Summary</h2>
\t\t\t\t\t\t\t<div className="space-y-2 text-sm">
\t\t\t\t\t\t\t\t<div className="flex justify-between">
\t\t\t\t\t\t\t\t\t<span className="text-muted-foreground">Total Debt</span>
\t\t\t\t\t\t\t\t\t<span className="font-medium">{formatZAR(totalBalance)}</span>
\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t\t<div className="flex justify-between">
\t\t\t\t\t\t\t\t\t<span className="text-muted-foreground">Min. Payments</span>
\t\t\t\t\t\t\t\t\t<span className="font-medium">{formatZAR(totalMinimums)}</span>
\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t\t<div className="pt-3 border-t border-black/10">
\t\t\t\t\t\t\t\t\t<span className={\`inline-block rounded-full px-3 py-1 text-xs font-semibold \${styles.badge}\`}>
\t\t\t\t\t\t\t\t\t\t{statusMsg}
\t\t\t\t\t\t\t\t\t</span>
\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t</div>
\t\t\t\t\t)}

\t\t\t\t\t{/* Your Debts */}
\t\t\t\t\t<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
\t\t\t\t\t\t<div className="flex items-center justify-between mb-4">
\t\t\t\t\t\t\t<h2 className="font-semibold text-foreground">Your Debts</h2>
\t\t\t\t\t\t\t<button
\t\t\t\t\t\t\t\tonClick={add}
\t\t\t\t\t\t\t\tclassName="inline-flex items-center gap-1 text-sm text-brand hover:underline">
\t\t\t\t\t\t\t\t<Plus className="h-4 w-4" /> Add Debt
\t\t\t\t\t\t\t</button>
\t\t\t\t\t\t</div>
\t\t\t\t\t\t<div className="space-y-4">
\t\t\t\t\t\t\t{debts.map((d) => (
\t\t\t\t\t\t\t\t<div key={d.id} className="relative rounded-md border border-border p-4">
\t\t\t\t\t\t\t\t\t<button
\t\t\t\t\t\t\t\t\t\tonClick={() => remove(d.id)}
\t\t\t\t\t\t\t\t\t\tclassName="absolute right-2 top-2 text-muted-foreground hover:text-destructive">
\t\t\t\t\t\t\t\t\t\t<Trash2 className="h-4 w-4" />
\t\t\t\t\t\t\t\t\t</button>
\t\t\t\t\t\t\t\t\t<input
\t\t\t\t\t\t\t\t\t\tclassName="mb-2 w-full bg-transparent font-medium outline-none pr-6"
\t\t\t\t\t\t\t\t\t\tvalue={d.name}
\t\t\t\t\t\t\t\t\t\tonChange={(e) => update(d.id, { name: e.target.value })}
\t\t\t\t\t\t\t\t\t/>
\t\t\t\t\t\t\t\t\t<div className="grid grid-cols-2 gap-2 text-sm">
\t\t\t\t\t\t\t\t\t\t<div>
\t\t\t\t\t\t\t\t\t\t\t<label className="text-xs text-muted-foreground">Balance (R)</label>
\t\t\t\t\t\t\t\t\t\t\t<input
\t\t\t\t\t\t\t\t\t\t\t\ttype="number"
\t\t\t\t\t\t\t\t\t\t\t\tclassName="w-full rounded bg-secondary p-1"
\t\t\t\t\t\t\t\t\t\t\t\tvalue={d.balance}
\t\t\t\t\t\t\t\t\t\t\t\tonChange={(e) => update(d.id, { balance: Number(e.target.value) })}
\t\t\t\t\t\t\t\t\t\t\t/>
\t\t\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t\t\t\t<div>
\t\t\t\t\t\t\t\t\t\t\t<label className="text-xs text-muted-foreground">Rate (%)</label>
\t\t\t\t\t\t\t\t\t\t\t<input
\t\t\t\t\t\t\t\t\t\t\t\ttype="number"
\t\t\t\t\t\t\t\t\t\t\t\tclassName="w-full rounded bg-secondary p-1"
\t\t\t\t\t\t\t\t\t\t\t\tvalue={d.rate}
\t\t\t\t\t\t\t\t\t\t\t\tonChange={(e) => update(d.id, { rate: Number(e.target.value) })}
\t\t\t\t\t\t\t\t\t\t\t/>
\t\t\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t\t\t\t<div>
\t\t\t\t\t\t\t\t\t\t\t<label className="text-xs text-muted-foreground">Min Payment</label>
\t\t\t\t\t\t\t\t\t\t\t<input
\t\t\t\t\t\t\t\t\t\t\t\ttype="number"
\t\t\t\t\t\t\t\t\t\t\t\tclassName="w-full rounded bg-secondary p-1"
\t\t\t\t\t\t\t\t\t\t\t\tvalue={d.minPayment}
\t\t\t\t\t\t\t\t\t\t\t\tonChange={(e) => update(d.id, { minPayment: Number(e.target.value) })}
\t\t\t\t\t\t\t\t\t\t\t/>
\t\t\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t))}
\t\t\t\t\t\t</div>
\t\t\t\t\t</div>

\t\t\t\t\t{/* Consolidation Scenario */}
\t\t\t\t\t<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
\t\t\t\t\t\t<h2 className="font-semibold text-foreground mb-4">Consolidation Scenario</h2>
\t\t\t\t\t\t<div className="space-y-3 text-sm">
\t\t\t\t\t\t\t<div>
\t\t\t\t\t\t\t\t<label className="text-xs text-muted-foreground">Consolidation Rate (%)</label>
\t\t\t\t\t\t\t\t<input
\t\t\t\t\t\t\t\t\ttype="number"
\t\t\t\t\t\t\t\t\tclassName="mt-1 w-full rounded bg-secondary p-2"
\t\t\t\t\t\t\t\t\tvalue={consolidationRate}
\t\t\t\t\t\t\t\t\tmin={0}
\t\t\t\t\t\t\t\t\tstep={0.5}
\t\t\t\t\t\t\t\t\tonChange={(e) => setConsolidationRate(Number(e.target.value))}
\t\t\t\t\t\t\t\t/>
\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t<div>
\t\t\t\t\t\t\t\t<label className="text-xs text-muted-foreground">Term (months)</label>
\t\t\t\t\t\t\t\t<input
\t\t\t\t\t\t\t\t\ttype="number"
\t\t\t\t\t\t\t\t\tclassName="mt-1 w-full rounded bg-secondary p-2"
\t\t\t\t\t\t\t\t\tvalue={consolidationTerm}
\t\t\t\t\t\t\t\t\tmin={1}
\t\t\t\t\t\t\t\t\tstep={6}
\t\t\t\t\t\t\t\t\tonChange={(e) => setConsolidationTerm(Number(e.target.value))}
\t\t\t\t\t\t\t\t/>
\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t{debts.length > 0 && (
\t\t\t\t\t\t\t\t<div className="border-t border-border pt-3 space-y-1">
\t\t\t\t\t\t\t\t\t<div className="flex justify-between">
\t\t\t\t\t\t\t\t\t\t<span className="text-muted-foreground">Monthly Payment</span>
\t\t\t\t\t\t\t\t\t\t<span className="font-medium">{formatZAR(consolidationEstimate.monthlyPayment)}</span>
\t\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t\t\t<div className="flex justify-between">
\t\t\t\t\t\t\t\t\t\t<span className="text-muted-foreground">Total Interest</span>
\t\t\t\t\t\t\t\t\t\t<span className="font-medium">{formatZAR(consolidationEstimate.totalInterest)}</span>
\t\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t\t\t<div className="flex justify-between">
\t\t\t\t\t\t\t\t\t\t<span className="text-muted-foreground">Total Paid</span>
\t\t\t\t\t\t\t\t\t\t<span className="font-medium">{formatZAR(consolidationEstimate.totalPaid)}</span>
\t\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t)}
\t\t\t\t\t\t</div>
\t\t\t\t\t</div>

\t\t\t\t</div>

\t\t\t\t{/* RIGHT COLUMN */}
\t\t\t\t<div className="lg:col-span-2 space-y-6">

\t\t\t\t\t{/* Recommendation */}
\t\t\t\t\t{debts.length > 0 && (
\t\t\t\t\t\t<div className="rounded-xl border border-border bg-card p-4 shadow-sm text-sm">
\t\t\t\t\t\t\t<p className="font-semibold text-foreground mb-1">Recommendation</p>
\t\t\t\t\t\t\t<p className="text-muted-foreground">{recommendation}</p>
\t\t\t\t\t\t</div>
\t\t\t\t\t)}

\t\t\t\t\t{/* Strategy Comparison Table */}
\t\t\t\t\t{debts.length > 0 && (
\t\t\t\t\t\t<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
\t\t\t\t\t\t\t<h2 className="font-semibold text-foreground mb-4">Strategy Comparison</h2>
\t\t\t\t\t\t\t<div className="overflow-x-auto">
\t\t\t\t\t\t\t\t<table className="w-full text-sm">
\t\t\t\t\t\t\t\t\t<thead>
\t\t\t\t\t\t\t\t\t\t<tr className="border-b border-border text-left text-xs text-muted-foreground">
\t\t\t\t\t\t\t\t\t\t\t<th className="pb-2 font-medium">Strategy</th>
\t\t\t\t\t\t\t\t\t\t\t<th className="pb-2 font-medium text-right">12-mo Interest</th>
\t\t\t\t\t\t\t\t\t\t\t<th className="pb-2 font-medium text-right">Total Paid</th>
\t\t\t\t\t\t\t\t\t\t</tr>
\t\t\t\t\t\t\t\t\t</thead>
\t\t\t\t\t\t\t\t\t<tbody className="divide-y divide-border">
\t\t\t\t\t\t\t\t\t\t<tr>
\t\t\t\t\t\t\t\t\t\t\t<td className="py-2">Avalanche</td>
\t\t\t\t\t\t\t\t\t\t\t<td className="py-2 text-right">
\t\t\t\t\t\t\t\t\t\t\t\t{avalanche.totalInterest != null ? formatZAR(avalanche.totalInterest) : "\u2014"}
\t\t\t\t\t\t\t\t\t\t\t</td>
\t\t\t\t\t\t\t\t\t\t\t<td className="py-2 text-right">
\t\t\t\t\t\t\t\t\t\t\t\t{avalanche.totalInterest != null ? formatZAR(totalBalance + avalanche.totalInterest) : "\u2014"}
\t\t\t\t\t\t\t\t\t\t\t</td>
\t\t\t\t\t\t\t\t\t\t</tr>
\t\t\t\t\t\t\t\t\t\t<tr>
\t\t\t\t\t\t\t\t\t\t\t<td className="py-2">Snowball</td>
\t\t\t\t\t\t\t\t\t\t\t<td className="py-2 text-right">
\t\t\t\t\t\t\t\t\t\t\t\t{snowball.totalInterest != null ? formatZAR(snowball.totalInterest) : "\u2014"}
\t\t\t\t\t\t\t\t\t\t\t</td>
\t\t\t\t\t\t\t\t\t\t\t<td className="py-2 text-right">
\t\t\t\t\t\t\t\t\t\t\t\t{snowball.totalInterest != null ? formatZAR(totalBalance + snowball.totalInterest) : "\u2014"}
\t\t\t\t\t\t\t\t\t\t\t</td>
\t\t\t\t\t\t\t\t\t\t</tr>
\t\t\t\t\t\t\t\t\t\t<tr>
\t\t\t\t\t\t\t\t\t\t\t<td className="py-2">{consolidationLabel}</td>
\t\t\t\t\t\t\t\t\t\t\t<td className="py-2 text-right">{formatZAR(consolidationEstimate.totalInterest)}</td>
\t\t\t\t\t\t\t\t\t\t\t<td className="py-2 text-right">{formatZAR(consolidationEstimate.totalPaid)}</td>
\t\t\t\t\t\t\t\t\t\t</tr>
\t\t\t\t\t\t\t\t\t</tbody>
\t\t\t\t\t\t\t\t</table>
\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t</div>
\t\t\t\t\t)}

\t\t\t\t\t{/* View Tabs */}
\t\t\t\t\t<div className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-2 shadow-sm">
\t\t\t\t\t\t<button
\t\t\t\t\t\t\tonClick={() => setView("comparison")}
\t\t\t\t\t\t\tclassName={\`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors \${view === "comparison" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}\`}>
\t\t\t\t\t\t\t<LineChart className="h-4 w-4" /> Comparison
\t\t\t\t\t\t</button>
\t\t\t\t\t\t<button
\t\t\t\t\t\t\tonClick={() => setView("avalanche-stack")}
\t\t\t\t\t\t\tclassName={\`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors \${view === "avalanche-stack" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}\`}>
\t\t\t\t\t\t\t<Layers className="h-4 w-4" /> Avalanche Stack
\t\t\t\t\t\t</button>
\t\t\t\t\t\t<button
\t\t\t\t\t\t\tonClick={() => setView("snowball-stack")}
\t\t\t\t\t\t\tclassName={\`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors \${view === "snowball-stack" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}\`}>
\t\t\t\t\t\t\t<Layers className="h-4 w-4" /> Snowball Stack
\t\t\t\t\t\t</button>
\t\t\t\t\t\t<button
\t\t\t\t\t\t\tonClick={() => setView("cost")}
\t\t\t\t\t\t\tclassName={\`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors \${view === "cost" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}\`}>
\t\t\t\t\t\t\t<BarChart3 className="h-4 w-4" /> Total Cost
\t\t\t\t\t\t</button>
\t\t\t\t\t\t<button
\t\t\t\t\t\t\tonClick={() => setView("plan")}
\t\t\t\t\t\t\tclassName={\`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors \${view === "plan" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}\`}>
\t\t\t\t\t\t\t<ClipboardList className="h-4 w-4" /> Action Plan
\t\t\t\t\t\t</button>
\t\t\t\t\t</div>

\t\t\t\t\t{/* Chart / Action Plan container */}
\t\t\t\t\t<div className="rounded-xl border border-border bg-card p-6 shadow-sm">
\t\t\t\t\t\t{view === "plan" ? (
\t\t\t\t\t\t\t<div className="space-y-4 text-sm">
\t\t\t\t\t\t\t\t<h2 className="font-semibold text-foreground">Action Plan</h2>
\t\t\t\t\t\t\t\t{debts.length === 0 ? (
\t\t\t\t\t\t\t\t\t<p className="text-muted-foreground">Add your debts to generate a personalised action plan.</p>
\t\t\t\t\t\t\t\t) : (
\t\t\t\t\t\t\t\t\t<>
\t\t\t\t\t\t\t\t\t\t<p className="text-muted-foreground leading-relaxed">{actionPlan.summary}</p>
\t\t\t\t\t\t\t\t\t\t<ul className="space-y-2 mt-4">
\t\t\t\t\t\t\t\t\t\t\t{actionPlan.bullets.map((b, i) => (
\t\t\t\t\t\t\t\t\t\t\t\t<li key={i} className="flex gap-2 text-muted-foreground">
\t\t\t\t\t\t\t\t\t\t\t\t\t<span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
\t\t\t\t\t\t\t\t\t\t\t\t\t{b}
\t\t\t\t\t\t\t\t\t\t\t\t</li>
\t\t\t\t\t\t\t\t\t\t\t))}
\t\t\t\t\t\t\t\t\t\t</ul>
\t\t\t\t\t\t\t\t\t</>
\t\t\t\t\t\t\t\t)}
\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t) : (
\t\t\t\t\t\t\t<>
\t\t\t\t\t\t\t\t<h2 className="font-semibold text-foreground mb-6">
\t\t\t\t\t\t\t\t\t{view === "comparison" && "Total Balance Burn-down"}
\t\t\t\t\t\t\t\t\t{view === "avalanche-stack" && "Debt Elimination (Avalanche Method)"}
\t\t\t\t\t\t\t\t\t{view === "snowball-stack" && "Debt Elimination (Snowball Method)"}
\t\t\t\t\t\t\t\t\t{view === "cost" && "Total Interest Paid"}
\t\t\t\t\t\t\t\t</h2>
\t\t\t\t\t\t\t\t<div className="h-80">
\t\t\t\t\t\t\t\t\t{debts.length === 0 ? (
\t\t\t\t\t\t\t\t\t\t<div className="flex h-full items-center justify-center text-muted-foreground">
\t\t\t\t\t\t\t\t\t\t\t<p>Add your debts to see the payoff projections.</p>
\t\t\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t\t\t) : (
\t\t\t\t\t\t\t\t\t\t<>
\t\t\t\t\t\t\t\t\t\t\t{view === "comparison" && (
\t\t\t\t\t\t\t\t\t\t\t\t<ComparisonChart
\t\t\t\t\t\t\t\t\t\t\t\t\tavalanche={avalanche}
\t\t\t\t\t\t\t\t\t\t\t\t\tsnowball={snowball}
\t\t\t\t\t\t\t\t\t\t\t\t\tconsolidation={consolidation}
\t\t\t\t\t\t\t\t\t\t\t\t\tconsolidationLabel={consolidationLabel}
\t\t\t\t\t\t\t\t\t\t\t\t/>
\t\t\t\t\t\t\t\t\t\t\t)}
\t\t\t\t\t\t\t\t\t\t\t{view === "avalanche-stack" && (
\t\t\t\t\t\t\t\t\t\t\t\t<StackedBreakdownChart result={avalanche} debts={debts} />
\t\t\t\t\t\t\t\t\t\t\t)}
\t\t\t\t\t\t\t\t\t\t\t{view === "snowball-stack" && (
\t\t\t\t\t\t\t\t\t\t\t\t<StackedBreakdownChart result={snowball} debts={debts} />
\t\t\t\t\t\t\t\t\t\t\t)}
\t\t\t\t\t\t\t\t\t\t\t{view === "cost" && (
\t\t\t\t\t\t\t\t\t\t\t\t<CostSummaryChart
\t\t\t\t\t\t\t\t\t\t\t\t\tavalanche={avalanche}
\t\t\t\t\t\t\t\t\t\t\t\t\tsnowball={snowball}
\t\t\t\t\t\t\t\t\t\t\t\t\tconsolidation={consolidation}
\t\t\t\t\t\t\t\t\t\t\t\t\tconsolidationLabel={consolidationLabel}
\t\t\t\t\t\t\t\t\t\t\t\t/>
\t\t\t\t\t\t\t\t\t\t\t)}
\t\t\t\t\t\t\t\t\t\t</>
\t\t\t\t\t\t\t\t\t)}
\t\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t\t</>
\t\t\t\t\t\t)}
\t\t\t\t\t</div>

\t\t\t\t</div>
\t\t\t</div>
\t\t</div>
\t)
}
`

writeFileSync(
	"c:/Users/smthethwa/Documents/Github/DebtAdvisoryPartner/client/app/(public)/tools/page.tsx",
	content,
	"utf8",
)
console.log("Written OK, chars:", content.length)
