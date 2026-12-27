export type Mail = { to: string; subject: string; html: string }

/** What went out while no mail server is set up. */
export const outbox: Mail[] = []

export const sendMail = async (to: string, subject: string, html: string) => {
	const mail = { to, subject, html }
	if (!process.env.MAIL_URL) return void outbox.push(mail)
	const answer = await fetch(process.env.MAIL_URL, { method: 'POST', body: JSON.stringify(mail) })
	if (!answer.ok) throw new Error(`The mail server said ${answer.status}`)
}
