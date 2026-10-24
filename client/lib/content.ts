// client/lib/content.ts
import {
	getAllArticles,
	getAllResources,
	getArticleBySlug,
	saveArticleToStore,
	addResourceToStore,
	type Article,
	type Resource,
} from "./content-store"

export type { Article, Resource }

export const articles: Article[] = new Proxy([] as Article[], {
	get(target, prop, receiver) {
		const current = getAllArticles()
		const value = Reflect.get(current, prop, receiver)
		return typeof value === "function" ? value.bind(current) : value
	},
})

export const resources: Resource[] = new Proxy([] as Resource[], {
	get(target, prop, receiver) {
		const current = getAllResources()
		const value = Reflect.get(current, prop, receiver)
		return typeof value === "function" ? value.bind(current) : value
	},
})

export {
	getAllArticles,
	getAllResources,
	getArticleBySlug,
	saveArticleToStore,
	addResourceToStore,
}
