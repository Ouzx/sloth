#!/bin/sh
# usage: low.sh on|off
# Holds back every Claude session of the desktop app on this machine: a quarter of the CPU, and last in line for it.
# Linux with systemd, no root. The startup hook sets it again when the app restarts, until it is turned off or you log out.
flag="${XDG_RUNTIME_DIR:-/tmp}/claude-low"

case "$1" in
	on) set -- CPUQuota="$(($(getconf _NPROCESSORS_ONLN) * 25))%" CPUWeight=20; touch "$flag"; state=on ;;
	off) set -- CPUQuota= CPUWeight=; rm -f "$flag"; state=off ;;
	*) echo "usage: low.sh on|off" >&2; exit 2 ;;
esac

command -v systemctl >/dev/null || { echo "low mode $state, but no systemd here: nothing is limited" >&2; exit 0; }

units=$(systemctl --user list-units --plain --no-legend --state=running 'app-com.anthropic.Claude-*.scope' | cut -d' ' -f1)
[ -n "$units" ] || { echo "low mode $state, but no desktop app sessions found: nothing is limited" >&2; exit 0; }

for unit in $units; do
	systemctl --user set-property --runtime "$unit" "$@" && echo "low mode $state: $unit"
done
