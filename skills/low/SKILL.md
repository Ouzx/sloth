---
name: low
description: Keep working, but use far less of my machine while I game or sit in a meeting. Only when I say "low mode" or "game mode", or that it's over, and only in that session.
---

# Low mode

I'm gaming or in a meeting. Keep working, just smaller, until I say it's over. This is for this session and the agents inside it; the others stay as they are until I say it there.

- `sh "${CLAUDE_SKILL_DIR}/low.sh" on` limits the CPU of this session and all it starts. `off` ends it.
- Save memory: fewer agents at once, one heavy job at a time with few workers, servers with a memory limit, and none left running unused.
- Stay off the GPU where you can.
- Open no windows and take no focus: headless only.
