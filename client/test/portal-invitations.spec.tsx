import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { InvitationsManager } from "@/app/(dashboard)/portal/invitations/invitations-manager"
import { portalApi } from "@/lib/api"

jest.mock("@/lib/api", () => ({
	portalApi: jest.fn(),
	SessionExpiredError: class extends Error {},
}))

describe("Contributor invitations", () => {
	beforeEach(() => jest.clearAllMocks())

	it("creates a manually shared invitation without requesting a role", async () => {
		jest
			.mocked(portalApi)
			.mockResolvedValueOnce([])
			.mockResolvedValueOnce({
				link: "https://dawn-analytics.com/auth#invite=one-time-token",
			})
			.mockResolvedValueOnce([])
		render(<InvitationsManager />)
		await screen.findByText("No invitations.")
		fireEvent.change(screen.getByLabelText("Google account email"), {
			target: { value: "admin@dawn-analytics.com" },
		})
		fireEvent.click(screen.getByRole("button", { name: "Create invitation" }))
		expect(await screen.findByLabelText("Invitation link")).toHaveValue(
			"https://dawn-analytics.com/auth#invite=one-time-token",
		)
		expect(portalApi).toHaveBeenCalledWith("/api/auth/invitations", {
			method: "POST",
			body: JSON.stringify({ email: "admin@dawn-analytics.com" }),
		})
	})

	it("requires confirmation before revoking access", async () => {
		const item = {
			id: "invite-id",
			email: "admin@dawn-analytics.com",
			expiresAt: "2099-01-01",
			acceptedAt: null,
			revokedAt: null,
		}
		jest
			.mocked(portalApi)
			.mockResolvedValueOnce([item])
			.mockResolvedValueOnce({ revoked: true })
			.mockResolvedValueOnce([{ ...item, revokedAt: "2026-10-22" }])
		render(<InvitationsManager />)
		fireEvent.click(
			await screen.findByRole("button", {
				name: "Revoke admin@dawn-analytics.com",
			}),
		)
		expect(portalApi).toHaveBeenCalledTimes(1)
		fireEvent.click(screen.getByRole("button", { name: "Confirm revoke" }))
		await waitFor(() =>
			expect(portalApi).toHaveBeenCalledWith(
				"/api/auth/invitations/invite-id/revoke",
				{ method: "POST", body: "{}" },
			),
		)
		expect(await screen.findByText("Revoked")).toBeInTheDocument()
	})
})
