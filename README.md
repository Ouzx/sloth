# sloth

The least code that works, and a calm way to work with agents: agree on the plan, build it small, prove it, report once.

Sloth sets boundaries, not steps. How the work gets done is up to the agent.

## Skills

| Skill | When it runs | What it's for |
| --- | --- | --- |
| [`sloth`](skills/sloth/SKILL.md) | Always | How we work: agree first, then finish, keep it small, prove it |
| [`check`](skills/check/SKILL.md) | Before "done" | Clean the change, try it like a user, review it by its risk |
| [`ui`](skills/ui/SKILL.md) | Interface work | Taste, not a recipe |
| [`learn`](skills/learn/SKILL.md) | When you repeat yourself | Where a fact or a habit goes, so memory stays small |
| [`init`](skills/init/SKILL.md) | When you ask | Sets up you, a project or a group of repos |
| [`lead`](skills/lead/SKILL.md) | When you ask | One agent manages the others and talks with you |
| [`low`](skills/low/SKILL.md) | "Low mode" or "game mode" | That session keeps working, but leaves the machine to you |
| [`sleep-mode`](skills/sleep-mode/SKILL.md) | "Sleep mode" | Asks what it needs before you go to bed, then works alone until it's done |
| [`clean`](skills/clean/SKILL.md) | Only `/sloth:clean` | A tidy-up of a repo nobody is working in |

It's written in the first person because it's how I like to work. Fork it and make it yours. [`evals`](evals/README.md) tells you whether a change to the wording made it better.

## Install

On claude.ai: **Customize**, **Plugins**, **Add**, **Add marketplace**, **Add from a repository**, then `Ouzx/sloth`. Claude Code picks it up on every computer signed in to that account.

Only in Claude Code, at its prompt:

```text
/plugin install sloth --marketplace Ouzx/sloth
```

In Claude Code, a small [startup hook](hooks/start.sh) loads `sloth` into every session, and [a short version](hooks/agent.md) into every subagent, so `CLAUDE.md` needs nothing. Chat has no hooks; there it loads when a task matches it. [Another](hooks/push.sh) refuses a `git push` that skips the project's own checks, by `--no-verify` or with its hooks turned off, so only you can skip them.

Coming from 0.1? Remove the `@…/sloth/SKILL.md` line from your `~/.claude/CLAUDE.md`, or it loads twice.

## Good to know

- **Low mode** limits the desktop app's sessions on Linux with systemd: a quarter of the CPU, and last in line for it. It needs no root, and lasts until you say it's over or log out. Elsewhere the agent still works smaller and opens no windows.
- **[treefy](https://github.com/Ouzx/treefy)** goes well with it, for docs and reviews by flow. Sloth offers it once and works without it.

## License

MIT
