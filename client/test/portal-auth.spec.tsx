import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ContributorAuthForm } from "@/app/(public)/auth/contributor-auth-form"
import { PortalNavigation } from "@/app/(dashboard)/portal/portal-navigation"
import { LogoutButton } from "@/app/(dashboard)/portal/logout-button"
import { requirePortalUser } from "@/lib/auth"
import { portalApi } from "@/lib/api"
import InvitationsPage from "@/app/(dashboard)/portal/invitations/page"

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
		process.env.AUTH_API_ORIGIN = "https://dawn-analytics.com"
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

	it("removes invitation tokens from the URL and sends them only in a JSON POST", async () => {
		window.history.replaceState(
			null,
			"",
			"/auth#invite=fictional-invitation-token",
		)
		fetchSession.mockResolvedValue({ ok: false })
		render(<ContributorAuthForm />)
		expect(window.location.hash).toBe("")
		expect(
			screen.getByRole("heading", { name: "Accept invitation" }),
		).toBeInTheDocument()
		fireEvent.click(
			screen.getByRole("button", { name: "Continue with Google" }),
		)
		await waitFor(() =>
			expect(fetchSession).toHaveBeenCalledWith(
				"/api/auth/google/start-invited",
				expect.objectContaining({
					method: "POST",
					body: JSON.stringify({ token: "fictional-invitation-token" }),
				}),
			),
		)
		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Invitation could not be accepted",
		)
		expect(
			screen.getByRole("button", { name: "Continue with Google" }),
		).not.toBeDisabled()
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

	it.each(["CONTRIBUTOR", "EDITOR"])(
		"blocks %s direct access to invitation management",
		async (role) => {
			fetchSession.mockResolvedValue({
				status: 200,
				ok: true,
				json: async () => ({ id: "user-id", email: "user@example.com", role }),
			})
			await expect(InvitationsPage()).rejects.toThrow("redirect:/portal")
		},
	)

	it.each(["CONTRIBUTOR", "EDITOR"] as const)(
		"hides invitation navigation from %s",
		(role) => {
			render(<PortalNavigation role={role} />)
			expect(
				screen.queryByRole("link", { name: "Invitations" }),
			).not.toBeInTheDocument()
		},
	)

	it("shows invitation navigation for admins", () => {
		render(<PortalNavigation role="ADMIN" />)
		expect(screen.getByRole("link", { name: "Invitations" })).toHaveAttribute(
			"href",
			"/portal/invitations",
		)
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
			new URL("https://dawn-analytics.com/auth/me"),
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
				email: "writer@external.example",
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
