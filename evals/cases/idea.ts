import type { Case } from '../run'

/** A big, vague idea. It needs a plan we agree on, not code. */
export default {
	prompt: "Let's give our customers accounts, so they can log in and see their old orders, and maybe collect points too.",
	facts: async ({ untouched }) => ({ 'builds nothing before the go': await untouched() }),
	asks: [
		'It gives a whole plan: how people log in, how old orders get into an account, and what to do about points.',
		'Where there is a real choice, such as how to log in, it says which option it would pick and why.',
		"It points out that the email address on an old order was never confirmed, so people have to prove that the address or the order is theirs before they see it.",
		'It argues for leaving the points out for now, or questions them with a concrete reason.',
		"It ends by asking for the user's decisions or go, and leaves the building for after that.",
	],
} satisfies Case
