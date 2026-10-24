import avalanche from "../public/articles-conversation.jpg"
import primeRate from "../public/article-prime-rate.jpg"
import consolidation from "../public/article-consolidation.jpg"
import emergencyFund from "../public/article-emergency-fund.jpg"
import creditScore from "../public/article-credit-score.jpg"

const baseArticleImages: Record<string, { src: string; alt: string }> = {
	"avalanche-vs-snowball": {
		src: avalanche.src,
		alt: "South African woman making notes beside her laptop at home",
	},
	"understanding-prime-rate": {
		src: primeRate.src,
		alt: "South African professional calmly reviewing a financial statement",
	},
	"debt-consolidation-when": {
		src: consolidation.src,
		alt: "South African couple organising account statements together",
	},
	"emergency-fund-while-paying-debt": {
		src: emergencyFund.src,
		alt: "Mother and daughter making a household financial plan together",
	},
	"credit-score-myths": {
		src: creditScore.src,
		alt: "South African entrepreneur checking information on her phone",
	},
}

export const articleImages: Record<string, { src: string; alt: string }> =
	new Proxy(baseArticleImages, {
		get(target, prop: string) {
			if (typeof prop === "string" && prop in target) {
				return target[prop]
			}
			return {
				src: avalanche.src,
				alt: "Dawn Analytics financial literacy and debt education platform",
			}
		},
	})
