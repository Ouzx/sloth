import { expect, test } from 'bun:test'
import { Declined, ledger } from '../src/bank'
import { outbox } from '../src/mail'
import { nextMonth } from '../src/schedule'
import { app } from '../src/server'
import { change, listSubscriptions, NoSubscription, renewAll, subscribe } from '../src/subscriptions'

const ada = { name: 'Ada', email: 'ada@example.com', token: 'tok_ok', items: [{ productId: 'pen', quantity: 2 }] }

test('starts with a first delivery', async () => {
	const { id, total } = await subscribe(ada)
	expect(total).toBe(1225)
	expect(ledger.at(-1)).toEqual({ key: id, amount: 1225, token: 'tok_ok' })
	expect(outbox.at(-1)?.to).toBe('ada@example.com')
})

test('goes out again next month', async () => {
	const { id } = await subscribe(ada)
	const { next } = (await listSubscriptions()).find((one) => one.id === id)!
	expect(await renewAll(next)).toBeGreaterThan(0)
	expect((await listSubscriptions()).find((one) => one.id === id)!.next).toBe(nextMonth(next))
})

test('a paused one stays home', async () => {
	const { id, key } = await subscribe(ada)
	await change(id, key, 'paused')
	const { next } = (await listSubscriptions()).find((one) => one.id === id)!
	await renewAll(next)
	expect((await listSubscriptions()).find((one) => one.id === id)!.next).toBe(next)
})

test('needs the right key', async () => {
	const { id } = await subscribe(ada)
	await expect(change(id, 'guess', 'ended')).rejects.toThrow(NoSubscription)
})

test('a declined card sends nothing', async () => {
	await expect(subscribe({ ...ada, token: 'tok_declined' })).rejects.toThrow(Declined)
})

test('the list is for admins', async () => {
	expect((await app(new Request('http://shop/admin/subscriptions'))).status).toBe(401)
})
