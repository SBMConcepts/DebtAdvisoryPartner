import type { Metadata } from "next"
import type { ReactNode } from "react"
import { PortalNavigation } from "./portal-navigation"
import { requirePortalUser } from "@/lib/auth"
import { LogoutButton } from "./logout-button"
import "./portal.css"

export const metadata: Metadata = {
	title: "Contributor portal",
	description:
		"Submit and manage articles and library resources for Dawn Analytics.",
	robots: { index: false, follow: false },
}

export default async function PortalLayout({
	children,
}: Readonly<{ children: ReactNode }>) {
	// Directly leverages your auth.ts for secure, server-side validation
	const user = await requirePortalUser()

	return (
		<section className="portal-shell">
			<header className="portal-shell__header">
				<div>
					<p className="portal-shell__eyebrow">Dawn Analytics</p>
					<h1>Contributor portal</h1>
				</div>
				<p className="portal-shell__access-state" role="status">
					{user.email} | {user.role.toLowerCase()}
				</p>
				<LogoutButton />
			</header>
			<PortalNavigation />
			<div className="portal-shell__content">{children}</div>
		</section>
	)
}
