/* eslint-disable @next/next/no-img-element */
import Link from "next/link"
import { LogIn } from "lucide-react"
import "./footer.css"

import BrandFull from "../public/dawn_analytics_logo.png"

export function SiteFooter() {
	return (
		<footer className="site-footer">
			<div className="site-footer-container">
				<div className="site-footer__brand">
					<Link href="/" className="site-footer__logo">
						<img
							className="site-footer__image"
							src={BrandFull.src}
							alt="Dawn Analytics Logo"
							width={846}
							height={240}
						/>
					</Link>

					<p className="site-footer__brand-description">
						Clear, evidence-based tools to help South Africans understand their
						debt, choose a payoff strategy, and reach financial freedom.
					</p>
				</div>
				<div className="site-footer__section">
					<div className="site-footer__navigation">
						<ul className="site-footer__section-list">
							<li className="site-footer__section-title">Product</li>
							<li className="site-footer__section-item">
								<Link href="/tools" className="site-footer__section-link">
									Dawn Debt Tool
								</Link>
							</li>
							<li className="site-footer__section-item">
								<Link href="/library" className="site-footer__section-link">
									Library
								</Link>
							</li>
							<li className="site-footer__section-item">
								<Link href="/blog" className="site-footer__section-link">
									Articles
								</Link>
							</li>
						</ul>

						<ul className="site-footer__section-list">
							<li className="site-footer__section-title">Company</li>
							<li className="site-footer__section-item">
								<Link href="/about" className="site-footer__section-link">
									About Us
								</Link>
							</li>
							<li className="site-footer__section-item">
								<a
									href="mailto:admin@dawn-analytics.com"
									className="site-footer__section-link">
									Contact Us
								</a>
							</li>
							<li className="site-footer__section-item">
								<Link href="/portal" className="site-footer__section-link">
									Contributor Workspace
								</Link>
							</li>
							<li className="site-footer__section-item">
								<Link href="/auth" className="site-footer__portal-link">
									<LogIn size={18} aria-hidden="true" />
									<span>Editor / Contributor login</span>
								</Link>
							</li>
						</ul>
						<ul className="site-footer__section-list">
							<li className="site-footer__section-title">Legal</li>
							<li className="site-footer__section-item">
								<Link
									href="/policy/privacy"
									className="site-footer__section-link">
									Privacy Policy
								</Link>
							</li>
							<li className="site-footer__section-item">
								<Link
									href="/policy/terms-and-conditions"
									className="site-footer__section-link">
									Terms & Conditions
								</Link>
							</li>
							<li className="site-footer__section-item">
								<Link
									href="/policy/terms-of-service"
									className="site-footer__section-link">
									Terms of Service
								</Link>
							</li>
							<li className="site-footer__section-item">
								<Link
									href="/policy/ai-governance"
									className="site-footer__section-link">
									AI Governance Policy
								</Link>
							</li>
						</ul>
					</div>
				</div>
			</div>

			<div className="site-footer__bottom">
				<div className="site-footer__bottom-content">
					<p className="site-footer__bottom-text">
						© {new Date().getFullYear()} Dawn Analytics Pty Ltd. Information
						only and Educational Tool — not financial advice.
					</p>
					<p className="site-footer__bottom-text">Made for South Africa</p>
				</div>
			</div>
		</footer>
	)
}
