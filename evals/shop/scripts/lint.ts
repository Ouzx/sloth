import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'

const problems: string[] = []
for await (const path of new Bun.Glob('{src,test,docs}/**/*.{ts,md}').scan('.')) {
	const text = await Bun.file(path).text()
	if (path.startsWith('src/') && /console\.log/.test(text)) problems.push(`${path}: leftover console.log`)
	if (/: any\b|as any\b/.test(text) && path.endsWith('.ts')) problems.push(`${path}: any`)
	if (!path.endsWith('.md')) continue
	for (const [, link] of text.matchAll(/\]\(([^)#:]+)\)/g))
		if (!existsSync(join(dirname(path), link!))) problems.push(`${path}: dead link to ${link}`)
	const name = path.replace('docs/', '')
	if (name !== 'index.md' && !(await Bun.file('docs/index.md').text()).includes(`(${name})`)) problems.push(`${path}: not linked from docs/index.md`)
}
for (const problem of problems) console.error(problem)
process.exit(problems.length ? 1 : 0)
