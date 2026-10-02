import "./faq.css"

const faqs = [
	{
		q: "Is my financial information private?",
		a: "Yes. Every calculation runs in your browser. Nothing is sent to a server, and no account is required.",
	},
	{
		q: "Does Debt Advisory Partner replace a registered debt counsellor?",
		a: "No. Debt Advisory Partner is educational and helps you understand your options. If you're already over-indebted, speak to an NCR-registered debt counsellor — we recommend it.",
	},
	{
		q: "Do the calculations account for South African credit rules?",
		a: "We model monthly compounding, minimum-payment rules and consolidation trade-offs common to South African credit products. It's not a substitute for regulated advice.",
	},
	{
		q: "Can I use Debt Advisory Partner offline?",
		a: "Once the page has loaded, calculations continue to run locally. Your device is the only place your numbers live.",
	},
	{
		q: "Will there be a paid plan?",
		a: "Yes. We plan to offer a paid plan in the future, but the core debt tool will remain free.",
	},
]

const faqStructuredData = {
	"@context": "https://schema.org",
	"@type": "FAQPage",
	mainEntity: faqs.map((item) => ({
		"@type": "Question",
		name: item.q,
		acceptedAnswer: {
			"@type": "Answer",
			text: item.a,
		},
	})),
}

export default function FaqPage() {
	return (
		<section className="faq-section">
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c"),
				}}
			/>
			<div className="faq-heading">
				<p className="faq-heading-subtitle">Common questions</p>
				<h2 className="faq-heading-title">Things people ask us first.</h2>
				<div className="faq-section-list">
					{faqs.map((item) => (
						<details key={item.q} className="faq-item group">
							<summary className="faq-question marker:content-['']">
								{item.q}
								<span
									className="faq-icon  transition-transform group-open:rotate-45"
									aria-hidden="true">
									+
								</span>
							</summary>
							<p className="faq-answer">{item.a}</p>
						</details>
					))}
				</div>
			</div>
		</section>
	)
}
