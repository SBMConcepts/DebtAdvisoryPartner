"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Menu, X, ShieldCheck } from "lucide-react"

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
		<header className="sticky top-0 z-40 w-full border-b border-border bg-background/85 backdrop-blur supports-backdrop-filter:bg-background/70">
			<div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
				<Link href="/" className="flex items-center gap-2">
					<span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
						<ShieldCheck className="h-4 w-4" />
					</span>
					<span className="text-base font-semibold tracking-tight">
						Tally Debt Advisory
					</span>
				</Link>
				<nav className="hidden items-center gap-1 md:flex">
					{nav.map((n) => {
						const isActive = pathname === n.href
						return (
							<Link
								key={n.href}
								href={n.href}
								className={`px-3 py-2 text-sm font-medium transition-colors hover:text-foreground ${
									isActive ?
										"rounded-md bg-secondary text-foreground"
									:	"text-muted-foreground"
								}`}>
								{n.label}
							</Link>
						)
					})}
				</nav>
				<div className="hidden md:block">
					<Link
						href="/tools"
						className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-95">
						Start Free Plan
					</Link>
				</div>
				<button
					className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border md:hidden"
					onClick={() => setOpen((v) => !v)}
					aria-label="Toggle menu">
					{open ?
						<X className="h-4 w-4" />
					:	<Menu className="h-4 w-4" />}
				</button>
			</div>
			{open && (
				<div className="border-t border-border bg-background md:hidden">
					<div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3">
						{nav.map((n) => {
							const isActive = pathname === n.href
							return (
								<Link
									key={n.href}
									href={n.href}
									onClick={() => setOpen(false)}
									className={`rounded-md px-3 py-2 text-base font-medium transition-colors ${
										isActive ?
											"bg-secondary text-foreground"
										:	"text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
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
