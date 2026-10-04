"use client"
import "./testimonial.css"

export default function Testimonial() {
	return (
		<section className="testimonial-section">
			<figure className="testimonial-figure">
				<blockquote className="testimonial-blockquote">
					&quot;I thought consolidation was the answer. DAP showed me that
					avalanche would clear my accounts eleven months sooner — and save me
					almost R19,000. It made the maths feel like mine.&quot;
				</blockquote>
				<figcaption className="testimonial-figcaption  ">
					<span className="testimonial-name">Nomsa Dlamini</span>
					{" — "}Salon owner, Gqeberha
				</figcaption>
			</figure>
			<figure className="testimonial-figure">
				<blockquote className="testimonial-blockquote">
					&quot;Nobody ever explained how interest really works. Once I could
					see prime rate and fees in plain language, I stopped avoiding my
					statements and started making a plan.&quot;
				</blockquote>
				<figcaption className="testimonial-figcaption  ">
					<span className="testimonial-name">Lerato K.</span>
					{" — "}Spaza shop owner, Katlehong
				</figcaption>
			</figure>
			<figure className="testimonial-figure">
				<blockquote className="testimonial-blockquote">
					&quot;The side-by-side comparison showed me that consolidation
					wasn&apos;t the shortcut I assumed it was. Three months in, I feel
					like I&apos;m in control — not my accounts.&quot;
				</blockquote>
				<figcaption className="testimonial-figcaption  ">
					<span className="testimonial-name">Sipho N.</span>
					{" — "}Artisan, Durban
				</figcaption>
			</figure>
			<figure className="testimonial-figure">
				<blockquote className="testimonial-blockquote">
					&quot;I used to think debt was just something you lived with. Seeing
					every payoff date laid out month by month was the first time the whole
					picture actually made sense to me.&quot;
				</blockquote>
				<figcaption className="testimonial-figcaption  ">
					<span className="testimonial-name">Thabo M.</span>
					{" — "}Educator, Tembisa
				</figcaption>
			</figure>
		</section>
	)
}
