import type { Metadata } from "next"
import type { ReactNode } from "react"
import { PortalNavigation } from "./portal-navigation"
import "./portal.css"

export const metadata: Metadata = {
	title: "Contributor portal",
	description:
		"Submit and manage articles and library resources for Dawn Analytics.",
	robots: {
		index: false,
		follow: false,
	},
}

export default function PortalLayout({
	children,
}: Readonly<{ children: ReactNode }>) {
	return (
		<section className="portal-shell">
			<header className="portal-shell__header">
				<div>
					<p className="portal-shell__eyebrow">Dawn Analytics</p>
					<h1>Contributor portal</h1>
				</div>
				<p className="portal-shell__access-state" role="status">
					Access setup in progress
				</p>
			</header>
			<PortalNavigation />
			<div className="portal-shell__content">{children}</div>
		</section>
	)
}
