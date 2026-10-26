"use client"

import { useEffect } from "react"

const RELOAD_KEY = "last_chunk_reload"
const RELOAD_COOLDOWN_MS = 10_000 // 10-second guard to prevent infinite refresh loops

export function ChunkErrorHandler() {
	useEffect(() => {
		function isChunkError(error: unknown): boolean {
			if (!error) return false
			const message =
				typeof error === "string" ? error
				: error instanceof Error ? error.message
				: ""

			return (
				message.includes("ChunkLoadError") ||
				message.includes("Loading chunk") ||
				message.includes("Failed to fetch dynamically imported module") ||
				message.includes("error loading dynamically imported module")
			)
		}

		function handleChunkFailure(error: unknown) {
			if (!isChunkError(error)) return

			const lastReload = Number(sessionStorage.getItem(RELOAD_KEY) || "0")
			const now = Date.now()

			if (now - lastReload > RELOAD_COOLDOWN_MS) {
				sessionStorage.setItem(RELOAD_KEY, String(now))
				// Force a bypass-cache hard reload to fetch the newly deployed HTML and chunks
				window.location.reload()
			}
		}

		function onError(event: ErrorEvent) {
			handleChunkFailure(event.error || event.message)
		}

		function onUnhandledRejection(event: PromiseRejectionEvent) {
			handleChunkFailure(event.reason)
		}

		window.addEventListener("error", onError)
		window.addEventListener("unhandledrejection", onUnhandledRejection)

		return () => {
			window.removeEventListener("error", onError)
			window.removeEventListener("unhandledrejection", onUnhandledRejection)
		}
	}, [])

	return null
}
