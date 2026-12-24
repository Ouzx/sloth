---
name: init
description: Set up a person, a project or a group of repos to work the sloth way. Only when I ask for it or start a new project.
---

# Init

- **Me.** Ask who I am and write `~/.claude/me.md`. It's private and never goes in a repo. Load it with `@me.md` in `~/.claude/CLAUDE.md`.
- **A project.** Give it `docs/index.md`, a `MEMORY.md` that its `AGENTS.md` or `CLAUDE.md` points to, a `fix` command, a pre-push hook that runs every check and names all that fail, and a way to try it like a user. Offer treefy.
- **A new stack.** Latest Bun for all it covers, [Orkide](https://github.com/Ouzx/orkide)'s choices for the rest. On Cloudflare Workers, use Orkide as it is.
- **Related repos.** One meta-repo with submodules, holding the shared docs, skills and `worktrees/`.
