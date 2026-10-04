/* eslint-disable @next/next/no-img-element */
"use client"
import Link from "next/link"
import { ArrowRight, ShieldCheck } from "lucide-react"
import "./hero.css"
import homeFamily from "../../public/home-family-planning.jpg"

export default function HeroSection() {
	return (
		<>
			<div className="home-page">
				<section className="hero-section">
					<div className="hero-section-background" />
					<div className="hero-section-content">
						{/* Left */}
						<div className="hero-section-left">
							<h1 className="hero-section-heading">
								The evidence-based path to{" "}
								<span className="hero-section-highlight">
									financial freedom.
								</span>
							</h1>
							<p className="hero-section-paragraph">
								Private, local, and built for working professionals and small
								entrepreneurs. Structure your debt repayment in Rands, without
								sharing sensitive bank logins.
							</p>
							<div className="hero-section-actions">
								<Link href="/tools" className="hero-section-action-btn">
									Dawns-Debt Tool
									<ArrowRight className="hero-section-action-btn-icon" />
								</Link>
								<div className="hero-section-action-info">
									<ShieldCheck className="hero-section-action-info-icon" />
									Local device calculations
								</div>
							</div>
						</div>

						{/* Right — product mockup */}
						<div className="hero-section-right">
							<div className="hero-section-mockup-overlay" />
							<div className="hero-section-mockup">
								<img
									src={homeFamily.src}
									alt="South African couple calmly planning their household finances together"
									width={1536}
									height={1024}
									fetchPriority="high"
									className="aspect-4/3 w-full object-cover"
								/>
								<div className="hero-section-mockup-header">
									<div className="hero-section-mockup-dots">
										<span className="hero-section-mockup__dot-red" />
										<span className="hero-section-mockup__dot-yellow" />
										<span className="hero-section-mockup__dot-green" />
									</div>
									<span className="hero-section-mockup-header-text">
										SECURE · LOCAL · ENCRYPTED
									</span>
								</div>
								<div className="hero-section-mockup-body">
									<div className="hero-section-mockup-body-header">
										<div className="hero-section-mockup-body-header-labels">
											<p className="hero-section-mockup-body-header-label ">
												Total Liability
											</p>
											<p className="hero-section-mockup-body-header-value ">
												R 142,500.40
											</p>
										</div>
										<span className="hero-section-mockup-body-header-change">
											- 12% this month
										</span>
									</div>

									<div className="hero-section-mockup-body-debts">
										<DebtRow
											name="Home Loan (Standard Bank)"
											amount="R 84,000"
											progress={65}
											tone="tone-brand-strong"
										/>
										<DebtRow
											name="Vehicle Finance"
											amount="R 58,500"
											progress={40}
											tone="tone-brand-soft"
										/>

										<div className="hero-section-mockup-body-debts-next">
											<div className="hero-section-mockup-body-debts-next-labels">
												<p className="hero-section-mockup-body-debts-next-label">
													Next Snowball Target
												</p>
												<p className="hero-section-mockup-body-debts-next-value">
													Small Business Credit Line
												</p>
											</div>
											<div className="hero-section-mockup-body-debts-next-progress">
												84%
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</section>

				{/* PROOF STRIP */}
				<section className="home-page-proof-strip">
					<div className="home-page-proof-strip-content">
						{[
							{ stat: "250+", label: "Individuals assisted" },
							{ stat: "R18,240", label: "Avg. interest saved" },
							{ stat: "100%", label: "On-device calculations" },
							{ stat: "0", label: "Sign-ups required" },
						].map((s) => (
							<div key={s.label} className="home-page-proof-strip-item">
								<p className="hero-section-proof-strip-stat">{s.stat}</p>
								<p className="hero-section-proof-strip-label">{s.label}</p>
							</div>
						))}
					</div>
				</section>
			</div>
		</>
	)
}

function DebtRow({
	name,
	amount,
	progress,
	tone,
}: {
	name: string
	amount: string
	progress: number
	tone: "tone-brand" | "tone-brand-soft" | "tone-brand-strong"
}) {
	const bar =
		tone === "tone-brand" ? "tone-brand"
		: tone === "tone-brand-soft" ? "tone-brand-soft"
		: "tone-brand-strong"
	return (
		<div className="debt-row">
			<div className="debt-row-header">
				<span className="debt-row-header-name">{name}</span>
				<span className="debt-row-header-amount">{amount}</span>
			</div>
			<div className="debt-row-progress-container">
				<div
					className={`debt-row-progress ${bar}`}
					style={{ width: `${progress}%` }}
				/>
			</div>
		</div>
	)
}
