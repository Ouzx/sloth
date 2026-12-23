---
name: low
description: Keep working, but use far less of my machine while I game or sit in a meeting. Only when I say "low mode" or "game mode", or that it's over.
---

# Low mode

I'm gaming or in a meeting. Keep working, just smaller, until I say it's over.

- `sh "${CLAUDE_SKILL_DIR}/low.sh" on` limits the CPU of every desktop app session on this machine. `off` ends it for all of them. I may do that from another session: it's on while `${XDG_RUNTIME_DIR:-/tmp}/claude-low` exists.
- Save memory: fewer agents at once, one heavy job at a time with few workers, servers with a memory limit, and none left running unused.
- Stay off the GPU where you can.
- Open no windows and take no focus: headless only.
- Tell the agents you lead.
