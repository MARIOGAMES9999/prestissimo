#!/bin/bash
cd "$(dirname "$0")"; PY=${PY:-python3}; echo "$@" | tr ' ' '\n' | xargs -P 3 -I{} sh -c "nice -n 8 $PY turismo.py {} > /tmp/x_{} 2>&1"; tail -qn 1 $(for k in "$@"; do echo /tmp/x_$k; done)
