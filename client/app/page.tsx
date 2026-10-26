"use client"
import HeroSection from "@/app/(public)/page"
import StrategiesPage from "./(public)/strategies/page"
import HowItWorksPage from "@/app/(public)/howitworks/page"
import FaqPage from "./(public)/faq/page"
import Testimonial from "./(public)/testimonial/page"
import ClosingCTA from "./(public)/cta/page"
import "./globals.css"

export default function HomePage() {
	return (
		<>
			<HeroSection />
			<StrategiesPage />
			<HowItWorksPage />
			<Testimonial />
			<FaqPage />
			<ClosingCTA />
		</>
	)
}
