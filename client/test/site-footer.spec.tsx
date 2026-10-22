import { render, screen } from "@testing-library/react"
import { SiteFooter } from "@/components/site-footer"

describe("SiteFooter", () => {
	it("links editors and contributors to the shared sign-in page", () => {
		render(<SiteFooter />)
		expect(
			screen.getByRole("link", { name: "Editor / Contributor login" }),
		).toHaveAttribute("href", "/auth")
	})
})
