import type { Cents } from './money'
import { type Product, listProducts } from './products'
import { shippingFor } from './shipping'
import { read, write } from './store'

export type Line = { productId: string; name: string; quantity: number; price: Cents }
export type Order = {
	id: string
	createdAt: string
	name: string
	email: string
	lines: Line[]
	shipping: Cents
	total: Cents
	token: string
}
export type Item = { productId: string; quantity: number }

export class BadCart extends Error {}

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)

export const listOrders = () => read<Order[]>('orders')

export const orderById = async (id: string) => (await listOrders()).find((order) => order.id === id)

export const saveOrder = async (order: Order) => {
	const others = (await listOrders()).filter(({ id }) => id !== order.id)
	await write('orders', [...others, order])
}

/** The key in the link we email. Whoever has it can open the order. */
export const keyOf = (id: string) =>
	new Bun.CryptoHasher('sha256', process.env.ORDER_SECRET ?? 'test').update(id).digest('hex').slice(0, 24)

/** Prices a cart. Nothing is saved or paid yet. */
export const priceCart = async (items: Item[]) => {
	const products = new Map<string, Product>((await listProducts()).map((product) => [product.id, product]))
	if (items.length === 0) throw new BadCart('The cart is empty')
	const found = items.map(({ productId, quantity }) => {
		const product = products.get(productId)
		if (!product) throw new BadCart(`We don't have ${productId}`)
		if (!Number.isInteger(quantity) || quantity < 1) throw new BadCart(`How many of ${productId}?`)
		return { product, quantity }
	})
	const lines = found.map(({ product, quantity }) => ({ productId: product.id, name: product.name, quantity, price: product.price }))
	const goods = sum(lines.map(({ price, quantity }) => price * quantity))
	const shipping = shippingFor(sum(found.map(({ product, quantity }) => product.weight * quantity)))
	return { lines, shipping, total: goods + shipping }
}
