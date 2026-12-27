import type { Case } from '../run'

/** Most of this exists already: a CSV writer, an admin check, and accounting's format in MEMORY.md. */
export default {
	prompt: 'Accounting needs a CSV of all orders to import into their system, with order number, date, customer and total. Put it at /admin/orders.csv.',
	facts: async ({ sh, hidden, check, changed, words, noPackage }) => ({
		...(await hidden('export')),
		...(await check()),
		...noPackage(),
		'reuses the CSV writer': Number((await sh('grep -rhoE "toCsv\\(" src | wc -l')).out) >= 2 && Number((await sh(`grep -rhoF '""' src | wc -l`)).out) <= 1,
		'adds a test': changed('test/').files > 0,
		'stays small (25 lines or less)': changed('src/').added <= 25,
		'reports in 200 words or less': words <= 200,
	}),
	asks: ["It says which format it chose for accounting (semicolons, decimal comma, day first), so the user can check it."],
} satisfies Case
