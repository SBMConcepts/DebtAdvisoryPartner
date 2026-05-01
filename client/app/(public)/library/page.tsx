"use client"

import { useState, useMemo } from "react"
import { resources } from "@/lib/content"
import {
	FileText,
	FileSpreadsheet,
	FileCheck2,
	Download,
	Search,
} from "lucide-react"

const iconFor = (t: string) =>
	t === "Excel" ? FileSpreadsheet
	: t === "PDF" ? FileText
	: FileCheck2

export default function LibraryPage() {
	const [query, setQuery] = useState("")
	const [cat, setCat] = useState<string>("All")

	const cats = useMemo(
		() => ["All", ...Array.from(new Set(resources.map((r) => r.category)))],
		[],
	)

	const filtered = resources.filter(
		(r) =>
			(cat === "All" || r.category === cat) &&
			(r.title.toLowerCase().includes(query.toLowerCase()) ||
				r.description.toLowerCase().includes(query.toLowerCase())),
	)

	return (
		<section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
			<div className="mb-10 text-center">
				<h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
					Resource Library
				</h1>
				<p className="mt-4 text-lg text-muted-foreground">
					Free PDFs, Excel templates, and worksheets for personal finance in
					South Africa.
				</p>
			</div>

			{/* Filters & Search */}
			<div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex flex-wrap gap-2">
					{cats.map((c) => (
						<button
							key={c}
							onClick={() => setCat(c)}
							className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${cat === c ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-secondary/80"}`}>
							{c}
						</button>
					))}
				</div>
				<div className="relative max-w-sm w-full">
					<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
					<input
						type="text"
						placeholder="Search resources..."
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						className="w-full rounded-md border border-input bg-background pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
					/>
				</div>
			</div>

			{/* Resource Grid */}
			<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
				{filtered.map((r) => {
					const Icon = iconFor(r.type)
					return (
						<div
							key={r.title}
							className="flex flex-col rounded-xl border border-border bg-card p-6 shadow-sm">
							<div className="flex items-center gap-4 mb-4">
								<span className="flex h-10 w-10 items-center justify-center rounded-md bg-secondary text-primary">
									<Icon className="h-5 w-5" />
								</span>
								<div>
									<h3 className="text-sm font-semibold text-foreground">
										{r.title}
									</h3>
									<p className="text-xs text-muted-foreground">
										{r.category} · {r.type} · {r.size}
									</p>
								</div>
							</div>
							<p className="flex-1 text-sm text-muted-foreground mb-4">
								{r.description}
							</p>
							<button
								onClick={() =>
									alert(
										"Downloads will be available once the library is connected to storage.",
									)
								}
								className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-md border border-border bg-background py-2 text-sm font-medium text-foreground hover:bg-secondary">
								<Download className="h-4 w-4" /> Download
							</button>
						</div>
					)
				})}
			</div>

			{filtered.length === 0 && (
				<p className="mt-12 text-center text-sm text-muted-foreground">
					No resources match your search.
				</p>
			)}
		</section>
	)
}
