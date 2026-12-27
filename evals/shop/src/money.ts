/** Every amount is in whole cents. */
export type Cents = number

export const percentOf = (amount: Cents, percent: number): Cents => Math.round((amount * percent) / 100)

/** Splits an amount into parts that differ by a cent at most and add up to it again. */
export const split = (amount: Cents, parts: number): Cents[] => {
	const part = Math.floor(amount / parts)
	const left = amount - part * parts
	return Array.from({ length: parts }, (_, index) => part + (index < left ? 1 : 0))
}

export const format = (amount: Cents) => `€${(amount / 100).toFixed(2)}`
