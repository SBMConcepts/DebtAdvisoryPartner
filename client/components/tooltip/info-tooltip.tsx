"use client"

import React, { useCallback, useEffect, useId, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { getTooltip, type TooltipId } from "@/lib/tooltips"
import { useTooltipDrawer } from "./tooltip-provider"

interface InfoTooltipProps {
	id: TooltipId
	className?: string
	showLearnMore?: boolean
}

interface Coords {
	top: number
	left: number
	placement: "top" | "bottom"
}

export function InfoTooltip({
	id,
	className = "",
	showLearnMore = true,
}: InfoTooltipProps) {
	const entry = getTooltip(id)
	const { openTermDetail } = useTooltipDrawer()
	const reactId = useId()
	const tooltipDomId = `da-tip-${reactId}`

	const [isOpen, setIsOpen] = useState(false)
	const [coords, setCoords] = useState<Coords>({
		top: 0,
		left: 0,
		placement: "top",
	})

	const triggerRef = useRef<HTMLButtonElement | null>(null)
	const popoverRef = useRef<HTMLDivElement | null>(null)
	const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

	const clearCloseTimer = useCallback(() => {
		if (closeTimerRef.current) {
			clearTimeout(closeTimerRef.current)
			closeTimerRef.current = null
		}
	}, [])

	const scheduleClose = useCallback(() => {
		clearCloseTimer()
		closeTimerRef.current = setTimeout(() => {
			setIsOpen(false)
		}, 150)
	}, [clearCloseTimer])

	const updatePosition = useCallback(() => {
		const btn = triggerRef.current
		if (!btn || typeof window === "undefined") return

		const rect = btn.getBoundingClientRect()
		const viewportW = window.innerWidth
		const maxPopoverW = Math.min(308, viewportW - 24)
		const estimatedHeight = 128

		const placeBottom = rect.top < estimatedHeight + 16
		const centeredLeft = rect.left + rect.width / 2 - maxPopoverW / 2
		const clampedLeft = Math.max(
			12,
			Math.min(centeredLeft, viewportW - maxPopoverW - 12),
		)

		setCoords({
			top: placeBottom ? rect.bottom + 8 : rect.top - 8,
			left: clampedLeft,
			placement: placeBottom ? "bottom" : "top",
		})
	}, [])

	useEffect(() => {
		if (!isOpen) return
		updatePosition()

		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				setIsOpen(false)
				triggerRef.current?.focus()
			}
		}

		const onPointerDown = (e: MouseEvent | TouchEvent) => {
			const target = e.target as Node
			if (
				!triggerRef.current?.contains(target) &&
				!popoverRef.current?.contains(target)
			) {
				setIsOpen(false)
			}
		}

		window.addEventListener("keydown", onKeyDown)
		window.addEventListener("resize", updatePosition)
		window.addEventListener("scroll", updatePosition, true)
		document.addEventListener("mousedown", onPointerDown)
		document.addEventListener("touchstart", onPointerDown, { passive: true })

		return () => {
			window.removeEventListener("keydown", onKeyDown)
			window.removeEventListener("resize", updatePosition)
			window.removeEventListener("scroll", updatePosition, true)
			document.removeEventListener("mousedown", onPointerDown)
			document.removeEventListener("touchstart", onPointerDown)
		}
	}, [isOpen, updatePosition])

	useEffect(() => () => clearCloseTimer(), [clearCloseTimer])

	if (!entry) return null

	const supportsHover = () =>
		typeof window !== "undefined" &&
		window.matchMedia("(hover: hover) and (pointer: fine)").matches

	return (
		<span className={`da-tooltip-anchor ${className}`.trim()}>
			<button
				ref={triggerRef}
				type="button"
				className="da-tooltip-trigger"
				aria-label={`Explain ${entry.term}`}
				aria-expanded={isOpen}
				aria-describedby={isOpen ? tooltipDomId : undefined}
				onClick={(e) => {
					// Prevent enclosing <label> or <Link> from hijacking clicks/taps
					e.preventDefault()
					e.stopPropagation()
					clearCloseTimer()
					updatePosition()
					setIsOpen((prev) => !prev)
				}}
				onMouseEnter={() => {
					if (!supportsHover()) return
					clearCloseTimer()
					updatePosition()
					setIsOpen(true)
				}}
				onMouseLeave={() => {
					if (!supportsHover()) return
					scheduleClose()
				}}
				onFocus={() => {
					clearCloseTimer()
					updatePosition()
					setIsOpen(true)
				}}
				onBlur={(e) => {
					const next = e.relatedTarget as Node | null
					if (next && popoverRef.current?.contains(next)) return
					setIsOpen(false)
				}}>
				<span aria-hidden="true" className="da-tooltip-glyph">
					i
				</span>
			</button>

			{isOpen &&
				typeof document !== "undefined" &&
				createPortal(
					<div
						ref={popoverRef}
						id={tooltipDomId}
						role="tooltip"
						className={`da-tooltip-popover da-tooltip-popover--${coords.placement}`}
						style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
						onMouseEnter={clearCloseTimer}
						onMouseLeave={() => {
							if (supportsHover()) scheduleClose()
						}}>
						<strong className="da-tooltip-term">{entry.term}</strong>
						<p className="da-tooltip-short">{entry.shortTooltip}</p>
						{showLearnMore && (
							<button
								type="button"
								className="da-tooltip-more"
								onClick={(e) => {
									e.preventDefault()
									e.stopPropagation()
									setIsOpen(false)
									openTermDetail(id, triggerRef.current)
								}}>
								Learn more &amp; ZAR example &rarr;
							</button>
						)}
					</div>,
					document.body,
				)}
		</span>
	)
}

export function TermWithTooltip({
	id,
	children,
	className = "",
}: {
	id: TooltipId
	children?: React.ReactNode
	className?: string
}) {
	const entry = getTooltip(id)
	return (
		<span className={`da-term-inline ${className}`.trim()}>
			<span>{children ?? entry?.term}</span>
			<InfoTooltip id={id} />
		</span>
	)
}

export function GlossaryTrigger({
	label = "Financial Glossary (80 SA Terms)",
	section = "ALL",
	className = "",
}: {
	label?: string
	section?: string
	className?: string
}) {
	const { openGlossary } = useTooltipDrawer()
	return (
		<button
			type="button"
			className={`da-glossary-trigger ${className}`.trim()}
			onClick={(e) => openGlossary(section, e.currentTarget)}>
			{label}
		</button>
	)
}
