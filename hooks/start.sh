#!/bin/sh
# usage: start.sh SessionStart|SubagentStart
# Loads sloth into every session, its short version into every subagent, and low mode into a session that has it on.
skills="$CLAUDE_PLUGIN_ROOT/skills"
skill() { sed '1,/^---$/d' "$skills/$1/SKILL.md"; }

{
	if [ "$1" = SubagentStart ]; then cat "$CLAUDE_PLUGIN_ROOT/hooks/agent.md"; else skill sloth; fi
	if [ -e "${XDG_RUNTIME_DIR:-/tmp}/claude-low-$CLAUDE_CODE_SESSION_ID" ]; then
		sh "$skills/low/low.sh" on >/dev/null 2>&1
		skill low | sed "s|\${CLAUDE_SKILL_DIR}|$skills/low|"
		echo "It's on now, and this session is already limited."
	elif grep -qs "/claude-low-$CLAUDE_PID.scope" /proc/self/cgroup; then
		sh "$skills/low/low.sh" off >/dev/null 2>&1 # a new session in a limited window
	fi
} | sed 's/\\/\\\\/g; s/"/\\"/g' | awk -v event="$1" '
	BEGIN { printf "{\"hookSpecificOutput\":{\"hookEventName\":\"%s\",\"additionalContext\":\"", event }
	{ printf "%s\\n", $0 }
	END { print "\"}}" }'
