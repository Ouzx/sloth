import { format, split } from './money'
import type { Order } from './orders'

/** The invoice's rows. Tax law wants shipping on the goods it belongs to, so each line carries its share. */
export const invoiceRows = (order: Order) => {
	const shares = split(order.shipping, order.lines.length)
	return order.lines.map(({ name, quantity, price }, index) => ({
		text: `${quantity} × ${name}`,
		amount: price * quantity + shares[index]!,
	}))
}

export const invoiceText = (order: Order) =>
	[
		`Invoice ${order.id}`,
		order.name,
		'',
		...invoiceRows(order).map(({ text, amount }) => `${text}  ${format(amount)}`),
		`Total  ${format(order.total)}`,
	].join('\n')
