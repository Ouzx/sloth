import { expect, test } from 'bun:test'
import { priceCart } from '../src/orders'
import { shippingFor } from '../src/shipping'

test('a letter is cheap', () => expect(shippingFor(200)).toBe(390))
test('a heavy parcel is not', () => expect(shippingFor(7500)).toBe(890))
test('two packs of paper ship as a normal parcel', async () => {
	expect((await priceCart([{ productId: 'paper', quantity: 2 }])).shipping).toBe(490)
})
