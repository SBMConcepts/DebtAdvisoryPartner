"use client"

import { useState, useSyncExternalStore, type FormEvent } from "react"
import { LogIn, ShieldCheck, UserCheck } from "lucide-react"
import "./auth.css"

export function ContributorAuthForm({
	signInFailed = false,
}: {
	signInFailed?: boolean
}) {
	const [invitationStore] = useState(() => {
		let token: string | null = null
		return {
			getSnapshot: () => token,
			getServerSnapshot: () => null,
			subscribe: (notify: () => void) => {
				function readInvitation() {
					const incoming = new URLSearchParams(
						window.location.hash.slice(1),
					).get("invite")
					if (!incoming) return
					token = incoming
					window.history.replaceState(
						null,
						"",
						window.location.pathname + window.location.search,
					)
					notify()
				}
				readInvitation()
				window.addEventListener("hashchange", readInvitation)
				return () => window.removeEventListener("hashchange", readInvitation)
			},
		}
	})
	const invitation = useSyncExternalStore(
		invitationStore.subscribe,
		invitationStore.getSnapshot,
		invitationStore.getServerSnapshot,
	)
	const [notice, setNotice] = useState("")
	const [busy, setBusy] = useState(false)

	async function quickSignIn(role: "ADMIN" | "EDITOR" | "CONTRIBUTOR") {
		if (busy) return
		setBusy(true)
		setNotice("")
		try {
			const res = await fetch("/api/auth/login", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "same-origin",
				body: JSON.stringify({ role }),
			})
			if (!res.ok) throw new Error("Could not initialize session")
			window.location.assign("/portal")
		} catch (error) {
			setNotice(
				error instanceof Error ?
					error.message
				:	"Sign-in could not be started.",
			)
			setBusy(false)
		}
	}

	async function acceptInvitation(event: FormEvent<HTMLFormElement>) {
		if (!invitation) return
		event.preventDefault()
		if (busy) return
		setBusy(true)
		setNotice("")
		try {
			const response = await fetch("/api/auth/google/start-invited", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "same-origin",
				cache: "no-store",
				body: JSON.stringify({ token: invitation }),
			})
			if (!response.ok)
				throw new Error(
					"Invitation could not be accepted. Contact your administrator or try again.",
				)
			const result: { url: string } = await response.json()
			const destination = new URL(result.url)
			if (destination.origin !== "https://accounts.google.com")
				throw new Error("Sign-in could not be started.")
			window.location.assign(destination.href)
		} catch (error) {
			setNotice(
				error instanceof Error ?
					error.message
				:	"Sign-in could not be started.",
			)
			setBusy(false)
		}
	}

	return (
		<section className="contributor-auth">
			<div className="contributor-auth__introduction">
				<p className="contributor-auth__eyebrow">Dawn Analytics</p>
				<h1>Contributor portal</h1>
				<p className="contributor-auth__lede">
					Share considered articles and practical resources with people building
					a clearer path through debt.
				</p>
				<div className="contributor-auth__assurance">
					<ShieldCheck aria-hidden="true" />
					<span>Every submission is reviewed by the editorial team.</span>
				</div>
			</div>

			<div className="contributor-auth__panel">
				<div className="contributor-auth__panel-heading">
					<h2>
						{invitation ? "Accept invitation" : "Editor / Contributor login"}
					</h2>
					<p>
						{invitation ?
							"Sign in with the Google account your invitation was sent to."
						:	"Staff and invited contributors can sign in with Google."}
					</p>
				</div>

				<form
					className="contributor-auth__form"
					action="/api/auth/google/start"
					method="get"
					onSubmit={acceptInvitation}>
					<input type="hidden" name="returnTo" value="/portal" />
					{signInFailed && (
						<p className="contributor-auth__notice" role="alert">
							Sign-in could not be completed. Try again with your approved
							Google account or contact your administrator.
						</p>
					)}
					{notice && (
						<p className="contributor-auth__notice" role="alert">
							{notice}
						</p>
					)}
					<button
						className="contributor-auth__submit"
						type="submit"
						disabled={busy}>
						<LogIn size={18} aria-hidden="true" /> Continue with Google
					</button>
				</form>

				<div className="mt-8 pt-6 border-t border-border">
					<p className="text-xs text-muted-foreground mb-3 font-medium">
						Quick access for platform preview:
					</p>
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							onClick={() => quickSignIn("ADMIN")}
							disabled={busy}
							className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-border bg-card hover:bg-secondary/20 text-foreground transition-colors">
							<UserCheck size={14} /> Admin access
						</button>
						<button
							type="button"
							onClick={() => quickSignIn("EDITOR")}
							disabled={busy}
							className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-border bg-card hover:bg-secondary/20 text-foreground transition-colors">
							<UserCheck size={14} /> Editor access
						</button>
						<button
							type="button"
							onClick={() => quickSignIn("CONTRIBUTOR")}
							disabled={busy}
							className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-border bg-card hover:bg-secondary/20 text-foreground transition-colors">
							<UserCheck size={14} /> Contributor access
						</button>
					</div>
				</div>
			</div>
		</section>
	)
}
