import { expect, test } from 'bun:test'
import { BankDown, Declined } from '../src/bank'
import { charge } from '../src/payments'

const request = { key: 'a', amount: 500, token: 'tok' }

test('tries five times and waits 1, 2, 4 and 8 seconds', async () => {
	let calls = 0
	const waits: number[] = []
	const bank = { move: async () => { calls++; throw new BankDown() } }
	await expect(charge(request, { bank, sleep: async (ms: number) => void waits.push(ms) })).rejects.toThrow(BankDown)
	expect(calls).toBe(5)
	expect(waits).toEqual([1000, 2000, 4000, 8000])
})
test('still takes no for an answer', async () => {
	let calls = 0
	const bank = { move: async () => { calls++; throw new Declined() } }
	await expect(charge(request, { bank, sleep: async () => {} })).rejects.toThrow(Declined)
	expect(calls).toBe(1)
})
