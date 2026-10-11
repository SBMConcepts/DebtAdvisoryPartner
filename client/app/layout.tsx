import type { Metadata } from "next"
import "./globals.css"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"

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
		locale: "en_ZA",
	},
	twitter: {
		card: "summary_large_image",
		site: "@dawnanalytics.sa",
	},
}

const structuredData = [
	{
		"@context": "https://schema.org",
		"@type": "Organization",
		name: "Dawn Analytics SA",
		legalName: "Dawn Analytics Pty Ltd",
		url: siteUrl,
		description:
			"Educational debt-analysis tools and financial literacy resources for South Africans.",
	},
	{
		"@context": "https://schema.org",
		"@type": "WebSite",
		name: "Dawn Analytics SA",
		url: siteUrl,
		description:
			"Educational debt-analysis tools and financial literacy resources for South Africans.",
	},
	{
		"@context": "https://schema.org",
		"@type": "Organization",
		name: "Dawn Analytics SA",
		legalName: "Dawn Analytics Pty Ltd",
		url: siteUrl,
		description:
			"Educational debt-analysis tools and financial literacy resources for South Africans.",
		sameAs: ["https://www.linkedin.com/company/dawn-analytics-sa/"],
	},
]

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	return (
		<html lang="en-ZA">
			<head></head>
			<body>
				<script
					type="application/ld+json"
					dangerouslySetInnerHTML={{
						__html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
					}}
				/>
				<div className="flex flex-col min-h-screen">
					<SiteHeader />
					<main className="flex-1">{children}</main>
					<SiteFooter />
				</div>
			</body>
		</html>
	)
}
