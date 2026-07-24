import type { Metadata } from "next"
import { Libre_Baskerville, IBM_Plex_Sans } from "next/font/google"
import "./globals.css"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"

const libreBaskerville = Libre_Baskerville({
	subsets: ["latin"],
	weight: ["400", "700"],
	style: ["normal", "italic"],
	variable: "--font-baskerville",
	display: "swap",
})

const ibmPlexSans = IBM_Plex_Sans({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
	variable: "--font-plex",
	display: "swap",
})

export const metadata: Metadata = {
	title: "D.A.P - Take Control of Your Debt",
	description:
		"Evidence-based debt-payoff planning built for South African households and small entrepreneurs. Compare avalanche, snowball and consolidation in ZAR — privately, on your device.",
	authors: [{ name: "Dawn Analytics Pty Ltd" }],
	openGraph: {
		title: "D.A.P - Take Control of Your Debt",
		description:
			"Evidence-based debt-payoff planning built for South African households and small entrepreneurs. Compare avalanche, snowball and consolidation in ZAR — privately, on your device.",
		type: "website",
	},
	twitter: {
		card: "summary_large_image",
		site: "@debtadvisorypartner",
	},
}

export default function RootLayout({
	children,
}: {
	children: React.ReactNode
}) {
	return (
		<html
			lang="en"
			className={`${libreBaskerville.variable} ${ibmPlexSans.variable}`}>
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
