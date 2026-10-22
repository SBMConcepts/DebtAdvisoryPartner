import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import ArticleEditorPage from "@/app/(dashboard)/portal/article/page"
import MySubmissionsPage from "@/app/(dashboard)/portal/page"
import { portalApi } from "@/lib/api"

let mockId: string | null = null
jest.mock("next/navigation", () => ({
	useSearchParams: () => ({ get: () => mockId }),
}))
jest.mock("@/lib/api", () => ({
	portalApi: jest.fn(),
	SessionExpiredError: class extends Error {},
}))

const article = {
	id: "draft-id",
	revision: 1,
	type: "ARTICLE",
	status: "DRAFT",
	title: "A practical debt guide",
	slug: "a-practical-debt-guide",
	summary: "Practical educational guidance for South African readers.",
	category: "Education",
	articleBody: ["Careful guidance for readers. ".repeat(15)],
}

function fill() {
	fireEvent.change(screen.getByLabelText(/^Title/), {
		target: { value: article.title },
	})
	fireEvent.change(screen.getByLabelText(/^Summary/), {
		target: { value: article.summary },
	})
	fireEvent.change(screen.getByLabelText("Article body"), {
		target: { value: article.articleBody.join("\n\n") },
	})
}

describe("Article persistence", () => {
	beforeEach(() => {
		jest.clearAllMocks()
		mockId = null
	})

	it("creates once, updates the same draft and saves before submitting", async () => {
		jest
			.mocked(portalApi)
			.mockResolvedValueOnce(article)
			.mockResolvedValueOnce({ ...article, revision: 2 })
			.mockResolvedValueOnce({ ...article, revision: 3, status: "SUBMITTED" })
		render(<ArticleEditorPage />)
		fill()
		fireEvent.click(screen.getByRole("button", { name: "Save draft" }))
		await screen.findByText("Draft saved.")
		fireEvent.click(screen.getByRole("button", { name: "Submit for review" }))
		await screen.findByText("Article submitted for review.")
		expect(
			jest
				.mocked(portalApi)
				.mock.calls.map(([path, init]) => [path, init?.method]),
		).toEqual([
			["/api/editorial/articles", "POST"],
			["/api/editorial/submissions/draft-id", "PATCH"],
			["/api/editorial/submissions/draft-id/submit", "POST"],
		])
		expect(screen.getByRole("button", { name: "Save draft" })).toBeDisabled()
	})

	it("reopens a draft and keeps text when saving fails", async () => {
		mockId = "draft-id"
		jest
			.mocked(portalApi)
			.mockResolvedValueOnce(article)
			.mockRejectedValueOnce(new Error("Draft has changed"))
		render(<ArticleEditorPage />)
		await waitFor(() =>
			expect(screen.getByLabelText(/^Title/)).toHaveValue(article.title),
		)
		fireEvent.change(screen.getByLabelText(/^Title/), {
			target: { value: "My locally edited article" },
		})
		fireEvent.click(screen.getByRole("button", { name: "Save draft" }))
		await screen.findByText("Draft has changed")
		expect(screen.getByLabelText(/^Title/)).toHaveValue(
			"My locally edited article",
		)
		expect(portalApi).toHaveBeenLastCalledWith(
			"/api/editorial/submissions/draft-id",
			expect.objectContaining({ method: "PATCH" }),
		)
	})

	it("keeps a saved draft when submission fails and retries without creating another", async () => {
		jest
			.mocked(portalApi)
			.mockResolvedValueOnce(article)
			.mockRejectedValueOnce(new Error("Submission unavailable"))
			.mockResolvedValueOnce({ ...article, revision: 2 })
			.mockResolvedValueOnce({ ...article, status: "SUBMITTED", revision: 3 })
		render(<ArticleEditorPage />)
		fill()
		fireEvent.click(screen.getByRole("button", { name: "Submit for review" }))
		await screen.findByText("Submission unavailable")
		fireEvent.click(screen.getByRole("button", { name: "Submit for review" }))
		await screen.findByText("Article submitted for review.")
		expect(
			jest
				.mocked(portalApi)
				.mock.calls.filter(([path]) => path === "/api/editorial/articles"),
		).toHaveLength(1)
	})

	it("lists saved articles with links to reopen them", async () => {
		jest
			.mocked(portalApi)
			.mockResolvedValueOnce([
				{ ...article, updatedAt: "2026-10-22T12:00:00Z" },
			])
		render(<MySubmissionsPage />)
		expect(
			await screen.findByRole("link", { name: article.title }),
		).toHaveAttribute("href", "/portal/article?id=draft-id")
		expect(screen.getByText("draft")).toBeInTheDocument()
	})
})
