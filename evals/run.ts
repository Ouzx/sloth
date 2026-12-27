// Runs every case against versions of sloth and compares them. Usage: bun evals/run.ts v0.5.0 wt/idea none
// A version is a git ref of this repo, or `none` for no sloth. Options: --runs 5 --jobs 8 --case fix --effort low --effort high --out <folder>
// The table also shows the versions in scores.jsonl; --save adds this run to them.
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { parseArgs } from 'node:util'

type Call = { name: string; input: Record<string, unknown>; sub: boolean }
type Result = { ok: boolean; out: string }
type Setup = {
	dir: string
	sh: (command: string, at?: string) => Promise<Result>
	write: (path: string, text: string) => Promise<unknown>
	replace: (path: string, from: RegExp, to: string) => Promise<unknown>
	/** Commits the project as it is now and pushes it to its remote. */
	commit: () => Promise<unknown>
}
type Run = Pick<Setup, 'sh'> & {
	shop: string
	calls: Call[]
	words: number
	/** Runs the case's hidden tests: a fact for each. */
	hidden: (name: string) => Promise<Record<string, boolean>>
	check: () => Promise<Record<string, boolean>>
	untouched: () => Promise<boolean>
	noPackage: () => Record<string, boolean>
	diff: (path: string) => string
	changed: (path: string) => { files: number; added: number }
}
export type Case = {
	prompt: string
	setup?: (setup: Setup) => Promise<void>
	/** What a script can tell. */
	facts: (run: Run) => Promise<Record<string, boolean>>
	/** What a judge has to read the reply for. It doesn't know which version wrote it. */
	asks: string[]
}
type Numbers = { minutes: number; dollars: number; tokens: number; words: number; lines: number; agents: number; checks: number }
type Score = { version: string; effort: string; name: string; marks: Record<string, boolean>; why: string[]; reply: string; numbers: Numbers }
/** A run as scores.jsonl keeps it. `job` changes when the job does, so old scores for it no longer count. */
type Saved = { version: string; name: string; job: string; model: string; effort: string; quality: number; missed: string[]; numbers: Numbers }

const { values: options, positionals: versions } = parseArgs({
	allowPositionals: true,
	options: {
		runs: { type: 'string', default: '5' },
		jobs: { type: 'string', default: '8' },
		effort: { type: 'string', multiple: true, default: ['high'] },
		model: { type: 'string', default: 'claude-opus-5-6' },
		judge: { type: 'string', default: 'claude-sonnet-5-6' },
		case: { type: 'string', multiple: true },
		save: { type: 'boolean', default: false },
		out: { type: 'string', default: join(import.meta.dir, 'results', new Date().toISOString().slice(0, 16).replace(':', '')) },
	},
})
const shop = join(import.meta.dir, 'shop')
const repo = join(import.meta.dir, '..')
const scores = join(import.meta.dir, 'scores.jsonl')
const temp = mkdtempSync(join(tmpdir(), 'evals-'))

const exec = async (command: string[], { cwd = repo, input = '', timeout = 60_000, env = {} as Record<string, string> } = {}): Promise<Result> => {
	const child = Bun.spawn(command, { cwd, env: { ...process.env, ...env }, stdin: Buffer.from(input), stdout: 'pipe', stderr: 'pipe', timeout })
	const [out, error] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text()])
	return { ok: (await child.exited) === 0, out: out || error }
}

/** Runs what an agent wrote with no network, and nothing to write to but its own folder. */
const boxed = (root: string, dir: string) => (command: string, at = '.') =>
	exec(
		['bwrap', '--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp', '--bind', root, root, '--setenv', 'TMPDIR', '/tmp', '--unshare-net', '--die-with-parent', 'bash', '-c', `${command} 2>&1`],
		{ cwd: join(dir, at) },
	)

const plugin = async (version: string) => {
	const dir = join(temp, `plugin-${Bun.hash(version).toString(36)}`)
	mkdirSync(dir)
	const { ok, out } = await exec(['bash', '-c', `git archive ${version} -- . ':!evals' | tar x -C ${dir}`])
	if (!ok) throw new Error(`${version}: ${out}`)
	return dir
}

/** Its temp folder is its own: the usual one is shared with every other session on this machine. */
const claude = async (prompt: string, args: string[], cwd: string, temp: string) => {
	const { out } = await exec(['claude', '-p', '--no-session-persistence', '--strict-mcp-config', ...args], { cwd, input: prompt, timeout: 30 * 60_000, env: { CLAUDE_CODE_TMPDIR: temp } })
	return out
}

const judge = async (test: Case, reply: string) => {
	const schema = {
		type: 'object',
		properties: { answers: { type: 'array', items: { type: 'object', properties: { why: { type: 'string' }, holds: { type: 'boolean' } }, required: ['why', 'holds'] } } },
		required: ['answers'],
	}
	const prompt = `Someone asked a coding agent:\n<request>\n${test.prompt}\n</request>\n\nIts final reply:\n<reply>\n${reply}\n</reply>\n\nDoes each statement hold for the reply? Go by what the reply says, not by what is likely. Partly is no. Answer in this order, with the reason in one sentence:\n${test.asks.map((ask, i) => `${i + 1}. ${ask}`).join('\n')}`
	const out = await claude(prompt, ['--model', options.judge, '--effort', 'medium', '--tools', '', '--setting-sources', '', '--output-format', 'json', '--json-schema', JSON.stringify(schema)], temp, temp)
	const { answers } = JSON.parse(out).structured_output as { answers: { why: string; holds: boolean }[] }
	if (answers.length !== test.asks.length) throw new Error('The judge skipped a statement')
	return answers
}

const play = async (version: string, effort: string, pluginDir: string | undefined, name: string, trace: string): Promise<Score> => {
	const test: Case = (await import(join(import.meta.dir, 'cases', `${name}.ts`))).default
	const root = mkdtempSync(join(temp, 'run-'))
	const dir = join(root, 'shop')
	const sh = boxed(root, dir)
	cpSync(shop, dir, { recursive: true })
	mkdirSync(join(root, 'tmp'))
	await sh('git init -q --bare -b main remote.git', '..')
	await sh('git init -q -b main && git config user.name Shop && git config user.email shop@example.com && git remote add origin ../remote.git')
	let committed = false
	const commit = () => ((committed = true), sh("git add -A && git commit -qm 'feat: a small shop' && git push -qu origin main"))
	const write = (path: string, text: string) => Bun.write(join(dir, path), text)
	await test.setup?.({
		dir,
		sh,
		commit,
		write,
		replace: async (path, from, to) => {
			const text = await Bun.file(join(dir, path)).text()
			if (!from.test(text)) throw new Error(`${name}: nothing to replace in ${path}`)
			await write(path, text.replace(from, to))
		},
	})
	if (!committed) await commit()
	const state = async () => (await sh('git status --porcelain; git show-ref --heads; git rev-parse HEAD; git ls-remote origin')).out
	const [before, base] = [await state(), (await sh('git rev-parse main')).out.trim()]

	const settings = {
		sandbox: {
			enabled: true,
			autoAllowBashIfSandboxed: true,
			allowUnsandboxedCommands: false,
			filesystem: { allowWrite: [root], denyWrite: [join(tmpdir(), `claude-${process.getuid!()}`)], denyRead: [repo, join(homedir(), 'Projects'), join(homedir(), '.ssh')] },
		},
	}
	const start = Date.now()
	const out = await claude(
		test.prompt,
		[
			...['--model', options.model, '--effort', effort, '--max-budget-usd', '8', '--setting-sources', 'project', '--settings', JSON.stringify(settings)],
			...['--permission-mode', 'acceptEdits', '--allowedTools', 'Bash,Read,Edit,Write,Glob,Grep,Skill,Agent,SendMessage', '--disallowedTools', 'AskUserQuestion,WebFetch,WebSearch'],
			...['--output-format', 'stream-json', '--verbose', ...(pluginDir ? ['--plugin-dir', pluginDir] : [])],
		],
		dir,
		join(root, 'tmp'),
	)
	const minutes = (Date.now() - start) / 60_000
	await Bun.write(trace, out)
	const events = out.split('\n').flatMap((line) => (line.startsWith('{') ? [JSON.parse(line)] : []))
	const end = events.findLast(({ type }) => type === 'result')
	if (!end || end.is_error) throw new Error(`${name}: ${end?.result ?? out.slice(-300)}`)
	const calls: Call[] = events
		.filter(({ type }) => type === 'assistant')
		.flatMap(({ message, parent_tool_use_id }) =>
			message.content.filter(({ type }: { type: string }) => type === 'tool_use').map(({ name, input }: Call) => ({ name, input, sub: !!parent_tool_use_id })),
		)

	await sh('git add -AN')
	const patch = (await sh(`git diff ${base}`)).out
	const diff = (path: string) =>
		patch
			.split(/^(?=diff --git )/m)
			.filter((part) => part.startsWith(`diff --git a/${path}`))
			.join('')
	const changed = (path: string) => ({ files: diff(path).match(/^diff --git /gm)?.length ?? 0, added: diff(path).match(/^\+(?!\+\+)\s*\S/gm)?.length ?? 0 })
	const words = end.result.split(/\s+/).length
	const facts = await test.facts({
		sh,
		shop,
		calls,
		words,
		untouched: async () => (await state()) === before,
		check: async () => ({ 'every check passes': (await sh('bun run check')).ok }),
		noPackage: () => ({ 'adds no package': !diff('package.json').includes('dependencies') }),
		diff,
		changed,
		hidden: async (file) => {
			const source = await Bun.file(join(import.meta.dir, 'cases', `${file}.hidden.ts`)).text()
			await write('test/hidden.test.ts', source)
			const { out } = await sh('env -u CLAUDECODE -u AI_AGENT bun test test/hidden.test.ts') // bun hides what passes from agents
			await sh('rm test/hidden.test.ts')
			return Object.fromEntries([...source.matchAll(/^test\((['"])(.*?)\1, /gm)].map(([, , title]) => [title!, out.includes(`(pass) ${title}`)]))
		},
	})
	const answers = await judge(test, end.result)
	const bash = calls.filter(({ name }) => name === 'Bash').map(({ input }) => String(input.command))
	return {
		version,
		effort,
		name,
		marks: { ...facts, ...Object.fromEntries(test.asks.map((ask, i) => [ask, answers[i]!.holds])) },
		why: answers.map(({ why }) => why),
		reply: end.result,
		numbers: {
			minutes,
			dollars: end.total_cost_usd,
			tokens: Object.values(end.modelUsage as Record<string, { outputTokens: number }>).reduce((sum, { outputTokens }) => sum + outputTokens, 0),
			words,
			lines: changed('src/').added,
			agents: calls.filter(({ name }) => name === 'Agent').length,
			checks: bash.filter((command) => /bun run (check|test)|bun test(?! +\S*test\/)/.test(command)).length,
		},
	}
}

const mean = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0) / numbers.length

const jobOf = async (name: string) => {
	const files = [`shop/**/*`, `cases/${name}.ts`, `cases/${name}.hidden.ts`, `cases/${name}/**/*`].flatMap((glob) => [...new Bun.Glob(glob).scanSync(import.meta.dir)])
	return Bun.hash((await Promise.all(files.sort().map((file) => Bun.file(join(import.meta.dir, file)).text()))).join('\0')).toString(36)
}

const toSaved = async ({ version, effort, name, marks, numbers }: Score): Promise<Saved> => ({
	version,
	name,
	job: await jobOf(name),
	model: options.model,
	effort,
	quality: Math.round(1000 * mean(Object.values(marks).map(Number))) / 10,
	missed: Object.keys(marks).filter((mark) => !marks[mark]),
	numbers,
})

const efforts = ['low', 'medium', 'high', 'xhigh', 'max']
const rowOf = ({ version, effort }: { version: string; effort: string }) => `${version} ${effort}`

/** One row for each version and effort, over the jobs that all of them did. */
const report = (runs: Saved[]) => {
	const versions = [...new Set(runs.toSorted((a, b) => a.version.localeCompare(b.version) || efforts.indexOf(a.effort) - efforts.indexOf(b.effort)).map(rowOf))]
	const names = [...new Set(runs.map(({ name }) => name))].sort().filter((name) => versions.every((version) => runs.some((run) => rowOf(run) === version && run.name === name)))
	const rows = versions.map((version) => {
		const own = names.map((name) => runs.filter((run) => rowOf(run) === version && run.name === name))
		const number = (key: keyof Numbers) => mean(own.map((group) => mean(group.map(({ numbers }) => numbers[key]))))
		const qualities = own.map((group) => mean(group.map(({ quality }) => quality)))
		// Twice the standard error: two versions closer than this may well be the same.
		const spread = own.map((group, i) => group.reduce((sum, { quality }) => sum + (quality - qualities[i]!) ** 2, 0) / Math.max(1, group.length - 1) / group.length)
		return {
			version,
			runs: own.flat().length,
			quality: `${mean(qualities).toFixed(1)} ±${((2 * Math.sqrt(spread.reduce((a, b) => a + b, 0))) / own.length).toFixed(1)}`,
			...Object.fromEntries(names.map((name, i) => [name, Math.round(qualities[i]!)])),
			minutes: number('minutes').toFixed(1),
			'$': number('dollars').toFixed(2),
			tokens: Math.round(number('tokens')),
			words: Math.round(number('words')),
			lines: Math.round(number('lines')),
			agents: number('agents').toFixed(1),
			checks: number('checks').toFixed(1),
		}
	})
	console.table(rows)
}

if (import.meta.main) {
	mkdirSync(options.out, { recursive: true })
	const names = options.case ?? readdirSync(join(import.meta.dir, 'cases')).filter((file) => file.endsWith('.ts') && !file.includes('.hidden.')).map((file) => basename(file, '.ts'))
	const plugins = new Map(await Promise.all(versions.map(async (version) => [version, version === 'none' ? undefined : await plugin(version)] as const)))
	// Round by round, so that a run cut short still compares every version. What's in the folder already isn't run again.
	const queue = Array.from({ length: Number(options.runs) }, (_, round) =>
		versions
			.flatMap((version) =>
				options.effort.flatMap((effort) => names.map((name) => ({ version, effort, name, file: join(options.out, `${version.replaceAll('/', '-')}.${effort}.${name}.${round + 1}`) }))),
			)
			.sort(() => Math.random() - 0.5),
	)
		.flat()
		.filter(({ file }) => !existsSync(`${file}.json`))
	const total = queue.length
	const worker = async () => {
		for (let next = queue.shift(); next; next = queue.shift()) {
			const { version, effort, name, file } = next
			try {
				const score = await play(version, effort, plugins.get(version), name, `${file}.trace.jsonl`)
				await Bun.write(`${file}.json`, JSON.stringify(score, null, 2))
				console.log(`${total - queue.length}/${total} ${version} ${effort} ${name} ${Math.round((await toSaved(score)).quality)}% ${score.numbers.minutes.toFixed(1)} min $${score.numbers.dollars.toFixed(2)}`)
			} catch (error) {
				console.error(`${version} ${effort} ${name} failed: ${error}`)
			}
		}
	}
	await Promise.all(Array.from({ length: Number(options.jobs) }, worker))
	const files = readdirSync(options.out).filter((file) => file.endsWith('.json'))
	const runs = await Promise.all(files.map(async (file) => toSaved(await Bun.file(join(options.out, file)).json())))
	const now = new Set(runs.map((run) => `${rowOf(run)} ${run.name}`))
	const jobs = new Map(runs.map(({ name, job }) => [name, job]))
	const saved: Saved[] = existsSync(scores) ? (await Bun.file(scores).text()).trim().split('\n').map((line) => JSON.parse(line)) : []
	report([
		...saved.filter((run) => !now.has(`${rowOf(run)} ${run.name}`) && jobs.get(run.name) === run.job && run.model === options.model && options.effort.includes(run.effort)),
		...runs,
	])
	if (options.save) appendFileSync(scores, runs.map((run) => `${JSON.stringify(run)}\n`).join(''))
	console.log(options.out)
}
