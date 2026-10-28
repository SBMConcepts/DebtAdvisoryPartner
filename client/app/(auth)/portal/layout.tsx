import type { Metadata } from "next"
import type { ReactNode } from "react"
import { PortalNavigation } from "./portal-navigation"
import { LogoutButton } from "./logout-button"

export const metadata: Metadata = {
	title: "Dawn Analytics Portal",
	description:
		"Submit and manage articles and library resources for Dawn Analytics.",
	robots: { index: false, follow: false },
}

export default async function PortalLayout({
	children,
}: Readonly<{ children: ReactNode }>) {
	return (
		<div className="portal-layout">
			<aside className="portal-sidebar">
				<PortalNavigation />
				<div className="mt-8 hidden md:block">
					<LogoutButton />
				</div>
			</aside>
			<main className="portal-main">{children}</main>
		</div>
	)
}
