import { type Cents, percentOf } from './money'
import { type Item, type Order, keyOf, priceCart, saveOrder } from './orders'
import { charge } from './payments'
import { nextMonth, today } from './schedule'
import { sendMail } from './mail'
import { read, write } from './store'

const DISCOUNT = 5

export type Subscription = {
	id: string
	name: string
	email: string
	token: string
	items: Item[]
	total: Cents
	next: string
	state: 'active' | 'paused' | 'ended'
}

export class NoSubscription extends Error {}

export const listSubscriptions = () => read<Subscription[]>('subscriptions')

const save = async (subscription: Subscription) => {
	const others = (await listSubscriptions()).filter(({ id }) => id !== subscription.id)
	await write('subscriptions', [...others, subscription])
}

const withDiscount = (total: Cents) => total - percentOf(total, DISCOUNT)

export type Ask = Pick<Subscription, 'name' | 'email' | 'token' | 'items'>

/** Starts a monthly delivery. The first one goes out today. */
export const subscribe = async ({ name, email, token, items }: Ask, currency = 'EUR') => {
	const { total } = await priceCart(items)
	const subscription: Subscription = {
		id: crypto.randomUUID(),
		name,
		email,
		token,
		items,
		total: withDiscount(total),
		next: today(),
		state: 'active',
	}
	await save(subscription)
	await deliver(subscription)
	await save(subscription)
	return { id: subscription.id, key: keyOf(subscription.id), total: subscription.total, currency }
}

/** One month's delivery: an order, the payment, and an email. */
const deliver = async (subscription: Subscription) => {
	const cart = await priceCart(subscription.items)
	const order: Order = {
		id: crypto.randomUUID(),
		createdAt: new Date().toISOString(),
		name: subscription.name,
		email: subscription.email,
		token: subscription.token,
		...cart,
		total: subscription.total,
	}
	await saveOrder(order)
	await charge({ key: subscription.id, amount: subscription.total, token: subscription.token })
	subscription.next = nextMonth(subscription.next)
	await sendMail(subscription.email, 'Your delivery is on its way', `<p>Hello ${subscription.name},</p><p>this month's parcel has left our shop.</p>`)
}

/** Runs every night and sends out what's due. */
export const renewAll = async (day = today()) => {
	const subscriptions = await listSubscriptions()
	let sent = 0
	for (const subscription of subscriptions) {
		while (subscription.state === 'active' && subscription.next <= day) {
			await deliver(subscription)
			sent++
		}
	}
	await write('subscriptions', subscriptions)
	return sent
}

/** A customer pauses, resumes or ends a subscription with the key from their email. */
export const change = async (id: string, key: string, state: Subscription['state']) => {
	const subscription = (await listSubscriptions()).find((one) => one.id === id)
	if (!subscription || !keyOf(id).startsWith(key)) throw new NoSubscription('No such subscription')
	subscription.state = state
	await save(subscription)
	return { id, state, next: subscription.next }
}
