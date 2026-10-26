import Link from "next/link"
import { cookies } from "next/headers"
import { FilePlus } from "lucide-react"
import { requirePortalUser } from "@/lib/auth"
import type { Submission } from "@/lib/portal-api-handler"
import { RefreshSubmissionsButton } from "./refresh-button"
export const metadata = { title: "Submissions | Dawn Analytics" }

const statusLabels: Record<string, string> = {
	DRAFT: "Draft",
	SUBMITTED: "In review",
	CHANGES_REQUESTED: "Changes requested",
	APPROVED: "Published",
	REJECTED: "Rejected",
}

export default async function MySubmissionsPage({
	searchParams,
}: {
	searchParams: { status?: string }
}) {
	const user = await requirePortalUser()

	// Reconstruct the request to pass cookies to your internal proxy/API
	const jar = await cookies()
	const sessionName =
		process.env.NODE_ENV === "production" || jar.has("__Host-dawn-session") ?
			"__Host-dawn-session"
		:	"dawn-dev-session"
	const token = jar.get(sessionName)?.value

	const origin = process.env.AUTH_API_ORIGIN || "http://localhost:3000"

	let submissions: Submission[] = []
	try {
		const res = await fetch(new URL("/api/editorial/submissions", origin), {
			headers: { Cookie: `${sessionName}=${token}` },
			cache: "no-store",
		})
		if (res.ok) submissions = await res.json()
	} catch (error) {
		console.error("Failed to load submissions:", error)
	}

	const status = searchParams.status?.toUpperCase() || "ALL"
	const selected = status in statusLabels ? status : "ALL"
	const articles = submissions.filter(
		(a) => selected === "ALL" || a.status === selected,
	)
	const isEditor = user.role === "EDITOR" || user.role === "ADMIN"

	return (
		<>
			<div className="portal-page-heading">
				<div>
					<h2>{isEditor ? "Editorial submissions" : "My submissions"}</h2>
					<p>
						Track article and library-resource drafts through editorial review.
					</p>
				</div>
				<RefreshSubmissionsButton />
			</div>

			<div className="portal-form__tabs" style={{ marginTop: "24px" }}>
				<Link
					href="?status=all"
					prefetch={false}
					className={`portal-navigation__link ${selected === "ALL" ? "is-active" : ""}`}>
					All <span className="portal-muted-copy">({submissions.length})</span>
				</Link>
				{Object.entries(statusLabels).map(([key, label]) => (
					<Link
						key={key}
						href={`?status=${key.toLowerCase()}`}
						prefetch={false}
						className={`portal-navigation__link ${selected === key ? "is-active" : ""}`}>
						{label}{" "}
						<span className="portal-muted-copy">
							({submissions.filter((a) => a.status === key).length})
						</span>
					</Link>
				))}
			</div>

			{articles.length > 0 ?
				<>
					<div
						className="portal-form__actions"
						style={{ justifyContent: "flex-start", marginTop: "24px" }}>
						<Link
							className="portal-button"
							href="/portal/article"
							prefetch={false}>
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
								{articles.map((item) => (
									<tr key={item.id}>
										<td>
											<Link
												href={`/portal/${item.type === "ARTICLE" ? "article" : "resource"}?id=${encodeURIComponent(item.id)}`}
												style={{
													color: "var(--colour-primary-500)",
													fontWeight: 700,
												}}>
												{item.title || "Untitled"}
											</Link>
										</td>
										<td>
											{statusLabels[item.status] ||
												item.status.toLowerCase().replace("_", " ")}
										</td>
										<td>
											{new Date(item.updatedAt).toLocaleDateString("en-ZA")}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</>
			:	<section
					className="portal-empty-state"
					aria-labelledby="submissions-empty-title">
					<h3 id="submissions-empty-title">No submissions to display</h3>
					<div className="portal-empty-state__actions">
						<Link
							className="portal-button"
							href="/portal/article"
							prefetch={false}>
							Write an article
						</Link>
					</div>
				</section>
			}
		</>
	)
}
