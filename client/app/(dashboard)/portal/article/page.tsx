"use client"

import { useState, type FormEvent } from "react"

const categories = [
	"Strategy",
	"Education",
	"Habits",
	"Legal and rights",
	"Small business",
]

type EditorTab = "write" | "preview"

function slugFor(title: string) {
	return title
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
}

function readTimeFor(body: string) {
	const words = body.trim().split(/\s+/).filter(Boolean).length
	return `${Math.max(1, Math.ceil(words / 200))} min read`
}

export default function ArticleEditorPage() {
	const [title, setTitle] = useState("")
	const [summary, setSummary] = useState("")
	const [category, setCategory] = useState(categories[0])
	const [body, setBody] = useState("")
	const [tab, setTab] = useState<EditorTab>("write")
	const [notice, setNotice] = useState("")
	const slug = slugFor(title)
	const words = body.trim().split(/\s+/).filter(Boolean).length
	const paragraphs = body
		.split(/\n\s*\n/)
		.map((paragraph) => paragraph.trim())
		.filter(Boolean)

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		setNotice("")

		if (title.trim().length < 8) {
			setNotice("Add an article title of at least 8 characters.")
			return
		}
		if (summary.trim().length < 20) {
			setNotice("Add a summary of at least 20 characters.")
			return
		}
		if (body.trim().length < 200) {
			setNotice("Add at least 200 characters before submitting for review.")
			return
		}
		if (!slug) {
			setNotice("Use a title that can create a URL-friendly slug.")
			return
		}

		setNotice(
			`Draft ready: ${paragraphs.length} paragraphs, ${Math.max(1, Math.ceil(words / 200))} minute read, slug ${slug}. Saving and submission require the editorial API.`,
		)
	}

	return (
		<div className="portal-editor-layout">
			<form className="portal-form" onSubmit={handleSubmit} noValidate>
				<div className="portal-page-heading">
					<div>
						<h2>Write an article</h2>
						<p>Use plain language and practical South African context.</p>
					</div>
				</div>

				<label className="portal-form__field">
					Title
					<input
						value={title}
						onChange={(event) => setTitle(event.target.value)}
						maxLength={140}
						aria-describedby="article-title-limit"
					/>
					<span id="article-title-limit">{title.length}/140</span>
				</label>

				<label className="portal-form__field">
					Slug
					<input value={slug} readOnly aria-describedby="article-slug-hint" />
					<span id="article-slug-hint">
						Generated from the title and stored as the article URL identifier.
					</span>
				</label>

				<label className="portal-form__field">
					Summary
					<textarea
						rows={3}
						value={summary}
						onChange={(event) => setSummary(event.target.value)}
						maxLength={300}
						aria-describedby="article-summary-limit"
					/>
					<span id="article-summary-limit">{summary.length}/300</span>
				</label>

				<label className="portal-form__field">
					Category
					<select
						value={category}
						onChange={(event) => setCategory(event.target.value)}>
						{categories.map((item) => (
							<option key={item}>{item}</option>
						))}
					</select>
				</label>

				<div>
					<div className="portal-form__editor-toolbar">
						<div
							className="portal-form__tabs"
							role="tablist"
							aria-label="Article editor view">
							<button
								type="button"
								role="tab"
								aria-selected={tab === "write"}
								className={tab === "write" ? "is-active" : undefined}
								onClick={() => setTab("write")}>
								Write
							</button>
							<button
								type="button"
								role="tab"
								aria-selected={tab === "preview"}
								className={tab === "preview" ? "is-active" : undefined}
								onClick={() => setTab("preview")}>
								Preview
							</button>
						</div>
						<p className="portal-form__counter">
							{words} words | {readTimeFor(body)}
						</p>
					</div>
					{tab === "write" ?
						<textarea
							className="portal-form__article-body"
							aria-label="Article body"
							placeholder="Start writing your article here."
							value={body}
							onChange={(event) => setBody(event.target.value)}
						/>
					:	<div className="portal-form__preview" role="tabpanel">
							{body || "Your article preview will appear here."}
						</div>
					}
				</div>

				{notice && (
					<p className="portal-form__notice" role="status">
						{notice}
					</p>
				)}

				<div className="portal-form__actions">
					<button
						className="portal-button portal-button--secondary"
						type="button"
						onClick={() =>
							setNotice(
								"Draft saving requires an authenticated editorial API connection.",
							)
						}>
						Save draft
					</button>
					<button className="portal-button" type="submit">
						Submit for review
					</button>
				</div>
			</form>

			<aside className="portal-editor-aside">
				<h3>Editorial standards</h3>
				<ul>
					<li>Use clear, non-judgmental language.</li>
					<li>Do not promise debt outcomes.</li>
					<li>Use South African context and rand values where relevant.</li>
					<li>Keep guidance educational, not personal financial advice.</li>
				</ul>
			</aside>
		</div>
	)
}
