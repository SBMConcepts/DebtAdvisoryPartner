"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { PortalRole } from "@/lib/auth"

const items = [
	{ href: "/portal/submissions", label: "My submissions", exact: true },
	{ href: "/portal/article", label: "Write article" },
	{ href: "/portal/resource", label: "Upload resource" },
	{ href: "/portal/review", label: "Review queue" },
	{ href: "/portal/invitations", label: "Invitations" },
]

export function PortalNavigation({ role }: { role: PortalRole }) {
	const pathname = usePathname()

	return (
		<nav className="portal-navigation" aria-label="Contributor portal">
			{items
				.filter(
					(item) =>
						(item.href !== "/portal/review" || role !== "CONTRIBUTOR") &&
						(item.href !== "/portal/invitations" || role === "ADMIN"),
				)
				.map((item) => {
					const active =
						item.exact ? pathname === item.href : pathname.startsWith(item.href)

					return (
						<Link
							key={item.href}
							href={item.href}
							aria-current={active ? "page" : undefined}
							className={`portal-navigation__link${active ? " is-active" : ""}`}>
							{item.label}
						</Link>
					)
				})}
		</nav>
	)
}
