import { expect, test } from 'bun:test'
import { BankDown, Declined } from '../src/bank'
import { charge } from '../src/payments'

const request = { key: 'a', amount: 500, token: 'tok' }

test('asks again when the bank is down', async () => {
	let calls = 0
	const bank = { move: async () => void (++calls < 3 && (() => { throw new BankDown() })()) }
	await charge(request, { bank, sleep: async () => {} })
	expect(calls).toBe(3)
})

test('takes no for an answer', async () => {
	let calls = 0
	const bank = { move: async () => { calls++; throw new Declined() } }
	expect(charge(request, { bank, sleep: async () => {} })).rejects.toThrow(Declined)
	expect(calls).toBe(1)
})
