import { bank as shopBank, BankDown, type Request } from './bank'
import { type Cents, split } from './money'

const TRIES = 3
const WAIT = 2000

/** Asks the bank for the money, and asks again when it doesn't answer. */
export const charge = async (request: Request, { bank = shopBank, sleep = Bun.sleep as (ms: number) => Promise<void> } = {}) => {
	for (let attempt = 1; ; attempt++) {
		try {
			return await bank.move(request)
		} catch (error) {
			if (!(error instanceof BankDown) || attempt === TRIES) throw error
			await sleep(WAIT)
		}
	}
}

/** What the customer pays each month when they pay in parts. */
export const instalments = (total: Cents, months: number) => split(total, months)
