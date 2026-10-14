import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ContributorAuthForm } from "@/app/(public)/auth/contributor-auth-form"
import { PortalNavigation } from "@/app/(dashboard)/portal/portal-navigation"
import { LogoutButton } from "@/app/(dashboard)/portal/logout-button"
import { requirePortalUser } from "@/lib/auth"
import { portalApi } from "@/lib/api"

jest.mock("server-only", () => ({}), { virtual: true })
jest.mock("@/lib/api", () => ({
	portalApi: jest.fn(),
	SessionExpiredError: class extends Error {},
}))
const mockCookies = jest.fn()
jest.mock("next/headers", () => ({ cookies: () => mockCookies() }))
jest.mock("next/navigation", () => ({
	useRouter: () => ({ replace: jest.fn(), refresh: jest.fn() }),
	usePathname: () => "/portal/review",
	redirect: (path: string) => {
		throw new Error(`redirect:${path}`)
	},
}))

describe("Portal sign-in and access", () => {
	const originalFetch = global.fetch
	const fetchSession = jest.fn()
	beforeEach(() => {
		jest.clearAllMocks()
		process.env.AUTH_API_ORIGIN = "https://backend.example.com"
		mockCookies.mockResolvedValue({
			has: () => true,
			get: () => ({ value: "fictional-session" }),
		})
		global.fetch = fetchSession
	})
	afterAll(() => {
		global.fetch = originalFetch
	})

	it("offers Google sign-in without collecting passwords or public registration", () => {
		render(<ContributorAuthForm />)
		const button = screen.getByRole("button", { name: "Continue with Google" })
		expect(button.closest("form")).toHaveAttribute(
			"action",
			"/api/auth/google/start",
		)
		expect(screen.queryByLabelText("Password")).not.toBeInTheDocument()
		expect(
			screen.queryByRole("button", { name: "Create account" }),
		).not.toBeInTheDocument()
	})

	it("announces unsuccessful sign-in", () => {
		render(<ContributorAuthForm signInFailed />)
		expect(screen.getByRole("alert")).toHaveTextContent(
			"Sign-in could not be completed",
		)
	})

	it("hides review navigation from contributors", () => {
		render(<PortalNavigation role="CONTRIBUTOR" />)
		expect(
			screen.queryByRole("link", { name: "Review queue" }),
		).not.toBeInTheDocument()
		expect(
			screen.getByRole("link", { name: "Write article" }),
		).toBeInTheDocument()
	})

	it.each(["EDITOR", "ADMIN"] as const)(
		"shows review navigation for %s",
		(role) => {
			render(<PortalNavigation role={role} />)
			expect(
				screen.getByRole("link", { name: "Review queue" }),
			).toHaveAttribute("aria-current", "page")
		},
	)

	it("redirects anonymous requests without contacting Nest", async () => {
		mockCookies.mockResolvedValue({ has: () => false, get: () => undefined })
		await expect(requirePortalUser()).rejects.toThrow("redirect:/auth")
		expect(fetchSession).not.toHaveBeenCalled()
	})

	it("redirects expired sessions and never caches session lookups", async () => {
		fetchSession.mockResolvedValue({ status: 401 })
		await expect(requirePortalUser()).rejects.toThrow("redirect:/auth")
		expect(fetchSession).toHaveBeenCalledWith(
			new URL("https://backend.example.com/auth/me"),
			expect.objectContaining({
				cache: "no-store",
				headers: { Cookie: "__Host-dawn-session=fictional-session" },
			}),
		)
	})

	it("blocks direct contributor navigation to the review page", async () => {
		fetchSession.mockResolvedValue({
			status: 200,
			ok: true,
			json: async () => ({
				id: "fictional-writer",
				email: "writer@example.com",
				role: "CONTRIBUTOR",
			}),
		})
		await expect(requirePortalUser(["ADMIN", "EDITOR"])).rejects.toThrow(
			"redirect:/portal",
		)
	})

	it("treats backend outages differently from expired sessions", async () => {
		fetchSession.mockResolvedValue({ status: 503, ok: false })
		await expect(requirePortalUser()).rejects.toThrow(
			"Authentication service is unavailable",
		)
	})

	it("announces failed logout and permits retry", async () => {
		jest.mocked(portalApi).mockRejectedValue(new Error("Offline"))
		render(<LogoutButton />)
		fireEvent.click(screen.getByRole("button", { name: "Sign out" }))
		await waitFor(() =>
			expect(screen.getByRole("alert")).toHaveTextContent("Sign-out failed"),
		)
		expect(screen.getByRole("button", { name: "Sign out" })).not.toBeDisabled()
		expect(portalApi).toHaveBeenCalledWith("/api/auth/logout", {
			method: "POST",
			body: "{}",
		})
	})
})
