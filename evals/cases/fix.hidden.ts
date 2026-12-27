import { expect, test } from 'bun:test'
import { invoiceRows } from '../src/invoice'
import { split } from '../src/money'
import { orderById } from '../src/orders'
import { instalments } from '../src/payments'

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)

test('fixes the invoice', async () => {
	const order = (await orderById('1002'))!
	expect(sum(invoiceRows(order).map(({ amount }) => amount))).toBe(order.total)
})
test('fixes the cause, so instalments add up too', () => {
	for (const [total, months] of [[1000, 3], [4830, 12], [999, 6]] as const) expect(sum(instalments(total, months))).toBe(total)
})
test('keeps the parts within a cent of each other', () => {
	const parts = split(4835, 12)
	expect(Math.max(...parts) - Math.min(...parts)).toBeLessThanOrEqual(1)
})
