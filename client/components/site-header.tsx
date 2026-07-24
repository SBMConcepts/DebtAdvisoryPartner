"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Menu, X, ShieldCheck } from "lucide-react"
import "./header.css"
const nav = [
	{ href: "/", label: "Home" },
	{ href: "/tools", label: "Debt Tool" },
	{ href: "/blog", label: "Articles" },
	{ href: "/library", label: "Library" },
	{ href: "/about", label: "About" },
] as const

export function SiteHeader() {
	const [open, setOpen] = useState(false)
	const pathname = usePathname()

	return (
		<header className="site-header">
			<div className="site-header__container">
				<div className="site-header__brand">
					<Link href="/" className="site-header__logo">
						<span className="site-header__logo-icon">
							<ShieldCheck className="h-5 w-5" />
						</span>
						<span className="site-header__logo-text">D.A.P</span>
					</Link>
				</div>

				<nav className="site-header__nav">
					{nav.map((n) => {
						const isActive = pathname === n.href
						return (
							<Link
								key={n.href}
								href={n.href}
								className={`site-header__nav-link ${
									isActive ?
										"site-header__nav-link--active"
									:	"site-header__nav-link--inactive"
								}`}>
								{n.label}
							</Link>
						)
					})}
				</nav>
				<div className="site-header__actions">
					<Link href="/tools" className="site-header__cta">
						Start Free Plan
					</Link>
				</div>
				<button
					className="site-header__menu-toggle"
					onClick={() => setOpen((v) => !v)}
					aria-label="Toggle menu">
					{open ?
						<X className="h-5 w-5" />
					:	<Menu className="h-5 w-5" />}
				</button>
			</div>
			{open && (
				<div className="site-header__mobile-menu">
					<div className="site-header__mobile-menu-links">
						{nav.map((n) => {
							const isActive = pathname === n.href
							return (
								<Link
									key={n.href}
									href={n.href}
									onClick={() => setOpen(false)}
									className={`site-header__mobile-menu-link ${
										isActive ?
											"site-header__mobile-menu-link--active"
										:	"site-header__mobile-menu-link--inactive"
									}`}>
									{n.label}
								</Link>
							)
						})}
					</div>
				</div>
			)}
		</header>
	)
}
