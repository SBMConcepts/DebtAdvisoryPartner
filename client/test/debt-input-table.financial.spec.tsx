import { fireEvent, render } from "@testing-library/react"

import { DebtInputTable } from "@/components/tool/debt-input-table"
import type { Debt } from "@/lib/debt"

const syntheticDebt: Debt = {
	id: "synthetic-debt",
	name: "Synthetic debt",
	type: "personal_loan",
	balance: 1000,
	rate: 12,
	minPayment: 100,
}

describe("debt input financial constraints", () => {
	test.failing(
		"QA-DEBT-009: prevents a negative balance from reaching the debt engine",
		() => {
			const onChange = jest.fn()
			const { container } = render(
				<DebtInputTable debts={[syntheticDebt]} onChange={onChange} />,
			)
			const balanceInput = container.querySelector<HTMLInputElement>(
				'input[type="number"]',
			)

			expect(balanceInput).not.toBeNull()
			fireEvent.change(balanceInput!, { target: { value: "-100" } })

			expect(onChange).toHaveBeenCalledWith([
				expect.objectContaining({ balance: 0 }),
			])
		},
	)
})
