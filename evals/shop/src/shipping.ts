import type { Cents } from './money'

/** The price for a parcel, by its weight in grams. */
export const shippingFor = (weight: number): Cents => {
	if (weight <= 1000) return 390
	if (weight <= 5000) return 490
	return 890
}
