#!/bin/sh
# usage: low.sh on|off
# Holds back this Claude session and all it starts: a quarter of the CPU, and last in line for it. Other sessions keep theirs.
# Linux with systemd, no root. The startup hook sets it again when the app restarts the session, until it is turned off or you log out.
: "${CLAUDE_PID:?only works inside Claude Code}" "${CLAUDE_CODE_SESSION_ID:?only works inside Claude Code}"
flag="${XDG_RUNTIME_DIR:-/tmp}/claude-low-$CLAUDE_CODE_SESSION_ID"
unit="claude-low-$CLAUDE_PID.scope"

case "$1" in
	on) set -- CPUQuota="$(($(getconf _NPROCESSORS_ONLN) * 25))%" CPUWeight=20; touch "$flag"; state=on ;;
	off) set -- CPUQuota= CPUWeight=; rm -f "$flag"; state=off ;;
	move) # runs inside the new scope, and brings the session and its children in
		all=$CLAUDE_PID; next=$all
		while next=$(pgrep -d, -P "$next"); do all="$all,$next"; done
		scope="/sys/fs/cgroup$(cut -d: -f3 /proc/self/cgroup)/cgroup.procs"
		IFS=,; for pid in $all; do echo "$pid" >"$scope"; done 2>/dev/null
		exit 0 ;;
	*) echo "usage: low.sh on|off" >&2; exit 2 ;;
esac

command -v systemd-run >/dev/null || { echo "low mode $state, but no systemd here: nothing is limited" >&2; exit 0; }

# The desktop app keeps all its sessions in one scope, so a limited one moves to its own.
if grep -q "/$unit$" "/proc/$CLAUDE_PID/cgroup"; then
	systemctl --user set-property --runtime "$unit" "$@"
elif [ "$state" = on ]; then
	systemd-run --user --scope --quiet --collect --unit="$unit" -p Delegate=yes -p "$1" -p "$2" sh "$0" move
fi && echo "low mode $state, for this session only"
