import { LogIn, ShieldCheck } from "lucide-react"
import "./auth.css"

export function ContributorAuthForm({
	signInFailed = false,
}: {
	signInFailed?: boolean
}) {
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
					<h2>Staff sign in</h2>
					<p>Use your Dawn Analytics Workspace account.</p>
				</div>

				<form
					className="contributor-auth__form"
					action="/api/auth/google/start"
					method="get">
					<input type="hidden" name="returnTo" value="/portal" />
					{signInFailed && (
						<p className="contributor-auth__notice" role="alert">
							Sign-in could not be completed. Try again with your staff account
							or contact your administrator.
						</p>
					)}
					<button className="contributor-auth__submit" type="submit">
						<LogIn size={18} aria-hidden="true" /> Continue with Google
					</button>
				</form>
			</div>
		</section>
	)
}
