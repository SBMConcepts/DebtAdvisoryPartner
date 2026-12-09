"use client"

import React from "react"
import { AUTO_GLOSSARY_RULES, type TooltipId } from "@/lib/tooltips"
import { InfoTooltip } from "./info-tooltip"

function escapeRegex(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function annotateSingleText(
	text: string,
	seen: Set<TooltipId>,
	maxTotal: number,
): React.ReactNode {
	if (!text || seen.size >= maxTotal) return text

	type MatchSpan = {
		start: number
		end: number
		matchedText: string
		id: TooltipId
	}

	const spans: MatchSpan[] = []

	for (const rule of AUTO_GLOSSARY_RULES) {
		if (seen.has(rule.id) || seen.size + spans.length >= maxTotal) continue

		const flags = rule.caseSensitive ? "g" : "gi"
		const regex = new RegExp(`\\b(${escapeRegex(rule.pattern)})\\b`, flags)
		let match: RegExpExecArray | null

		while ((match = regex.exec(text)) !== null) {
			const start = match.index
			const end = start + match[0].length
			const overlaps = spans.some((s) => start < s.end && end > s.start)

			if (!overlaps) {
				spans.push({ start, end, matchedText: match[0], id: rule.id })
				seen.add(rule.id)
				break
			}
		}
	}

	if (spans.length === 0) return text

	spans.sort((a, b) => a.start - b.start)
	const nodes: React.ReactNode[] = []
	let cursor = 0

	spans.forEach((span, idx) => {
		if (span.start > cursor) {
			nodes.push(text.slice(cursor, span.start))
		}
		nodes.push(
			<span key={`${span.id}-${idx}`} className="da-term-inline">
				<span className="da-term-highlight">{span.matchedText}</span>
				<InfoTooltip id={span.id} />
			</span>,
		)
		cursor = span.end
	})

	if (cursor < text.length) {
		nodes.push(text.slice(cursor))
	}

	return nodes
}

/**
 * Pure multi-paragraph helper for Article pages, FAQ lists, and Policy sections.
 * Guarantees each term is annotated at most once across the entire page.
 */
export function annotateParagraphsWithTooltips(
	paragraphs: string[],
	maxTooltipsPerPage = 14,
): React.ReactNode[] {
	const seen = new Set<TooltipId>()
	return paragraphs.map((p) => annotateSingleText(p, seen, maxTooltipsPerPage))
}

export function AutoGlossaryText({
	text,
	maxTooltips = 5,
}: {
	text: string
	maxTooltips?: number
}) {
	const seen = new Set<TooltipId>()
	return <>{annotateSingleText(text, seen, maxTooltips)}</>
}
