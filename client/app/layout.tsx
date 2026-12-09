import type { Metadata } from "next"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { ChunkErrorHandler } from "@/components/chunk-error-handler"
import "./globals.css"
import "@/components/tooltip/tooltip.css"
import { TooltipProvider } from "@/components/tooltip/tooltip-provider"

const siteUrl = "https://www.dawn-analytics.com"
export const metadata: Metadata = {
	metadataBase: new URL(siteUrl),
	title: {
		default:
			"Dawn Analytics SA — Debt Clarity and Financial Literacy for South Africans",
		template: "%s | Dawn Analytics SA",
	},
	description:
		"Educational debt-analysis tools and financial literacy resources for South Africans. Not regulated financial or debt-counselling advice.",
	authors: [{ name: "Dawn Analytics Pty Ltd" }],
	alternates: {
		canonical: "/",
	},
	robots: {
		index: true,
		follow: true,
	},
	verification: {
		google: "3KXOg4082qd4Qf9EAgdHsbQH5Byt4MSEpCCNH_hNLZk",
	},
	openGraph: {
		title:
			"Dawn Analytics SA — Debt Clarity and Financial Literacy for South Africans",
		description:
			"Educational debt-analysis tools and financial literacy resources for South Africans.",
		type: "website",
		url: siteUrl,
		siteName: "Dawn Analytics SA",
		locale: "en",
	},
	twitter: {
		card: "summary_large_image",
		site: "@dawnanalytics.sa",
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
				<meta charSet="UTF-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1.0" />
			</head>
			<body>
				<ChunkErrorHandler />
				<div className="flex flex-col min-h-screen">
					<SiteHeader />
					<main className="flex-1">{children}</main>
					<SiteFooter />
					<TooltipProvider>{children}</TooltipProvider>
				</div>
			</body>
		</html>
	)
}
