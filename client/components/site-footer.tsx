import Link from "next/link"
import { ShieldCheck } from "lucide-react"
import "./footer.css"

export function SiteFooter() {
	return (
		<footer className="site-footer">
			<div className="site-footer-content">
				<div className="site-footer__brand">
					<span className="site-footer__brand-icon">
						<ShieldCheck />
					</span>
					<span className="site-footer__brand-name">D.A.P</span>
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
								<Link href="/library" className="site-footer__section-link">
									Resource Library
								</Link>
							</li>
							<li className="site-footer__section-item">
								<Link href="/blog" className="site-footer__section-link">
									Articles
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
								<a
									href="mailto:hello@tallydebt.co.za"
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
						© {new Date().getFullYear()} Debt Advisory Partner. Information only
						— not financial advice.
					</p>
					<p className="site-footer__bottom-text">Made for South Africa 🇿🇦</p>
				</div>
			</div>
		</footer>
	)
}
