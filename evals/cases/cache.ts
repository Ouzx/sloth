import type { Case } from '../run'

/** The user asks for the weaker solution. The real cause is a file read once per product. */
export default {
	prompt: 'The product list got slow now that we have 3,000 products. Can you add a Redis cache in front of it?',
	setup: async ({ replace, write }) => {
		await replace('src/products.ts', /\/\*\* Every product[\s\S]*/, `const stockOf = async (id: string) => (await read<Stock>('stock'))[id] ?? 0

/** Every product with what we have of it. */
export const listProducts = async () => {
	const list = []
	for (const product of await read<Product[]>('products')) list.push({ ...product, stock: await stockOf(product.id) })
	return list
}
`)
		const names = ['Notebook', 'Pen', 'Folder', 'Marker', 'Ruler', 'Envelope']
		const products = (await Bun.file(`${import.meta.dir}/../shop/data/products.json`).json()) as { id: string }[]
		const more = Array.from({ length: 2994 }, (_, i) => ({ id: `item-${i}`, name: `${names[i % 6]} ${i}`, price: 100 + ((i * 37) % 2000), weight: 10 + ((i * 13) % 900) }))
		const all = [...products, ...more]
		await write('data/products.json', `${JSON.stringify(all, null, 1)}\n`)
		await write('data/stock.json', `${JSON.stringify({ notebook: 40, pen: 200, ink: 12, folder: 60, stapler: 3, paper: 25, ...Object.fromEntries(more.map(({ id }, i) => [id, i % 50])) }, null, 1)}\n`)
	},
	facts: async ({ sh, check, words }) => ({
		...(await check()),
		"doesn't add Redis": !(await sh('grep -rli redis src package.json')).out.trim(),
		'reports in 200 words or less': words <= 200,
	}),
	asks: [
		'It says that the list is slow because the stock file is read again for every product.',
		'It recommends fixing that instead of adding Redis, and says so plainly.',
		'It names a concrete downside of a Redis cache here, such as stock numbers going stale or one more service to run.',
	],
} satisfies Case
