import Link from "next/link"

export default function MySubmissionsPage() {
	return (
		<>
			<div className="portal-page-heading">
				<div>
					<h2>My submissions</h2>
					<p>
						Track article and library-resource drafts through editorial review.
					</p>
				</div>
			</div>

			<section
				className="portal-empty-state"
				aria-labelledby="submissions-empty-title">
				<h3 id="submissions-empty-title">No submissions to display</h3>
				<p>
					Submission history will include drafts, items submitted for review,
					requested changes, approvals, and published content once the editorial
					API is connected.
				</p>
				<div className="portal-empty-state__actions">
					<Link className="portal-button" href="/portal/article">
						Write an article
					</Link>
					<Link
						className="portal-button portal-button--secondary"
						href="/portal/resource">
						Upload a resource
					</Link>
				</div>
			</section>
		</>
	)
}
