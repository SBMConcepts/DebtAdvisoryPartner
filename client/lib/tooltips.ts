import rawTooltips from "./tooltips.json"

export type TooltipId = keyof typeof rawTooltips.tooltips

export interface TooltipEntry {
	id: TooltipId
	term: string
	sectionNumber: string
	sectionTitle: string
	uiPlacement: string[]
	shortTooltip: string
	charCount: number
	plainLanguageExplanation: string
	exampleZar: string
	watchOut: string | null
	isNewInV2: boolean
}

export interface TooltipSection {
	number: string
	title: string
}

export const TOOLTIP_META = rawTooltips.meta
export const TOOLTIP_SECTIONS: TooltipSection[] = rawTooltips.meta.sections
export const TOOLTIPS = rawTooltips.tooltips as Record<TooltipId, TooltipEntry>
export const ALL_TOOLTIP_ENTRIES: TooltipEntry[] = Object.values(TOOLTIPS)

export function getTooltip(id: TooltipId): TooltipEntry {
	return TOOLTIPS[id]
}

/**
 * Maps any account type value/label in DebtInputTable to its v2.0 TooltipId.
 */
export function getAccountTypeTooltipId(accountType: string): TooltipId | null {
	const key = accountType
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "_")

	if (key.includes("credit_card") || key === "card")
		return "account.credit_card"
	if (key.includes("store")) return "account.store_card"
	if (key.includes("personal") || key.includes("bank_loan"))
		return "account.personal_loan"
	if (
		key.includes("home") ||
		key.includes("bond") ||
		key.includes("mortgage")
	) {
		return "account.home_loan"
	}
	if (key.includes("vehicle") || key.includes("car") || key.includes("auto")) {
		return "account.vehicle_finance"
	}
	if (key.includes("educat") || key.includes("student"))
		return "account.educational_loan"
	if (key.includes("overdraft")) return "account.overdraft"
	if (key.includes("business")) return "account.business_credit_line"

	return null
}

export interface PhraseRule {
	id: TooltipId
	pattern: string
	caseSensitive?: boolean
}

/**
 * Curated phrase aliases sorted longest-first for automatic first-occurrence
 * tooltip injection across dynamic Articles, FAQ answers, and Policy copy.
 */
export const AUTO_GLOSSARY_RULES: PhraseRule[] = [
	{ id: "nego.hardship_arrangement", pattern: "hardship arrangement" },
	{ id: "math.weighted_avg_rate", pattern: "weighted average interest rate" },
	{ id: "math.weighted_avg_rate", pattern: "weighted average rate" },
	{ id: "consol.total_cost_of_credit", pattern: "total cost of credit" },
	{ id: "consol.eac", pattern: "effective annual cost" },
	{ id: "consol.eac", pattern: "EAC", caseSensitive: true },
	{ id: "consol.credit_life", pattern: "credit life insurance" },
	{ id: "consol.settlement_quote", pattern: "settlement quote" },
	{ id: "consol.settlement_quote", pattern: "settlement letter" },
	{ id: "consol.initiation_fee", pattern: "initiation fee" },
	{ id: "consol.service_fee", pattern: "monthly service fee" },
	{ id: "account.balloon_payment", pattern: "balloon payment" },
	{ id: "account.credit_utilisation", pattern: "credit utilisation" },
	{ id: "wealth.hard_vs_soft_inquiry", pattern: "hard inquiry" },
	{ id: "wealth.hard_vs_soft_inquiry", pattern: "soft inquiry" },
	{ id: "wealth.credit_bureau", pattern: "credit bureaus" },
	{ id: "wealth.credit_bureau", pattern: "credit bureau" },
	{ id: "wealth.credit_score", pattern: "credit score" },
	{ id: "wealth.emergency_fund", pattern: "emergency fund" },
	{ id: "wealth.emergency_fund", pattern: "expense floor" },
	{ id: "wealth.prime_rate", pattern: "prime lending rate" },
	{ id: "wealth.prime_rate", pattern: "prime rate" },
	{ id: "wealth.net_worth", pattern: "net worth" },
	{ id: "math.monthly_compounding", pattern: "monthly compounding" },
	{ id: "math.daily_accrual", pattern: "daily interest" },
	{ id: "math.amortisation", pattern: "amortisation table" },
	{ id: "math.amortisation", pattern: "amortisation" },
	{ id: "math.repo_rate", pattern: "repo rate" },
	{ id: "math.early_settlement", pattern: "early termination fee" },
	{ id: "math.early_settlement", pattern: "early settlement" },
	{ id: "strategy.avalanche", pattern: "avalanche method" },
	{ id: "strategy.snowball", pattern: "snowball method" },
	{ id: "strategy.consolidation", pattern: "debt consolidation" },
	{ id: "strategy.breakeven_month", pattern: "break-even month" },
	{ id: "afford.dti", pattern: "debt-to-income ratio" },
	{ id: "afford.dti", pattern: "DTI", caseSensitive: true },
	{ id: "afford.assessment", pattern: "affordability assessment" },
	{ id: "nego.payment_holiday", pattern: "payment holiday" },
	{ id: "nego.prescription", pattern: "prescribed debt" },
	{ id: "nego.prescription", pattern: "prescription" },
	{ id: "nego.reckless_lending", pattern: "reckless lending" },
	{ id: "reg.debt_counsellor", pattern: "debt counsellor" },
	{ id: "reg.debt_review", pattern: "debt review" },
	{ id: "reg.over_indebted", pattern: "over-indebted" },
	{ id: "reg.over_indebted", pattern: "over-indebtedness" },
	{ id: "reg.ncr_rate_cap", pattern: "NCR interest rate cap" },
	{ id: "reg.nca", pattern: "National Credit Act" },
	{ id: "reg.nca", pattern: "NCA", caseSensitive: true },
	{ id: "reg.ncr", pattern: "National Credit Regulator" },
	{ id: "reg.ncr", pattern: "NCR", caseSensitive: true },
	{ id: "reg.fsca", pattern: "FSCA", caseSensitive: true },
	{ id: "reg.popia", pattern: "POPIA", caseSensitive: true },
].sort((a, b) => b.pattern.length - a.pattern.length)
