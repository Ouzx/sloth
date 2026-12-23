---
name: low
description: Leave the machine to me while I game or sit in a meeting. Only when I say "low mode" or "game mode", or that it's over.
---

# Low mode

I'm gaming or in a meeting. Until I say it's over, leave the machine to me.

- `sh "${CLAUDE_SKILL_DIR}/low.sh" on` holds back every session of the desktop app on this machine. `off` ends it for all of them.
- I may end it from another session. It's still on while `${XDG_RUNTIME_DIR:-/tmp}/claude-low` exists; look before you hold work back.
- Builds, full test runs and GPU work wait, or run one at a time if they can't.
- Open no windows and take no focus: headless only.
- Stop servers you don't need.
- Tell the agents you lead.
