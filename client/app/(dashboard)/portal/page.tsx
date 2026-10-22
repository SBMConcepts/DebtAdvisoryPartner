"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { FilePlus, RefreshCw } from "lucide-react"
import { portalApi, SessionExpiredError } from "@/lib/api"

type Submission = {
	id: string
	title: string
	type: string
	status: string
	updatedAt: string
}

export default function MySubmissionsPage() {
	const [items, setItems] = useState<Submission[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState("")
	const [expired, setExpired] = useState(false)
	const [reload, setReload] = useState(0)
	useEffect(() => {
		let active = true
		portalApi<Submission[]>("/api/editorial/submissions")
			.then((data) => {
				if (active) setItems(data)
			})
			.catch((failure: unknown) => {
				if (!active) return
				setExpired(failure instanceof SessionExpiredError)
				setError(
					failure instanceof Error ?
						failure.message
					:	"Submissions could not be loaded.",
				)
			})
			.finally(() => {
				if (active) setLoading(false)
			})
		return () => {
			active = false
		}
	}, [reload])

	return (
		<>
			<div className="portal-page-heading">
				<div>
					<h2>My submissions</h2>
					<p>
						Track article and library-resource drafts through editorial review.
					</p>
				</div>
				<button
					className="portal-button portal-button--secondary"
					disabled={loading}
					aria-label="Refresh submissions"
					onClick={() => {
						setError("")
						setLoading(true)
						setReload((value) => value + 1)
					}}>
					<RefreshCw size={18} aria-hidden="true" />
				</button>
			</div>

			{loading && <p role="status">Loading submissions...</p>}
			{error && (
				<p className="portal-form__notice" role="alert">
					{error}
				</p>
			)}
			{expired && <Link href="/auth">Sign in again</Link>}
			{!loading && !error && items.length > 0 && (
				<>
					<div className="portal-form__actions">
						<Link className="portal-button" href="/portal/article">
							<FilePlus size={18} aria-hidden="true" /> Write an article
						</Link>
					</div>
					<div className="portal-table-scroll">
						<table className="portal-table">
							<thead>
								<tr>
									<th>Title</th>
									<th>Status</th>
									<th>Updated</th>
								</tr>
							</thead>
							<tbody>
								{items.map((item) => (
									<tr key={item.id}>
										<td>
											{item.type === "ARTICLE" ?
												<Link
													href={`/portal/article?id=${encodeURIComponent(item.id)}`}>
													{item.title}
												</Link>
											:	item.title}
										</td>
										<td>{item.status.toLowerCase().replaceAll("_", " ")}</td>
										<td>
											{new Date(item.updatedAt).toLocaleDateString("en-ZA")}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</>
			)}
			{!loading && !error && items.length === 0 && (
				<section
					className="portal-empty-state"
					aria-labelledby="submissions-empty-title">
					<h3 id="submissions-empty-title">No submissions to display</h3>
					<div className="portal-empty-state__actions">
						<Link className="portal-button" href="/portal/article">
							Write an article
						</Link>
					</div>
				</section>
			)}
		</>
	)
}
