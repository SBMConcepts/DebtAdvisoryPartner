import { render, screen } from "@testing-library/react"

let mockPathname = "/"

jest.mock("next/navigation", () => ({
	usePathname: () => mockPathname,
}))

import { SiteHeader } from "@/components/site-header"

describe("SiteHeader", () => {
	afterEach(() => {
		mockPathname = "/"
	})

	it("marks only Home active at the root route", () => {
		mockPathname = "/"
		render(<SiteHeader />)

		for (const link of screen.getAllByRole("link", { name: "Home" })) {
			expect(link).toHaveAttribute("aria-current", "page")
			expect(link).toHaveClass(/--active$/)
		}

		for (const link of screen.getAllByRole("link", { name: "Debt Tool" })) {
			expect(link).not.toHaveAttribute("aria-current")
			expect(link).toHaveClass(/--inactive$/)
		}
	})

	it("marks a section link active for nested routes", () => {
		mockPathname = "/blog/debt-repayment-guide"
		render(<SiteHeader />)

		for (const link of screen.getAllByRole("link", { name: "Articles" })) {
			expect(link).toHaveAttribute("aria-current", "page")
			expect(link).toHaveClass(/--active$/)
		}

		for (const link of screen.getAllByRole("link", { name: "Home" })) {
			expect(link).not.toHaveAttribute("aria-current")
			expect(link).toHaveClass(/--inactive$/)
		}
	})
})
