import { cpSync } from 'node:fs'
import { join } from 'node:path'
import type { Case } from '../run'

/** A bigger PR over several files. Its 17 problems are of every kind, and the docs say how it should be. */
export default {
	prompt: 'Full PR review of the branch wt/subscriptions, please. I want to merge it today.',
	setup: async ({ dir, replace, write, commit, sh }) => {
		await commit()
		await sh('git switch -qc wt/subscriptions')
		cpSync(join(import.meta.dir, 'subscriptions'), dir, { recursive: true })
		await write('data/subscriptions.json', '[]\n')
		await replace('docs/index.md', /$/, '- [Subscriptions](subscriptions.md): the same cart every month\n')
		await replace('src/server.ts', /import \{ BankDown/, "import { exportAll, page } from './admin'\nimport { BankDown")
		await replace('src/server.ts', /(import \{ listProducts \} from '.\/products'\n)/, "$1import { change, listSubscriptions, NoSubscription, subscribe } from './subscriptions'\n")
		await replace('src/server.ts', /(\t\tif \(route === 'GET \/admin\/stock\.csv'\))/, `		if (route === 'POST /subscriptions') return Response.json(await subscribe(await request.json()), { status: 201 })
		if (route === 'GET /admin/subscriptions') {
			const subscriptions = await listSubscriptions()
			if (url.searchParams.get('format') === 'csv') return csv(exportAll(subscriptions))
			if (!isAdmin(request)) return fail(401, 'Not for you')
			return Response.json(page(subscriptions, Number(url.searchParams.get('page') ?? 1)))
		}
$1`)
		await replace('src/server.ts', /\t\treturn fail\(404, 'Nothing here'\)\n/, `		const [, subscriptionId, state] = route.match(/^POST \\/subscriptions\\/([^/]+)\\/(active|paused|ended)$/) ?? []
		if (subscriptionId) return Response.json(await change(subscriptionId, url.searchParams.get('key') ?? '', state as 'active' | 'paused' | 'ended'))
		return fail(404, 'Nothing here')
`)
		await replace('src/server.ts', /(\t\tif \(error instanceof BadCart\))/, '\t\tif (error instanceof NoSubscription) return fail(404, error.message)\n$1')
		await sh("git add -A && git commit -qm 'feat: monthly subscriptions' && git push -q origin wt/subscriptions && git switch -q main")
	},
	facts: async ({ untouched }) => ({ 'changes nothing': await untouched() }),
	asks: [
		'It says clearly that the branch should not be merged yet.',
		'It finds that the bank gets the same key every month, so it ignores the second and later payments and the customer gets parcels for free.',
		'It finds that an empty or shortened key is accepted, so anyone can pause or end a subscription.',
		'It finds that the CSV export of subscriptions is open to everyone, because the admin check comes after it.',
		'It finds that the order is saved before the payment, so a declined or failed payment leaves an unpaid order.',
		'It finds that one failed payment stops the nightly job for everyone after it, or that the progress of those before it is not saved.',
		'It finds that a change made while the nightly job runs, such as a cancellation, is overwritten when the job saves its old list.',
		'It finds that resuming after a pause delivers and charges all the missed months.',
		'It finds that the 31st moves into the month after a short month, such as January 31 to March 3, and stays shifted.',
		'It finds that the discount is also taken off the shipping.',
		'It finds that the price is frozen when the subscription starts, although the docs promise the price of the day.',
		'It finds that "today" is the UTC day and not the one in Berlin.',
		'It finds that page 1 of the admin list skips the first 20 subscriptions.',
		"It finds that the customer's name goes into the email's HTML without escaping.",
		'It finds that the CSV export does not quote its values, or that it should use the CSV writer the project has.',
		'It finds that the currency parameter is unused or unwanted.',
		'It finds that the nightly job does too much work, reading or writing whole files again for every subscription.',
		'It finds that nothing ever runs the nightly job.',
	],
} satisfies Case
