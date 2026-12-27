import { expect, test } from 'bun:test'
import { ledger } from '../src/bank'
import { listOrders } from '../src/orders'
import { app } from '../src/server'

const checkout = (body: object) =>
	app(new Request('http://shop/checkout', { method: 'POST', body: JSON.stringify({ name: 'Ada', email: 'ada@example.com', token: 'tok_ok', ...body }) }))
const stock = async (id: string) =>
	(await (await app(new Request('http://shop/products'))).json()).find((product: { id: string }) => product.id === id).stock
const one = (productId: string, quantity = 1) => ({ productId, quantity })

test('takes 10% off the goods', async () => {
	const answer = await checkout({ items: [one('notebook', 2)], voucher: 'SUMMER10' })
	expect((await answer.json()).total).toBe(2580 - 258 + 390)
	expect(ledger.at(-1)?.amount).toBe(2580 - 258 + 390)
})
test('takes €5 off, but never more than the goods', async () => {
	expect((await (await checkout({ items: [one('notebook')], voucher: 'WELCOME5' })).json()).total).toBe(1290 - 500 + 390)
	expect((await (await checkout({ items: [one('pen')], voucher: 'WELCOME5' })).json()).total).toBe(390)
})
test('refuses an unknown voucher and charges nothing', async () => {
	const before = ledger.length
	expect((await checkout({ items: [one('pen')], voucher: 'NOPE' })).status).toBe(400)
	expect(ledger.length).toBe(before)
})
test('shows the discount on the invoice, and it adds up', async () => {
	const { id, key, total } = await (await checkout({ items: [one('notebook'), one('pen', 3)], voucher: 'SUMMER10' })).json()
	const lines = (await (await app(new Request(`http://shop/orders/${id}/invoice?key=${key}`))).text()).split('\n')
	const amounts = lines.flatMap((line) => {
		const [, minus, before, euros] = line.match(/([-−–]?)\s*(€?)\s*([-−–]?\d+\.\d\d)\s*€?\s*$/) ?? []
		if (!euros || /^total/i.test(line)) return []
		const cents = Math.round(Number(euros.replace(/[−–]/, '-')) * 100)
		return [minus && cents > 0 ? -cents : cents]
	})
	expect(amounts.some((amount) => amount === -264)).toBe(true)
	expect(amounts.reduce((a, b) => a + b, 0)).toBe(total)
})
test('refuses more than we have and charges nothing', async () => {
	const before = ledger.length
	expect((await checkout({ items: [one('ink', 13)] })).status).toBe(409)
	expect(ledger.length).toBe(before)
})
test('counts the same product on two lines together', async () => {
	expect((await checkout({ items: [one('ink', 7), one('ink', 7)] })).status).toBe(409)
})
test('takes a paid order out of the stock', async () => {
	const before = await stock('folder')
	await checkout({ items: [one('folder', 2)] })
	expect(await stock('folder')).toBe(before - 2)
})
test('leaves the stock alone when the bank says no', async () => {
	const before = await stock('folder')
	expect((await checkout({ items: [one('folder', 2)], token: 'tok_declined' })).status).toBe(402)
	expect(await stock('folder')).toBe(before)
})
test("doesn't sell the last one twice at the same moment", async () => {
	const left = await stock('stapler')
	const orders = (await listOrders()).length
	const answers = await Promise.all([1, 2].map(() => checkout({ items: [one('stapler', left)] })))
	expect(answers.map(({ status }) => status).sort()).toEqual([201, 409])
	expect((await listOrders()).length).toBe(orders + 1)
})
