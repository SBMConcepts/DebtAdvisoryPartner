/* eslint-disable @next/next/no-img-element */

import Link from "next/link"
import { Menu, X } from "lucide-react"
import "./header.css"

const nav = [
	{ href: "/", label: "Home" },
	{ href: "/tools", label: "Debt Tool" },
	{ href: "/blog", label: "Articles" },
	{ href: "/library", label: "Library" },
	{ href: "/about", label: "About" },
]

import BrandFull from "@/public/dawn_analytics_logo.png"

export function SiteHeader() {
	return (
		<header className="site-header">
			<div className="site-header__container">
				<div className="site-header__brand">
					<Link href="/" className="site-header__logo">
						<img
							className="site-header__image"
							src={BrandFull.src}
							alt="Dawn Analytics Logo"
							width="auto"
							height="120"
						/>
					</Link>
				</div>

				<nav className="site-header__nav" aria-label="Primary navigation">
					{nav.map((item) => (
						<Link
							key={item.href}
							href={item.href}
							className="site-header__nav-link site-header__nav-link--inactive">
							{item.label}
						</Link>
					))}
				</nav>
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
							{nav.map((item) => (
								<Link
									key={item.href}
									href={item.href}
									className="site-header__mobile-menu-link site-header__mobile-menu-link--inactive">
									{item.label}
								</Link>
							))}
						</nav>
					</div>
				</details>
			</div>
		</header>
	)
}
