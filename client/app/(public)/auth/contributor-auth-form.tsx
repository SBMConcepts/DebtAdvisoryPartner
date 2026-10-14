"use client"

import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react"
import { useState, type FormEvent } from "react"
import "./auth.css"

type Mode = "signin" | "signup"

type FieldErrors = {
	email?: string
	password?: string
	name?: string
}

function validate(mode: Mode, email: string, password: string, name: string) {
	const errors: FieldErrors = {}

	if (!email.trim()) {
		errors.email = "Enter your email address."
	} else if (!/^\S+@\S+\.\S+$/.test(email)) {
		errors.email = "Enter a valid email address."
	}

	if (password.length < 8) {
		errors.password = "Use at least 8 characters."
	}

	if (mode === "signup" && !name.trim()) {
		errors.name = "Enter your full name."
	}

	return errors
}

export function ContributorAuthForm() {
	const [mode, setMode] = useState<Mode>("signin")
	const [email, setEmail] = useState("")
	const [password, setPassword] = useState("")
	const [name, setName] = useState("")
	const [showPassword, setShowPassword] = useState(false)
	const [errors, setErrors] = useState<FieldErrors>({})
	const [notice, setNotice] = useState("")

	function switchMode(nextMode: Mode) {
		setMode(nextMode)
		setErrors({})
		setNotice("")
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		const nextErrors = validate(mode, email, password, name)
		setErrors(nextErrors)
		setNotice("")

		if (Object.keys(nextErrors).length > 0) {
			return
		}

		setNotice(
			"Contributor authentication is not configured yet. Please contact Dawn Analytics to request portal access.",
		)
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
				<div className="contributor-auth__mode" aria-label="Portal access mode">
					<button
						type="button"
						className={mode === "signin" ? "is-active" : undefined}
						aria-pressed={mode === "signin"}
						onClick={() => switchMode("signin")}>
						Sign in
					</button>
					<button
						type="button"
						className={mode === "signup" ? "is-active" : undefined}
						aria-pressed={mode === "signup"}
						onClick={() => switchMode("signup")}>
						Create account
					</button>
				</div>

				<div className="contributor-auth__panel-heading">
					<h2>
						{mode === "signin" ? "Welcome back" : "Join as a contributor"}
					</h2>
					<p>
						{mode === "signin" ?
							"Use your contributor credentials to continue."
						:	"Create an account to begin an editorial submission."}
					</p>
				</div>

				<form
					className="contributor-auth__form"
					onSubmit={handleSubmit}
					noValidate>
					{mode === "signup" && (
						<label className="contributor-auth__field">
							<span>Full name</span>
							<input
								type="text"
								name="name"
								autoComplete="name"
								value={name}
								onChange={(event) => setName(event.target.value)}
								aria-invalid={Boolean(errors.name)}
								aria-describedby={errors.name ? "name-error" : undefined}
							/>
							{errors.name && <small id="name-error">{errors.name}</small>}
						</label>
					)}

					<label className="contributor-auth__field">
						<span>Email address</span>
						<div className="contributor-auth__input-wrap">
							<Mail aria-hidden="true" />
							<input
								type="email"
								name="email"
								autoComplete="email"
								value={email}
								onChange={(event) => setEmail(event.target.value)}
								aria-invalid={Boolean(errors.email)}
								aria-describedby={errors.email ? "email-error" : undefined}
							/>
						</div>
						{errors.email && <small id="email-error">{errors.email}</small>}
					</label>

					<label className="contributor-auth__field">
						<span>Password</span>
						<div className="contributor-auth__input-wrap">
							<LockKeyhole aria-hidden="true" />
							<input
								type={showPassword ? "text" : "password"}
								name="password"
								autoComplete={
									mode === "signup" ? "new-password" : "current-password"
								}
								value={password}
								onChange={(event) => setPassword(event.target.value)}
								aria-invalid={Boolean(errors.password)}
								aria-describedby={
									errors.password ? "password-error" : undefined
								}
							/>
							<button
								type="button"
								className="contributor-auth__password-toggle"
								onClick={() => setShowPassword((visible) => !visible)}
								aria-label={showPassword ? "Hide password" : "Show password"}
								title={showPassword ? "Hide password" : "Show password"}>
								{showPassword ?
									<EyeOff aria-hidden="true" />
								:	<Eye aria-hidden="true" />}
							</button>
						</div>
						{errors.password && (
							<small id="password-error">{errors.password}</small>
						)}
					</label>

					{notice && (
						<p className="contributor-auth__notice" role="status">
							{notice}
						</p>
					)}

					<button className="contributor-auth__submit" type="submit">
						{mode === "signin" ? "Sign in" : "Create account"}
					</button>
				</form>
			</div>
		</section>
	)
}
