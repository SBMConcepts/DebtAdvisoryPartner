/* eslint-disable @next/next/no-img-element */
"use client"
import Link from "next/link"
import "./footer.css"

import BrandFull from "../public/dawn_analytics_logo.png"

export function SiteFooter() {
	return (
		<footer className="site-footer">
			<div className="site-footer-container">
				<div className="site-footer__brand">
					<a
						onClick={() => (window.location.href = "/")}
						className="site-footer__logo">
						<img
							className="site-footer__image"
							src={BrandFull.src}
							alt="Dawn Analytics Logo"
							width={846}
							height={240}
						/>
					</a>

					<p className="site-footer__brand-description">
						Clear, evidence-based tools to help South Africans understand their
						debt, choose a payoff strategy, and reach financial freedom.
					</p>
				</div>
				<div className="site-footer__section">
					<div className="site-footer__navigation">
						<ul className="site-footer__section-list">
							<p className="site-footer__section-title">Product</p>
							<li className="site-footer__section-item">
								<Link href="/tools" className="site-footer__section-link">
									Debt Tool
								</Link>
							</li>
							<li className="site-footer__section-item">
								<Link href="/blog" className="site-footer__section-link">
									Articles
								</Link>
							</li>
							<li className="site-footer__section-item">
								<Link href="/library" className="site-footer__section-link">
									Library
								</Link>
							</li>
						</ul>

						<ul className="site-footer__section-list">
							<p className="site-footer__section-title">Company</p>
							<li className="site-footer__section-item">
								<Link href="/about" className="site-footer__section-link">
									About Us
								</Link>
							</li>
							<li className="site-footer__section-item">
								<Link href="/privacy" className="site-footer__section-link">
									Privacy Policy
								</Link>
							</li>
							<li className="site-footer__section-item">
								<a href="/terms-of-use" className="site-footer__section-link">
									Terms of Use
								</a>
							</li>
							<li className="site-footer__section-item">
								<a
									href="mailto:admin@dawn-analytics.com"
									className="site-footer__section-link">
									Contact
								</a>
							</li>
						</ul>
					</div>
				</div>
			</div>

			<div className="site-footer__bottom">
				<div className="site-footer__bottom-content">
					<p className="site-footer__bottom-text">
						© {new Date().getFullYear()} Dawn Analytics. Information only and
						Educational Tool — not financial advice.
					</p>
					<p className="site-footer__bottom-text">Made for South Africa 🇿🇦</p>
				</div>
			</div>
		</footer>
	)
}
