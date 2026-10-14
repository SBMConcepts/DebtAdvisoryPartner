export type PolicySection = {
	heading: string
	paragraphs: string[]
}

export type Policy = {
	slug: string
	title: string
	description: string
	effectiveDate: string
	sections: PolicySection[]
}

export const policies: Policy[] = [
	{
		slug: "privacy",
		title: "Privacy Policy",
		description:
			"How Dawn Analytics handles personal information and protects your privacy.",
		effectiveDate: "14 October 2026",
		sections: [
			{
				heading: "Our approach to privacy",
				paragraphs: [
					"Dawn Analytics SA provides educational debt-analysis tools and financial literacy resources for South Africans. We aim to collect only the information needed to operate and improve those services.",
					"This policy explains how we handle personal information in line with the Protection of Personal Information Act, 2013 (POPIA).",
				],
			},
			{
				heading: "Information we process",
				paragraphs: [
					"Our public calculation tools are designed to run in your browser. Financial figures entered into those tools are not sent to our server as part of a calculation.",
					"Where you contact us, create an account, or use a contributor feature, we may process the details you provide, such as your name, email address, account details, correspondence, and submitted editorial material.",
				],
			},
			{
				heading: "Why we use information",
				paragraphs: [
					"We use personal information to respond to enquiries, provide requested services, maintain account security, review contributor submissions, meet legal obligations, and improve the reliability and accessibility of our platform.",
					"We do not sell personal information. We do not use your personal financial information to make credit, lending, debt-counselling, or other regulated financial decisions about you.",
				],
			},
			{
				heading: "Sharing and retention",
				paragraphs: [
					"We may use carefully selected service providers to host, secure, or support the platform. They may process information only on our instructions and subject to appropriate confidentiality and security obligations.",
					"We retain information only for as long as it is needed for the purpose for which it was collected, to meet legal requirements, or to resolve a dispute.",
				],
			},
			{
				heading: "Your rights and contact",
				paragraphs: [
					"Subject to POPIA, you may ask for access to, correction of, or deletion of your personal information, or object to certain processing. You may also lodge a complaint with the Information Regulator of South Africa.",
					"For privacy requests or questions, contact us at admin@dawn-analytics.com. We may need to verify your identity before acting on a request.",
				],
			},
		],
	},
	{
		slug: "terms-and-conditions",
		title: "Terms & Conditions",
		description:
			"The general terms that govern your use of Dawn Analytics SA.",
		effectiveDate: "14 October 2026",
		sections: [
			{
				heading: "Acceptance of these terms",
				paragraphs: [
					"By accessing or using Dawn Analytics, you agree to these Terms & Conditions. If you do not agree, please do not use the platform.",
					"We may update these terms from time to time. The effective date above identifies the latest version.",
				],
			},
			{
				heading: "Educational information only",
				paragraphs: [
					"Dawn Analytics provides general educational tools and information. It is not financial, legal, credit, tax, debt-counselling, or investment advice, and it does not create a professional-client relationship.",
					"You are responsible for evaluating information for your circumstances. Seek advice from an appropriately registered professional before making a financial decision.",
				],
			},
			{
				heading: "Permitted use",
				paragraphs: [
					"You may use the platform for lawful, personal, and educational purposes. You may not interfere with its security or availability, attempt unauthorised access, copy material for commercial use without permission, or use the platform in a way that harms others.",
				],
			},
			{
				heading: "Intellectual property and availability",
				paragraphs: [
					"The Dawn Analytics name, content, tools, designs, and supporting materials are protected by applicable intellectual property laws. Except where we say otherwise, all rights are reserved.",
					"We work to keep the platform accurate and available, but do not guarantee uninterrupted access or that every calculation, article, or resource will be complete, current, or suitable for every situation.",
				],
			},
			{
				heading: "Governing law and contact",
				paragraphs: [
					"These terms are governed by the laws of the Republic of South Africa. Questions about them can be sent to admin@dawn-analytics.com.",
				],
			},
		],
	},
	{
		slug: "terms-of-service",
		title: "Terms of Service",
		description:
			"Service-specific rules for accounts, contributor features, and platform access.",
		effectiveDate: "14 October 2026",
		sections: [
			{
				heading: "Accounts and access",
				paragraphs: [
					"Some Dawn Analytics services may require an account or approved contributor access. You must provide accurate information, protect your credentials, and tell us promptly if you suspect unauthorised use of your account.",
					"We may suspend or withdraw access where it is necessary to protect users, comply with law, or address a breach of these terms.",
				],
			},
			{
				heading: "Contributor submissions",
				paragraphs: [
					"Contributors remain responsible for ensuring that submissions are accurate, lawful, original, and appropriate for a South African educational audience. Submissions must not promise financial outcomes or present personal financial advice as general education.",
					"Editorial approval is discretionary. We may request changes, decline a submission, remove published material, or preserve submission records where required for operational, security, or legal reasons.",
				],
			},
			{
				heading: "Third-party services",
				paragraphs: [
					"The platform may link to third-party websites, professionals, or resources. Those services are governed by their own terms and privacy practices. A link does not mean that Dawn Analytics endorses or controls the third party.",
				],
			},
			{
				heading: "Service changes and liability",
				paragraphs: [
					"We may modify, pause, or discontinue a feature where reasonably necessary. To the fullest extent permitted by law, Dawn Analytics is not liable for loss arising from reliance on general educational content or from a temporary interruption of the service.",
				],
			},
		],
	},
	{
		slug: "ai-governance",
		title: "AI Governance Policy",
		description:
			"How Dawn Analytics approaches artificial intelligence in an educational financial context.",
		effectiveDate: "14 October 2026",
		sections: [
			{
				heading: "Purpose and principles",
				paragraphs: [
					"Dawn Analytics applies a human-centred, privacy-conscious approach to artificial intelligence. Any AI-enabled capability must support clear education, not replace the judgement of a qualified financial, legal, or debt-counselling professional.",
					"We assess AI use against transparency, fairness, privacy, security, accountability, and suitability for South African users.",
				],
			},
			{
				heading: "No automated financial decisions",
				paragraphs: [
					"Dawn Analytics does not use AI to make automated credit, lending, debt-counselling, insurance, employment, or other high-impact decisions about individuals.",
					"AI-generated content, where present, is educational support only. It must not be treated as personalised advice or a promise of a financial outcome.",
				],
			},
			{
				heading: "Privacy and data handling",
				paragraphs: [
					"We minimise personal information used with AI-enabled services and do not intentionally submit sensitive financial information to an AI provider unless we have a clear lawful basis, appropriate safeguards, and notice to the user.",
					"Any approved AI service provider must be assessed for security, confidentiality, data handling, and contractual safeguards before use.",
				],
			},
			{
				heading: "Human oversight and review",
				paragraphs: [
					"We use human review for editorial material and for material changes to AI-enabled experiences. We monitor for inaccurate, biased, unsafe, or misleading outputs and can limit or disable a feature where risks cannot be managed appropriately.",
					"Questions or concerns about our AI practices can be sent to admin@dawn-analytics.com.",
				],
			},
		],
	},
]

export function getPolicy(slug: string) {
	return policies.find((policy) => policy.slug === slug)
}