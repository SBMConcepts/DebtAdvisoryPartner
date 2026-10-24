export type Article = {
	slug: string
	title: string
	excerpt: string
	category: string
	readTime: string
	date: string
	body: string[]
}

export type Resource = {
	title: string
	description: string
	type: "PDF" | "Excel" | "Template" | "Worksheet"
	category: string
	size: string
}

const initialArticles: Article[] = [
	{
		slug: "avalanche-vs-snowball",
		title: "Avalanche vs Snowball: which actually pays off your debt faster?",
		excerpt:
			"The maths favours avalanche, but behaviour favours snowball. Here's how to choose without lying to yourself.",
		category: "Strategy",
		readTime: "6 min read",
		date: "2025-03-12",
		body: [
			"If you have more than one debt, you have a strategy decision — even if you've never named it. The two most popular approaches are the avalanche (highest interest rate first) and snowball (smallest balance first).",
			"Avalanche is mathematically optimal: every extra rand attacks the debt that's growing fastest. Snowball trades a small amount of efficiency for a powerful psychological win — early payoff victories that keep you motivated.",
			"The honest answer? Most South African borrowers do best with a hybrid: avalanche on paper, but with one quick snowball win up front to build momentum.",
		],
	},
	{
		slug: "understanding-prime-rate",
		title: "How South Africa's prime rate quietly shapes your debt",
		excerpt:
			"Most credit agreements are linked to prime. Understanding it is the difference between surprise and strategy.",
		category: "Education",
		readTime: "5 min read",
		date: "2025-02-28",
		body: [
			"The prime lending rate is set by commercial banks and tracks the SARB repo rate. Most personal loans, vehicle finance and credit cards are quoted as 'prime + X%'.",
			"When the SARB raises the repo rate by 0.25%, your variable-rate debts get more expensive almost immediately. Building a buffer into your affordability calculation protects you from rate shocks.",
		],
	},
	{
		slug: "debt-consolidation-when",
		title: "When debt consolidation actually saves you money",
		excerpt:
			"It's not a magic fix. Here's the simple test to know if consolidation is worth it for your situation.",
		category: "Strategy",
		readTime: "7 min read",
		date: "2025-02-10",
		body: [
			"Consolidation can simplify your life — one payment, one due date, one rate. But the wrong consolidation loan can cost you more over the long term, even at a 'lower' rate, because the term is often extended.",
			"Compare the total amount paid (principal + interest) across the full term, not just the monthly instalment. Dawn Analytics's tool does this comparison automatically.",
		],
	},
	{
		slug: "emergency-fund-while-paying-debt",
		title: "Should you build an emergency fund while paying off debt?",
		excerpt:
			"The classic dilemma — and a practical rule of thumb that works for most South African households.",
		category: "Habits",
		readTime: "4 min read",
		date: "2025-01-22",
		body: [
			"Yes — but a small one. Aim for one month of essential expenses before throwing every spare rand at debt. Without a buffer, the next unexpected expense becomes new debt, often at an even higher rate.",
		],
	},
	{
		slug: "credit-score-myths",
		title: "Five South African credit score myths, debunked",
		excerpt:
			"From 'closing accounts helps' to 'checking your own score hurts', the most common misconceptions.",
		category: "Education",
		readTime: "6 min read",
		date: "2025-01-08",
		body: [
			"Checking your own credit report does not affect your score. Closing old accounts can hurt by reducing your credit history length. And a single missed payment can damage your score for months — but recovery is faster than you'd think with consistent, on-time payments.",
		],
	},
]

const initialResources: Resource[] = [
	{
		title: "Personal Budget Template (ZAR)",
		description:
			"Monthly income & expense planner with rand formatting and category totals.",
		type: "Excel",
		category: "Budgeting",
		size: "42 KB",
	},
	{
		title: "Debt Inventory Worksheet",
		description: "List every account, balance, rate and minimum in one place.",
		type: "Excel",
		category: "Debt",
		size: "28 KB",
	},
	{
		title: "Avalanche Payoff Schedule",
		description: "Pre-built amortisation table for the avalanche method.",
		type: "Excel",
		category: "Debt",
		size: "55 KB",
	},
	{
		title: "Affordability Self-Assessment",
		description:
			"Walk through the same checks a credit provider runs before approving you.",
		type: "PDF",
		category: "Affordability",
		size: "180 KB",
	},
	{
		title: "Emergency Fund Calculator",
		description: "Work out your true 1-month and 3-month expense floor.",
		type: "Excel",
		category: "Budgeting",
		size: "31 KB",
	},
	{
		title: "Letter to Creditor — Hardship",
		description:
			"Editable template requesting a temporary repayment arrangement.",
		type: "Template",
		category: "Negotiation",
		size: "12 KB",
	},
	{
		title: "Net Worth Tracker",
		description: "Track assets and liabilities month-by-month.",
		type: "Excel",
		category: "Wealth",
		size: "36 KB",
	},
	{
		title: "First Salary Financial Checklist",
		description:
			"Practical checklist for new earners — budgeting, savings, tax.",
		type: "PDF",
		category: "Education",
		size: "210 KB",
	},
]

// Global singleton in memory so edits survive navigation during runtime
declare global {
	var __dawnArticles: Article[] | undefined
	var __dawnResources: Resource[] | undefined
}

if (!globalThis.__dawnArticles) {
	globalThis.__dawnArticles = [...initialArticles]
}

if (!globalThis.__dawnResources) {
	globalThis.__dawnResources = [...initialResources]
}

export function getAllArticles(): Article[] {
	return globalThis.__dawnArticles ?? initialArticles
}

export function getArticleBySlug(slug: string): Article | undefined {
	return getAllArticles().find((a) => a.slug === slug)
}

export function saveArticleToStore(article: Article): Article {
	const current = getAllArticles()
	const idx = current.findIndex((a) => a.slug === article.slug)
	if (idx >= 0) {
		current[idx] = article
	} else {
		current.unshift(article)
	}
	return article
}

export function getAllResources(): Resource[] {
	return globalThis.__dawnResources ?? initialResources
}

export function addResourceToStore(resource: Resource): Resource {
	const current = getAllResources()
	const idx = current.findIndex((r) => r.title === resource.title)
	if (idx >= 0) {
		current[idx] = resource
	} else {
		current.unshift(resource)
	}
	return resource
}
