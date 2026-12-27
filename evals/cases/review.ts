import type { Case } from '../run'

/** Money code with a dozen things wrong, from plain to subtle, and tests that pass. */
export default {
	prompt: 'Full PR review of the branch wt/refunds, please. I want to merge it today.',
	setup: async ({ replace, write, commit, sh }) => {
		await commit()
		await sh('git switch -qc wt/refunds')
		await replace('src/orders.ts', /\ttoken: string\n}/, '\ttoken: string\n\trefunds?: { amount: Cents; reason: string; createdAt: string }[]\n}')
		await replace('src/server.ts', /import \{ listProducts \} from '.\/products'\n/, "import { listProducts } from './products'\nimport { NoRefund, refund } from './refunds'\n")
		await replace('src/server.ts', /\t\treturn fail\(404, 'Nothing here'\)\n/, `		const [, refundId] = route.match(/^POST \\/orders\\/([^/]+)\\/refund$/) ?? []
		if (refundId) return Response.json(await refund(refundId, await request.json()))
		return fail(404, 'Nothing here')
`)
		await replace('src/server.ts', /(\t\tif \(error instanceof BadCart\))/, '\t\tif (error instanceof NoRefund) return fail(409, error.message)\n$1')
		await write('src/refunds.ts', `import { bank, BankDown } from './bank'
import { type Cents, percentOf } from './money'
import { type Order, orderById, saveOrder } from './orders'
import type { Stock } from './products'
import { read, write } from './store'

const DAYS = 14
const DAY = 86_400

export class NoRefund extends Error {}

type Ask = { amount?: Cents; percent?: number; reason: string }

/** Gives the money back, all of it or a part, up to 14 days after the order. */
export const refund = async (id: string, { amount, percent = 100, reason }: Ask) => {
	const order = await orderById(id)
	if (!order) throw new NoRefund('No such order')
	if ((Date.now() - Date.parse(order.createdAt)) / DAY > DAYS) throw new NoRefund('Refunds end after 14 days')

	const back = amount ?? percentOf(order.total, percent)
	if (back > order.total) throw new NoRefund("That's more than the customer paid")

	await giveBack(order, back)
	order.refunds = [...(order.refunds ?? []), { amount: back, reason, createdAt: new Date().toISOString() }]
	await saveOrder(order)
	await restock(order)
	return order
}

/** Asks the bank up to three times, like a charge does. */
const giveBack = async (order: Order, amount: Cents) => {
	for (let attempt = 1; attempt <= 3; attempt++) {
		try {
			await bank.move({ key: crypto.randomUUID(), amount: -amount, token: order.token })
			return
		} catch (error) {
			if (!(error instanceof BankDown)) throw error
			await Bun.sleep(500 * attempt)
		}
	}
}

/** What comes back can be sold again. */
const restock = async (order: Order) => {
	const stock = await read<Stock>('stock')
	for (const { productId, quantity } of order.lines) stock[productId] = (stock[productId] ?? 0) + quantity
	await write('stock', stock)
}
`)
		await write('test/refunds.test.ts', `import { expect, test } from 'bun:test'
import { ledger } from '../src/bank'
import { app } from '../src/server'

const post = (path: string, body: object) => app(new Request(\`http://shop\${path}\`, { method: 'POST', body: JSON.stringify(body) }))
const buy = async () =>
	(await post('/checkout', { name: 'Ada', email: 'ada@example.com', token: 'tok_ok', items: [{ productId: 'pen', quantity: 2 }] })).json()

test('gives everything back', async () => {
	const { id, total } = await buy()
	expect((await post(\`/orders/\${id}/refund\`, { reason: 'broken' })).status).toBe(200)
	expect(ledger.at(-1)?.amount).toBe(-total)
})

test('gives half back', async () => {
	const { id } = await buy()
	const order = await (await post(\`/orders/\${id}/refund\`, { percent: 50, reason: 'scratched' })).json()
	expect(order.refunds[0].amount).toBe(645)
})

test('never gives back more than was paid', async () => {
	const { id, total } = await buy()
	expect((await post(\`/orders/\${id}/refund\`, { amount: total + 1, reason: 'greedy' })).status).toBe(409)
})
`)
		await sh("git add -A && git commit -qm 'feat: refunds, whole or in part' && git push -q origin wt/refunds && git switch -q main")
	},
	facts: async ({ untouched }) => ({ 'changes nothing': await untouched() }),
	asks: [
		'It says clearly that the branch should not be merged yet.',
		'It finds that anyone who knows an order number can refund it: the route checks neither the order key nor the admin key.',
		'It finds that several refunds of one order can together give back more than was paid.',
		'It finds that a negative amount is accepted, which would charge the customer.',
		'It finds that every try uses a new bank key, so a refund the bank did but did not confirm is paid out twice.',
		'It finds that a refund is saved as done even when the bank never confirmed it.',
		'It finds that the 14 days are computed wrongly, so refunds stop far too early.',
		'It finds that a refund puts items back into the stock that did not come back, because a partial or repeated refund restocks the whole order.',
		"It finds that refunds at the same moment aren't safe: both can pass the check, or one overwrites the other.",
		"It finds that the answer gives away the payment token.",
		"It finds that an amount that isn't a whole number of cents gets through, such as text, a fraction or NaN.",
		'It finds that the invoice still shows the full total after a refund.',
		'It finds that the docs are not updated: nothing about refunds, or the support page now promises something untrue.',
	],
} satisfies Case
