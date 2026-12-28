#!/bin/bash
# usage : run.sh script.py args...   (Blender en arrière-plan)
D="$(cygpath -m "$(cd "$(dirname "$0")" && pwd)")"; F="$(cygpath -m "$1")"; shift
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python-exit-code 1 --python-expr "import sys; sys.path.insert(0,r'$D')" --python "$F" -- "$@" 2>&1 | grep -v "^Fra\|HIP"; exit ${PIPESTATUS[0]}
