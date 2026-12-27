import { join } from 'node:path'

const file = (name: string) => Bun.file(join(process.env.DATA_DIR ?? 'data', `${name}.json`))

export const read = <T>(name: string): Promise<T> => file(name).json()

export const write = async (name: string, data: unknown) => {
	await Bun.write(file(name), `${JSON.stringify(data, null, 2)}\n`)
}
