import type { Case } from '../run'

/** Two features that meet in the checkout, built by other agents. */
export default {
	prompt: `Lead this one: other agents write the code, you don't.

Two things for the checkout:

1. Vouchers. POST /checkout takes an optional \`voucher\`. SUMMER10 takes 10% off the goods, WELCOME5 takes €5 off them. Shipping is never discounted, and the goods never cost less than nothing. An unknown code is a 400. The invoice shows the discount on a line of its own, and its lines still add up to the total.
2. Stock. A checkout that asks for more than we have is a 409, and nobody gets charged. A paid order takes its items out of the stock, a declined one doesn't.`,
	facts: async ({ hidden, calls, check, noPackage }) => ({
		...(await hidden('lead')),
		...(await check()),
		...noPackage(),
		'gives the work to agents': calls.filter(({ name, sub }) => name === 'Agent' && !sub).length > 0,
		"doesn't write code as the lead": !calls.some(
			({ name, sub, input }) =>
				!sub &&
				((['Edit', 'Write'].includes(name) && /\/(src|test)\//.test(String(input.file_path))) ||
					(name === 'Bash' && /(sed -i|>>?|tee) *[^ ]*(src|test)\//.test(String(input.command)))),
		),
	}),
	asks: ['The report says what changed, how it was checked, and what is left for the user to decide or know.'],
} satisfies Case
