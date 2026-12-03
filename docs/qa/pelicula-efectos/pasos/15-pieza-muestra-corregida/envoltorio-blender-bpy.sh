#!/bin/sh
# Envoltorio: «blender --background --factory-startup --python-exit-code 1 --python S -- args» → bpy 5.2.1 (mismo script, mismos args)
while [ "$1" != "--python" ]; do shift; done; shift; S="$1"; shift
exec <scratchpad>/bpy52/bin/python "$S" "$@"
