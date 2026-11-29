# sloth

The least code that works. Sloth is a skill for coding agents that keeps every change as small as it can be and still correct: no speculative features, no new packages for simple jobs, no abstractions nobody asked for, and reviews that report only what would really break.

## Install

At Claude Code's prompt:

```text
/plugin install sloth --marketplace Ouzx/sloth
```

Answer `y` to add the marketplace, then pick a scope. From a shell, the same is `claude plugin install sloth --marketplace Ouzx/sloth`. In the desktop app: **+** next to the prompt box, then **Plugins**, **Add marketplace** with `Ouzx/sloth`, then **Add plugin**.

## Always on

The skill loads when a task matches it. To apply it to every coding task, add this to your `~/.claude/CLAUDE.md`:

```markdown
Apply the sloth skill to every coding task, without being asked:

@~/.claude/plugins/marketplaces/sloth/skills/sloth/SKILL.md
```

That path is the marketplace's own copy, which `claude plugin marketplace update sloth` keeps current.

## What it asks of the agent

| Rung | The rule |
| --- | --- |
| 1. YAGNI | A speculative need is skipped |
| 2. Reuse | The project's own components, helpers and types first |
| 3. Platform | Native HTML and CSS over JS, the standard library over packages, database constraints over app logic |
| 4. Existing deps | What's installed; no new package for a simple task |
| 5. One-liner | If it reads well on one line, it stays there |
| 6. Minimum code | Only what fixes the verified root cause |

It also sets rules for worktrees, for reviews (only concrete failures, ranked by likelihood and blast radius) and for a "full PR review" with two fresh reviewers. Security, trust boundaries, data integrity and what the user asked for are never traded for less code. The whole skill is [skills/sloth/SKILL.md](skills/sloth/SKILL.md).

## License

MIT
