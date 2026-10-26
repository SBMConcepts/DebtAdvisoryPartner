"use client"
import "./portal.css"

export default function PortalError({ reset }: { reset: () => void }) {
	return (
		<section className="portal-empty-state">
			<h2>Portal temporarily unavailable</h2>
			<p role="alert">We could not verify your session. Please try again.</p>
			<button type="button" className="portal-button" onClick={reset}>
				Try again
			</button>
		</section>
	)
}
