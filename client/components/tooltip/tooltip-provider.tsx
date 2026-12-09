"use client"

import React, {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react"
import {
	ALL_TOOLTIP_ENTRIES,
	getTooltip,
	TOOLTIP_SECTIONS,
	type TooltipId,
} from "@/lib/tooltips"

interface TooltipContextValue {
	activeTermId: TooltipId | null
	isGlossaryOpen: boolean
	openTermDetail: (id: TooltipId, returnFocusEl?: HTMLElement | null) => void
	openGlossary: (
		initialSection?: string,
		returnFocusEl?: HTMLElement | null,
	) => void
	closeDrawer: () => void
}

const TooltipContext = createContext<TooltipContextValue | null>(null)

export function useTooltipDrawer(): TooltipContextValue {
	const ctx = useContext(TooltipContext)
	if (!ctx) {
		return {
			activeTermId: null,
			isGlossaryOpen: false,
			openTermDetail: () => undefined,
			openGlossary: () => undefined,
			closeDrawer: () => undefined,
		}
	}
	return ctx
}

export function TooltipProvider({ children }: { children: React.ReactNode }) {
	const [activeTermId, setActiveTermId] = useState<TooltipId | null>(null)
	const [isGlossaryOpen, setIsGlossaryOpen] = useState(false)
	const [searchQuery, setSearchQuery] = useState("")
	const [sectionFilter, setSectionFilter] = useState<string>("ALL")

	const closeButtonRef = useRef<HTMLButtonElement | null>(null)
	const returnFocusRef = useRef<HTMLElement | null>(null)

	const isOpen = activeTermId !== null || isGlossaryOpen

	const openTermDetail = useCallback(
		(id: TooltipId, returnFocusEl?: HTMLElement | null) => {
			if (returnFocusEl) returnFocusRef.current = returnFocusEl
			setIsGlossaryOpen(false)
			setActiveTermId(id)
		},
		[],
	)

	const openGlossary = useCallback(
		(initialSection = "ALL", returnFocusEl?: HTMLElement | null) => {
			if (returnFocusEl) returnFocusRef.current = returnFocusEl
			setActiveTermId(null)
			setSectionFilter(initialSection)
			setSearchQuery("")
			setIsGlossaryOpen(true)
		},
		[],
	)

	const closeDrawer = useCallback(() => {
		setActiveTermId(null)
		setIsGlossaryOpen(false)
		requestAnimationFrame(() => {
			returnFocusRef.current?.focus()
		})
	}, [])

	useEffect(() => {
		if (!isOpen) return

		closeButtonRef.current?.focus()
		const prevOverflow = document.body.style.overflow
		document.body.style.overflow = "hidden"

		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.stopPropagation()
				closeDrawer()
			}
		}

		window.addEventListener("keydown", onKeyDown)
		return () => {
			document.body.style.overflow = prevOverflow
			window.removeEventListener("keydown", onKeyDown)
		}
	}, [isOpen, closeDrawer])

	const activeEntry = activeTermId ? getTooltip(activeTermId) : null

	const filteredEntries = useMemo(() => {
		const q = searchQuery.trim().toLowerCase()
		return ALL_TOOLTIP_ENTRIES.filter((item) => {
			const matchesSection =
				sectionFilter === "ALL" || item.sectionNumber === sectionFilter
			if (!matchesSection) return false
			if (!q) return true
			return (
				item.term.toLowerCase().includes(q) ||
				item.shortTooltip.toLowerCase().includes(q) ||
				item.plainLanguageExplanation.toLowerCase().includes(q)
			)
		})
	}, [searchQuery, sectionFilter])

	const contextValue = useMemo(
		() => ({
			activeTermId,
			isGlossaryOpen,
			openTermDetail,
			openGlossary,
			closeDrawer,
		}),
		[activeTermId, isGlossaryOpen, openTermDetail, openGlossary, closeDrawer],
	)

	return (
		<TooltipContext.Provider value={contextValue}>
			{children}

			{isOpen && (
				<div
					className="da-drawer-backdrop"
					role="presentation"
					onClick={closeDrawer}>
					<aside
						className="da-drawer-panel"
						role="dialog"
						aria-modal="true"
						aria-labelledby="da-drawer-title"
						onClick={(e) => e.stopPropagation()}>
						<div className="da-drawer-header">
							<div>
								{activeEntry ?
									<span className="da-drawer-eyebrow">
										Section {activeEntry.sectionNumber} &bull;{" "}
										{activeEntry.sectionTitle}
									</span>
								:	<span className="da-drawer-eyebrow">
										Dawn Analytics SA &bull; 80 Credit &amp; Debt Terms
									</span>
								}
								<h2 id="da-drawer-title" className="da-drawer-title">
									{activeEntry ?
										activeEntry.term
									:	"South African Financial Glossary"}
								</h2>
							</div>
							<button
								ref={closeButtonRef}
								type="button"
								className="da-drawer-close"
								aria-label="Close terminology guide"
								onClick={closeDrawer}>
								&times;
							</button>
						</div>

						{activeEntry ?
							<div className="da-drawer-body">
								<p className="da-drawer-summary">{activeEntry.shortTooltip}</p>

								<div className="da-drawer-section">
									<h3 className="da-drawer-heading">
										Plain-Language Explanation
									</h3>
									<p className="da-drawer-copy">
										{activeEntry.plainLanguageExplanation}
									</p>
								</div>

								<div className="da-drawer-card da-drawer-card--zar">
									<h3 className="da-drawer-heading">In Practice (ZAR)</h3>
									<p className="da-drawer-copy">{activeEntry.exampleZar}</p>
								</div>

								{activeEntry.watchOut && (
									<div
										className="da-drawer-card da-drawer-card--warn"
										role="note">
										<h3 className="da-drawer-heading">Watch-Out / Tip</h3>
										<p className="da-drawer-copy">{activeEntry.watchOut}</p>
									</div>
								)}

								<div className="da-drawer-footer-nav">
									<button
										type="button"
										className="da-drawer-link-btn"
										onClick={() => openGlossary(activeEntry.sectionNumber)}>
										Browse all terms in {activeEntry.sectionTitle} &rarr;
									</button>
									<button
										type="button"
										className="da-drawer-secondary-btn"
										onClick={() => openGlossary("ALL")}>
										View all 80 terms
									</button>
								</div>
							</div>
						:	<div className="da-drawer-body">
								<div className="da-glossary-controls">
									<input
										type="search"
										className="da-glossary-search"
										placeholder="Search terms (e.g. EAC, Repo Rate, Balloon, NCR)..."
										aria-label="Search financial glossary terms"
										value={searchQuery}
										onChange={(e) => setSearchQuery(e.target.value)}
									/>
									<select
										className="da-glossary-select"
										aria-label="Filter glossary by category"
										value={sectionFilter}
										onChange={(e) => setSectionFilter(e.target.value)}>
										<option value="ALL">
											All 8 Sections ({ALL_TOOLTIP_ENTRIES.length})
										</option>
										{TOOLTIP_SECTIONS.map((sec) => (
											<option key={sec.number} value={sec.number}>
												{sec.number}. {sec.title}
											</option>
										))}
									</select>
								</div>

								<ul className="da-glossary-list">
									{filteredEntries.map((item) => (
										<li key={item.id} className="da-glossary-item">
											<button
												type="button"
												className="da-glossary-item-btn"
												onClick={() => setActiveTermId(item.id)}>
												<span className="da-glossary-item-title">
													{item.term}
												</span>
												<span className="da-glossary-item-desc">
													{item.shortTooltip}
												</span>
											</button>
										</li>
									))}
									{filteredEntries.length === 0 && (
										<li className="da-glossary-empty">
											No matching terms found. Try another keyword.
										</li>
									)}
								</ul>
							</div>
						}
					</aside>
				</div>
			)}
		</TooltipContext.Provider>
	)
}
