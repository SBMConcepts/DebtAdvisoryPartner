"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

const items = [
	{ href: "/portal", label: "My submissions", exact: true },
	{ href: "/portal/article", label: "Write article" },
	{ href: "/portal/resource", label: "Upload resource" },
	{ href: "/portal/review", label: "Review queue" },
]

export function PortalNavigation() {
	const pathname = usePathname()

	return (
		<nav className="portal-navigation" aria-label="Contributor portal">
			{items.map((item) => {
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
