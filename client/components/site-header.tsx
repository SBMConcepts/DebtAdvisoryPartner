/* eslint-disable @next/next/no-img-element */
"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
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
	const [open, setOpen] = useState(false)
	const router = useRouter()
	const pathname = usePathname()

	return (
		<>
			<header className="site-header">
				<div className="site-header__container">
					<div className="site-header__brand">
						<a onClick={() => router.push("/")} className="site-header__logo">
							<img
								className="site-header__image"
								src={BrandFull.src}
								alt="Dawn Analytics Logo"
								width="auto"
								height="120"
							/>
						</a>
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
					{/* <div className="site-header__actions">
					<Link href="/tools" className="site-header__cta"></Link>
				</div> */}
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
		</>
	)
}
