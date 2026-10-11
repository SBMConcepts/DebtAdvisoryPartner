/* eslint-disable @next/next/no-img-element */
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
			<section className="library-section">
				<div className="library-section__grid">
					<div>
						<p className="library-section__eyebrow">Resource Library</p>
						<h1 className="library-section__title">Resource Library</h1>
						<p className="library-section__description">
							Curated PDFs, Excel models and worksheets to help you budget,
							track debt and build long-term wealth.
						</p>
					</div>
					<img
						src={libraryResources.src}
						alt="South African small business owner organising her finances"
						width={1536}
						height={1024}
						className="aspect-3/2 w-full rounded-lg border border-border object-cover shadow-(--shadow-soft)"
					/>
				</div>
			</section>

			{/* Filters & Search */}
			<section className="library-filters-section">
				<div className="library-section__toolbar">
					<div className="library-section__filters">
						{cats.map((c) => (
							<button
								key={c}
								onClick={() => setCat(c)}
								className={`library-section__filter-btn ${cat === c ? "library-section__filter-btn--active" : ""}`}>
								{c}
							</button>
						))}
					</div>
					<div className="library-section__search">
						<Search className="library-section__search-icon" />
						<input
							type="text"
							placeholder="Search resources..."
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							className="library-section__search-input"
						/>
					</div>
				</div>
			</section>

			{/* Resource Grid */}
			<section className="library-resources-section__grid">
				{filtered.map((r) => {
					const Icon = iconFor(r.type)
					return (
						<div key={r.title} className="library-section__card">
							<div className="library-section__card-header">
								<span className="library-section__card-icon">
									<Icon className="library-section__card-icon-glyph" />
								</span>
								<div className="library-section__card-heading">
									<h3 className="library-section__card-title">{r.title}</h3>
									<p className="library-section__card-meta">
										{r.category} · {r.type} · {r.size}
									</p>
								</div>
							</div>
							<p className="library-section__card-description">
								{r.description}
							</p>
							<button
								onClick={() =>
									alert(
										"Downloads will be available once the library is connected to storage.",
									)
								}
								className="library-section__card-download">
								<Download className="library-section__card-download-icon" />{" "}
								Download
							</button>
						</div>
					)
				})}
			</section>

			{filtered.length === 0 && (
				<p className="library-section__empty">
					No resources match your search.
				</p>
			)}
		</>
	)
}
