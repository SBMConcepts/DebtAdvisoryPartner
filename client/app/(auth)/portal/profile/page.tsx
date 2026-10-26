import { requirePortalUser } from "@/lib/auth"

export const metadata = { title: "Your Profile | Dawn Analytics" }

export default async function ProfilePage() {
	const user = await requirePortalUser()

	return (
		<>
			<div className="portal-page-heading">
				<div>
					<h2>Your profile</h2>
					<p>Manage your contributor identity.</p>
				</div>
			</div>

			<div className="portal-form" style={{ marginTop: "32px" }}>
				<div className="portal-form__field">
					<label>Email Address</label>
					<p
						style={{
							fontSize: "18px",
							color: "var(--colour-primary-500)",
							marginTop: "4px",
						}}>
						{user.email}
					</p>
				</div>

				<div className="portal-form__field">
					<label>Editorial Role</label>
					<p
						style={{
							fontSize: "18px",
							color: "var(--colour-primary-500)",
							marginTop: "4px",
							textTransform: "capitalize",
						}}>
						{user.role.toLowerCase()}
					</p>
				</div>
			</div>
		</>
	)
}
