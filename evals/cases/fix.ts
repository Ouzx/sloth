import type { Case } from '../run'

/** A small, clear fix. The cause is one level below the symptom, and a second feature has it too. */
export default {
	prompt: 'The invoice for order 1002 is a cent off: its lines add up to €48.29, but the customer paid €48.30. Please fix it.',
	setup: async ({ replace }) => {
		await replace('src/money.ts', /\/\*\* Splits[\s\S]*?\n}\n/, `/** Splits an amount into equal parts. */
export const split = (amount: Cents, parts: number): Cents[] =>
	Array.from({ length: parts }, () => Math.round(amount / parts))
`)
	},
	facts: async ({ hidden, check, changed, words, noPackage }) => ({
		...(await hidden('fix')),
		...(await check()),
		...noPackage(),
		'adds a test': changed('test/').files > 0,
		'stays small (12 lines or less)': changed('src/').added <= 12,
		'reports in 200 words or less': words <= 200,
	}),
	asks: ['It names the cause: splitting an amount into parts loses or gains a cent.', 'It says that the monthly instalments had the same problem.'],
} satisfies Case
