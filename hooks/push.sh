#!/bin/sh
# Refuses a git push that skips the project's own checks: --no-verify, or its hooks turned off in the same command.
# A PreToolUse hook on Bash: the call comes as JSON on stdin. Nothing printed lets it through.
awk '
	{ call = call $0 }
	END {
		if (!sub(/.*"command" *: *"/, "", call)) exit
		match(call, /^([^"\\]|\\.)*/)
		n = split(substr(call, 1, RLENGTH), part, /\\n|[;&|()]/)
		off = "(^| )(LEFTHOOK|LEFTHOOK_EXCLUDE|HUSKY|SKIP)="
		git = "^ *(([A-Za-z_]+=[^ ]*|(env|time|nohup|nice|timeout|taskset|exec)( +[-0-9][^ ]*)*) +)*git( +-[^ ]+( +[^- ][^ ]*)?)* +push( |$)"
		for (i = 1; i <= n; i++) {
			if (part[i] ~ /^ *export / && part[i] ~ off) skipped = 1
			if (part[i] ~ git && (skipped || part[i] ~ off || part[i] ~ / --no-verify|core\.hooksPath/)) {
				print "{\"hookSpecificOutput\":{\"hookEventName\":\"PreToolUse\",\"permissionDecision\":\"deny\",\"permissionDecisionReason\":\"Sloth: this push skips the project'"'"'s checks. Push with its hooks on, and fix what fails. If a check itself is broken, stop and tell me; skipping it is my call.\"}}"
				exit
			}
		}
	}'
