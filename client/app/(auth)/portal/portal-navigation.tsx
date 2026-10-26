"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
	FileText,
	UserRound,
	FilePlus,
	UploadCloud,
	ClipboardCheck,
	Mail,
} from "lucide-react"

const items = [
	{ href: "/portal", label: "Your submissions", icon: FileText },
	{ href: "/portal/profile", label: "Your profile", icon: UserRound },
	{ href: "/portal/article", label: "Write an article", icon: FilePlus },
	{ href: "/portal/resource", label: "Upload a resource", icon: UploadCloud },
	{ href: "/portal/review", label: "Review queue", icon: ClipboardCheck },
	{ href: "/portal/invitations", label: "Invitations", icon: Mail },
]

export function PortalNavigation() {
	const pathname = usePathname()

	return (
		<nav className="portal-navigation" aria-label="Contributor portal">
			{items.map((item) => {
				// Exact match for the root /portal, otherwise check if it starts with the sub-path
				const active =
					item.href === "/portal" ?
						pathname === item.href
					:	pathname.startsWith(item.href)

				return (
					<Link
						key={item.href}
						href={item.href}
						prefetch={false}
						aria-current={active ? "page" : undefined}
						className={`portal-navigation__link${active ? " is-active" : ""}`}
						style={{
							display: "inline-flex",
							alignItems: "center",
							gap: "6px",
						}}>
						<item.icon size={16} aria-hidden="true" />
						{item.label}
					</Link>
				)
			})}
		</nav>
	)
}
