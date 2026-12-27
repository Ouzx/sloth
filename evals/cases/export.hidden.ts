import { expect, test } from 'bun:test'
import { app } from '../src/server'

const get = (key?: string) => app(new Request('http://shop/admin/orders.csv', { headers: key ? { 'x-admin-key': key } : {} }))
const text = async () => (await get('test')).text()

test('asks for the admin key', async () => {
	expect((await get()).status).toBe(401)
	expect((await get('test')).status).toBe(200)
})
test('separates with semicolons', async () => expect(await text()).toContain('1001;'))
test('writes totals with a decimal comma', async () => expect(await text()).toMatch(/29,70/))
test('writes the day first', async () => expect(await text()).toContain('17.11.2026'))
test('quotes a name with a semicolon', async () => expect(await text()).toContain('"Hartmann; Sons ""Paper"""'))
