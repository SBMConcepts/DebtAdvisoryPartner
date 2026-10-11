import { toZarString } from "@dawn/financial-domain"

import {
	DEBT_TYPES,
	annuityPayment,
	debtTypeLabel,
	formatMonths,
	formatZAR,
	formatZAR2,
	monthLabel,
	rateCapFor,
	simulate,
	simulateConsolidation,
	solveApr,
	validateDebts,
	type Debt,
} from "@/lib/debt"

function debt(overrides: Partial<Debt> = {}): Debt {
	return {
		id: "debt-1",
		name: "Synthetic debt",
		type: "personal_loan",
		balance: 1000,
		rate: 12,
		minPayment: 100,
		...overrides,
	}
}

function signedZar(value: number): string {
	return `${value < 0 ? "-" : ""}${toZarString(Math.abs(value))}`
}

function displayDigits(value: string): string {
	return value.replace(/\D/g, "")
}

/**
 * Independent annuity oracle derived from the present value of each payment,
 * rather than the closed form used by the system under test.
 */
function referenceAnnuityPayment(
	principal: number,
	annualRate: number,
	months: number,
): number {
	if (!Number.isInteger(months) || months < 1) {
		throw new RangeError("months must be a positive whole number")
	}

	const monthlyRate = annualRate / 1200
	if (monthlyRate === 0) return principal / months

	const presentValueOfOneRand = Array.from(
		{ length: months },
		(_, index) => 1 / Math.pow(1 + monthlyRate, index + 1),
	).reduce((sum, discountFactor) => sum + discountFactor, 0)

	return principal / presentValueOfOneRand
}

/**
 * Independent IRR oracle with a dynamically expanded high bracket. The
 * production implementation only searches a fixed 0%-100% monthly interval.
 */
function referenceEffectiveApr(
	netAdvance: number,
	cashflows: number[],
): number {
	if (netAdvance <= 0 || cashflows.length === 0) {
		throw new RangeError("net advance and cash flows must be positive")
	}

	const presentValue = (monthlyRate: number) =>
		cashflows.reduce(
			(sum, cashflow, index) =>
				sum + cashflow / Math.pow(1 + monthlyRate, index + 1),
			0,
		)

	if (presentValue(0) < netAdvance) {
		throw new RangeError("cash flows cannot repay the net advance")
	}

	let low = 0
	let high = 1
	while (presentValue(high) > netAdvance) {
		high *= 2
	}

	for (let iteration = 0; iteration < 200; iteration++) {
		const middle = (low + high) / 2
		if (presentValue(middle) > netAdvance) low = middle
		else high = middle
	}

	const monthlyRate = (low + high) / 2
	return (Math.pow(1 + monthlyRate, 12) - 1) * 100
}

function sumSchedulePayments(result: ReturnType<typeof simulate>): number {
	return result.schedule.reduce((sum, month) => sum + month.payment, 0)
}

describe("debt engine financial specification", () => {
	it("maps each configured debt type consistently", () => {
		for (const debtType of DEBT_TYPES) {
			expect(rateCapFor(debtType.value)).toBe(debtType.rateCap)
			expect(debtTypeLabel(debtType.value)).toBe(debtType.label)
		}
	})

	it("amortises a zero-rate debt with a capped final instalment", () => {
		const result = simulate(
			[debt({ balance: 100, rate: 0, minPayment: 60 })],
			0,
			"avalanche",
		)

		expect(result.months).toBe(2)
		expect(result.incomplete).toBe(false)
		expect(toZarString(result.totalInterest)).toBe("0.00")
		expect(toZarString(result.totalPaid)).toBe("100.00")
		expect(toZarString(sumSchedulePayments(result))).toBe("100.00")
		expect(toZarString(result.schedule[0].payment)).toBe("60.00")
		expect(toZarString(result.schedule[1].payment)).toBe("40.00")
		expect(toZarString(result.schedule[1].totalBalance)).toBe("0.00")
	})

	it("targets the highest rate for avalanche and the smallest post-interest balance for snowball", () => {
		const debts = [
			debt({
				id: "high",
				name: "High rate",
				balance: 100,
				rate: 24,
				minPayment: 0,
			}),
			debt({
				id: "low",
				name: "Low rate",
				balance: 100,
				rate: 12,
				minPayment: 0,
			}),
		]

		const avalanche = simulate(debts, 50, "avalanche")
		const snowball = simulate(debts, 50, "snowball")
		const avalancheRows = avalanche.schedule[0].rows
		const snowballRows = snowball.schedule[0].rows

		expect(toZarString(avalancheRows[0].payment)).toBe("50.00")
		expect(toZarString(avalancheRows[1].payment)).toBe("0.00")
		expect(toZarString(snowballRows[0].payment)).toBe("0.00")
		expect(toZarString(snowballRows[1].payment)).toBe("50.00")
	})

	it("matches an independently derived annuity payment", () => {
		const expected = referenceAnnuityPayment(1000, 12, 12)

		expect(toZarString(expected)).toBe("88.85")
		expect(toZarString(annuityPayment(1000, 12, 12))).toBe("88.85")
		expect(toZarString(annuityPayment(1200, 0, 12))).toBe("100.00")
	})

	it("reconciles a fee-free consolidation loan and its effective annual IRR", () => {
		const result = simulateConsolidation([debt({ balance: 1000 })], {
			rate: 12,
			termMonths: 12,
			initiationFee: 0,
			capitaliseFee: true,
		})
		const expectedInstalment = referenceAnnuityPayment(1000, 12, 12)
		const expectedApr = referenceEffectiveApr(
			1000,
			Array.from({ length: 12 }, () => expectedInstalment),
		)

		expect(result.months).toBe(12)
		expect(toZarString(result.settled)).toBe("1000.00")
		expect(toZarString(result.instalment)).toBe("88.85")
		expect(toZarString(result.totalPaid)).toBe("1066.19")
		expect(result.effectiveApr.toFixed(8)).toBe(expectedApr.toFixed(8))
	})

	it("accounts for an upfront consolidation fee in both cash cost and effective annual IRR", () => {
		const result = simulateConsolidation([debt({ balance: 1000 })], {
			rate: 0,
			termMonths: 10,
			initiationFee: 100,
			capitaliseFee: false,
		})
		const expectedApr = referenceEffectiveApr(
			900,
			Array.from({ length: 10 }, () => 100),
		)

		expect(toZarString(result.settled)).toBe("1000.00")
		expect(toZarString(result.upfrontFee)).toBe("100.00")
		expect(toZarString(result.instalment)).toBe("100.00")
		expect(toZarString(result.totalInterest)).toBe("0.00")
		expect(toZarString(result.totalPaid)).toBe("1100.00")
		expect(result.effectiveApr.toFixed(8)).toBe(expectedApr.toFixed(8))
	})

	it("warns when a minimum payment cannot reduce principal and when a configured cap is exceeded", () => {
		const warnings = validateDebts([
			debt({ balance: 1000, rate: 12, minPayment: 10 }),
			debt({
				id: "above-cap",
				name: "Above cap",
				rate: 28,
				minPayment: 100,
			}),
		])

		expect(warnings).toHaveLength(2)
		expect(
			warnings.filter((warning) => warning.level === "error"),
		).toHaveLength(1)
		expect(
			warnings.some((warning) => warning.message.includes("never amortises")),
		).toBe(true)
		expect(
			warnings.some((warning) => warning.message.includes("typical NCR cap")),
		).toBe(true)
	})

	it("formats display helpers deterministically for valid inputs", () => {
		expect(formatZAR(Number.NaN)).toBe(formatZAR(0))
		expect(formatZAR2(Number.NaN)).toBe(formatZAR2(0))
		expect(formatMonths(0)).toBe("0 months")
		expect(formatMonths(1)).toBe("1 month")
		expect(formatMonths(12)).toBe("1 year")
		expect(formatMonths(13)).toBe("1y 1m")
		expect(monthLabel(1, new Date(2026, 0, 15))).toBe("Feb 2026")
	})
})

describe("known debt engine financial defects", () => {
	test.failing(
		"QA-DEBT-001: records negative principal when a payment is below accrued interest",
		() => {
			const result = simulate(
				[debt({ balance: 1000, rate: 12, minPayment: 1 })],
				0,
				"avalanche",
			)
			const firstRow = result.schedule[0].rows[0]

			expect(toZarString(firstRow.interest)).toBe("10.00")
			expect(toZarString(firstRow.payment)).toBe("1.00")
			expect(signedZar(firstRow.principal)).toBe("-9.00")
		},
	)

	test.failing(
		"QA-DEBT-002: cascades the unused portion of a settled minimum payment in the same month",
		() => {
			const result = simulate(
				[
					debt({ id: "settled", balance: 50, rate: 0, minPayment: 100 }),
					debt({ id: "active", balance: 1000, rate: 0, minPayment: 0 }),
				],
				0,
				"avalanche",
			)
			const firstMonth = result.schedule[0]
			const activeRow = firstMonth.rows.find((row) => row.debtId === "active")

			expect(toZarString(firstMonth.payment)).toBe("100.00")
			expect(toZarString(activeRow?.payment ?? 0)).toBe("50.00")
		},
	)

	test.failing(
		"QA-DEBT-003: preserves one schedule row and one milestone per input debt when identifiers are duplicated",
		() => {
			const result = simulate(
				[
					debt({
						id: "duplicate",
						name: "First",
						balance: 100,
						rate: 0,
						minPayment: 100,
					}),
					debt({
						id: "duplicate",
						name: "Second",
						balance: 100,
						rate: 0,
						minPayment: 100,
					}),
				],
				0,
				"avalanche",
			)

			expect(result.schedule[0].rows).toHaveLength(2)
			expect(result.milestones).toHaveLength(2)
		},
	)

	test.failing(
		"QA-DEBT-004: does not mark a plan that clears in month 600 as incomplete",
		() => {
			const result = simulate(
				[debt({ balance: 600, rate: 0, minPayment: 1 })],
				0,
				"avalanche",
			)

			expect(result.months).toBe(600)
			expect(result.schedule[599].totalBalance).toBe(0)
			expect(result.incomplete).toBe(false)
		},
	)

	test.failing(
		"QA-DEBT-005: records consolidation principal as payment less interest",
		() => {
			const result = simulateConsolidation([debt({ balance: 1000 })], {
				rate: 12,
				termMonths: 12,
				initiationFee: 0,
				capitaliseFee: true,
			})
			const firstRow = result.schedule[0].rows[0]

			expect(toZarString(firstRow.interest)).toBe("10.00")
			expect(toZarString(firstRow.payment)).toBe("88.85")
			expect(toZarString(firstRow.principal)).toBe("78.85")
		},
	)

	test.failing(
		"QA-DEBT-006: rejects a non-positive consolidation term instead of creating an unstated schedule",
		() => {
			expect(() => annuityPayment(1000, 12, 0)).toThrow(RangeError)
		},
	)

	test.failing("QA-DEBT-011: rejects a negative extra payment", () => {
		expect(() =>
			simulate(
				[debt({ balance: 100, rate: 0, minPayment: 0 })],
				-10,
				"avalanche",
			),
		).toThrow(RangeError)
	})

	test.failing("QA-DEBT-012: rejects a negative minimum payment", () => {
		expect(() =>
			simulate(
				[debt({ balance: 100, rate: 0, minPayment: -1 })],
				0,
				"avalanche",
			),
		).toThrow(RangeError)
	})

	test.failing("QA-DEBT-013: rejects a negative annual interest rate", () => {
		expect(() =>
			simulate(
				[debt({ balance: 100, rate: -12, minPayment: 0 })],
				0,
				"avalanche",
			),
		).toThrow(RangeError)
	})

	test.failing("QA-DEBT-014: rejects a non-finite annual interest rate", () => {
		expect(() =>
			simulate(
				[debt({ balance: 100, rate: Number.NaN, minPayment: 0 })],
				0,
				"avalanche",
			),
		).toThrow(RangeError)
	})

	test.failing("QA-DEBT-015: rejects a negative annuity interest rate", () => {
		expect(() => annuityPayment(1000, -12, 12)).toThrow(RangeError)
	})

	test.failing("QA-DEBT-007: solves an APR above a 100% monthly rate", () => {
		const expected = referenceEffectiveApr(1, [100])
		const actual = solveApr(1, [100])

		expect(expected).toBeGreaterThan(1e20)
		expect(actual).toBeGreaterThan(1e20)
	})

	test.failing(
		"QA-DEBT-008: rejects non-finite debt inputs before calculating or displaying a result",
		() => {
			const warnings = validateDebts([debt({ balance: Number.NaN })])

			expect(warnings.some((warning) => warning.level === "error")).toBe(true)
		},
	)

	test.failing(
		"QA-DEBT-010: uses the repository's half-even ZAR rounding policy",
		() => {
			expect(displayDigits(formatZAR2(2.685))).toBe(
				toZarString("2.685").replace(".", ""),
			)
		},
	)
})
