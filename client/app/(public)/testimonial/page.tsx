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
		</section>
	)
}
