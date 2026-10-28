import { requirePortalUser } from "@/lib/auth"

export default async function ReviewQueuePage() {
	await requirePortalUser(["ADMIN", "EDITOR"])

	return (
		<div className="portal-page">
			<header className="portal-page__header">
				<h1 className="portal-page__title">Review queue</h1>
				<p className="mt-2 text-sm">
					Review submitted articles and library resources before publication.
				</p>
			</header>

			<section className="portal-card">
				<div
					className="portal-review-notice flex flex-col gap-2"
					aria-labelledby="review-queue-title">
					<h3 id="review-queue-title" className="font-semibold text-lg">
						No submitted content
					</h3>
					<p className="portal-muted-copy">
						The queue is available only to server-verified editors and
						administrators. It contains submissions with a submitted status;
						reviewers can approve, request changes, or reject them.
					</p>
				</div>
			</section>
		</div>
	)
}
