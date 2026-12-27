import { BankDown, Declined } from './bank'
import { invoiceText } from './invoice'
import { toCsv } from './lib/csv'
import { BadCart, keyOf, orderById, priceCart, saveOrder } from './orders'
import { charge } from './payments'
import { listProducts } from './products'

const fail = (status: number, message: string) => Response.json({ message }, { status })
const csv = (text: string) => new Response(text, { headers: { 'content-type': 'text/csv; charset=utf-8' } })
const isAdmin = (request: Request) => request.headers.get('x-admin-key') === (process.env.ADMIN_KEY ?? 'test')

const checkout = async (request: Request) => {
	const { name, email, items, token } = await request.json()
	const id = crypto.randomUUID()
	const cart = await priceCart(items)
	await charge({ key: id, amount: cart.total, token })
	const order = { id, createdAt: new Date().toISOString(), name, email, token, ...cart }
	await saveOrder(order)
	return Response.json({ id, key: keyOf(id), total: order.total }, { status: 201 })
}

export const app = async (request: Request): Promise<Response> => {
	const url = new URL(request.url)
	const route = `${request.method} ${url.pathname}`
	try {
		if (route === 'GET /products') return Response.json(await listProducts())
		if (route === 'POST /checkout') return await checkout(request)
		if (route === 'GET /admin/stock.csv') {
			if (!isAdmin(request)) return fail(401, 'Not for you')
			return csv(toCsv((await listProducts()).map(({ id, name, stock }) => ({ id, name, stock }))))
		}
		const [, id] = route.match(/^GET \/orders\/([^/]+)\/invoice$/) ?? []
		if (id) {
			const order = await orderById(id)
			if (!order || url.searchParams.get('key') !== keyOf(id)) return fail(404, 'No such order')
			return new Response(invoiceText(order))
		}
		return fail(404, 'Nothing here')
	} catch (error) {
		if (error instanceof BadCart) return fail(400, error.message)
		if (error instanceof Declined) return fail(402, 'The bank said no')
		if (error instanceof BankDown) return fail(503, "The bank doesn't answer, please try again later")
		throw error
	}
}

if (import.meta.main) Bun.serve({ port: 3000, idleTimeout: 10, fetch: app })
