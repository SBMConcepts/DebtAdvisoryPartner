"use client"

import { useState } from "react"
import { LogOut } from "lucide-react"
import { useRouter } from "next/navigation"
import { portalApi, SessionExpiredError } from "@/lib/api"
import "./portal.css"

export function LogoutButton() {
	const router = useRouter()
	const [pending, setPending] = useState(false)
	const [error, setError] = useState("")
	async function logout() {
		setPending(true)
		setError("")
		try {
			await portalApi("/api/auth/logout", { method: "POST", body: "{}" })
			router.replace("/auth")
			router.refresh()
		} catch (error) {
			if (error instanceof SessionExpiredError) {
				router.replace("/auth")
				router.refresh()
				return
			}
			setError("Sign-out failed. Please try again.")
			setPending(false)
		}
	}
	return (
		<div>
			<button
				type="button"
				className="portal-button portal-button--secondary"
				onClick={logout}
				disabled={pending}>
				<LogOut size={16} aria-hidden="true" />{" "}
				{pending ? "Signing out..." : "Sign out"}
			</button>
			{error && <p role="alert">{error}</p>}
		</div>
	)
}
