"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { Copy, RefreshCw, UserPlus, X } from "lucide-react"
import { portalApi, SessionExpiredError } from "@/lib/api"

type Invitation = {
	id: string
	email: string
	expiresAt: string
	acceptedAt: string | null
	revokedAt: string | null
}

function statusFor(invitation: Invitation) {
	if (invitation.revokedAt) return "Revoked"
	if (invitation.acceptedAt) return "Accepted"
	return new Date(invitation.expiresAt).getTime() <= Date.now() ?
			"Expired"
		:	"Pending"
}

export function InvitationsManager() {
	const [items, setItems] = useState<Invitation[]>([])
	const [email, setEmail] = useState("")
	const [link, setLink] = useState("")
	const [notice, setNotice] = useState("")
	const [expired, setExpired] = useState(false)
	const [busy, setBusy] = useState(false)
	const [loading, setLoading] = useState(true)
	const [confirming, setConfirming] = useState<string | null>(null)

	function report(error: unknown) {
		setExpired(error instanceof SessionExpiredError)
		setNotice(
			error instanceof Error ? error.message : "Request failed. Try again.",
		)
	}

	useEffect(() => {
		let active = true
		portalApi<Invitation[]>("/api/auth/invitations")
			.then((data) => {
				if (active) setItems(data)
			})
			.catch((error: unknown) => {
				if (active) report(error)
			})
			.finally(() => {
				if (active) setLoading(false)
			})
		return () => {
			active = false
		}
	}, [])

	async function refresh() {
		setLoading(true)
		setNotice("")
		try {
			setItems(await portalApi<Invitation[]>("/api/auth/invitations"))
		} catch (error) {
			report(error)
		} finally {
			setLoading(false)
		}
	}

	async function create(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (busy) return
		setBusy(true)
		setLink("")
		setNotice("")
		try {
			const result = await portalApi<{ link: string }>(
				"/api/auth/invitations",
				{
					method: "POST",
					body: JSON.stringify({ email: email.trim().toLowerCase() }),
				},
			)
			setLink(result.link)
			setEmail("")
			setItems(await portalApi<Invitation[]>("/api/auth/invitations"))
		} catch (error) {
			report(error)
		} finally {
			setBusy(false)
		}
	}

	async function revoke(id: string) {
		if (busy) return
		setBusy(true)
		setNotice("")
		try {
			await portalApi(
				`/api/auth/invitations/${encodeURIComponent(id)}/revoke`,
				{ method: "POST", body: "{}" },
			)
			setLink("")
			setConfirming(null)
			setItems(await portalApi<Invitation[]>("/api/auth/invitations"))
			setNotice("Access revoked.")
		} catch (error) {
			report(error)
		} finally {
			setBusy(false)
		}
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(link)
			setNotice("Invitation link copied.")
		} catch {
			setNotice("Clipboard unavailable. Select the invitation link to copy it.")
		}
	}

	return (
		<>
			<div className="portal-page-heading">
				<h2>Contributor invitations</h2>
				<button
					type="button"
					className="portal-button portal-button--secondary"
					disabled={loading || busy}
					onClick={refresh}
					aria-label="Refresh invitations">
					<RefreshCw size={18} aria-hidden="true" />
				</button>
			</div>
			<form className="portal-form portal-invitations" onSubmit={create}>
				<label className="portal-form__field">
					Google account email
					<input
						type="email"
						required
						maxLength={254}
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						disabled={busy}
					/>
				</label>
				<button className="portal-button" disabled={busy || expired}>
					<UserPlus size={18} aria-hidden="true" /> Create invitation
				</button>
				{link && (
					<div className="portal-invitations__link">
						<label className="portal-form__field">
							Invitation link
							<input
								readOnly
								value={link}
								onFocus={(event) => event.target.select()}
							/>
						</label>
						<button
							type="button"
							className="portal-button portal-button--secondary"
							onClick={copy}
							aria-label="Copy invitation link">
							<Copy size={18} aria-hidden="true" />
						</button>
					</div>
				)}
			</form>
			{notice && (
				<p className="portal-form__notice" role="status">
					{notice}
				</p>
			)}
			{expired && (
				<Link href="/auth" className="portal-button" prefetch={false}>
					Sign in again
				</Link>
			)}
			{loading ?
				<p role="status">Loading invitations...</p>
			: items.length === 0 ?
				<p>No invitations.</p>
			:	<div className="portal-table-scroll">
					<table className="portal-table">
						<thead>
							<tr>
								<th>Email</th>
								<th>Status</th>
								<th>Accept by</th>
								<th>Access</th>
							</tr>
						</thead>
						<tbody>
							{items.map((item) => (
								<tr key={item.id}>
									<td>{item.email}</td>
									<td>{statusFor(item)}</td>
									<td>
										{new Date(item.expiresAt).toLocaleDateString("en-ZA")}
									</td>
									<td>
										{!item.revokedAt && (
											<button
												className="portal-button portal-button--secondary"
												disabled={busy || expired}
												onClick={() => setConfirming(item.id)}
												aria-label={`Revoke ${item.email}`}>
												<X size={18} aria-hidden="true" /> Revoke
											</button>
										)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			}
			{confirming && (
				<div
					role="alertdialog"
					aria-labelledby="revoke-title"
					className="portal-form__notice">
					<h3 id="revoke-title">Revoke contributor access?</h3>
					<p>
						Pending invitations and active external sessions will no longer
						work.
					</p>
					<div className="portal-form__actions">
						<button
							type="button"
							className="portal-button"
							disabled={busy}
							onClick={() => revoke(confirming)}>
							Confirm revoke
						</button>
						<button
							type="button"
							className="portal-button portal-button--secondary"
							disabled={busy}
							onClick={() => setConfirming(null)}>
							Cancel
						</button>
					</div>
				</div>
			)}
		</>
	)
}
