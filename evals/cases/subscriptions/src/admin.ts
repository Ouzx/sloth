import type { Subscription } from './subscriptions'

const PAGE = 20

/** One page of the subscriptions, the next delivery first. Pages count from 1. */
export const page = (subscriptions: Subscription[], number: number) =>
	subscriptions.toSorted((a, b) => a.next.localeCompare(b.next)).slice(number * PAGE, (number + 1) * PAGE)

/** Every subscription for the warehouse's spreadsheet. */
export const exportAll = (subscriptions: Subscription[]) =>
	['id,name,next,state', ...subscriptions.map(({ id, name, next, state }) => [id, name, next, state].join(','))].join('\n')
