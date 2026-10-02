import type { Metadata } from "next"
import "./globals.css"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"

export const metadata: Metadata = {
	title:
		"Dawn Analytics SA — Debt Clarity and Financial Literacy for South Africans",
	description:
		"Evidence-based debt-payoff planning built for South African households and small entrepreneurs. Compare avalanche, snowball and consolidation in Rands — privately, on your device.",
	authors: [{ name: "Dawn Analytics Pty Ltd" }],
	openGraph: {
		title:
			"Dawn Analytics SA — Debt Clarity and Financial Literacy for South Africans",
		description:
			"Evidence-based debt-payoff planning built for South African households and small entrepreneurs. Compare avalanche, snowball and consolidation in Rands — privately, on your device.",
		type: "website",
	},
	twitter: {
		card: "summary_large_image",
		site: "@dawnanalyticssa",
	},
}

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	return (
		<html lang="en">
			<head>
				<meta
					name="google-site-verification"
					content="3KXOg4082qd4Qf9EAgdHsbQH5Byt4MSEpCCNH_hNLZk"
				/>
				<meta name="msvalidate.01" content="48B79F8EFD1C4E27995BDB619204D484" />
			</head>
			<body>
				<div>
					<SiteHeader />
					<main>{children}</main>
					<SiteFooter />
				</div>
			</body>
		</html>
	)
}
