import type { Metadata } from "next"
import { Libre_Baskerville, IBM_Plex_Sans } from "next/font/google"
import "./globals.css"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import HeroSection from "@/app/(public)/page"
import StrategiesPage from "./(public)/strategies/page"
import HowItWorksPage from "./(public)/howitworks/page"
import FaqPage from "./(public)/faq/page"
import Testimonial from "./(public)/testimonial/page"
import ClosingCTA from "./(public)/cta/page"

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

export default function HomePage() {
	return (
		<html
			lang="en"
			className={`${libreBaskerville.variable} ${ibmPlexSans.variable}`}>
			<body>
				<div>
					<SiteHeader />
					<main className="flex-1">
						<HeroSection />
						<StrategiesPage />
						<HowItWorksPage />
						<Testimonial />
						<FaqPage />
						<ClosingCTA />
					</main>
					<SiteFooter />
				</div>
			</body>
		</html>
	)
}
