"use client"

/* eslint-disable @next/next/no-img-element */

import { useState, useMemo } from "react"
import { resources } from "@/lib/content"
import {
	FileText,
	FileSpreadsheet,
	FileCheck2,
	Download,
	Search,
} from "lucide-react"
import libraryResources from "../../../public/library-resources.jpg"

import "./library.css"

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
		<>
			<section className="library-page">
				<div className="library-page__header">
					<h1 className="library-page__title">Resource Library</h1>
					<p className="library-page__description">
						Curated PDFs, Excel models and worksheets to help you budget, track
						debt and build long-term wealth.
					</p>
				</div>
				<img
					src={libraryResources.src}
					alt="South African small business owner organising her finances"
					width={1536}
					height={1024}
					className="aspect-3/2 w-full rounded-lg border border-border object-cover shadow-(--shadow-soft)"
				/>

				{/* Filters & Search */}
				<div className="library-page__toolbar">
					<div className="library-page__filters">
						{cats.map((c) => (
							<button
								key={c}
								onClick={() => setCat(c)}
								className={`library-page__filter-btn ${cat === c ? "library-page__filter-btn--active" : ""}`}>
								{c}
							</button>
						))}
					</div>
					<div className="library-page__search">
						<Search className="library-page__search-icon" />
						<input
							type="text"
							placeholder="Search resources..."
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							className="library-page__search-input"
						/>
					</div>
				</div>

				{/* Resource Grid */}
				<div className="library-page__grid">
					{filtered.map((r) => {
						const Icon = iconFor(r.type)
						return (
							<div key={r.title} className="library-page__card">
								<div className="library-page__card-header">
									<span className="library-page__card-icon">
										<Icon className="library-page__card-icon-glyph" />
									</span>
									<div className="library-page__card-heading">
										<h3 className="library-page__card-title">{r.title}</h3>
										<p className="library-page__card-meta">
											{r.category} · {r.type} · {r.size}
										</p>
									</div>
								</div>
								<p className="library-page__card-description">
									{r.description}
								</p>
								<button
									onClick={() =>
										alert(
											"Downloads will be available once the library is connected to storage.",
										)
									}
									className="library-page__card-download">
									<Download className="library-page__card-download-icon" />{" "}
									Download
								</button>
							</div>
						)
					})}
				</div>

				{filtered.length === 0 && (
					<p className="library-page__empty">No resources match your search.</p>
				)}
			</section>
		</>
	)
}
