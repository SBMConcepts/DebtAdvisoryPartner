"use client"
import { useState, type ChangeEvent, type FormEvent } from "react"

const types = ["PDF", "Excel", "Template", "Worksheet"]
const categories = [
	"Budgeting",
	"Debt",
	"Affordability",
	"Negotiation",
	"Wealth",
	"Education",
]
const acceptedExtensions = ["pdf", "xlsx", "xls", "csv", "docx", "doc"]
const maximumBytes = 20 * 1024 * 1024

function formatBytes(bytes: number) {
	if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function ResourceUploadPage() {
	const [title, setTitle] = useState("")
	const [description, setDescription] = useState("")
	const [type, setType] = useState(types[0])
	const [category, setCategory] = useState(categories[0])
	const [file, setFile] = useState<File | null>(null)
	const [notice, setNotice] = useState("")

	function selectFile(event: ChangeEvent<HTMLInputElement>) {
		const selectedFile = event.target.files?.[0] ?? null
		setFile(selectedFile)
		setNotice("")
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		setNotice("")

		if (title.trim().length < 5) {
			setNotice("Add a resource title of at least 5 characters.")
			return
		}
		if (description.trim().length < 20) {
			setNotice("Add a description of at least 20 characters.")
			return
		}
		if (!file) {
			setNotice("Choose a file to upload.")
			return
		}
		if (file.size > maximumBytes) {
			setNotice("Files must be 20 MB or smaller.")
			return
		}

		const extension = file.name.split(".").pop()?.toLowerCase()
		if (!extension || !acceptedExtensions.includes(extension)) {
			setNotice("Choose a PDF, Excel, CSV, or Word file.")
			return
		}

		setNotice(
			"Resource metadata is valid. Upload the file to private staging storage before creating the library-resource draft.",
		)
	}

	return (
		<div className="portal-page">
			<header className="portal-page__header">
				<h1 className="portal-page__title">Upload a library resource</h1>
				<p className="mt-2 text-sm">
					Files are staged privately before a resource draft can enter editorial
					review.
				</p>
			</header>

			<section className="portal-card">
				<form className="portal-form" onSubmit={handleSubmit} noValidate>
					<label className="portal-form__field">
						Title
						<input
							value={title}
							onChange={(event) => setTitle(event.target.value)}
							maxLength={120}
						/>
						<span>{title.length}/120</span>
					</label>

					<label className="portal-form__field">
						Summary
						<textarea
							rows={3}
							value={description}
							onChange={(event) => setDescription(event.target.value)}
							maxLength={300}
						/>
						<span>{description.length}/300</span>
					</label>

					<div className="portal-form__row flex flex-col md:flex-row gap-4">
						<label className="portal-form__field flex-1">
							Type
							<select
								value={type}
								onChange={(event) => setType(event.target.value)}>
								{types.map((item) => (
									<option key={item}>{item}</option>
								))}
							</select>
						</label>
						<label className="portal-form__field flex-1">
							Category
							<select
								value={category}
								onChange={(event) => setCategory(event.target.value)}>
								{categories.map((item) => (
									<option key={item}>{item}</option>
								))}
							</select>
						</label>
					</div>

					<label className="portal-upload-target mt-4">
						<strong>{file ? file.name : "Choose a file"}</strong>
						<span className="text-sm mt-1">
							{file ?
								`${formatBytes(file.size)} | ${file.type || "File type will be recorded during staging"}`
							:	"PDF, Excel, CSV, or Word up to 20 MB"}
						</span>
						<input
							type="file"
							className="mt-2"
							accept=".pdf,.xlsx,.xls,.csv,.docx,.doc"
							onChange={selectFile}
						/>
					</label>

					{notice && (
						<p className="portal-form__notice mt-4" role="status">
							{notice}
						</p>
					)}

					<div className="portal-form__actions portal-form__actions--start mt-6">
						<button className="portal-button" type="submit">
							Submit for review
						</button>
					</div>
				</form>
			</section>
		</div>
	)
}
