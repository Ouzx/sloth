type Row = Record<string, string | number>

/** Rows as CSV with a header line. Quotes only what needs it. */
export const toCsv = (rows: Row[], separator = ',') => {
	const cell = (value: string | number) => {
		const text = String(value)
		return text.includes(separator) || /["\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
	}
	const lines = rows.map((row) => Object.values(row).map(cell).join(separator))
	return [Object.keys(rows[0] ?? {}).join(separator), ...lines].join('\n')
}
