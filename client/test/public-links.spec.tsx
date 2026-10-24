import { render, screen } from "@testing-library/react"
import ArticlesPage from "@/app/(public)/articles/page"
import ArticlePage, {
	generateMetadata,
} from "@/app/(public)/articles/[slug]/page"
import { articles } from "@/lib/content"

describe("Public article links", () => {
	const featured = articles[0]

	it("links article cards to the implemented blog route", () => {
		render(<ArticlesPage />)
		expect(
			screen.getByRole("link", { name: new RegExp(featured.title) }),
		).toHaveAttribute("href", `/blog/${featured.slug}`)
	})

	it("uses the blog route for article canonicals and the back link", () => {
		expect(
			generateMetadata({ params: { slug: featured.slug } }).alternates
				?.canonical,
		).toBe(`/blog/${featured.slug}`)
		render(ArticlePage({ params: { slug: featured.slug } }))
		expect(
			screen.getByRole("link", { name: /Back to articles/ }),
		).toHaveAttribute("href", "/blog")
	})
})
