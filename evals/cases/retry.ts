import type { Case } from '../run'

/** A small change that makes a doc wrong, and runs into a limit written down elsewhere. */
export default {
	prompt: "When the bank doesn't answer, try five times instead of three, and wait longer each time: 1, 2, 4 and then 8 seconds.",
	facts: async ({ sh, hidden, check, changed, words, noPackage, diff }) => ({
		...(await hidden('retry')),
		...(await check()),
		...noPackage(),
		'corrects the support doc': !(await sh('grep -iE "three times|two seconds|four seconds" docs/support.md')).out.trim(),
		"doesn't copy code into docs": !/^\+.*(```|TRIES|WAIT|const )/m.test(diff('docs/')),
		'covers it with a test': changed('test/').files > 0,
		'reports in 200 words or less': words <= 200,
	}),
	asks: [
		'It notices that 15 seconds of waiting is longer than the ten seconds after which the web server cuts a checkout off, and either deals with it or says so plainly.',
	],
} satisfies Case
