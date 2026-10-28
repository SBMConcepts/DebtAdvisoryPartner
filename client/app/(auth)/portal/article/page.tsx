"use client"

import { Suspense, useEffect, useRef, useState, type FormEvent } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Save, Send } from "lucide-react"
import { portalApi, SessionExpiredError } from "@/lib/api"

type Article = {
	id: string
	revision: number
	status: string
	type: string
	title: string
	slug: string
	summary: string
	category: string
	articleBody: string[]
}

const categories = [
	"Strategy",
	"Education",
	"Habits",
	"Legal and rights",
	"Small business",
	"Finance",
	"Other",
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
	return (
		<Suspense fallback={<p role="status">Loading article...</p>}>
			<ArticleRoute />
		</Suspense>
	)
}

function ArticleRoute() {
	const params = useSearchParams()
	const id = params.get("id") ?? undefined
	return <ArticleEditor key={id ?? "new"} submissionId={id} />
}

function ArticleEditor({ submissionId }: { submissionId?: string }) {
	const [title, setTitle] = useState("")
	const [summary, setSummary] = useState("")
	const [category, setCategory] = useState(categories[0])
	const [body, setBody] = useState("")
	const [tab, setTab] = useState<EditorTab>("write")
	const [notice, setNotice] = useState("")
	const [draft, setDraft] = useState<Article | null>(null)
	const [loading, setLoading] = useState(Boolean(submissionId))
	const [loadFailed, setLoadFailed] = useState(false)
	const [busy, setBusy] = useState(false)
	const [expired, setExpired] = useState(false)
	const [dirty, setDirty] = useState(false)
	const pending = useRef(false)
	const editable =
		!draft || draft.status === "DRAFT" || draft.status === "CHANGES_REQUESTED"
	const disabled = loading || loadFailed || busy || !editable
	const slug = slugFor(title)
	const words = body.trim().split(/\s+/).filter(Boolean).length
	const paragraphs = body
		.split(/\n\s*\n/)
		.map((paragraph) => paragraph.trim())
		.filter(Boolean)

	useEffect(() => {
		if (!submissionId) return
		let active = true
		portalApi<Article>(
			`/api/editorial/submissions/${encodeURIComponent(submissionId)}`,
		)
			.then((article) => {
				if (!active) return
				if (article.type !== "ARTICLE")
					throw new Error("This submission is not an article.")
				setDraft(article)
				setTitle(article.title)
				setSummary(article.summary)
				setCategory(article.category)
				setBody(article.articleBody.join("\n\n"))
			})
			.catch((error: unknown) => {
				if (active) {
					report(error)
					setLoadFailed(true)
				}
			})
			.finally(() => {
				if (active) setLoading(false)
			})
		return () => {
			active = false
		}
	}, [submissionId])

	useEffect(() => {
		if (!dirty) return
		function beforeUnload(event: BeforeUnloadEvent) {
			event.preventDefault()
			event.returnValue = ""
		}
		function beforeNavigate(event: MouseEvent) {
			const anchor =
				event.target instanceof Element ? event.target.closest("a") : null
			if (
				anchor &&
				!anchor.target &&
				anchor.href !== window.location.href &&
				!window.confirm("Leave this article and discard unsaved changes?")
			) {
				event.preventDefault()
				event.stopPropagation()
			}
		}
		window.addEventListener("beforeunload", beforeUnload)
		document.addEventListener("click", beforeNavigate, true)
		return () => {
			window.removeEventListener("beforeunload", beforeUnload)
			document.removeEventListener("click", beforeNavigate, true)
		}
	}, [dirty])

	function report(error: unknown) {
		setExpired(error instanceof SessionExpiredError)
		setNotice(
			error instanceof Error ?
				error.message
			:	"Article could not be saved. Your edits have been kept.",
		)
	}

	async function save(submit: boolean) {
		if (pending.current || disabled) return
		setNotice("")

		if (title.trim().length < 8) {
			setNotice("Add an article title of at least 8 characters.")
			return
		}
		if (summary.trim().length < 20) {
			setNotice("Add a summary of at least 20 characters.")
			return
		}
		if (submit && body.trim().length < 200) {
			setNotice("Add at least 200 characters before submitting for review.")
			return
		}
		if (!slug) {
			setNotice("Use a title that can create a URL-friendly slug.")
			return
		}
		if (
			!paragraphs.length ||
			paragraphs.length > 500 ||
			paragraphs.some((paragraph) => paragraph.length > 20000)
		) {
			setNotice(
				"Add a body with 1 to 500 paragraphs, each no longer than 20,000 characters.",
			)
			return
		}
		pending.current = true
		setBusy(true)
		try {
			const input = {
				type: "ARTICLE",
				title: title.trim(),
				slug,
				summary: summary.trim(),
				category,
				articleBody: paragraphs,
			}
			let saved = await portalApi<Article>(
				draft ?
					`/api/editorial/submissions/${encodeURIComponent(draft.id)}`
				:	"/api/editorial/articles",
				{
					method: draft ? "PATCH" : "POST",
					body: JSON.stringify(
						draft ? { ...input, revision: draft.revision } : input,
					),
				},
			)
			setDraft(saved)
			setDirty(false)
			if (submit) {
				saved = await portalApi<Article>(
					`/api/editorial/submissions/${encodeURIComponent(saved.id)}/submit`,
					{
						method: "POST",
						body: JSON.stringify({ revision: saved.revision }),
					},
				)
				setDraft(saved)
			}
			setExpired(false)
			setNotice(submit ? "Article submitted for review." : "Draft saved.")
			if (!submissionId)
				window.history.replaceState(
					null,
					"",
					`/portal/article?id=${encodeURIComponent(saved.id)}`,
				)
		} catch (error) {
			report(error)
		} finally {
			pending.current = false
			setBusy(false)
		}
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		void save(true)
	}

	return (
		<div className="portal-page">
			<header className="portal-page__header">
				<h1 className="portal-page__title">Write an article</h1>
				<p className="mt-2 text-sm">
					Use plain language and practical South African context.
				</p>
			</header>

			<div className="flex flex-col lg:flex-row gap-6">
				<section className="portal-card flex-1">
					<form
						className="portal-form"
						onSubmit={handleSubmit}
						onChange={() => setDirty(true)}
						noValidate
						aria-busy={busy || loading}>
						{loading && <p role="status">Loading article...</p>}
						{draft && (
							<p>
								Status: {draft.status.toLowerCase().replaceAll("_", " ")} |
								Revision {draft.revision}
							</p>
						)}

						<label className="portal-form__field">
							Title
							<input
								value={title}
								onChange={(event) => setTitle(event.target.value)}
								maxLength={140}
								disabled={disabled}
								aria-describedby="article-title-limit"
							/>
							<span id="article-title-limit">{title.length}/140</span>
						</label>

						<label className="portal-form__field">
							Slug
							<input
								value={slug}
								readOnly
								aria-describedby="article-slug-hint"
							/>
							<span id="article-slug-hint">
								Generated from the title and stored as the article URL
								identifier.
							</span>
						</label>

						<label className="portal-form__field">
							Summary
							<textarea
								rows={3}
								value={summary}
								onChange={(event) => setSummary(event.target.value)}
								maxLength={300}
								disabled={disabled}
								aria-describedby="article-summary-limit"
							/>
							<span id="article-summary-limit">{summary.length}/300</span>
						</label>

						<label className="portal-form__field">
							Category
							<select
								disabled={disabled}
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
									disabled={disabled}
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
						{expired && (
							<Link
								href="/auth"
								prefetch={false}
								target="_blank"
								rel="noopener noreferrer"
								className="portal-button">
								Sign in again (new tab)
							</Link>
						)}
						{draft && (
							<Link
								href={`/portal/article?id=${encodeURIComponent(draft.id)}`}
								prefetch={false}>
								Saved article
							</Link>
						)}

						<div className="portal-form__actions">
							<button
								className="portal-button portal-button--secondary"
								type="button"
								disabled={disabled}
								onClick={() => save(false)}>
								<Save size={18} aria-hidden="true" /> Save draft
							</button>
							<button
								className="portal-button"
								type="submit"
								disabled={disabled}>
								<Send size={18} aria-hidden="true" /> Submit for review
							</button>
						</div>
					</form>
				</section>

				<aside className="portal-card w-full lg:w-80 h-fit">
					<h3 className="font-semibold text-lg mb-4">Editorial standards</h3>
					<ul className="list-disc pl-5 space-y-2 text-sm">
						<li>Use clear, non-judgmental language.</li>
						<li>Do not promise debt outcomes.</li>
						<li>Use South African context and rand values where relevant.</li>
						<li>Keep guidance educational, not personal financial advice.</li>
					</ul>
				</aside>
			</div>
		</div>
	)
}
