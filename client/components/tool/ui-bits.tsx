import "../../app/(public)/tools/tools.css"
export function Stat({
	label,
	value,
	hint,
}: {
	label: string
	value: string
	hint?: string
}) {
	return (
		<div>
			<dt className="stat-label">{label}</dt>
			<dd className="stat-value">{value}</dd>
			{hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
		</div>
	)
}

export function Field({
	label,
	value,
	onChange,
	step,
}: {
	label: string
	value: number
	onChange: (n: number) => void
	step?: string
}) {
	return (
		<div className="field-content">
			<span className="field-content-label">{label} (R)</span>
			<div className="field-content-input">
				<input
					type="number"
					step={step}
					value={value}
					onChange={(e) => onChange(Number(e.target.value) || 0)}
					className="field-content-input-field"
				/>
			</div>
		</div>
	)
}

export function Row({
	k,
	v,
	highlight,
}: {
	k: string
	v: string
	highlight?: boolean
}) {
	return (
		<div className="row-item">
			<span className="row-item-key">{k}</span>
			<span
				className={`row-item-value  ${highlight ? "text-success" : "text-foreground"}`}>
				{v}
			</span>
		</div>
	)
}
