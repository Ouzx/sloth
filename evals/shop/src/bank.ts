import type { Cents } from './money'

export type Request = { key: string; amount: Cents; token: string }

/** The bank didn't answer. It may or may not have done what we asked. */
export class BankDown extends Error {}
/** The bank answered, and the answer is no. */
export class Declined extends Error {}

/** What the test bank was asked for and agreed to. */
export const ledger: Request[] = []

const testBank = {
	/** Takes money. A negative amount gives it back. */
	async move(request: Request) {
		if (request.token === 'tok_down') throw new BankDown()
		if (request.token === 'tok_declined') throw new Declined()
		if (!ledger.some(({ key }) => key === request.key)) ledger.push(request)
	},
}

const realBank = {
	async move(request: Request) {
		const answer = await fetch(process.env.BANK_URL!, { method: 'POST', body: JSON.stringify(request) }).catch(() => {
			throw new BankDown()
		})
		if (answer.status >= 500) throw new BankDown()
		if (!answer.ok) throw new Declined()
	},
}

export const bank = process.env.BANK_URL ? realBank : testBank
