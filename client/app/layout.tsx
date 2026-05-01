import type { Metadata } from "next"
import "./globals.css"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"

export const metadata: Metadata = {
	title: "Debt Advisory Partner",
	description:
		"Build a clear plan to pay off debt. Avalanche, snowball and consolidation tools.",
	openGraph: {
		title: "Debt Advisory Partner for South Africans",
		description:
			"Build a clear plan to pay off debt. Avalanche, snowball and consolidation tools.",
		type: "website",
	},
}

export default function RootLayout({
	children,
}: {
	children: React.ReactNode
}) {
	return (
		<html lang="en">
			<body className="min-h-screen antialiased ">
				<div className="relative flex min-h-screen flex-col">
					<SiteHeader />
					<main className="flex-1">{children}</main>
					<SiteFooter />
				</div>
			</body>
		</html>
	)
}
