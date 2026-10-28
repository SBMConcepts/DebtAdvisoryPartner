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
	{ href: "/portal", label: "Dashboard", icon: FileText },
	{ href: "/portal/profile", label: "Profile", icon: UserRound },
	{ href: "/portal/article", label: "Articles", icon: FilePlus },
	{ href: "/portal/resource", label: "Resources", icon: UploadCloud },
	{ href: "/portal/review", label: "Reviews", icon: ClipboardCheck },
	{ href: "/portal/invitations", label: "Invitations", icon: Mail },
]

export function PortalNavigation() {
	const pathname = usePathname()

	return (
		<nav className="portal-nav" aria-label="Portal navigation">
			{items.map((item) => {
				const isActive =
					item.href === "/portal" ?
						pathname === item.href
					:	pathname.startsWith(item.href)

				return (
					<Link
						key={item.href}
						href={item.href}
						prefetch={false}
						aria-current={isActive ? "page" : undefined}
						className={`portal-nav__link ${
							isActive ? "portal-nav__link--active" : ""
						}`}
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
