import type { Cents } from './money'
import { read } from './store'

export type Product = { id: string; name: string; price: Cents; weight: number }
export type Stock = Record<string, number>

/** Every product with what we have of it. */
export const listProducts = async () => {
	const [products, stock] = await Promise.all([read<Product[]>('products'), read<Stock>('stock')])
	return products.map((product) => ({ ...product, stock: stock[product.id] ?? 0 }))
}
