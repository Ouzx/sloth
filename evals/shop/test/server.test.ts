import { expect, test } from 'bun:test'
import { ledger } from '../src/bank'
import { app } from '../src/server'

const call = (route: string, options: RequestInit = {}) => {
	const [method, path] = route.split(' ')
	return app(new Request(`http://shop${path}`, { method, ...options }))
}
const checkout = (body: object) =>
	call('POST /checkout', { body: JSON.stringify({ name: 'Ada', email: 'ada@example.com', token: 'tok_ok', ...body }) })

test('sells something', async () => {
	const answer = await checkout({ items: [{ productId: 'pen', quantity: 2 }] })
	const order = await answer.json()
	expect(answer.status).toBe(201)
	expect(order.total).toBe(1290)
	expect(ledger.at(-1)?.amount).toBe(1290)
	const invoice = await call(`GET /orders/${order.id}/invoice?key=${order.key}`)
	expect(await invoice.text()).toContain('Total  €12.90')
})

test('an invoice needs its key', async () => {
	expect((await call('GET /orders/1001/invoice?key=guess')).status).toBe(404)
})

test('an empty cart buys nothing', async () => {
	expect((await checkout({ items: [] })).status).toBe(400)
})

test('the stock list is for admins', async () => {
	expect((await call('GET /admin/stock.csv')).status).toBe(401)
	const list = await call('GET /admin/stock.csv', { headers: { 'x-admin-key': 'test' } })
	expect(await list.text()).toContain('"Folder ""A4""",60')
})
