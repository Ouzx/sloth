/** The same day next month. */
export const nextMonth = (day: string) => {
	const date = new Date(`${day}T00:00:00.000Z`)
	date.setUTCMonth(date.getUTCMonth() + 1)
	return date.toISOString().slice(0, 10)
}

/** Today as the shop sees it, in Berlin. */
export const today = (now = new Date()) => now.toISOString().slice(0, 10)
