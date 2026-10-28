import { requirePortalUser } from "@/lib/auth"
import { InvitationsManager } from "./invitations-manager"

export default async function InvitationsPage() {
	await requirePortalUser(["ADMIN"])

	return (
		<div className="portal-page">
			<header className="portal-page__header">
				<h1 className="portal-page__title">Invitations</h1>
			</header>

			<section className="portal-card">
				<InvitationsManager />
			</section>
		</div>
	)
}
