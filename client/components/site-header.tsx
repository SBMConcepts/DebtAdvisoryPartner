"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"
/* eslint-disable @next/next/no-img-element */

const nav = [
	{ href: "/", label: "Home" },
	{ href: "/tools", label: "Debt Tool" },
	{ href: "/articles", label: "Articles" },
	{ href: "/library", label: "Library" },
	{ href: "/about", label: "About" },
	{ href: "/portal", label: "Contributor Portal" },
]

export function SiteHeader() {
	const pathname = usePathname()

	return (
		<header className="site-header">
			<div className="site-header__container">
				<div className="site-header__brand">
					<Link href="/" className="site-header__logo " prefetch={false}>
						<img
							className="site-header__image"
							src="/dawn_analytics_logo.png"
							alt="Dawn Analytics Logo"
							width={846}
							height={240}
						/>
					</Link>
				</div>

				<nav className="site-header__nav" aria-label="Primary navigation">
					{nav.map((item) => {
						const isActive =
							item.href === "/" ?
								pathname === item.href
							:	pathname === item.href || pathname.startsWith(`${item.href}/`)

						return (
							<Link
								key={item.href}
								href={item.href}
								prefetch={false}
								aria-current={isActive ? "page" : undefined}
								className={`site-header__nav-link site-header__nav-link--${isActive ? "active" : "inactive"}`}>
								{item.label}
							</Link>
						)
					})}
				</nav>

				<div className="hidden md:flex items-center gap-3 shrink-0">
					<Link
						href="/portal"
						prefetch={false}
						className={`site-header__nav-link site-header__nav-link--${pathname === "/portal" ? "active" : "inactive"}`}>
						Portal
					</Link>
				</div>

				<details className="site-header__mobile-disclosure">
					<summary
						className="site-header__menu-toggle"
						aria-label="Toggle menu">
						<Menu className="site-header__menu-toggle-icon" />
						<X className="site-header__menu-close-icon" />
					</summary>
					<div className="site-header__mobile-menu">
						<nav
							className="site-header__mobile-menu-links"
							aria-label="Mobile navigation">
							{nav.map((item) => {
								const isActive =
									item.href === "/" ?
										pathname === item.href
									:	pathname === item.href ||
										pathname.startsWith(`${item.href}/`)

								return (
									<Link
										key={item.href}
										href={item.href}
										prefetch={false}
										aria-current={isActive ? "page" : undefined}
										className={`site-header__mobile-menu-link site-header__mobile-menu-link--${isActive ? "active" : "inactive"}`}>
										{item.label}
									</Link>
								)
							})}
							<Link
								href="/portal"
								prefetch={false}
								className={`site-header__mobile-menu-link site-header__mobile-menu-link--${pathname === "/portal" ? "active" : "inactive"}`}>
								Contributor Portal
							</Link>
						</nav>
					</div>
				</details>
			</div>
		</header>
	)
}
