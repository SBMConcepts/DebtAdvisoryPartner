import { requirePortalUser } from "@/lib/auth"
import "../portal.css"

export default async function ReviewQueuePage() {
	await requirePortalUser(["ADMIN", "EDITOR"])

	return (
		<>
			<div className="portal-page-heading">
				<div>
					<h2>Review queue</h2>
					<p>
						Review submitted articles and library resources before publication.
					</p>
				</div>
			</div>

			<section
				className="portal-review-notice"
				aria-labelledby="review-queue-title">
				<h3 id="review-queue-title">No submitted content</h3>
				<p className="portal-muted-copy">
					The queue is available only to server-verified editors and
					administrators. It contains submissions with a submitted status;
					reviewers can approve, request changes, or reject them.
				</p>
			</section>
		</>
	)
}
