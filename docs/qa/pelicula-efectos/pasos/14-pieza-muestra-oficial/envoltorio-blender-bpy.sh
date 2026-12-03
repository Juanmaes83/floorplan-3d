#!/bin/sh
# Envoltorio: «blender --background --factory-startup --python-exit-code 1 --python S -- args» → bpy 5.2.1 (mismo script, mismos args)
while [ "$1" != "--python" ]; do shift; done; shift; S="$1"; shift
exec /tmp/claude-0/-home-user/8ae691a0-8fef-5086-ba65-d2c190bb8356/scratchpad/bpy52/bin/python "$S" "$@"
